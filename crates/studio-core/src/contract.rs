//! Contract pin and document check (IC-06, FR-011 to FR-013).
//!
//! The pinned digest is derived at run time from the embedded bundle, never typed in (FR-012). Both sides, the
//! pinned document and the served one, go through the same [`digest_of`]: parse, write the canonical form of
//! `contracts/bundled-document.md`, hash it with SHA-256.
//!
//! **Bounded parsing (Studio #31, FR-007).** A document whose first byte, after a UTF-8 byte-order mark and ASCII
//! whitespace, is `{` or `[` is parsed as JSON only (`serde_json` refuses nesting deeper than 128). Any other document
//! first goes through a pre-pass over libyaml-rs, the parser `yaml_serde` itself uses, and only then through
//! `yaml_serde`, whose cost grows faster than the document for deep nesting, alias expansion and `%TAG` prefixes. The
//! pre-pass is a token scan, then an events pass, both linear and building no tree, and it refuses with one of five
//! details: `"%TAG directive"` (a directive's prefix is copied into every node that uses its handle; refused at its
//! token, before libyaml's parser compares every handle with every earlier one), `"nesting deeper than 128"` (real
//! collection depth, counted on libyaml's events), `"alias expansion over 6291456 events"`,
//! `"alias expansion over 4194304 bytes"` and `"alias expansion through a reused anchor name"`. The order is JSON
//! routing, the token scan, the events pass, `yaml_serde`: a directive the scan reaches decides first, then the first
//! refusing event in stream order. The check applies one deadline to the fetch and to the parse together.
//!
//! **Not authentication (R2-01).** Equal digests mean "the same contract". They do not mean "the binary we
//! launched": any local process can serve the same document. The digest is not a trust boundary.
//!
//! **Known limit (R-04).** A served YAML 1.1 document with quirks that `yaml_serde` reads differently from the
//! bundle (for example `0o17` or `.inf`) surfaces as a mismatch. That is accepted and fails closed.

use std::borrow::Cow;
use std::collections::HashMap;
use std::fmt;
use std::sync::OnceLock;

use http_body_util::{BodyExt, Empty};
use hyper::body::Bytes;
use hyper::http::header::{ACCEPT, HOST};
use hyper::http::{HeaderValue, Request};
use serde_json::Value;
use sha2::{Digest as _, Sha256};

use crate::client::{connect, hyper_failure, ContractClient, TransportFailure};

/// The path of the contract document.
pub const CONTRACT_PATH: &str = "/api/v1/openapi.yaml";

/// A served contract document larger than this is refused (A-09).
pub const DOCUMENT_CAP: usize = 4 * 1024 * 1024;

const CHECK_ACCEPT: &str = "application/yaml, application/json";

/// The generated bundle (WP02), embedded at build time.
static BUNDLE: &[u8] = include_bytes!(concat!(
    env!("CARGO_MANIFEST_DIR"),
    "/../../contracts/fixtures/mission-status.openapi.json"
));

/// 2^53: the largest magnitude at which every integer is exact in an `f64`.
const MAX_EXACT: f64 = 9_007_199_254_740_992.0;

/// SHA-256 of a canonical form: 32 bytes, shown as 64 lowercase hex characters.
#[derive(Clone, Copy, PartialEq, Eq, Hash)]
pub struct Digest([u8; 32]);

impl Digest {
    /// A placeholder for "there is no expected digest": all zero. The facade and the supervisor use it, for a pin
    /// that cannot be parsed: a `Mismatch` needs an `expected`, and no document hashes to this value. Hosts test for
    /// it with [`Digest::is_unavailable`].
    pub(crate) const fn unavailable() -> Self {
        Digest([0; 32])
    }

    /// Whether this digest is the placeholder of an unreadable pin (the `expected` of an
    /// [`Actual::PinUnreadable`] mismatch), not the digest of a document. Never display or compare it as a digest.
    pub fn is_unavailable(&self) -> bool {
        *self == Self::unavailable()
    }

    pub fn as_bytes(&self) -> &[u8; 32] {
        &self.0
    }
}

impl fmt::Display for Digest {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        for byte in self.0 {
            write!(f, "{byte:02x}")?;
        }
        Ok(())
    }
}

impl fmt::Debug for Digest {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "Digest({self})")
    }
}

/// The document is neither JSON nor YAML.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ParseError {
    pub detail: String,
}

impl fmt::Display for ParseError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "unparseable contract document: {}", self.detail)
    }
}

impl std::error::Error for ParseError {}

/// The canonical byte form of a parsed document (`contracts/bundled-document.md`).
///
/// Non-finite numbers cannot occur: neither JSON nor YAML parsing into a [`Value`] yields them.
#[doc(hidden)]
pub fn canonical_json(value: &Value) -> Vec<u8> {
    let mut out = Vec::new();
    write_canonical(value, &mut out);
    out
}

fn write_canonical(value: &Value, out: &mut Vec<u8>) {
    match value {
        Value::Null => out.extend_from_slice(b"null"),
        Value::Bool(true) => out.extend_from_slice(b"true"),
        Value::Bool(false) => out.extend_from_slice(b"false"),
        Value::Number(n) => write_number(n.as_f64().unwrap_or(0.0), out),
        Value::String(s) => write_string(s, out),
        Value::Array(items) => {
            out.push(b'[');
            for (i, item) in items.iter().enumerate() {
                if i > 0 {
                    out.push(b',');
                }
                write_canonical(item, out);
            }
            out.push(b']');
        }
        Value::Object(map) => {
            let mut members: Vec<(&String, &Value)> = map.iter().collect();
            members.sort_by(|a, b| a.0.as_bytes().cmp(b.0.as_bytes()));
            out.push(b'{');
            for (i, (key, member)) in members.into_iter().enumerate() {
                if i > 0 {
                    out.push(b',');
                }
                write_string(key, out);
                out.push(b':');
                write_canonical(member, out);
            }
            out.push(b'}');
        }
    }
}

fn write_string(s: &str, out: &mut Vec<u8>) {
    // Writing into a `Vec` cannot fail, and a `str` always serialises.
    let _ = serde_json::to_writer(&mut *out, s);
}

/// JavaScript number semantics: through `f64`; `-0` is `0`; an integral value of magnitude up to 2^53 is a plain
/// integer; anything else uses the one shortest round-trip formatter.
fn write_number(x: f64, out: &mut Vec<u8>) {
    if x.is_finite() && x.fract() == 0.0 && x.abs() <= MAX_EXACT {
        // `-0.0 as i64` is 0.
        out.extend_from_slice((x as i64).to_string().as_bytes());
    } else {
        let text = serde_json::to_string(&x).unwrap_or_else(|_| "null".to_owned());
        out.extend_from_slice(text.as_bytes());
    }
}

/// `lowercase_hex(SHA-256(canonical(parse(bytes))))`. A JSON-led document (first byte `{` or `[` after a UTF-8
/// byte-order mark and ASCII whitespace) is parsed as JSON only, with the mark stripped; any other document must pass
/// the token scan and the events pass and is then parsed as YAML (Studio #31, FR-007). The pre-pass refuses a YAML-led
/// document with one of five details: `"%TAG directive"`, `"nesting deeper than 128"`,
/// `"alias expansion over 6291456 events"`, `"alias expansion over 4194304 bytes"` and
/// `"alias expansion through a reused anchor name"`.
pub fn digest_of(bytes: &[u8]) -> Result<Digest, ParseError> {
    let value = parse_document(bytes)?;
    Ok(Digest(Sha256::digest(canonical_json(&value)).into()))
}

const UTF8_BOM: &[u8] = b"\xEF\xBB\xBF";

/// The deepest real collection nesting a YAML-led document may reach, counted on libyaml's events: the limit
/// `serde_json` has for JSON. The events pass refuses at the 129th open collection, and the token scan stops there.
const MAX_NESTING: usize = 128;

/// The most replayed node events alias expansion may add to the first document: as many node events as the densest
/// alias-free document within [`DOCUMENT_CAP`] holds (lines of 128 compact `?`, 3 events per 2 bytes).
const ALIAS_EXPANSION_CAP: usize = DOCUMENT_CAP / 2 * 3;

/// The most replayed scalar bytes alias expansion may add to the first document: as many as a document within
/// [`DOCUMENT_CAP`] holds of its own.
const ALIAS_EXPANSION_BYTE_CAP: usize = DOCUMENT_CAP;

/// The refusal of any `%TAG` directive. libyaml copies a directive's prefix into every node that uses its handle, so
/// one directive with a long prefix can make the parse allocate gigabytes; the directive, not its count, is the hazard.
const TAG_DIRECTIVE: &str = "%TAG directive";

/// The refusal of an anchor that takes over a slot an alias already resolved to (`yaml_serde` binds an alias to its
/// node only when it replays it, through the final id-to-node map).
const REUSED_ANCHOR: &str = "alias expansion through a reused anchor name";

/// Parses a served or pinned document, bounded (Studio #31, FR-007; research.md R6). The first check that refuses
/// decides:
/// 1. a JSON-led document goes to `serde_json` only and skips everything below;
/// 2. the **token scan** ([`libyaml_events::tag_directive_ahead`]) refuses at the first `%TAG` directive token of the
///    first two documents. It runs before libyaml's parser sees any directive, because that parser compares every
///    `%TAG` handle with every earlier one before DOCUMENT-START (`yaml_parser_append_tag_directive`), which is
///    quadratic. It stops at the 129th open collection, because libyaml's simple-key walk grows with flow depth;
/// 3. the **events pass** ([`events_pass`]) counts libyaml's events and refuses real collection depth over
///    [`MAX_NESTING`], alias expansion over [`ALIAS_EXPANSION_CAP`] events or [`ALIAS_EXPANSION_BYTE_CAP`] replayed
///    scalar bytes, and an alias rebound through a reused anchor name; its DOCUMENT-START check of `%TAG` is a
///    backstop the token scan leaves unreachable. Within it the first refusing event in stream order decides;
/// 4. `yaml_serde`, unchanged.
///
/// So a directive the scan reaches decides first, then stream order within the events pass. Both passes build no
/// tree, and every refusal comes before `yaml_serde` builds a node.
fn parse_document(bytes: &[u8]) -> Result<Value, ParseError> {
    let unmarked = bytes.strip_prefix(UTF8_BOM).unwrap_or(bytes);
    let lead = unmarked.iter().find(|b| !b.is_ascii_whitespace());
    if matches!(lead, Some(b'{' | b'[')) {
        return serde_json::from_slice(unmarked).map_err(|json_error| ParseError {
            detail: format!("not JSON ({json_error})"),
        });
    }
    if libyaml_events::tag_directive_ahead(bytes, MAX_NESTING) {
        return Err(ParseError {
            detail: TAG_DIRECTIVE.to_owned(),
        });
    }
    if let Some(detail) = events_pass(bytes) {
        return Err(ParseError { detail });
    }
    yaml_serde::from_slice(bytes).map_err(|yaml_error| ParseError {
        detail: format!("not YAML ({yaml_error})"),
    })
}

/// The replayed size of an anchored node, once it is closed: node events and scalar bytes.
#[derive(Clone, Copy)]
struct Size {
    events: usize,
    bytes: usize,
}

/// What an anchor id names, as `yaml_serde`'s loader assigns ids: an `Open` collection (`size` `None`) or a closed
/// node, and whether an alias has resolved to it.
struct Slot {
    size: Option<Size>,
    used: bool,
}

/// An open collection of the first document: its anchor id, and the counts at its start.
struct OpenCollection {
    anchor: Option<usize>,
    own: Size,
    total: Size,
}

/// The alias budget of the first document.
#[derive(Default)]
struct Budget {
    /// Anchor name to id; `id = names.len()` before the insert, as in `yaml_serde`'s loader.
    names: HashMap<Vec<u8>, usize>,
    slots: Vec<Slot>,
    /// The document's own node events and scalar bytes.
    own_events: usize,
    own_bytes: usize,
    /// The replayed node events and scalar bytes.
    total_events: usize,
    total_bytes: usize,
    open: Vec<OpenCollection>,
}

/// What the budget decides at one event.
enum Step {
    Next,
    Refuse(String),
    /// An unknown alias: `yaml_serde`'s loader ends the document there, so the pass admits.
    Admit,
}

impl Budget {
    fn own(&self) -> Size {
        Size {
            events: self.own_events,
            bytes: self.own_bytes,
        }
    }

    fn total(&self) -> Size {
        Size {
            events: self.total_events,
            bytes: self.total_bytes,
        }
    }

    /// Takes an id for `name` as `yaml_serde`'s loader does and opens its slot; refuses when the id's slot is used.
    fn anchor(&mut self, name: Vec<u8>) -> Result<usize, String> {
        let id = self.names.len();
        if self.slots.get(id).is_some_and(|slot| slot.used) {
            return Err(REUSED_ANCHOR.to_owned());
        }
        self.names.insert(name, id);
        let slot = Slot {
            size: None,
            used: false,
        };
        if id == self.slots.len() {
            self.slots.push(slot);
        } else {
            self.slots[id] = slot;
        }
        Ok(id)
    }

    fn scalar(&mut self, anchor: Option<Vec<u8>>, length: usize) -> Step {
        let id = match anchor.map(|name| self.anchor(name)).transpose() {
            Ok(id) => id,
            Err(detail) => return Step::Refuse(detail),
        };
        self.own_events += 1;
        self.own_bytes += length;
        if let Some(id) = id {
            self.slots[id].size = Some(Size {
                events: 1,
                bytes: length,
            });
        }
        Step::Next
    }

    fn start(&mut self, anchor: Option<Vec<u8>>) -> Step {
        let id = match anchor.map(|name| self.anchor(name)).transpose() {
            Ok(id) => id,
            Err(detail) => return Step::Refuse(detail),
        };
        self.open.push(OpenCollection {
            anchor: id,
            own: self.own(),
            total: self.total(),
        });
        self.own_events += 1;
        Step::Next
    }

    fn end(&mut self) -> Step {
        self.own_events += 1;
        if let Some(OpenCollection {
            anchor: Some(id),
            own,
            total,
        }) = self.open.pop()
        {
            self.slots[id].size = Some(Size {
                events: self.own_events - own.events + self.total_events - total.events,
                bytes: self.own_bytes - own.bytes + self.total_bytes - total.bytes,
            });
        }
        Step::Next
    }

    fn alias(&mut self, name: &[u8]) -> Step {
        self.own_events += 1;
        let Some(&id) = self.names.get(name) else {
            return Step::Admit;
        };
        let slot = &mut self.slots[id];
        slot.used = true;
        let Some(size) = slot.size else {
            // An alias to an open node: a self-reference, or after a reused name an id a later anchor may take over.
            return Step::Refuse(format!("alias expansion over {ALIAS_EXPANSION_CAP} events"));
        };
        self.total_events += size.events;
        self.total_bytes += size.bytes;
        if self.total_events > ALIAS_EXPANSION_CAP {
            Step::Refuse(format!("alias expansion over {ALIAS_EXPANSION_CAP} events"))
        } else if self.total_bytes > ALIAS_EXPANSION_BYTE_CAP {
            Step::Refuse(format!(
                "alias expansion over {ALIAS_EXPANSION_BYTE_CAP} bytes"
            ))
        } else {
            Step::Next
        }
    }
}

/// The events pass (R2-01, R2-02, U18 (b); research.md R6): one events-only libyaml parse of the bytes `yaml_serde`
/// gets, building no tree. `Some(detail)` refuses the document, `None` hands it to `yaml_serde`.
///
/// Over the first two documents (all `yaml_serde` loads) it counts real collection depth, +1 at each sequence or
/// mapping start and -1 at each end, and refuses at the start that makes it [`MAX_NESTING`] + 1; and it refuses a
/// DOCUMENT-START that carries a `%TAG` directive (the backstop of the token scan). On the first document only, the
/// one `yaml_serde` replays, it keeps the alias budget: each anchor closes with its replayed size in node events and
/// scalar bytes (a scalar 1 and its parsed length; a collection its own events and bytes plus what aliases inside it
/// added), each alias adds its target's size to a running total, and the pass refuses when the total's events pass
/// [`ALIAS_EXPANSION_CAP`] or its bytes pass [`ALIAS_EXPANSION_BYTE_CAP`], at an alias to a still open node, and at an
/// anchor that takes over a slot an alias already resolved to. It admits at the second DOCUMENT-END, at STREAM-END, at
/// an unknown alias in the first document and at a libyaml error, where `yaml_serde` stops as well.
fn events_pass(bytes: &[u8]) -> Option<String> {
    use libyaml_events::Event;
    let mut events = libyaml_events::Events::new(bytes)?;
    let mut documents = 0usize;
    let mut depth = 0usize;
    let mut budget = Budget::default();
    loop {
        let event = events.next()?;
        let counting = documents == 1;
        let step = match event {
            Event::StreamStart => Step::Next,
            Event::StreamEnd => return None,
            Event::DocumentStart { tag_directives } => {
                if tag_directives {
                    return Some(TAG_DIRECTIVE.to_owned());
                }
                documents += 1;
                Step::Next
            }
            Event::DocumentEnd => {
                if documents >= 2 {
                    return None;
                }
                Step::Next
            }
            Event::SequenceStart { anchor } | Event::MappingStart { anchor } => {
                depth += 1;
                if depth > MAX_NESTING {
                    return Some(format!("nesting deeper than {MAX_NESTING}"));
                }
                if counting {
                    budget.start(anchor)
                } else {
                    Step::Next
                }
            }
            Event::SequenceEnd | Event::MappingEnd => {
                depth = depth.saturating_sub(1);
                if counting {
                    budget.end()
                } else {
                    Step::Next
                }
            }
            Event::Scalar { anchor, length } if counting => budget.scalar(anchor, length),
            Event::Alias { name } if counting => budget.alias(&name),
            Event::Scalar { .. } | Event::Alias { .. } => Step::Next,
        };
        match step {
            Step::Next => {}
            Step::Refuse(detail) => return Some(detail),
            Step::Admit => return None,
        }
    }
}

/// An `unsafe` wrapper over libyaml-rs's C-style API (libyaml transpiled to Rust by c2rust: no foreign code and no
/// linking, so this is not FFI). Every libyaml-rs call and every `unsafe` block of the pre-pass is in this module; the
/// rest of `contract.rs` gets only safe values. Each parser is set up as `yaml_serde` 0.10.7 sets up its own
/// (`src/libyaml/parser.rs`): on the heap, so it never moves after `yaml_parser_initialize`, UTF-8 encoding, the input
/// string borrowed for the parser's whole life, `yaml_parser_delete` in `Drop`. Every token and every event is deleted
/// before the next one is read and on every early return, by the `Drop` of the slot that holds it.
mod libyaml_events {
    #![deny(clippy::undocumented_unsafe_blocks)]
    #![deny(unsafe_op_in_unsafe_fn)]

    use std::ffi::{c_char, CStr};
    use std::marker::PhantomData;
    use std::mem::MaybeUninit;

    use libyaml_rs as sys;

    /// A libyaml parser on the heap over `input`, which it borrows for its whole life.
    struct Parser<'input> {
        sys: Box<MaybeUninit<sys::yaml_parser_t>>,
        input: PhantomData<&'input [u8]>,
    }

    impl<'input> Parser<'input> {
        /// `None` when libyaml cannot set up a parser; the caller then hands the document on unchanged.
        fn new(input: &'input [u8]) -> Option<Self> {
            let mut sys = Box::new(MaybeUninit::<sys::yaml_parser_t>::uninit());
            let parser = sys.as_mut_ptr();
            // SAFETY: `parser` points to writable heap memory the size of a `yaml_parser_t`, which
            // `yaml_parser_initialize` zeroes and then fills.
            if unsafe { sys::yaml_parser_initialize(parser) }.fail {
                return None;
            }
            // SAFETY: the parser was initialised above and has no encoding or input yet. `input` outlives the parser
            // (the `'input` borrow), and `as_ptr` is never null, also for an empty slice, which libyaml reads as 0
            // bytes without dereferencing.
            unsafe {
                sys::yaml_parser_set_encoding(parser, sys::YAML_UTF8_ENCODING);
                sys::yaml_parser_set_input_string(parser, input.as_ptr(), input.len() as u64);
            }
            Some(Parser {
                sys,
                input: PhantomData,
            })
        }

        fn as_ptr(&mut self) -> *mut sys::yaml_parser_t {
            self.sys.as_mut_ptr()
        }
    }

    impl Drop for Parser<'_> {
        fn drop(&mut self) {
            // SAFETY: the parser was initialised in `new` (a `Parser` exists only then) and is deleted only here, once.
            unsafe { sys::yaml_parser_delete(self.as_ptr()) }
        }
    }

    /// One token, deleted when the slot drops.
    struct TokenSlot(MaybeUninit<sys::yaml_token_t>);

    impl TokenSlot {
        fn new() -> Self {
            TokenSlot(MaybeUninit::zeroed())
        }
    }

    impl Drop for TokenSlot {
        fn drop(&mut self) {
            // SAFETY: the slot is zeroed (a `YAML_NO_TOKEN`, which owns nothing) or filled by `yaml_parser_scan`, which
            // zeroes it first; `yaml_token_delete` frees what the token owns and zeroes it again.
            unsafe { sys::yaml_token_delete(self.0.as_mut_ptr()) }
        }
    }

    /// One event, deleted when the slot drops.
    struct EventSlot(MaybeUninit<sys::yaml_event_t>);

    impl EventSlot {
        fn new() -> Self {
            EventSlot(MaybeUninit::zeroed())
        }
    }

    impl Drop for EventSlot {
        fn drop(&mut self) {
            // SAFETY: the slot is zeroed (a `YAML_NO_EVENT`, which owns nothing) or filled by `yaml_parser_parse`, which
            // zeroes it first; `yaml_event_delete` frees what the event owns and zeroes it again.
            unsafe { sys::yaml_event_delete(self.0.as_mut_ptr()) }
        }
    }

    /// The token scan (U19 (a)): libyaml's scanner alone, tokens only, over `bytes`. `true` refuses the document at
    /// the first TAG-DIRECTIVE token. It stops, refusing nothing, at STREAM-END, at a DOCUMENT-START token after any
    /// token other than STREAM-START and VERSION-DIRECTIVE (the second document's `---`), at the collection-start
    /// token that makes the token depth `max_depth` + 1, and at a scanner error, which the events pass then meets at
    /// the same place. It reads nothing of a token but its type. No byte-order mark is skipped.
    pub(super) fn tag_directive_ahead(bytes: &[u8], max_depth: usize) -> bool {
        let Some(mut parser) = Parser::new(bytes) else {
            return false;
        };
        let mut opened = false;
        let mut depth = 0usize;
        loop {
            let mut token = TokenSlot::new();
            // SAFETY: the parser is initialised and has only ever been driven by `yaml_parser_scan`; the slot is
            // writable memory for one token, deleted when it drops (also on every return below).
            if unsafe { sys::yaml_parser_scan(parser.as_ptr(), token.0.as_mut_ptr()) }.fail {
                return false;
            }
            // SAFETY: the slot was zeroed and then written by `yaml_parser_scan`; a zeroed token is a valid
            // `YAML_NO_TOKEN`.
            let kind = unsafe { token.0.assume_init_ref() }.type_;
            match kind {
                sys::YAML_TAG_DIRECTIVE_TOKEN => return true,
                sys::YAML_STREAM_END_TOKEN | sys::YAML_NO_TOKEN => return false,
                sys::YAML_STREAM_START_TOKEN | sys::YAML_VERSION_DIRECTIVE_TOKEN => {}
                sys::YAML_DOCUMENT_START_TOKEN => {
                    if opened {
                        return false;
                    }
                    opened = true;
                }
                sys::YAML_BLOCK_SEQUENCE_START_TOKEN
                | sys::YAML_BLOCK_MAPPING_START_TOKEN
                | sys::YAML_FLOW_SEQUENCE_START_TOKEN
                | sys::YAML_FLOW_MAPPING_START_TOKEN => {
                    opened = true;
                    depth += 1;
                    if depth > max_depth {
                        return false;
                    }
                }
                sys::YAML_BLOCK_END_TOKEN
                | sys::YAML_FLOW_SEQUENCE_END_TOKEN
                | sys::YAML_FLOW_MAPPING_END_TOKEN => {
                    opened = true;
                    depth = depth.saturating_sub(1);
                }
                _ => opened = true,
            }
        }
    }

    /// One libyaml event, as safe values: anchor and alias names copied out, a scalar's parsed length, and whether a
    /// DOCUMENT-START carries a `%TAG` directive.
    pub(super) enum Event {
        StreamStart,
        StreamEnd,
        DocumentStart {
            tag_directives: bool,
        },
        DocumentEnd,
        Alias {
            name: Vec<u8>,
        },
        Scalar {
            anchor: Option<Vec<u8>>,
            length: usize,
        },
        SequenceStart {
            anchor: Option<Vec<u8>>,
        },
        SequenceEnd,
        MappingStart {
            anchor: Option<Vec<u8>>,
        },
        MappingEnd,
    }

    /// libyaml's events over the input, one at a time.
    pub(super) struct Events<'input> {
        parser: Parser<'input>,
    }

    impl<'input> Events<'input> {
        pub(super) fn new(input: &'input [u8]) -> Option<Self> {
            Parser::new(input).map(|parser| Events { parser })
        }

        /// The next event; `None` at a libyaml error, or when libyaml produces no more events.
        pub(super) fn next(&mut self) -> Option<Event> {
            let mut slot = EventSlot::new();
            // SAFETY: the parser is initialised and has only ever been driven by `yaml_parser_parse`; the slot is
            // writable memory for one event, deleted when it drops (also on every return below).
            if unsafe { sys::yaml_parser_parse(self.parser.as_ptr(), slot.0.as_mut_ptr()) }.fail {
                return None;
            }
            // SAFETY: the slot was zeroed and then written by `yaml_parser_parse`; a zeroed event is a valid
            // `YAML_NO_EVENT`.
            let event = unsafe { slot.0.assume_init_ref() };
            let converted = match event.type_ {
                sys::YAML_STREAM_START_EVENT => Event::StreamStart,
                sys::YAML_STREAM_END_EVENT => Event::StreamEnd,
                sys::YAML_DOCUMENT_START_EVENT => {
                    // SAFETY: a DOCUMENT-START event's data is its `document_start` member. The two pointers are only
                    // compared, never dereferenced.
                    let directives = unsafe { event.data.document_start.tag_directives };
                    Event::DocumentStart {
                        tag_directives: directives.start != directives.end,
                    }
                }
                sys::YAML_DOCUMENT_END_EVENT => Event::DocumentEnd,
                sys::YAML_ALIAS_EVENT => {
                    // SAFETY: an ALIAS event's data is its `alias` member, whose anchor libyaml sets to a
                    // NUL-terminated string the event owns until it is deleted.
                    let name = unsafe { copied(event.data.alias.anchor) };
                    Event::Alias {
                        name: name.unwrap_or_default(),
                    }
                }
                sys::YAML_SCALAR_EVENT => {
                    // SAFETY: a SCALAR event's data is its `scalar` member, whose anchor is null or a NUL-terminated
                    // string the event owns until it is deleted.
                    let (anchor, length) = unsafe {
                        let scalar = event.data.scalar;
                        (copied(scalar.anchor), scalar.length)
                    };
                    Event::Scalar {
                        anchor,
                        length: usize::try_from(length).unwrap_or(usize::MAX),
                    }
                }
                sys::YAML_SEQUENCE_START_EVENT => Event::SequenceStart {
                    // SAFETY: a SEQUENCE-START event's data is its `sequence_start` member, whose anchor is null or a
                    // NUL-terminated string the event owns until it is deleted.
                    anchor: unsafe { copied(event.data.sequence_start.anchor) },
                },
                sys::YAML_SEQUENCE_END_EVENT => Event::SequenceEnd,
                sys::YAML_MAPPING_START_EVENT => Event::MappingStart {
                    // SAFETY: a MAPPING-START event's data is its `mapping_start` member, whose anchor is null or a
                    // NUL-terminated string the event owns until it is deleted.
                    anchor: unsafe { copied(event.data.mapping_start.anchor) },
                },
                sys::YAML_MAPPING_END_EVENT => Event::MappingEnd,
                // No event: libyaml has nothing more to give (after STREAM-END or an error).
                _ => return None,
            };
            Some(converted)
        }
    }

    /// A copy of the NUL-terminated string at `name`, or `None` for a null pointer.
    ///
    /// # Safety
    ///
    /// `name` is null or points to a NUL-terminated string that stays valid for the call.
    unsafe fn copied(name: *const u8) -> Option<Vec<u8>> {
        if name.is_null() {
            return None;
        }
        // SAFETY: `name` is not null and, by this function's contract, points to a NUL-terminated string.
        let text = unsafe { CStr::from_ptr(name.cast::<c_char>()) };
        Some(text.to_bytes().to_vec())
    }
}

type PinDigest = Result<Digest, ParseError>;

fn embedded_digest() -> &'static PinDigest {
    static CELL: OnceLock<PinDigest> = OnceLock::new();
    CELL.get_or_init(|| digest_of(BUNDLE))
}

/// The contract the host expects. Its digest is computed on first use and then kept.
#[derive(Clone)]
pub struct ContractPin {
    document: Cow<'static, [u8]>,
    embedded: bool,
    digest: OnceLock<PinDigest>,
}

impl fmt::Debug for ContractPin {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("ContractPin")
            .field("document_bytes", &self.document.len())
            .field("embedded", &self.embedded)
            .finish()
    }
}

impl ContractPin {
    /// The generated bundle, embedded in the binary.
    pub fn embedded() -> Self {
        Self {
            document: Cow::Borrowed(BUNDLE),
            embedded: true,
            digest: OnceLock::new(),
        }
    }

    /// A pin over any document (tests).
    pub fn from_document(document: Vec<u8>) -> Self {
        Self {
            document: Cow::Owned(document),
            embedded: false,
            digest: OnceLock::new(),
        }
    }

    /// The digest of the pinned document. An embedded bundle that cannot be parsed is a programming error that
    /// the tests catch; callers still get an error, not a panic.
    pub fn digest(&self) -> Result<Digest, ParseError> {
        if self.embedded {
            return embedded_digest().clone();
        }
        self.digest
            .get_or_init(|| digest_of(&self.document))
            .clone()
    }
}

/// What the served document was compared against, and what it was.
#[derive(Debug, Clone, PartialEq, Eq)]
#[non_exhaustive]
pub enum Actual {
    Digest(Digest),
    Status {
        status: u16,
    },
    Unparseable {
        detail: String,
    },
    Transport(TransportFailure),
    /// The pinned contract itself cannot be parsed, so nothing was compared: a broken installation, not an
    /// incompatible service. Its `Mismatch.expected` is the placeholder for which [`Digest::is_unavailable`] is true.
    PinUnreadable {
        detail: String,
    },
}

/// The served contract is not the pinned one (or could not be read). Fail closed (FR-011).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Mismatch {
    pub expected: Digest,
    pub actual: Actual,
}

/// The result of one contract check.
#[derive(Debug, Clone, PartialEq, Eq)]
#[non_exhaustive]
pub enum CheckOutcome {
    Match {
        digest: Digest,
    },
    Mismatch(Mismatch),
    /// The pinned document itself cannot be parsed, so there is no `expected` digest. Not a `Match`.
    PinUnparseable {
        detail: String,
    },
}

impl ContractClient {
    /// Fetches the contract document and compares its digest with the pin's. Reports exactly what happened; the
    /// supervisor decides what a 503 or a refused connection means while starting.
    ///
    /// One deadline, `read_timeout` from entry, bounds the fetch and the parse together (Studio #31, FR-007): a parse
    /// that outlives it is reported as `Actual::Transport(TransportFailure::Timeout)`, like a fetch that does. The
    /// parse runs on the blocking pool and cannot be cancelled, so it finishes in the background; its work is bounded
    /// by [`DOCUMENT_CAP`] and the pre-pass (the token scan and the events pass).
    pub async fn check_contract(&self, pin: &ContractPin) -> CheckOutcome {
        let deadline = tokio::time::Instant::now() + self.timings.read_timeout;
        let expected = match pin.digest() {
            Ok(digest) => digest,
            Err(e) => return CheckOutcome::PinUnparseable { detail: e.detail },
        };
        let mismatch = |actual| CheckOutcome::Mismatch(Mismatch { expected, actual });
        let fetched = tokio::time::timeout_at(deadline, self.fetch_document()).await;
        let (status, body) = match fetched {
            Ok(Ok(answer)) => answer,
            Ok(Err(failure)) => return mismatch(Actual::Transport(failure)),
            Err(_) => return mismatch(Actual::Transport(TransportFailure::Timeout)),
        };
        if status != 200 {
            return mismatch(Actual::Status { status });
        }
        let parse = tokio::task::spawn_blocking(move || digest_of(&body));
        let Ok(parsed) = tokio::time::timeout_at(deadline, parse).await else {
            return mismatch(Actual::Transport(TransportFailure::Timeout));
        };
        match parsed {
            Ok(Ok(actual)) if actual == expected => CheckOutcome::Match { digest: actual },
            Ok(Ok(actual)) => mismatch(Actual::Digest(actual)),
            Ok(Err(e)) => mismatch(Actual::Unparseable { detail: e.detail }),
            Err(e) => mismatch(Actual::Unparseable {
                detail: format!("digest task failed: {e}"),
            }),
        }
    }

    async fn fetch_document(&self) -> Result<(u16, Vec<u8>), TransportFailure> {
        let mut request = Request::builder()
            .method("GET")
            .uri(CONTRACT_PATH)
            .body(Empty::<Bytes>::new())
            .map_err(|e| TransportFailure::Io(e.to_string()))?;
        let host = HeaderValue::from_str(&self.endpoint.host_header())
            .map_err(|e| TransportFailure::Io(e.to_string()))?;
        request.headers_mut().insert(HOST, host);
        request
            .headers_mut()
            .insert(ACCEPT, HeaderValue::from_static(CHECK_ACCEPT));
        let mut connection = connect(&self.endpoint).await?;
        let response = connection
            .sender
            .send_request(request)
            .await
            .map_err(hyper_failure)?;
        let status = response.status().as_u16();
        if status != 200 {
            return Ok((status, Vec::new()));
        }
        let mut body = response.into_body();
        let mut bytes: Vec<u8> = Vec::new();
        while let Some(frame) = body.frame().await {
            let frame = frame.map_err(hyper_failure)?;
            if let Some(data) = frame.data_ref() {
                if bytes.len() + data.len() > DOCUMENT_CAP {
                    return Err(TransportFailure::BodyTooLarge {
                        limit: DOCUMENT_CAP,
                    });
                }
                bytes.extend_from_slice(data);
            }
        }
        Ok((status, bytes))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn canon(v: Value) -> String {
        String::from_utf8(canonical_json(&v)).expect("canonical form is UTF-8")
    }

    fn canon_text(json_text: &str) -> String {
        canon(serde_json::from_str(json_text).expect("test input is JSON"))
    }

    #[test]
    fn three_key_object_by_hand() {
        // Keys sorted by bytes ("B" < "a" < "b"), no whitespace, arrays keep order.
        let v = json!({"b": [3, 1, 2], "a": "x\"y", "B": null});
        assert_eq!(canon(v), r#"{"B":null,"a":"x\"y","b":[3,1,2]}"#);
    }

    #[test]
    fn key_order_does_not_matter() {
        assert_eq!(
            canon_text(r#"{"a":1,"b":{"c":true,"d":false},"e":[]}"#),
            canon_text(r#"{"e":[],"b":{"d":false,"c":true},"a":1}"#)
        );
    }

    #[test]
    fn number_rules() {
        assert_eq!(canon_text("1.0"), canon_text("1"));
        assert_eq!(canon_text("1.0"), "1");
        assert_eq!(canon_text("-0"), "0");
        assert_eq!(canon_text("-0.0"), "0");
        assert_eq!(canon_text("0"), "0");
        assert_eq!(
            canon_text("9007199254740993"),
            canon_text("9007199254740992")
        );
        assert_eq!(canon_text("9007199254740992"), "9007199254740992");
        assert_eq!(canon_text("0.1"), "0.1");
        assert_eq!(canon_text("1e3"), "1000");
        assert_eq!(canon_text("-5"), "-5");
        assert_ne!(canon_text("0.1"), canon_text("0.2"));
    }

    #[test]
    fn big_and_small_numbers_use_the_one_formatter() {
        let expected = serde_json::to_string(&1e300_f64).unwrap();
        assert_eq!(canon_text("1e300"), expected);
        // Above 2^53 the shortest round-trip text of the f64 is used as is, fraction marker included.
        let above = serde_json::to_string(&9_007_199_254_740_994_f64).unwrap();
        assert_eq!(canon_text("9007199254740994"), above);
    }

    #[test]
    fn nested_arrays_keep_their_order() {
        assert_eq!(canon_text("[[2,1],[[3],[]],1]"), "[[2,1],[[3],[]],1]");
    }

    #[test]
    fn digest_displays_as_64_lowercase_hex() {
        let d = digest_of(b"{}").unwrap();
        let text = d.to_string();
        assert_eq!(text.len(), 64);
        assert!(text
            .bytes()
            .all(|b| b.is_ascii_digit() || (b'a'..=b'f').contains(&b)));
        // The canonical form of an empty object is the two bytes `{}`.
        assert_eq!(d.as_bytes().as_slice(), Sha256::digest(b"{}").as_slice());
    }

    #[test]
    fn digest_is_standard_sha256() {
        // A known answer (`printf '{}' | sha256sum`), so a change of the sha2 crate cannot change every digest unseen.
        assert_eq!(
            digest_of(b"{}").unwrap().to_string(),
            "44136fa355b3678a1146ad16f7e8649e94fb4fc21fe77e8310c060f61caaff8a"
        );
    }

    // ---- digest_of (T033) ----

    fn bundle_value() -> Value {
        serde_json::from_slice(BUNDLE).expect("the bundle is JSON")
    }

    #[test]
    fn json_and_yaml_give_the_same_digest() {
        let json_flow = br#"{"openapi": "3.0.3", "info": {"title": "T", "version": "1"}, "paths": {"/a": {"get": {"responses": {"200": {"description": "ok"}}}}}, "n": [1, 2.5, true, null]}"#;
        let yaml_block = b"n:
  - 1
  - 2.5
  - true
  - null
paths:
  /a:
    get:
      responses:
        '200':
          description: ok
info:
  version: '1'
  title: T
openapi: 3.0.3
";
        assert!(serde_json::from_slice::<Value>(yaml_block).is_err());
        assert_eq!(digest_of(json_flow), digest_of(yaml_block));
        assert!(digest_of(json_flow).is_ok());
    }

    #[test]
    fn valid_json_that_yaml_refuses_still_digests() {
        // Valid JSON that YAML refuses (a surrogate-pair escape): a digest proves the JSON-only document parses.
        let doc = br#"{"a":"\ud83d\ude00"}"#;
        assert!(yaml_serde::from_slice::<Value>(doc).is_err());
        assert_eq!(
            digest_of(doc),
            digest_of("{\"a\":\"\u{1F600}\"}".as_bytes())
        );
        assert!(digest_of(doc).is_ok());
    }

    #[test]
    fn the_real_bundle_survives_a_yaml_round_trip() {
        let value = bundle_value();
        let yaml = yaml_serde::to_string(&value).expect("bundle serialises as YAML");
        assert!(serde_json::from_slice::<Value>(yaml.as_bytes()).is_err());
        let from_yaml = digest_of(yaml.as_bytes()).expect("YAML form parses");
        let from_json = digest_of(BUNDLE).expect("bundle parses");
        assert_eq!(from_yaml, from_json);
    }

    #[test]
    fn a_change_changes_the_digest() {
        let base = bundle_value();
        let original = digest_of(BUNDLE).unwrap();
        let digest = |v: &Value| digest_of(&serde_json::to_vec(v).unwrap()).unwrap();
        assert_eq!(digest(&base), original, "control: unchanged value agrees");

        let mut scalar = base.clone();
        scalar["info"]["version"] = json!("changed");
        let mut removed = base.clone();
        let keys = removed["info"].as_object_mut().unwrap();
        let key = keys.keys().next().cloned().unwrap();
        keys.remove(&key);
        let mut added = base.clone();
        added["paths"]["/api/v1/extra"] = json!({"get": {}});

        let all = [original, digest(&scalar), digest(&removed), digest(&added)];
        for (i, a) in all.iter().enumerate() {
            for b in &all[i + 1..] {
                assert_ne!(a, b);
            }
        }
        assert_eq!(all.len(), 4);
    }

    #[test]
    fn garbage_is_a_parse_error() {
        for garbage in [&b"{{not yaml"[..], b"\xff\xfe\x00garbage", b"a: [1, 2"] {
            assert!(digest_of(garbage).is_err(), "{garbage:?}");
        }
        assert!(
            digest_of(b"a: [1, 2]").is_ok(),
            "control: valid YAML parses"
        );
    }

    #[test]
    fn deeply_nested_input_is_an_error_not_a_crash() {
        let deep = "[".repeat(200_000);
        assert!(digest_of(deep.as_bytes()).is_err());
    }

    #[test]
    fn the_pin_follows_the_embedded_file() {
        let path = concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../../contracts/fixtures/mission-status.openapi.json"
        );
        let on_disk = std::fs::read(path).expect("read the bundle from disk");
        assert_eq!(
            ContractPin::embedded().digest().unwrap(),
            digest_of(&on_disk).unwrap()
        );
        // Control: editing a copy changes the digest.
        let mut edited = bundle_value();
        edited["info"]["version"] = json!("edited");
        let copy = ContractPin::from_document(serde_json::to_vec(&edited).unwrap());
        assert_ne!(
            copy.digest().unwrap(),
            ContractPin::embedded().digest().unwrap()
        );
        // An unparseable pin reports an error and does not panic.
        assert!(ContractPin::from_document(b"{{not yaml".to_vec())
            .digest()
            .is_err());
    }
}
