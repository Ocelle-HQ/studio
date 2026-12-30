# Research: studio-core follow-ups (Studio #31)

All paths are the post-rename ones (`crates/studio-core`, `crates/studio-stub`, `studio-fake-service`, `studio_core`),
per `specs/005-rust-crate-rename`. Facts were read on the pre-rename tree (`crates/kitty-core`) at the branch base.

## R1. Route classification (FR-001, binding constraint SPEC-3-01)

- **Decision**: a new `routes::classify(target: &str) -> RouteMatch` (re-exported at the crate root). It first applies
  the pass-through's own acceptance test, extracted from `ContractClient::forward` into one `pub(crate) fn
  pass_through_accepts(target: &str) -> bool`: the `/api/v1/` prefix, `is_safe_target`, and a successful parse as an
  `http::Uri` (the same parse `Request::builder().uri()` does in `forward`). Any refusal, for any reason, is
  `RouteMatch::NoMatch` (operator spec gate, SPEC-3-01). `forward` calls the same function, so the two can never
  disagree; its observable behaviour is unchanged (same refusals, same `InvalidParameter("path_and_query")`).
  Only then is the query string cut off and the path matched segment by segment against the embedded table: a literal
  segment matches its exact text, a `{name}` segment any one non-empty segment, compared as sent.
- **Rationale**: one table (`table()` in `routes.rs`) serves `ReadRequest::target`, the stream target and the
  classifier, so SC-007 holds by construction. Running the pass-through test first is the only way to make
  "refused ⇒ no match" true for refusals the spec does not enumerate (http::Uri parse failures, the 65534-byte limit).
- **Table access for tests**: `table()` stays private and `read_operations()` yields only read entries, so
  `routes` gains a `#[doc(hidden)] pub fn all_operations() -> impl Iterator<Item = &'static RouteEntry>` over every
  entry. `routes_classify.rs` uses it for the overlap check (no two templates match one path) and to classify a
  built target of every entry, so the red tests stay in `tests/` with no `tdd-exempt.md`.
- **Tests (`routes_classify.rs`)**: every read entry's built target, with and without query pairs; the edge-case
  shapes of the spec; targets that reach the `http::Uri` parse branch (SPEC-3-01): `/api/v1/project?x=a b`,
  `/api/v1/missions/a b` and `/api/v1/project?x="` pass `is_safe_target` but fail the `Uri` parse, so they classify as
  `NoMatch`, and `forward` of each against a closed loopback port returns `InvalidParameter("path_and_query")`
  (refused before any connect); `/api/v1/project?x={` parses and classifies as the project read. The stream target
  is not reachable from `tests/` (`stream_target` in `sse.rs` is private), so the test opens a stream with
  `ContractClient::open` against a test server that records the request target, then classifies the recorded target
  and expects `RouteMatch::Stream`.
- **Alternatives**: a regex per route (a second representation of the table, rejected); enumerating the http::Uri
  refusals in the classifier (drifts with the `http` version, rejected).

## R2. Terminal status after a supervisor panic (FR-005, SPEC-2-04)

- **Decision**: `spawn_supervisor` runs the state machine as an inner task and a small watcher task that awaits its
  `JoinHandle`. On `Err(e) if e.is_panic()` the watcher publishes one terminal status through the same sink:
  `state: Stopped`, `degraded: DegradedReason::SupervisorPanicked` (new variant; `DegradedReason` is already
  `#[non_exhaustive]`), the last published `generation`, `attempt: 0`, `left_initial_start: true`. The last
  published status is kept by a thin sink wrapper (`LastStatus`) shared with the watcher. `LastStatus` starts at the
  machine's initial generation 1 (`spawn_supervisor` sets `generation: 1`), so a panic before the first publish (a
  host `Discovery` panicking in `locate()`, which runs before the first `Starting`) publishes generation 1; generation
  0 stays reserved for `ServiceEndpoint::loopback`. `SupervisorHandle` holds the
  watcher's handle; aborting it (on drop) aborts the inner task through an abort-on-drop guard, so A-05 is unchanged.
  `join()` maps "inner task panicked" to `SupervisorPanicked` as today.
- **Hint value**: `connection_state_hint` maps `(Stopped, SupervisorPanicked)` to `"degraded: service-missing"`. The
  `ConnectionState` strings are a contract with `packages/mission-shell/src/client/port.ts` (constitution III); a new
  string would make this a cross-runtime contract change. "service-missing" is the closest existing meaning (the
  service cannot be supervised any more and a retry cannot fix it).
- **Retry and stop after the panic**: the command channel's receiver is dropped with the panicked task, so
  `SupervisorHandle::retry` is a no-op (send fails silently, as today) and `stop()` returns `SupervisorPanicked`, as
  today (US2 scenario 2). `Core::retry` still sends only from `Stopped`; it sends into a closed channel and nothing runs.
- **Bound (SC-002)**: the watcher publishes as soon as the runtime polls the finished `JoinHandle`; the test asserts
  ≤ 1 s over 100 runs.
- **Tests, no seam**: the public API already panics the supervisor. `panic_status.rs` is its own test binary with a
  panic counter (as `tests/panic_probe.rs` does) and covers (1) a `Discovery` that panics in `locate()`, before any
  publish: terminal status with generation 1; (2) a `PortPicker` that panics in `pick()`, which runs after the first
  `Starting`: terminal status with the last published generation. On the base commit the status freezes, which is the
  behavioural red. Both assert the terminal state within 1 s, the hint value, that a later retry runs no discovery and
  that `stop()` returns `SupervisorPanicked`; a quit still publishes today's status.
- **Alternatives**: `catch_unwind` inside the machine (does not cover a panic in a nested task, and unwinding through
  a half-updated machine is worse than a clean terminal publish); a panic hook in `SupervisorConfig` (unnecessary
  surface: a panicking `Discovery` or `PortPicker` reaches the same path through public API, rejected); a new
  `SupervisionState::Panicked` (rejected: the spec asks for a terminal *stopped* state (FR-005); `Core::retry`, the
  gate and `connection_state_hint` already treat `Stopped` as the end state; and a new state would need its own
  `ConnectionState` mapping, which is a contract question. `SupervisionState` is `#[non_exhaustive]`, so adding a
  variant would not break hosts; that is not the reason).

## R3. Pin unreadable (FR-002, FR-003, FR-010)

- **Decision**: `Digest::is_unavailable(&self) -> bool` (true only for `Digest::unavailable()`, the all-zero
  placeholder). New `Actual::PinUnreadable { detail: String }` (`Actual` is `#[non_exhaustive]`). The facade's
  `unreadable_pin` uses it instead of `Unparseable`. The supervisor maps `CheckOutcome::PinUnparseable` to
  `StartOutcome::Mismatch(Mismatch { expected: Digest::unavailable(), actual: Actual::PinUnreadable { .. } })`, the
  same status the facade publishes, instead of `ServiceMissing(CannotExecute)`.
- **Docs**: new `crates/studio-core/README.md` with a "Handling contract mismatches" section, plus the crate-level doc
  comment in `lib.rs`. The root `README.md` core section's "A broken pin" paragraph, which today names
  `Actual::Unparseable` and a non-public `Digest::unavailable()`, is rewritten for `Actual::PinUnreadable` and
  `Digest::is_unavailable` and links to the crate README. The contract's `CHANGELOG.md` is untouched (constitution
  III: the contract does not change).

## R4. Stream generation (FR-004)

- **Decision**: `ChangeStream` gains a private `endpoint: ServiceEndpoint` set by `ContractClient::open` (live and
  `ended` streams alike) and two accessors `endpoint()` and `generation()`. The core's current generation is already
  `CoreStatus::generation`; no new core accessor.

## R5. Retry drain (FR-006)

- **Decision**: `Machine::publish_stopped` first drains the command queue with `try_recv`, dropping `Cmd::Retry` and
  keeping `Stop`/`Quit` in order (re-queued in a local `VecDeque` the `stopped()` loop reads before `rx`). Retries sent
  after the publish land in `rx` and are honoured by `stopped()`.
- **Accepted window (operator decision, PLAN-CORRECTNESS-1-006 (a))**: a retry that lands after the `try_recv` drain
  and before `sink.publish` was queued before the publish but is honoured. This is narrower than the letter of
  FR-006's first sentence; it is accepted because no host can have observed that `Stopped` yet, so scenario 7 holds,
  and closing it would need retries tagged with the observed stopped sequence. Not hidden: recorded here and in the
  plan's Risks.
- **Test (deterministic)**: through `spawn_supervisor_with_hooks` (with `SupervisorHooks::default()`; R7, operator
  decision D2) with a counting `Discovery` whose `locate()` fails at once on
  its first call and, on later calls, waits on a gate until the test has sent both retries, then fails. The gate is
  released for good (a flag behind a `Condvar`, or the sender dropped), so no `locate()` after the release blocks,
  and the wait is bounded by `HARNESS_DEADLINE`. After observing the first `Stopped` the test sends two retries back
  to back and then releases the gate: the supervisor takes retry 1 and waits in `locate()`, so retry 2 is surely
  queued before the next `Stopped` is published and is drained. Companion case (scenario 7): after observing that
  drained `Stopped`, the test sends one further retry and waits for the next `Stopped`. It then calls
  `handle.stop()` and reads the discovery count only after `stop()` has returned: commands are processed in order,
  so every earlier retry has run by then. Expect exactly 3 (2 after the double retry, 3 after the single one). On
  the phase 3 scaffold, which delegates to the old machine without the drain, retry 2 runs its own discovery and
  the count is 4 (3, then 4), so the test fails there reliably; reading the count before `stop()` would make that
  outcome timing-dependent (analysis U8). Every wait (status, gate, stop) is bounded by the `HARNESS_DEADLINE`
  helpers, so a run fails instead of hanging under `story-test.sh`, which has no run timeout. 100 runs (SC-006),
  under load (quickstart).

## R6. Parse bound (FR-007, SPEC-1-10)

- **Shape rule**: `digest_of` looks at the first byte after skipping ASCII whitespace and a UTF-8 BOM; `{` or `[`
  means JSON only (no YAML retry). On that path a leading UTF-8 BOM is stripped from the bytes given to `serde_json`,
  which refuses a BOM ("expected value at line 1 column 1") where today's JSON-then-YAML order matched it through
  `yaml_serde`; without the strip a BOM-led JSON document would become a final mismatch.
- **Nesting bound (operator decision PLAN-RUST-HOST-1-001 (a); since U18 (b), real collection depth)**: before
  `yaml_serde` runs, a YAML-led document is refused as `Actual::Unparseable { detail: "nesting deeper than 128" }` as
  soon as its nesting exceeds 128, the limit `serde_json` already has. Since operator decision U18 (b) (operator,
  2026-12-30, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, after the 556b4ec5 analysis; plan.md § Operator
  decisions R2-01 and R2-02, U18 bullet), the depth is counted on libyaml-rs's own events by the events pass (below):
  +1 at each SequenceStart and MappingStart, -1 at each SequenceEnd and MappingEnd, over the first two documents. The
  pass refuses at the 129th open collection, the start event that makes the depth 129, before any node is built. It
  stops there, so libyaml scans only the bytes before that event (planner probe, release: `x: ` + 4 MiB of `[` in
  1.5 ms). `- - - x` is three levels on one line, so 128 compact `- ` at column 0 are admitted and 129 are refused, as
  before. A document on which libyaml stops with an error before its 129th collection is admitted by the pass and
  keeps `yaml_serde`'s own detail, because `yaml_serde` loads only the events before the error, each of which passed
  the depth check. Bounding the nesting of every document shape that reaches `yaml_serde` is what matters, because
  nesting is what makes it slow: `yaml_serde` is super-linear in nesting (probe: `x: ` plus 32 Ki of `[` took 1.43 s,
  4 MiB runs for hours), so without the bound a YAML-led document, flow-nested or compact block-nested, would hold a
  blocking-pool thread for hours.
- **The textual counter of rounds 1 and 2, withdrawn (U18 (b))**: until U18 the bound was a linear textual scan. Outside
  quoted scalars and comments it summed flow nesting, the length of an indentation stack and the compact same-line
  block indicators (`- `, `? `, `: `), and review round 1 (R1-01) added five refinements: a document marker ends
  everything open; a column-0 byte-order mark counts as one column; implicit pairs in flow sequences count one level;
  block indicators before a flow collection count on its continuation lines; a column-0 sequence under a column-0 key
  counts one level. That sum was neither an upper nor a lower bound on real depth:
  - **Correction of the "about 8 Ki" claim.** This section said that the staircase of verify-3 (about 128 lines,
    each indented past the previous line's indicators and carrying about 128 − i of them) was the worst case, with a
    real nesting of about 8 Ki, and that the counter "bounds real nesting to about 8 Ki within 4 MiB". That did not
    hold. The counter's scalar and comment tracking departed from libyaml's scanner in four places (analysis U18,
    P38-P41): a quote at the start of a plain-scalar continuation line, block-scalar content indented less than the scan
    expected, a comment right after `[`, `{`, `,` or a closing quote, and the quoted value after an adjacent flow `:`.
    Behind each one the scan skipped the following lines. Admitted documents therefore nested without bound: 128 KiB
    took 51-53 s in `yaml_serde` (release), and at 4 MiB one ran past a 60 s timeout.
  - **What changes under real depth (accepted by the operator with U18 (b))**. Refused now, admitted before: every
    document whose real depth passes 128 while the textual count stayed at or below it. This includes the staircase
    (smallest form: 64 `- `, then a line indented 128 columns with 65 `- ` and `x`, 389 bytes, count 66, depth 129) and
    the P38-P41 shapes followed by deep nesting. Admitted now, refused before: documents the counter over-counted. An
    example is `x: ` + 127 `[` + `http://x` + 127 `]` (refinement 3 counted the `:` in the plain scalar; real depth
    128; it parses). Detail changes, still `Unparseable`: five R1-01 cases on which libyaml stops with an error before
    the 129th collection (`--- ` + compact `- ` on the marker's line, `a: 1\n... ` + `[`, `--- [` after an unclosed
    quoted scalar or flow collection, a byte-order mark on a later line before compact `- `) now get `yaml_serde`'s
    detail. Planner probe, scratch build of libyaml-rs 0.3.0 and of `digest_of` at 556b4ec5, 2026-12-30.
- **Alias expansion budget and `%TAG` refusal (operator decisions R2-01 (b) and R2-02, phase 3 review round 2;
  R2-01: operator, 2026-12-29/30, revised from (a) after I16, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck,
  and refined by the operator, 2026-12-30, R2-01 (b) refined after the 2378ae16 analysis, relayed by orchestrator
  session_01PdRUzLLMTUsYhrGHpfXHck, then weighted by scalar bytes with a replay-time binding check after the 7d0b7ead
  analysis (U15 (a), I23): operator, 2026-12-30, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck; R2-02:
  operator, 2026-12-29, relayed by the same session, changed to refusing every `%TAG` directive after the 97b9f6a7
  analysis (U16 (refuse every `%TAG`)): operator, 2026-12-30, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck;
  plan.md § Operator decisions R2-01 and R2-02 holds the full definitions; nesting and `%TAG` moved onto the events
  pass by U18 (b))**. A YAML-led document is refused as `Actual::Unparseable`:
  - **by the token scan** (U19 (a): operator, 2026-12-30, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck,
    after the 651c6bc4 analysis; it replaces U18 (b)'s byte-0 early-out; plan.md § Operator decisions R2-01 and R2-02,
    U19 bullet): **a `%TAG` directive**, detail `"%TAG directive"`. The scan runs libyaml-rs's scanner alone
    (`yaml_parser_scan`, tokens only), set up as `yaml_serde` sets up its parser, over the same bytes, and refuses at
    the first TAG-DIRECTIVE token. It stops and refuses nothing at the DOCUMENT-START token that opens the second
    document (the first `---` after any token other than STREAM-START and VERSION-DIRECTIVE), at STREAM-END, at the
    token that opens the 129th collection still open (counted on block and flow collection tokens), and at a scanner
    error. The next stages meet that error at the same place, before any later directive. So the scan sees every
    directive libyaml's parser would process in the first two documents (the documents `yaml_serde` loads: it loads
    the second in full, tags included, before refusing it as "more than one document"). It sees them before the parser
    runs its duplicate check: `yaml_parser_append_tag_directive` (`src/parser.rs` L1318-1355), called from
    `yaml_parser_process_directives` (L1174-1315), compares each new handle with `strcmp` against every earlier one,
    so n distinct handles cost about n²/2 comparisons. Under U18 (b) a `%TAG` behind one leading `\n` was refused only
    after that check: 465 s in release at 4 MiB (318,915 directives, analysis U19). The scanner itself compares
    nothing (`src/scanner.rs` L570-583, L966, L1231). The scan is linear. Without its depth stop it would not be:
    libyaml's simple-key walk grows with flow depth, and `x: ` + 64 KiB of `[` took 7.5 s (planner probe). It refused
    each of the analysis's 4 MiB shapes within 3.3 ms, and it scans admitted 4 MiB documents in 0.03-0.22 s, or 1.10 s
    for content held at flow depth 127 (planner probe, release). libyaml decides what a directive is, with its own
    line breaks (`\n`, `\r\n`, a lone `\r`, NEL, LS, PS; `IS_BREAK`, `src/macros.rs` L253-265) and its rule
    `column == 0 && '%'` (`src/scanner.rs` L234). So the U17 splitter and the C4 rules about quoted scalars and
    block-scalar headers are not the planner's to state. A byte-order mark is not skipped: libyaml skips a column-0 BOM
    as one column (`src/scanner.rs` L929), so `\u{FEFF}%TAG …` is a scanner error, not a directive. A `%TAG` in a third
    or later document is left to `yaml_serde`'s "more than one document", since no node of it is built. `%YAML` and
    reserved directives are not refused (libyaml-rs stops at a reserved one with "found unknown directive name"). A
    column-0 directive that libyaml's parser would reject as misplaced (inside a multi-line flow collection, say) is
    refused as `"%TAG directive"` instead of with libyaml's error. **The events pass keeps a backstop**: it refuses at
    a DocumentStart event that carries a directive, in the first or the second document. In libyaml-rs 0.3.0 the event
    exposes them as `data.document_start.tag_directives`, a `{ start, end }` pair of `*mut yaml_tag_directive_t`
    (`src/yaml.rs` L493-511). It is null and null for an implicit document and for one without directives
    (`src/parser.rs` L263-266, L304-307), it never holds the default `!` and `!!` handles (L1256, L1266-1283), and the
    pass refuses when `start != end`. Once the scan has gone on, the backstop cannot fire. It costs one pointer
    comparison, and it keeps a later change to the scan's stop rules safe for tag copies.
    **Why every directive (U16)**: libyaml copies the `%TAG` prefix into every node that uses its handle
    (`malloc(prefix_len + suffix_len + 1)` and a `memcpy`, libyaml-rs `src/parser.rs` L500-524), and `yaml_serde`'s
    loader keeps every copy, one `Tag` box per event (`src/libyaml/parser.rs` L119, L158-162). The prefix is written
    once, so the copies grow as prefix length × tagged nodes with no alias: one directive with a 256 KiB prefix and
    8,000 nodes `- !e!x 1` (334 kB) parsed with a 2.05 GB peak. At 4 MiB `yaml_serde` aborted on an allocation failure,
    while the alias pass as first planned, which read on past DOCUMENT-START, ran past 60 s (analysis P36b, P36c). The
    copies are made at node events, after DOCUMENT-START, so the token scan refuses before any of them. One directive
    is the hazard, so a limit on their count (the first record's 16) bounded nothing. Without `%TAG` only the default
    prefixes `!` and `!!` (`tag:yaml.org,2002:`, 18 bytes) remain, and a verbatim `!<…>` tag spells its text in the
    document, so a tag copy is at most 18 bytes longer than the text it comes from. Tags themselves are not refused;
  - **by the events pass**, on the first document only: **alias expansion over the budget**,
    in events or in scalar bytes, detail `"alias expansion over 6291456 events"`
    (`format!("alias expansion over {ALIAS_EXPANSION_CAP} events")`, `ALIAS_EXPANSION_CAP = DOCUMENT_CAP / 2 * 3`) or
    `"alias expansion over 4194304 bytes"` (`format!("alias expansion over {ALIAS_EXPANSION_BYTE_CAP} bytes")`,
    `ALIAS_EXPANSION_BYTE_CAP = DOCUMENT_CAP`), and **an alias rebound through a reused anchor name**, detail
    `"alias expansion through a reused anchor name"`. The pass is one events-only streaming parse of the same bytes
    with libyaml-rs 0.3.0, set up as `yaml_serde` 0.10.7 sets it up, building no tree; the budget stops counting at the
    first document's end (the pass reads on through the second document for depth and `%TAG` only, ignoring its
    anchors and aliases, which `yaml_serde` never replays). Anchor ids are assigned as `yaml_serde`'s loader assigns
    them (`id = names.len()` before the insert, so a reused name lets the next new anchor overwrite its slot, analysis
    I20). Every size and the running
    total have two components. Each replayed event counts 1 event, and a replayed Scalar event (a key or a value)
    also counts its `data.scalar.length` in bytes: the parsed value's length, which `yaml_serde` copies into a new
    `String` at every replay (tags and anchor or alias names count nothing). An anchor's size is the node events of
    its node and the bytes of the scalars written in it, each counted once, plus both components of the expansion of
    the aliases inside it, recursively (an alias event itself counts 1 event and 0 bytes). Every alias adds its
    anchor's size to the total, which counts replayed content only; the alias that takes the events over their cap is
    refused with the events detail, otherwise one that takes the bytes over theirs with the bytes detail (events are
    checked first), and an alias to an anchor still open with the events detail: a self-reference, or, only after a
    reused name, an alias whose id a later anchor may still take over (`x: &a 1\ny: &a [*a, &g 5]\n` parses in
    `yaml_serde` as `y` = `[5, 5]`); either way the document is refused, since that later anchor would meet a used
    slot, so the pass refuses at the alias with one detail (analysis I25). **Replay-time
    binding (analysis I23)**: `yaml_serde` resolves an alias's name to an id when it loads it but the id to a node only
    when it replays it, through the final id-to-node map (`de.rs` L486), so the id-to-node binding that counts is the
    final one. A later anchor that takes over an id (after a reused name) rebinds every alias already resolved to it:
    `x: &a 1\ny: &a 2\np: [*a, *a]\nw: &g [1, 2, 3, 4, 5]\n` makes `p` two copies of `w` (analysis P30, and P31
    at 804 kB aborted on an allocation failure). The pass marks a slot used when an alias resolves to it and refuses
    at an anchor that overwrites a used slot; aliases after the overwrite count the new node, as above. At an unknown
    alias or a libyaml error the pass stops and admits: `yaml_serde` stops loading at the same event, replays only what
    the pass has counted, and reports its own detail as today (analysis I21). A merge key's alias counts like any alias.
    Time: one libyaml scan plus O(1) expected per event; memory: O(distinct anchor names) plus an open-collection stack
    of at most 128 entries, never more than `yaml_serde`'s loader keeps. The event cap is the most node events a 4 MiB
    alias-free document can make libyaml produce: a `?` gives 3 events for 2 bytes, lines of 128 compact `?` indicators
    (depth 128, admitted) give 6,275,074 events in 4 MiB, and no denser unit was found, so the cap is 3/2 ×
    `DOCUMENT_CAP`. The byte cap is the size cap itself: a 4 MiB document holds at most about 4 MiB of scalar values of
    its own (1.5 × that with `\L` or `\P` escapes, 2 bytes to 3), so `yaml_serde` copies at most about as many replayed
    scalar bytes as the largest alias-free document holds anyway. Without it an event was not a unit of cost: 1,500
    aliases to a 1 MiB scalar (1.05 MB) were admitted at 0.02 % of the event cap and built a 1.57 GB
    value (analysis U15, P33). A bundle that shares objects through aliases (PyYAML's `&id001` / `*id001`, a
    dereferenced bundle's repeated `$ref` targets) is admitted within the budget; what it refuses is the cost round 2
    measured: `yaml_serde` replays the anchor for every alias, so a few aliases to a large anchor grow memory with the
    square of the document (40 kB reached 4.7 GB in release; 100 kB aborted the host on an allocation failure within a
    10 s start budget). The largest admitted R2-01 shapes took, in a planner probe, 0.57 s and 0.45 GB with one-letter
    items (n = 2,048, the bytes decide: n² = 4,194,304) and 0.65 s and 0.49 GB with empty items (n = 2,507, the events
    decide: n(n + 2) = 6,290,063), about what an alias-free 4 MiB sequence of one-letter scalars takes (0.67 s, 0.48
    GB). The textual span count that the first record of (b) defined under-counted several valid shapes (analysis U11 to
    U14, I20, I21) and is withdrawn.

  Order (U19 (a)): JSON routing, the token scan (`%TAG`), then the events pass (depth, alias budget, `%TAG` backstop;
  the budget on the first document only, depth and the backstop on the first two), then `yaml_serde`. A directive the
  token scan reaches decides first, so `laughs()` followed by `...` and a second document with a directive gives
  `"%TAG directive"`. The exception is a directive after 129 open collection tokens: the scan has stopped there, so
  `deep()` + `...` + a directive gives `"nesting deeper than 128"`. Within the events pass the first refusing event
  in stream order decides: the 129th collection's start and an alias or anchor refusal each happen at one event, so
  `laughs()` followed by 129 `[` gives the bytes detail. This replaces U18 (b)'s rule, under which the first refusing
  event in stream order decided across the early-out and the events pass. Only a document whose aliases expand
  past 6,291,456 events or 4,194,304 scalar bytes or are rebound through a reused anchor name, or that has a `%TAG`
  directive, changes outcome, to a final mismatch. Nesting refusals change as listed under the nesting bound above.
- **Deadline**: `check_contract` computes one deadline at entry (`read_timeout`, which `await_ready` already caps at
  the remaining start budget) and applies it to the fetch and to the `spawn_blocking` parse. A parse that outlives it
  is reported as `Actual::Transport(TransportFailure::Timeout)`, exactly as a fetch that outlives it. `await_ready`
  treats that as not ready yet and keeps polling until the budget is spent, so the attempt ends as `BudgetSpent`, a
  crash under the policy. `Actual::Unparseable` keeps its meaning: the served document could not be parsed (including
  a pre-pass refusal), a final mismatch. Reporting a late parse as `Unparseable` would turn a slow but valid document
  into a final mismatch, which the spec's "nothing existing changes meaning" forbids.
- **Leftover work (SPEC-1-10)**: a blocking-pool thread cannot be cancelled, so a parse cut off by the deadline keeps
  running, and tokio's `Runtime` drop waits for it. At most one leftover parse exists per check (one per readiness
  poll; with the default timings, where `read_timeout` exceeds `start_timeout`, one per start). The attempt then ends
  as budget spent, a crash, and each restart under the policy can leave one more, so up to `give_up_at` of them can
  run at once before the policy gives up (more after a `retry()`). The work of each is bounded for nesting: the
  document is capped at `DOCUMENT_CAP` (4 MiB); JSON-led input fails in `serde_json` at depth 128; other input reaches
  `yaml_serde` only with at most 128 levels of real collection depth in every event it loads (the events pass, U18
  (b)). Round 1's textual counter did not bound real nesting (analysis U18; the correction above). The worst case (the
  slowest 4 MiB nesting shape admitted) is measured over flow nesting held at 128, 128 compact levels per line, the
  same behind a document marker and after a byte-order mark, implicit pairs in flow sequences, and duplicate keys
  holding flow nesting; the staircase, measured in round 1, is now refused (T041-R2 times the refusal). R11 records
  it and the crate README's "Known limits" section states it. Nesting is not the only thing that makes `yaml_serde`
  slow: `%TAG` directives (each checked against every earlier one, and each prefix copied into every node that uses
  its handle, analysis U16) and aliases (each alias materialises a copy of its anchor) grow faster than the
  document's size. Review round 1 left them open; operator decisions R2-01 (b), R2-02 (U16 (refuse every `%TAG`))
  and U18 (b) close them (the refusals above). U19 (a) closes the last gap. A document with a `%TAG` directive is now
  refused at its token, before libyaml's parser compares any handles or builds any node. Under U18 (b) a directive
  behind an evading first line was refused only after the duplicate check, 465 s at 4 MiB in release, about 60 times
  round 1's unoptimised nesting bound, 7.91 s (analysis U19; R11 now records the round 2 bound). A document that reaches `yaml_serde` makes it replay at most 6,291,456
  events and 4,194,304 scalar bytes of alias content. So the leftover parse is bounded by the larger of the nesting
  worst case and the largest admitted expansion. Each now includes the token scan's and the events pass's own libyaml
  scans: for content held at flow depth 127 the planner probe gave 1.10 s, 1.11 s and 1.56 s in release. Both are
  measured by the `leftover_parse` example (tasks.md T041-R2).
- **Tests (`parse_bound.rs`)**, each on a runtime the test builds and ends with `shutdown_background`, so a leftover
  parse cannot hang the test. Cases 1 to 4 are the red cases of tasks.md T030 and carry the same numbers in R11 and
  the quickstart `parse_bound` row:
  1. 4 MiB of `[` (JSON-led): the start check fails within budget + 100 ms as `Unparseable`, not tried as YAML
     (`yaml_serde` alone takes about 16 s on it) (SC-003).
  2. `x: ` followed by 4 MiB of `[` (YAML-led flow nesting): refused by the pre-pass as `Unparseable`
     (`"nesting deeper than 128"`) within budget + 100 ms. On the base commit it runs for hours; the test's own
     timeout makes it red.
  3. Compact same-line block nesting: a YAML-led document of 129 levels on one line (`- - - … - x`, 129 `- `
     indicators) is refused by the pre-pass as `Unparseable` (`"nesting deeper than 128"`), and a 4 MiB document of
     repeated `- ` indicators is refused within budget + 100 ms; in the same test function, 128 compact levels are not
     refused by the pre-pass. On the base commit there is no pre-pass, so the 129-level line is not refused with
     `"nesting deeper than 128"`, which makes it red.
  4. Deadline: a document that matches the pin but is not JSON-led (the pinned bundle in YAML form, preceded by lines
     `openapi: [[…]]` of flow nesting at the pre-pass limit, duplicates of the bundle's own key, whose last value
     wins, so the digest is unchanged), slow to parse by construction. The start budget is fixed at 150 ms, and the
     fastest of three parses measured first must take five times that (review round 1, R1-03: a budget derived from
     one contended timing was flaky). The document is half of `DOCUMENT_CAP` in the test profile and all of it in an
     optimised build. The first start attempt ends as budget spent, not as a contract mismatch, within budget +
     100 ms. On the base commit the late parse matches and the start is ready late, which is the red.

  Plus, from review round 1 (R1-01): small documents after a document marker or a byte-order mark, and the other
  shapes of the refinements above, are refused by the pre-pass itself (not by `yaml_serde`'s depth limit), and
  `--- ` then 4 MiB of `[`, and a byte-order mark then 4 MiB of `- `, are refused within budget + 100 ms. Under U18
  (b) five of the small documents are ones libyaml stops on before their 129th collection (listed under the nesting
  bound above). T030-R2 moves them to an `Err` whose detail is not `"nesting deeper than 128"`; every other R1-01
  case keeps its result under real depth (planner probe).

  Plus, from review round 2 (R2-01 (b) refined and weighted, R2-02 (U16 (refuse every `%TAG`)), U18 (b); tasks.md phase
  3, § Review round 2 fixes, T030-R2), all on documents under 1 kB: a bundle sharing small anchors through several
  aliases (a merge key and PyYAML's `&id001` form among them), and one sharing an object with a 93-byte description four
  times, are admitted with the digest of their alias-free equivalents; a billion-laughs chain of a few hundred bytes,
  and a chain over a 64-byte scalar (as a scalar, inside a sequence, or as a mapping key) whose last alias replays about
  4.5 MB of scalar bytes in under 400,000 events, are refused with `"alias expansion over 4194304 bytes"`; an alias
  resolved before a later anchor takes over its id through a reused name (analysis P30, P32) is refused with
  `"alias expansion through a reused anchor name"`; self-references (`a: &a [1, *a]`, an anchored root with or without
  `---`, `&k` alone before a mapping), an alias to an open anchor after a reused name (`x: &a 1\ny: &a [*a, &g 5]\n`,
  analysis I25), and an alias to a chain of anchors that expands to about 3.8 M events, placed in each node position
  after definitions that count about 4.5 M events, are refused with `"alias expansion over 6291456 events"`. So are the
  shapes the textual span count got wrong (analysis U11 to U14, C6): the last anchor written over several lines as a
  block mapping, as a PyYAML sequence at its key's column, after `? ` or a line-leading `: `, alone on its line (also
  after a tag or under `-`), with a column-0 flow continuation or a multi-line quoted scalar inside it, or separated by
  a tab; a reused anchor name whose id a later anchor takes (I20); and an over-budget alias followed by an unknown one
  (I21). Not refused by the budget: the same definitions alone, the 64-byte chain's definitions alone and with an alias
  one level lower (within the byte cap), an alias to the first of two anchors with the same name followed by a later
  anchor, an alias to a reused name with no later anchor, an anchor on an implicit key (`&k a: *k`), a `*` in a quoted
  scalar, a plain scalar, a plain-scalar continuation line, a comment or block-scalar content, an alias in a second
  document, a reused name without the later anchor, and an unknown alias before the over-budget one; one `%TAG`
  directive is refused with `"%TAG directive"` (used or not, after `%YAML 1.2`, in a second document, after a top-level
  block-scalar header with indented content, a 256-byte prefix used by 64 nodes, after a comment line ended by a `\r`,
  NEL, LS or PS break, analysis U17, and after each of U18's five scanner shapes, analysis P38-P41), while `%YAML 1.2`
  alone, a `!!str` tag, `%TAG` text in a column-0 line of a multi-line quoted scalar, an indented block scalar or a
  comment, and a block-scalar header with column-0 content before the directive (libyaml's scanner reads the `%TAG`
  line as scalar text) are not; a directive the token scan reaches decides first (an alias over the byte cap before
  a second document's `%TAG` gives `"%TAG directive"`, U19 (a)), and otherwise the first refusal in stream order
  decides (an alias over the byte cap before a 129th collection gives the bytes detail; 129 `[` before a second
  document's `%TAG` give `"nesting deeper than 128"`); 129 compact levels on a line after a comment line ended by `\r`
  are refused with `"nesting deeper than 128"`, as are U18's five scanner shapes followed by 129 `[` and a two-line
  staircase of real depth 129 (389 bytes), while its depth-128 twin and `x: ` + 127 `[` + `http://x` + 127 `]` (real
  depth 128) are not. These assert the detail, not wall time, and have no R11 row (except U19's case below). None of
  them can exhaust memory on the red commit: `yaml_serde`'s repetition limit stops the chains after a few thousand alias
  jumps and its depth limit stops the self-references (planner probe: each fails inside `yaml_serde` within 4 ms, the
  64-byte chains with a peak under 6 MB, and the small P30 case parses to a 10-element value).

  Plus, from analysis U19 (U19 (a); tasks.md T030-R2 item 6): the evading shape, one `\n`, then 8,192 lines
  `%TAG !h<i>! p` (i = 0 to 8,191), then `---\na: 1\n` (121,780 bytes). It is refused with exactly
  `"%TAG directive"`, and only then timed: the fastest of three calls must be under 250 ms. On the red commit
  `yaml_serde` runs libyaml's duplicate check over all 8,192 handles and parses `Ok` in about 1.35 s unoptimised
  (0.10 s in release; planner probe, unloaded). The function therefore fails on the detail assertion within seconds,
  before any timing is taken. After the fix the scan refuses at the second token, in about 0.35 ms unoptimised, so the
  bound has a margin of about 700 times. A fix that left only the events pass's DOCUMENT-START check would spend
  about the red commit's 1.35 s and fail the bound. The bound is fixed, not derived from a measured parse (R1-03),
  and it takes the fastest of three calls, so one descheduled call under load cannot fail it. It has an R11 row.

  Plus one unnumbered regression case, added with the green change (tasks.md T035, it passes on the base through the
  YAML retry): a UTF-8 BOM followed by the pinned bundle (JSON) still matches. It has no timing assertion and no R11
  row.

## R7. Ownership scan off the worker (FR-008, SPEC-1-07)

- **Decision**: `match_verdict` stays synchronous with its exit guard (`FnOnce(&mut ChildGuard) -> Option<Attempt>`),
  so the existing unit test `the_exit_guard_alone_refuses_a_match_from_an_exited_child` and the other unit tests
  spec Assumptions keep stay as they are. Only when the exit guard passes does the caller run the async owner check:
  the probe runs in `spawn_blocking`, and after it returns the child's exit is checked again, as `foreign_listener`
  does today, before the match is accepted. `foreign_listener` becomes `async` the same way.
- **Seam**: `SupervisorHooks::ownership_probe: Arc<dyn Fn(i32, u16) -> Option<bool> + Send + Sync>` (`None` = cannot
  tell). `SupervisorHooks::default()` uses the procfs scan on Linux and returns `None` elsewhere (there is no scan off
  Linux). The hooks reach the machine through the hidden `spawn_supervisor_with_hooks(config, hooks, sink, runtime)`;
  `spawn_supervisor` calls it with `SupervisorHooks::default()`, and `SupervisorConfig` gains no field, so no existing
  struct literal changes (operator decision D2, 2026-12-29: a `hooks` field would have given E0560 on the phase 3
  base in four existing test binaries, which `tdd-check.sh 3` cannot accept). The phase 3 scaffold's
  `spawn_supervisor_with_hooks` ignores the hooks and calls `spawn_supervisor`, so no behaviour changes there.
- **Test**: through `spawn_supervisor_with_hooks`, the test injects a probe that records that it ran and blocks
  300 ms, and asserts that the probe ran and that an unrelated timer on a current-thread runtime fires ≤ 50 ms late
  (SC-004). The "probe ran" assertion makes the test fail on the scaffold, where the hooks are not consulted.
  `tdd-exempt.md` is not needed: the test is in `tests/`.
- **Re-check**: op 004 (#62) changes this code path; the implementer re-reads `match_verdict`, `owner_check` and
  `foreign_listener` on the tree after op 004 before phase 3 and records any difference from this design in the
  phase's notes.
- **`foreign_listener` (review round 1, R1-04)**: it runs the probe through the same race as `owner_check`, so on the
  final-answer branch of `await_ready` a leader that exits while the probe runs ends the attempt as `Attempt::Exited`
  (a crash, restarted under the policy), not as `Attempt::Mismatch`, whatever the probe would have said. Before
  phase 3 the scan was synchronous and only an exit seen after a "not owned" answer gave `Exited`. On Linux the two
  agree in practice (a dead group holds no socket, so the old scan answered "not owned"); off Linux, where the
  default probe cannot tell, the old code kept the mismatch. This is the design of this section ("the same way"); the
  phase 3 green commit's note that this branch "keeps its behaviour" was wrong.

## R8. Transient spawn retry (FR-009, SPEC-1-08)

- **Decision**: in `start()`, a spawn error whose `raw_os_error()` is `ETXTBSY` or `EAGAIN` is retried once,
  immediately, with a fresh `Command`; any other error, or a second transient one, keeps today's
  `ServiceMissing(CannotExecute)`.
- **Seam**: a fault injector consulted before each real spawn, not a replacement for the spawner:
  `SupervisorHooks::spawn_fault: Arc<dyn Fn(u32) -> Option<std::io::Error> + Send + Sync>`, called with the attempt
  number within the start (1, then 2); `Some(e)` makes that attempt fail with `e`, `None` goes on to the real spawn.
  The default always returns `None`. The tests pass it through `spawn_supervisor_with_hooks` (R7, D2). Every real
  spawn therefore still goes through the long-lived spawner thread,
  which `PR_SET_PDEATHSIG` needs (the signal is bound to the forking thread); a hook that replaced
  `spawner::spawn_child` (which is `pub(crate)`) would have to spawn on a tokio thread and could kill the child
  spuriously.
- **Tests (`spawn_transient.rs`)**: the attempt count is observable only through the injector (spawn errors return
  `ServiceMissing(CannotExecute)` from `start()` without `note_failure`), so only the hook tests count attempts:
  `ETXTBSY` on attempt 1 → ready, injector called twice; `EAGAIN` on attempt 1 → ready; transient errors on attempts
  1 and 2 → cannot execute, injector called exactly twice (no third attempt); a non-transient error (`EACCES`) on
  attempt 1 → cannot execute, injector called once. A second, real test is a regression check, not a red test (the
  base commit already reports "cannot execute" for it): it copies the fake service into its own fresh scratch
  directory (FR-012 helper), points a `FixedDiscovery` at the copy and holds only the copy open for writing, so every
  spawn of the copy fails with `ETXTBSY`, and asserts "cannot execute". It never opens the shared fake for writing:
  other tests launch that one in parallel and would get `ETXTBSY` themselves.

## R9. Port 0 (FR-011)

- **Decision**: `ServiceEndpoint::loopback(port) -> Result<ServiceEndpoint, EndpointError>` returning the existing
  `EndpointError::ZeroPort` for 0. On the phase 2 base there are 12 calls in the workspace: 10 in seven of the core's
  integration test files (`tests/common/mod.rs` 2, `reads.rs` 2, `stream.rs` 2, `latency.rs`, `status_mapping.rs`,
  `contract_check.rs` and phase 1's `routes_classify.rs` 1 each), 1 unit test
  (`endpoint.rs`, `generation_zero_is_loopback_only`) and 1 production caller, `TryFrom<SocketAddr>` in `endpoint.rs`,
  which already refuses port 0 and so moves to a private infallible constructor. Two doc comments mention it
  (`endpoint.rs`, `status.rs`). None are in `crates/studio-stub` or `apps/`. All are updated in the same commit.
  The callers in test binaries that exist on the phase base switch to
  `ServiceEndpoint::try_from(SocketAddr::from(([127, 0, 0, 1], port))).expect(..)`, public and fallible before and
  after the change, so they still build on the phase base, which `tdd-check.sh 2` requires of an existing binary
  (tasks.md T018, phase 2 OP-01); the new tests `endpoint_port_zero` and `stream_generation` cover `loopback`'s `Result`.
  `endpoint_port_zero` asserts the port-0 refusal as `loopback(0).err() == Some(EndpointError::ZeroPort)`, so that
  on the base, where `loopback` returns `ServiceEndpoint`, it fails to build only with E0599, never E0308 (operator
  decision D1, analysis I9).
  Semver: **major** for this item (operator answer to SPEC-1-04); the plan's semver line records it and supersedes
  the triage record's `minor`.

## R10. Test and packaging hygiene (FR-012 to FR-016)

- **Scratch directories (FR-012)**: no new dependency (`tempfile` would need a new exact pin under the supply-chain
  policy). `create_fresh(path)` creates with `DirBuilder::new().mode(0o700).create()` (fails on an existing path); the
  scratch helper names the path with `std::collections::hash_map::RandomState` (randomly keyed SipHash over pid, time
  and a counter) and calls `create_fresh`. `test_dirs.rs` asserts the name is unpredictable as far as a test can:
  two directories created back to back get different names, neither contains the process id, and each carries a
  random component of at least 64 bits (16 hex digits); that the key is per process and not time-derived is a review
  check of the helper.
- **Phase 4 layout and red evidence (analysis C2, I4, I8, U6; operator decision D3, 2026-12-29)**: `check_claim_dir`
  and `create_fresh` live beside the existing claim code in `tests/common/claims.rs`, which the tests reach through
  the plain `pub mod claims;` of `tests/common/mod.rs` (present on every base). The fake service example gets its own
  byte-identical copy, `examples/support/claims.rs`, added by the phase 4 scaffold commit with the two
  `unimplemented!` signatures; the red commit adds the same two stubs to `tests/common/claims.rs` (`scaffold.sh`
  refuses a scaffold that changes a test file); the green step implements both copies with one edit and keeps the
  test-side file. Why not have the tests include the example copy with `#[path]`: that file is missing on the phase 4
  base, and rustc reports a missing `#[path]` target as "couldn't read …" with no error code, which `compileRed`
  refuses; it would hit every binary with `mod common;` (I8). Deleting `tests/common/claims.rs` is ruled out too: a
  deleted test file is not overlaid on the base, so the base's copy, without `create_fresh`, would break
  `tests/common/mod.rs` (U6). With this layout every test file the phase changes builds on the base (check 2 overlays
  HEAD's `tests/common/claims.rs` and `tests/common/mod.rs`), and the base and scaffold runs fail at run time (the
  manifest case of `packaging`, tests that launch the fake). HEAD's `tests/common/claims.rs` is also compiled as a
  module of the base's `src/bin/studio-fake-service.rs` during those runs, so it uses only `std`, `libc` and public
  `studio_core` items. `packaging.rs` asserts the two copies are byte-identical.
- **Port-claim directory (FR-012, SPEC-3-02)**: `<tmp>/studio-core-test-ports-<euid>`, one per user: the effective
  uid is part of the name, so a directory another user created in a shared `/tmp` never blocks this user. Created
  with mode 0700 by `check_claim_dir` when missing (an `AlreadyExists` race with another process falls through to
  the check). The checks are a function that takes the path and the expected uid, `check_claim_dir(path, euid)`:
  an existing directory is accepted only if `symlink_metadata` shows a directory (not a symbolic link), its uid equals
  `euid` and `mode & 0o022 == 0`; otherwise the helper panics with a message naming the path. The shared location
  calls it with `geteuid()`. **Cross-user note**: two users on one machine get no shared claim location, so they can
  race for the same port. The fake service uses the same claim code (it is not test-only code in that sense) and gets
  the same checks.
- **Claim and scratch tests (`test_dirs.rs`)**: they never touch the shared location (planting a symlink there would
  break every concurrent test binary, and a foreign owner needs root). They call `check_claim_dir` and `create_fresh`
  on paths under their own private scratch directory: a symbolic link, a regular file, a group-writable and an
  other-writable directory, a foreign owner simulated by passing a different `euid`, and `create_fresh` on an existing
  directory; each is refused with the path named. Called on a missing path, `check_claim_dir` itself creates
  the directory (`DirBuilder::new().mode(0o700).create()`) and then checks it; a conforming existing one is reused.
  No other public function creates the claim directory (analysis U4).
- **Fake service out of release builds (FR-013)**: move it from `[[bin]]` to an `[[example]]`
  (`examples/studio-fake-service/main.rs`). `cargo build --release` builds no examples; `cargo test` builds them. Tests
  locate it next to their own executable (`<target>/<profile>/examples/studio-fake-service`) through one helper. The
  locator is valid only after an example build at the same revision: it panics, with a message naming
  `cargo build -p studio-core --examples`, when the fake is missing, when the dep-info file cargo writes beside it
  (`<target>/<profile>/examples/studio-fake-service.d`) is missing or cannot be read, or when the fake is older than
  any file that dep-info file lists (a stale fake from an earlier build). **Dep-info rule (operator decision phase 4
  OP-01, option A, phase 4 review round 2; plan.md § Phase 4 operator decisions OP-01 and OP-02, which holds the
  reading rules)**:
  the comparison is with the inputs cargo itself recorded for the fake, so the locator refuses exactly when cargo
  would rebuild the fake, and the remedy it names clears the refusal whenever the examples build succeeds (a listed input deleted
  but still referenced makes the build itself fail, naming it; analysis I31). It replaces the first rule, "older than
  any file under the crate's `src/` or `examples/`", which phase 4 review round 1 found refusing a correct fake for
  good after a change cargo does not rebuild it for (R1-01: one comment line in `examples/leftover_parse.rs`, or a
  non-source file under `src/`) and blind to the fake's inputs outside those trees (N-02:
  `contracts/fixtures/mission-status.{openapi,routes}.json` and `crates/studio-stub/src/lib.rs`, both listed in the
  dep-info file and now compared). The comparison is with the fake's inputs, not with the test executable: when only
  a test file changes, cargo rebuilds the test but not the up-to-date example, so "older than the test executable"
  would refuse a correct fake. **Known limit (operator decision (a) on analysis I1)**: the crate's `Cargo.toml` and
  the workspace `Cargo.lock` are not in the dep-info file, so they are not compared. A comment-only manifest edit or
  a lockfile change outside studio-core's dependency graph does not make cargo relink the example, so refusing a fake
  older than those files would refuse a correct fake with no remedy that clears it. The gap: after a manifest- or
  lockfile-only change, a filtered run can use a fake built before the change; the full `cargo test --workspace`
  (CI) rebuilds the examples and is not affected. **Known limit (phase 4 OP-01)**: the listed paths are used as cargo writes
  them, absolute, because the workspace sets no `build.dep-info-basedir`; a basedir would make them relative, which
  the locator does not support. The crate README's Testing section states both. Compatible with any
  `default-members` #20 adds (triage 007): examples are never part of a default build. The #20 spec is cited here once
  it exists (review check, not a test).
  - Alternatives: `required-features` on the bin (needs `--features` in the CI rust gate, a CI change outside this
    class); a separate test-support crate (still built by `cargo build --release` until #20 adds `default-members`).
- **Layout (FR-014)**: the claim code exists twice, byte-identical: `tests/common/claims.rs` for the tests and
  `examples/support/claims.rs` for the fake service example (added by the phase 4 scaffold, T043). The example
  includes its copy with `#[path = "../support/claims.rs"]` (T047), so it depends on nothing under `tests/`; the tests
  keep `pub mod claims;` (operator decision D3).
- **Unread logs (FR-015)**: the fake stops writing `requests-<n>.log`; `requests.log`, which tests read, stays.
- **Packaging checks (`packaging.rs`)**: the crate manifest declares no `[[bin]]` for the fake service (and an
  `[[example]]` for it); after a supervised run the fake's working directory holds no `requests-*.log`. The SC-005
  release listing is taken from a fresh target directory (quickstart), because cargo never deletes stale artifacts
  such as an earlier `kitty-fake-service`.
- **Readiness race (FR-016)**: three integration tests through `Core::start` with a real child and an injected
  `PortPicker` (already public), each using a mode the fake service already has, so the fake needs no new mode
  (analysis U2): (a) `ready`: the fake answers the matching contract at once → `Ready`; (b) `never-ready`: the fake
  writes its launch record and never binds the port, so readiness never comes, with a short start budget →
  `BudgetSpent` (then the policy's give-up); (c) `exit-at-start`: the launched child exits at once without listening;
  the test's own server on the picked port answers the matching contract only after it has seen the child exit:
  `/proc/<pid>/stat` shows `Z`, or there is no `/proc/<pid>` entry any more because the supervisor's `wait()` already
  reaped it (pid from the `launch-<n>.json` record the fake writes before exiting) → the outcome is the exit. Each
  runs 100 times without failure (SC-008), under load. Op 004's unit test is not duplicated.
- **Scope of (c) (operator decision, PLAN-CORRECTNESS-1-003 (a))**: through `Core::start` the supervisor races the
  child's `wait()` first during every check and pause, so no public-path test can make an exit and a matching answer
  arrive at the same moment. The integration test covers "exit seen before the answer"; the same-moment tie stays with
  the existing unit tests of `supervisor/mod.rs` (spec Assumptions keep them). The operator confirmed this reading of
  User Story 6 scenario 5.

## R11. Timing evidence (constitution VIII)

`docs/ci.md` (Known flake) records a timing test that passed 10 of 10 alone and failed 2 of 5 proof legs under load,
and CI runs one gate with no retry. Each timing assertion's repeat evidence is therefore taken alongside a concurrent
full gate (quickstart), and its measured worst case is recorded here by the phase that adds it, against its threshold,
so review can see the margin.

| Assertion | Test | Threshold | Measured worst case under load |
|---|---|---|---|
| terminal status after a panic (SC-002) | `panic_status` | 1 s | 92.4 ms (phase 1, at ece4f6e2: 100 of 100 runs, 200 samples, median 37.3 ms; both cases, the `Discovery` case timed from `Core::start`, the `PortPicker` case from the panic) |
| JSON-led 4 MiB refusal (SC-003) | `parse_bound` 1 | budget + 100 ms | 205.6 ms against a 2 s budget (phase 3 review round 1, at d2df18eb, `evidence-parse_bound-round-1.log`); 164.8 ms at d48f3859 (median 76.6 ms) and 140.2 ms in the review round 2 fix round at 344ef33d (median 66.8 ms, `evidence-parse_bound-round-2.log`); each 100 of 100 runs under load |
| YAML-led pre-pass refusal | `parse_bound` 2 | budget + 100 ms | 229.1 ms against a 2 s budget (phase 3 review round 1, at d2df18eb, `evidence-parse_bound-round-1.log`); 158.3 ms at d48f3859 (median 78.8 ms) and 158.1 ms in the review round 2 fix round at 344ef33d, refused by the events pass (median 65.6 ms, `evidence-parse_bound-round-2.log`); each 100 of 100 runs under load |
| compact same-line block nesting (4 MiB of `- `) refused by the pre-pass | `parse_bound` 3 | budget + 100 ms | 193.0 ms against a 2 s budget at worst over the three documents (phase 3 review round 1, at d2df18eb, `evidence-parse_bound-round-1.log`); at d48f3859 92.5 ms for 4 MiB of `- ` (median 47.8 ms), the 129-level line 144.4 ms, the admitted 128-level line 51.7 ms; in the review round 2 fix round at 344ef33d 47.4, 43.8 and 40.4 ms (medians 19.2, 12.6 and 18.4 ms, `evidence-parse_bound-round-2.log`); each 100 of 100 runs under load |
| late matching parse → budget spent | `parse_bound` 4 | budget + 100 ms | 21.5 ms past the budget at worst (171.5 ms against the fixed 150 ms budget; median 163.6 ms). The fastest of three parses, measured before each start, was 1.75 s at least (11.7 times the budget; median 2.05 s, largest 3.02 s), against the required five times (phase 3 review round 1, at d2df18eb, 100 of 100 runs under load, `evidence-parse_bound-round-1.log`; it replaces the budget of half one measured parse, flaky under load in review round 1, R1-03) |
| nesting after a document marker or a byte-order mark refused by the pre-pass (`--- ` + 4 MiB of `[`; a BOM + 4 MiB of `- `) | `parse_bound`, review round 1 regression | budget + 100 ms | 120.2 ms and 123.3 ms against a 2 s budget (medians 43.4 ms and 44.3 ms; phase 3 review round 1, at d2df18eb, 100 of 100 runs under load, `evidence-parse_bound-round-1.log`; cases 1 to 3 in the same runs: 205.6, 229.1 and 193.0 ms at worst) |
| `%TAG` directives behind a blank first line refused by the token scan before libyaml's duplicate check (U19 (a); 8,192 directives, 121,780 bytes; checked only after the detail assertion) | `parse_bound`, review round 2, T030-R2 item 6 | fastest of three calls under 250 ms | 0.732 ms for the fastest of three calls (median 0.343 ms; phase 3 review round 2 fix round, at 344ef33d, 100 of 100 runs under load, `evidence-parse_bound-round-2.log`), about 340 times inside the bound. On the red commit 6626e15e the function failed on its detail assertion (`red-fix-2.log`): `yaml_serde` parsed the document `Ok` after libyaml's duplicate check, which the planner probe measured at 1.35 s unoptimised and which a fix relying on the events pass's backstop alone would also take |
| timer lateness during the scan (SC-004) | `owner_scan_blocking` | 50 ms | 5.3 ms (median 1.8 ms, at least 26 ticks due during each 300 ms scan; phase 3, at d48f3859, 100 of 100 runs under load) |
| leftover parse, slowest admitted 4 MiB document; shapes measured: staircase (128 lines, compact indicators carried onto deeper-indented lines, real nesting ≈8 Ki in that document; refused by the events pass's depth bound from T034-R2 on, U18 (b); the textual counter bounded no real nesting, analysis U18 P38-P41, so these rows hold for the shapes listed only), flow nesting held at 128 repeated to 4 MiB, 128 compact levels per line repeated to 4 MiB, and (review round 1) the same behind a document marker and after a byte-order mark, implicit pairs in flow sequences, duplicate keys holding flow nesting; record the worst shape beside the value | `leftover_parse` example, measured, not asserted | none (README known limit) | phase 3 review round 2 fix round, at 58b5009b plus the T041-R2 example, worst of 5 each, unloaded (`evidence-leftover-parse-test.log`, `evidence-leftover-parse-release.log`; every time includes the token scan and the events pass, so an admitted YAML-led document is scanned three times). **Bound**: the largest of the nesting worst case and the largest admitted expansions, which is the nesting worst case: content held at flow depth 127 (`x: ` + 127 `[`, `a,` repeated to 4 MiB, `parsed`), 31.97 s in the test profile and 6.33 s in release; it exceeds round 1's 7.91 s / 1.68 s and replaces them. The release figure depends on the machine: about 5.8 to 6.8 s (phase 3 review round 3, R3-02: single release runs of 5.81, 6.60 and 6.76 s on the reviewer's machine; operator decision phase 4 OP-02, phase 4 review round 2). Admitted nesting shapes (test / release): flow nesting held at 128 (`- ` and 127 `[`, repeated) 26.63 s / 3.00 s; behind a document marker (`--- [[[…]]],…]`) 15.67 s / 2.98 s; duplicate keys 22.21 s / 2.55 s; implicit pairs 11.07 s / 1.99 s; 128 compact levels per line 5.42 s / 1.42 s; after a byte-order mark 5.62 s / 1.41 s. **Largest admitted expansions**, each in its own process, found by raising n (n parsed, n + 1 refused): events, `a: &a ['',…]` / `b: [*a,…]`, n = 2,507 (6,290,063 events), 3.06 s / 0.64 s, peak 507 MB / 506 MB, n = 2,508 refused with the events detail; bytes, `a: &a [x,…]`, n = 2,048 (4,194,304 bytes), 7.56 s / 0.64 s, peak 455 MB / 454 MB, n = 2,049 refused with the bytes detail; one 4,096-byte scalar and n = 1,024 aliases, 237 ms / 9.6 ms, peak 16 MB / 15 MB, 1,025 refused with the bytes detail. **Peak of admitted alias-free documents** (phase 3 review round 3, R3-01, release, through `digest_of`; operator decision phase 4 OP-02, phase 4 review round 2): about 0.9 GB, measured 833 to 965 MB, at 4 MiB: flow depth 126 of implicit pairs (`a: b,`) 833 MB and of explicit keys (`? a,`) 965 MB, both `parsed`; above the about 0.5 GB of the largest admitted expansions, so the alias caps do not set the parse's worst-case memory. **Densest alias-free shape** (16,384 lines of 128 compact `?`, 6,275,074 events): admitted by the events pass, 4.76 s / 1.01 s, then `yaml_serde`'s "invalid type: map, expected a string key". **Refused blowups**: the R2-01 shape with `1` items grown to 4 MiB (n = 838,858) 2.25 s / 301 ms; P33 (a 2 MiB scalar and aliases to it filling 4 MiB) 763 ms / 117 ms; the seven-level billion laughs 0.24 ms / 0.04 ms; all with the bytes detail. **`%TAG`**, each refused by the token scan with `"%TAG directive"`: P36c (a 2 MiB prefix, `- !e!x 1` lines to 4 MiB) 95.6 ms / 15.2 ms at byte 0 and 95.9 ms / 15.1 ms behind `%YAML 1.2`; the four 4 MiB duplicate-check shapes, each in its own process with a 60 s limit, blank lead (318,915 directives) 0.44 ms / 0.09 ms, `%YAML 1.2` lead (253,258) 0.40 ms / 0.08 ms, comment lead (318,915) 0.40 ms / 0.14 ms, second document (318,915) 0.39 ms / 0.09 ms, peak 7.4 MB / 6.8 MB at most, against analysis U19's U18 (b) figures of 465 s, 323 s, 25.2 s (comment, 1 MiB) and 27.5 s (second document, 1 MiB) in release; the default-handle tag shape `k: [!!a,…,a]` (4 MiB, no directive) `parsed`, 4.40 s / 1.05 s, peak 212 MB / 211 MB. **The token scan's own cost** is inside the flow-depth-127 figure above (a scratch breakdown outside the repository, release: scan 1.34 s, events pass 1.28 s, `yaml_serde` 1.67 s). **Refused nesting** (U18 (b)), each with `"nesting deeper than 128"`: the staircase (1.41 MB) 1.49 ms / 0.20 ms and repeated (2.83 MB) 1.04 ms / 0.17 ms; the five U18 shapes (analysis P38-P41) grown to 4 MiB with `[` 27-40 ms / 3.1 ms. The review's alias figures (n = 2,000, 0.44 to 0.59 s, 0.30 GB; the 100 kB abort) are round-2.md's, for the code before the budget. Each restart under the policy can leave one more leftover parse. No automated test covers the alias shapes at size (analysis C5, accepted): a test at size would also run on the scaffold in `tdd-check.sh` check 3, where no budget exists |
| readiness race (SC-008) | `readiness_race` | 100 of 100 runs | 100 of 100 (phase 4, at 1cab4f6f, under load: the full gate ran in a loop alongside and completed 2 iterations with no failure; `evidence-readiness_race.log`). 100 of 100 again at the phase 4 review round 2 fix candidate 82336def, which reaches the fake through the dep-info locator of operator decision phase 4 OP-01, under load (the full gate looped alongside, 3 iterations, no failure; a whole run took 0.37 s to 0.48 s; `evidence-round-2-readiness_race.log`). Each run holds the three cases (a) `ready`, (b) `never-ready` with a 300 ms budget, (c) `exit-at-start` with the answer after the exit; a whole run took 0.38 s to 0.52 s. The only time assertion, (b)'s start ending no earlier than its budget, is a lower bound |
| retry drain (SC-006) | `retry_drain` | 100 of 100 runs | 100 of 100 (phase 3, at d48f3859, 100 of 100 runs under load) |
