//! Contract pin and document check (IC-06, FR-011 to FR-013).
//!
//! The pinned digest is derived at run time from the embedded bundle, never typed in (FR-012). Both sides, the
//! pinned document and the served one, go through the same [`digest_of`]: parse, write the canonical form of
//! `contracts/bundled-document.md`, hash it with SHA-256.
//!
//! **Bounded parsing (Studio #31, FR-007).** A document whose first byte, after a UTF-8 byte-order mark and ASCII
//! whitespace, is `{` or `[` is parsed as JSON only (`serde_json` refuses nesting deeper than 128). Any other document
//! first goes through a linear nesting pre-pass (at most 128 levels) and only then through `yaml_serde`, whose time grows
//! faster than linearly with nesting. The check applies one deadline to the fetch and to the parse together.
//!
//! **Not authentication (R2-01).** Equal digests mean "the same contract". They do not mean "the binary we
//! launched": any local process can serve the same document. The digest is not a trust boundary.
//!
//! **Known limit (R-04).** A served YAML 1.1 document with quirks that `yaml_serde` reads differently from the
//! bundle (for example `0o17` or `.inf`) surfaces as a mismatch. That is accepted and fails closed.

use std::borrow::Cow;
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
/// the nesting pre-pass and is then parsed as YAML (Studio #31, FR-007).
pub fn digest_of(bytes: &[u8]) -> Result<Digest, ParseError> {
    let value = parse_document(bytes)?;
    Ok(Digest(Sha256::digest(canonical_json(&value)).into()))
}

const UTF8_BOM: &[u8] = b"\xEF\xBB\xBF";

/// The deepest nesting the pre-pass admits before `yaml_serde` runs: the limit `serde_json` has for JSON.
const MAX_NESTING: usize = 128;

fn parse_document(bytes: &[u8]) -> Result<Value, ParseError> {
    let unmarked = bytes.strip_prefix(UTF8_BOM).unwrap_or(bytes);
    let lead = unmarked.iter().find(|b| !b.is_ascii_whitespace());
    if matches!(lead, Some(b'{' | b'[')) {
        return serde_json::from_slice(unmarked).map_err(|json_error| ParseError {
            detail: format!("not JSON ({json_error})"),
        });
    }
    if nesting_exceeds(bytes, MAX_NESTING) {
        return Err(ParseError {
            detail: format!("nesting deeper than {MAX_NESTING}"),
        });
    }
    yaml_serde::from_slice(bytes).map_err(|yaml_error| ParseError {
        detail: format!("not YAML ({yaml_error})"),
    })
}

/// Whether a YAML document nests deeper than `limit`, by one linear pass (Studio #31, FR-007; research.md R6).
///
/// Outside quoted scalars, comments and block-scalar content, the depth at any point is the sum of the open flow
/// collections (`[`, `{`), the block indentation levels (a stack of indentation widths; a line at column 0 counts 0)
/// and the block indicators `- `, `? ` and `: ` seen so far on the current line outside flow collections. The sum is a
/// conservative counter: it may count a plain document deeper than it is (`a: b` counts one), never shallower on one
/// line.
///
/// Some refinements keep that promise on lines the rule above alone would count too low (review round 1, R1-01):
/// - A UTF-8 byte-order mark at the start of a line is skipped as one column, as YAML skips it, so the line counts as
///   indented. `---` after it is not a document marker (YAML reads it as the start of a plain scalar).
/// - A document marker (`---` or `...` at column 0, then a blank or the line end) ends everything open, as it does in
///   YAML (an open quoted scalar or flow collection is an error there, a block scalar ends), and what follows it on
///   the line starts a node, as at the start of a line.
/// - In a flow sequence an entry with a `:` or an explicit key `? ` is an implicit single-pair mapping (`[a: b]`), one
///   level more; the block indicators before the outermost flow collection still count on the lines it continues
///   on; and a block sequence at column 0 under a column-0 key (`a:` then `- x`) is one level inside it.
fn nesting_exceeds(bytes: &[u8], limit: usize) -> bool {
    NestingScan::new(limit).run(bytes)
}

/// Inside which kind of scalar the scan is, across lines.
#[derive(Clone, Copy, PartialEq, Eq)]
enum Scalar {
    None,
    Single,
    Double,
}

/// An open flow collection: a sequence or a mapping, and for a sequence whether its current entry is an implicit
/// single-pair mapping (`[a: b]`), one level more.
#[derive(Clone, Copy)]
struct FlowLevel {
    sequence: bool,
    pair: bool,
}

struct NestingScan {
    limit: usize,
    flow: usize,
    /// The open flow collections, innermost last; never longer than `limit` + 1.
    open: Vec<FlowLevel>,
    /// How many of them have an implicit pair open.
    pairs: usize,
    /// The block indicators on the line where the outermost open flow collection began: they still hold on the lines
    /// the collection continues on.
    flow_base: usize,
    /// Whether the last column-0 line that did not start a block sequence had a block `:` indicator, so that a block
    /// sequence at column 0 is its value.
    root_key: bool,
    /// 1 while the lines are in a column-0 block sequence under a column-0 key (`root_key`), else 0.
    root_sequence: usize,
    /// Whether the current line has had a block `:` indicator.
    colon: bool,
    indents: Vec<usize>,
    scalar: Scalar,
    /// Block-scalar content: lines indented more than `parent` belong to it; `content` is the indentation of its
    /// first non-blank line once seen.
    block: Option<(usize, Option<usize>)>,
}

/// Whether `line` starts with a document marker: `---` or `...`, then a blank or the line end.
fn is_document_marker(line: &[u8]) -> bool {
    (line.starts_with(b"---") || line.starts_with(b"...")) && is_blank_or_end(line.get(3))
}

/// Whether `b` ends a token: a space, a tab or the line end.
fn is_blank_or_end(b: Option<&u8>) -> bool {
    matches!(b, None | Some(b' ' | b'\t' | b'\r'))
}

impl NestingScan {
    fn new(limit: usize) -> Self {
        Self {
            limit,
            flow: 0,
            open: Vec::new(),
            pairs: 0,
            flow_base: 0,
            root_key: false,
            root_sequence: 0,
            colon: false,
            indents: Vec::new(),
            scalar: Scalar::None,
            block: None,
        }
    }

    fn too_deep(&self, compact: usize) -> bool {
        self.flow
            + self.pairs
            + self.root_sequence
            + self.indents.len()
            + compact.max(self.flow_base)
            > self.limit
    }

    /// Opens an implicit pair in the current entry of the innermost flow sequence; `true` when it adds a level.
    fn open_pair(&mut self) -> bool {
        match self.open.last_mut() {
            Some(level) if level.sequence && !level.pair => {
                level.pair = true;
                self.pairs += 1;
                true
            }
            _ => false,
        }
    }

    /// Ends the implicit pair of the innermost flow collection's current entry, if one is open.
    fn close_pair(&mut self) {
        if let Some(level) = self.open.last_mut() {
            if level.pair {
                level.pair = false;
                self.pairs -= 1;
            }
        }
    }

    fn run(mut self, bytes: &[u8]) -> bool {
        bytes.split(|b| *b == b'\n').any(|line| self.line(line))
    }

    /// Scans one line (without its newline); `true` as soon as the depth exceeds the limit.
    fn line(&mut self, line: &[u8]) -> bool {
        // A byte-order mark at column 0 is one column wide: `skip` bytes, `bom` columns.
        let (skip, bom) = if line.starts_with(UTF8_BOM) {
            (UTF8_BOM.len(), 1)
        } else {
            (0, 0)
        };
        // Byte positions on this line minus `shift` are columns.
        let shift = skip - bom;
        if skip == 0 && is_document_marker(line) {
            self.flow = 0;
            self.open.clear();
            self.pairs = 0;
            self.flow_base = 0;
            self.root_key = false;
            self.root_sequence = 0;
            self.indents.clear();
            self.scalar = Scalar::None;
            self.block = None;
            return self.tokens(line, 3, 0, 0);
        }
        let spaces = line[skip..].iter().take_while(|b| **b == b' ').count();
        // The first byte after the indentation, and its column.
        let first = skip + spaces;
        let indent = bom + spaces;
        let blank = line[first..].iter().all(|b| b.is_ascii_whitespace());
        if let Some((parent, content)) = self.block {
            if blank {
                return false;
            }
            let inside = match content {
                Some(content) => indent >= content,
                None => indent > parent,
            };
            if inside {
                self.block = Some((parent, Some(content.unwrap_or(indent))));
                return false;
            }
            self.block = None;
        }
        let mut at = first;
        if self.scalar == Scalar::None && self.flow == 0 {
            if blank || line[first] == b'#' {
                return false;
            }
            if indent == 0 {
                self.indents.clear();
                let sequence = line[first] == b'-' && is_blank_or_end(line.get(first + 1));
                self.root_sequence = usize::from(sequence && self.root_key);
                if !sequence {
                    self.colon = false;
                    let too_deep = self.tokens(line, at, indent, shift);
                    self.root_key = self.colon;
                    return too_deep;
                }
            } else {
                while self.indents.last().is_some_and(|top| *top > indent) {
                    self.indents.pop();
                }
                if self.indents.last() != Some(&indent) {
                    self.indents.push(indent);
                }
            }
            if self.too_deep(0) {
                return true;
            }
        } else if self.scalar != Scalar::None {
            at = skip;
        }
        self.tokens(line, at, indent, shift)
    }

    /// Scans `line` from byte `at` on, where a node may start (outside a quoted scalar), with the line's indentation
    /// column `indent`; byte positions minus `shift` are columns. `true` as soon as the depth exceeds the limit.
    fn tokens(&mut self, line: &[u8], mut at: usize, indent: usize, shift: usize) -> bool {
        // Where the current node starts, for the indentation a block scalar's content needs.
        let mut node_column = indent;
        let mut node_start = self.scalar == Scalar::None;
        let mut compact = 0usize;
        while at < line.len() {
            let b = line[at];
            match self.scalar {
                Scalar::Single => {
                    if b == b'\'' {
                        if line.get(at + 1) == Some(&b'\'') {
                            at += 1;
                        } else {
                            self.scalar = Scalar::None;
                        }
                    }
                    at += 1;
                    continue;
                }
                Scalar::Double => {
                    if b == b'\\' {
                        at += 1;
                    } else if b == b'"' {
                        self.scalar = Scalar::None;
                    }
                    at += 1;
                    continue;
                }
                Scalar::None => {}
            }
            let next = line.get(at + 1);
            match b {
                b' ' | b'\t' | b'\r' => {}
                b'#' if at == 0 || matches!(line[at - 1], b' ' | b'\t') => return false,
                b'\'' if node_start => {
                    self.scalar = Scalar::Single;
                    node_start = false;
                }
                b'"' if node_start => {
                    self.scalar = Scalar::Double;
                    node_start = false;
                }
                b'[' | b'{' if node_start || self.flow > 0 => {
                    if self.flow == 0 {
                        self.flow_base = compact;
                    }
                    self.flow += 1;
                    self.open.push(FlowLevel {
                        sequence: b == b'[',
                        pair: false,
                    });
                    node_start = true;
                    if self.too_deep(compact) {
                        return true;
                    }
                }
                b']' | b'}' if self.flow > 0 => {
                    self.close_pair();
                    self.open.pop();
                    self.flow -= 1;
                    if self.flow == 0 {
                        self.flow_base = 0;
                    }
                    node_start = false;
                }
                b',' if self.flow > 0 => {
                    self.close_pair();
                    node_start = true;
                }
                b'-' | b'?' if node_start && self.flow == 0 && is_blank_or_end(next) => {
                    compact += 1;
                    node_column = at + 2 - shift;
                    if self.too_deep(compact) {
                        return true;
                    }
                }
                // In a flow collection: an explicit key, or any `:` (also one a JSON-like key is followed by without a
                // space, or one inside a plain scalar, which over-counts), opens an implicit pair in a sequence entry.
                b'?' if node_start && is_blank_or_end(next) => {
                    if self.open_pair() && self.too_deep(compact) {
                        return true;
                    }
                }
                b':' if self.flow > 0 => {
                    if self.open_pair() && self.too_deep(compact) {
                        return true;
                    }
                    node_start = is_blank_or_end(next) || matches!(next, Some(b',' | b']' | b'}'));
                }
                b':' if is_blank_or_end(next) => {
                    self.colon = true;
                    node_start = true;
                    compact += 1;
                    if self.too_deep(compact) {
                        return true;
                    }
                }
                b'|' | b'>' if node_start && self.flow == 0 => {
                    // A block scalar: the rest of this line is its header, the lines below indented more than the
                    // node are its content.
                    self.block = Some((node_column, None));
                    return false;
                }
                b'&' | b'!' if node_start => {
                    // An anchor or a tag: a property of the node that follows, which still starts a node.
                    while at + 1 < line.len() && !matches!(line[at + 1], b' ' | b'\t') {
                        at += 1;
                    }
                }
                _ => {
                    if node_start && self.flow == 0 {
                        node_column = node_column.max(at - shift);
                    }
                    node_start = false;
                }
            }
            at += 1;
        }
        false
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
    /// by [`DOCUMENT_CAP`] and the nesting pre-pass.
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
