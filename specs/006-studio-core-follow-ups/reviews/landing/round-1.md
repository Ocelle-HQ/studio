---
scope: landing
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 5d2930a83ac6a1eaae55432966adcdca7d202a60
head: 0ffd283f9c38d15aedc63a8fdf02c7a150c97688
tdd_check: pass
lenses: [rust-host, ci-perf, docs-hygiene]
---

# Landing review, round 1

Change under review: the integrated diff `origin/main...HEAD`. `origin/main` is 5d2930a8, the merge base is 49948b7f,
and the candidate is 0ffd283f (pushed, branch `claude/w1-design-rust-006-core`, PR #91). `git merge-tree --write-tree
origin/main HEAD` exits 0. Class `feature`, areas and lenses rust-host, ci-perf and docs-hygiene (`review-plan.mjs
current`). `architecture-check.sh required` prints `{"applicable":false}`, so no architecture receipt is bound.
`units.sh --require-all` gives `{"ok":true,"phases":[1,2,3,4],"problems":[]}`, and `units.sh` gives `[]`. The committed
`tdd-check.json` of each of the four phases is `pass`, so `tdd_check: pass`.

This is one fresh pass over the whole. It does not re-review each phase. The substantive change is in
`crates/studio-core`:
- the route classifier (`src/routes.rs`), with the pass-through test shared with it (`src/forward.rs`);
- the panic watcher, the retry drain, the transient spawn retry, the ownership probe off the async workers and the
  pin-unreadable mapping (`src/supervisor/mod.rs`);
- the bounded contract parse (`src/contract.rs`), with its libyaml-rs pre-pass;
- the stream accessors (`src/sse.rs`) and `loopback` returning a `Result` (`src/endpoint.rs`);
- the fake service as an example, with its locator in `tests/common/mod.rs`;
- twelve new test files, and the two READMEs.

The only code finding that blocks is the missing CI evidence (L1-01). The code needs no change. Every other row is a
follow-up note.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| L1-01 | blocking | other | ci-perf | GitHub Actions runs [52848089011](https://github.com/Ocelle-HQ/studio/actions/runs/52848089011) (head 0ffd283f) and [52847979927](https://github.com/Ocelle-HQ/studio/actions/runs/52847979927) (head 2435b4fd) | CI never ran for the candidate. In both runs every job is `completed / failure` about 2 s after it started, with zero steps, and `Gate: proof` is `skipped`. The orchestrator relays the runner message "The job was not started because your account is locked due to a billing issue". That is an infrastructure block, not a code result, so it is recorded as **not run**. It is neither green nor red. I ran the gates for the surfaces this PR changes locally (Checks run), and all of them pass. These were **not run** anywhere for 0ffd283f: `Gate: contract`, `mission-shell`, `eslint`, `stylelint`, `no-io`, `data-driven`, `manifest` and `vendor`; the proof legs other than `rust`; the proof coverage and assembly; and `pnpm test:scripts` (part of `Gate: hygiene`). The PR changes none of the surfaces those gates cover, but that is reasoning, not evidence. No operator acceptance of this gap was given in writing. | Get a green CI run on the candidate (or on its folded or merged successor) and record its link. Round 2 checks only this. Alternatively, record the operator's written acceptance of the gap. No code change. |
| L1-02 | note | other | ci-perf | `crates/studio-core/src/contract.rs:217`, `:830`; `crates/studio-core/README.md:98-115` | The pre-pass admits some 4 MiB YAML-led documents whose parse is slow. My probe: a 4 MiB block sequence of flow nests at total depth 128 is admitted, and `digest_of` takes 2.80 s in a release build (one run, on this machine). In `check_contract` the deadline still bounds the outcome (`Actual::Transport(Timeout)`, budget spent), but the parse goes on in the blocking pool. Each restart can add one more such parse. The crate README already states this limit, with a worse measured shape (6.33 s release, 32 s unoptimised). So this is documented behaviour, not a defect against FR-007 or SC-003. | Optional follow-up: lower the YAML-led depth limit, or put a cost bound on admitted documents, if the hosts ever see this. Not for this PR. |
| L1-03 | note | test-quality | ci-perf | `crates/studio-core/tests/parse_bound.rs:32`, `:161`, `:203` | `parse_bound` is the slowest test binary (19.8 s unoptimised, here). Its start-budget cases assert on wall-clock time that the outcome came within the budget (2 s) + 100 ms. That is SC-003 itself, but on a loaded shared runner 100 ms of scheduling slack is thin. The phase evidence holds repeated passing runs, and the local run passed. | Follow-up: watch the first real CI runs. If it flakes, run the timing cases serially, or measure from the supervisor's own clock. |
| L1-04 | note | docs-hygiene | docs-hygiene | `crates/studio-core/src/endpoint.rs:41`; `specs/006-studio-core-follow-ups/plan.md:57`; `triage/006-studio-core-follow-ups.md:10`; `README.md`, `crates/studio-core/README.md` | `ServiceEndpoint::loopback` now returns `Result<ServiceEndpoint, EndpointError>`: a semver-major change (FR-011). `plan.md:57` records it, but the triage record still says `semver: minor`, and neither host-facing README says that the signature changed. No caller outside `studio-core` exists (`apps/` and `crates/studio-stub` do not call it), and the crate is `publish = false`, so no host breaks. The spec's Assumptions put that record in the PR. | In landing §3, write the major item into the PR body. Optional: one line in the crate README's host guidance. |
| L1-05 | note | docs-hygiene | docs-hygiene | `crates/studio-stub/src/lib.rs:328` | `RUSTDOCFLAGS="-D warnings" cargo doc --workspace --no-deps` fails on a private intra-doc link in `studio-stub` (`accept_error_is_fatal`). This PR does not touch `studio-stub`, so the failure is already on main, and CI does not run `cargo doc`. `cargo doc -p studio-core` under `-D warnings` is clean, including the new intra-doc links in `lib.rs` and `contract.rs`. | Optional op on main: make the link plain text or the item public in docs. Not for this PR. |

## Contract fidelity

- **Bounded parse and the libyaml-rs wrapper (FR-007).** I checked the events pass against `yaml_serde` 0.10.7's own
  loader (`src/loader.rs`) and its single-value entry (`src/de.rs` `de`):
  - **Anchor ids.** Ids are given out as `anchors.len()` before the insert, so a reused name keeps the map size and the
    next new anchor takes over that id. `Budget::anchor` does exactly the same (`names.len()`), and it refuses only when
    the taken-over slot was already resolved by an alias. A slot that is replaced before any use resolves in both to
    the later node, and the budget counts that node. My probe of this case parses, as it should.
  - **Nested takeover.** An inner anchor takes over the id of the open collection that holds it. The budget keeps the
    outer collection's size, while `yaml_serde` binds the inner node, which is part of the outer one. So the budget
    over-counts, which is fail-closed.
  - **Documents.** `yaml_serde` loads two documents (the second only to report `MoreThanOneDocument`) and replays only
    the first. The pass counts depth over both, and the alias budget on the first only.
  - **Unknown alias and libyaml error.** The loader ends the document there, deserialises what it has, and then
    returns the error. The pass has already budgeted every event before that point, so `Admit` there is safe.
  - **Tags.** Tags are borrowed (`&'document str`), and a non-core tag goes to `visit_enum`, which
    `serde_json::Value` refuses at once. So the alias replay of a long tag does not amplify; that is why only `%TAG`
    needs refusing.
  - **Token scan.** Token depth never exceeds event depth (indentless sequences and flow single pairs open events
    without tokens). So a scan that stops at token depth 129 never hides a `%TAG` that the events pass would not refuse
    at the nesting first.
  - **JSON-led routing.** It uses the stripped BOM and ASCII whitespace. The YAML side gets the original bytes, and
    libyaml skips the BOM itself. A YAML flow mapping led by `{` is now refused as JSON, which is the FR-007 wording.
  - **The `unsafe` module.** Every block has a `SAFETY` comment (`deny(clippy::undocumented_unsafe_blocks)`,
    `deny(unsafe_op_in_unsafe_fn)`). The parser is boxed and never moves after `yaml_parser_initialize`. The input is
    borrowed for the parser's life through `PhantomData`. Each token and event slot is zero-initialised (a valid
    `NO_TOKEN`/`NO_EVENT`) and deleted in `Drop` on every path. The union members read match the event type, and
    anchor pointers are copied before the event is deleted.
  - **Deadline.** One `timeout_at` deadline covers the fetch and the parse (`contract.rs:830`). A timed-out parse is
    `Transport(Timeout)`, which the README states.

  My probes, run in release in a throwaway crate outside the repository:
  - a self-alias, refused (events);
  - a 1 MiB scalar replayed 4 times, which is exactly the byte cap and is admitted;
  - the same replayed 5 times, refused (bytes);
  - `%TAG` in document 2, refused;
  - depth 129 by block mappings, refused;
  - a BOM before JSON, parsed;
  - `{a: 1}`, refused as JSON;
  - a form feed before `{`, refused, which is fail-closed.
- **Supervisor (FR-005, FR-006, FR-009, FR-010).**
  - **Panic watcher.** The watcher owns the machine's `JoinHandle` through `AbortOnDrop` (`supervisor/mod.rs:255`).
    Dropping the handle aborts the watcher, which aborts the machine, whose child guard then kills the group (A-05
    kept). A panic publishes `Stopped` + `SupervisorPanicked` once, with the last generation. `stop()` returns
    `Err(SupervisorPanicked)` through the `??`, and `retry()` reaches no receiver.
  - **Retry drain.** The drain (`:465`) runs before every `Stopped` publish. It drops queued retries and keeps stop and
    quit in order. On the quit path (`:504`) the kept commands' acks are dropped when the machine exits, exactly as
    `rx` dropped them before this change. So that is not a regression.
  - **Transient spawn retry.** It is exactly one retry, for `ETXTBSY`/`EAGAIN` only.
  - **Pin unparseable.** A "pin unparseable" outcome now maps to the same `PinUnreadable` mismatch the facade
    publishes.
- **Pass-through refusal rule and classifier (FR-001).** `pass_through_accepts` (`forward.rs`) is the prefix check,
  `is_safe_target` and the same `http::Uri` parse that `Request::builder().uri()` does. `forward` returned the same
  `InvalidParameter("path_and_query")` for a URI parse failure before, so the pass-through is unchanged. `classify`
  calls the same predicate, so "classifies, therefore accepted" holds by construction. The route table has no two
  templates that fit one path, and `routes_classify.rs:72` enforces that for future tables.
- **Fake-service locator (FR-013, FR-014).** A default release build lists `studio-desktop`, `studio-dashboard` and
  `studio-stub`, and `release/examples` is empty. `cargo test --workspace` builds the example (`Gate: rust` runs exactly
  that). The locator fails closed: it refuses a missing fake, a missing or unreadable dep-info file, and a fake older
  than any listed input, by name. The two `claims.rs` copies are kept byte-equal by `tests/packaging.rs:66`.
  `check_claim_dir` uses `mkdir` with mode 0700 and `symlink_metadata`, and refuses a link, a non-directory, a foreign
  owner and group or other write bits.
- **Public API and semver.** Everything is additive except `loopback` (L1-04). `DegradedReason` and `Actual` were
  already `#[non_exhaustive]`, and `RouteMatch` is new and `#[non_exhaustive]`. `ChangeStream` gains a private field and
  two accessors. `SupervisorHooks`, `spawn_supervisor_with_hooks` and `routes::all_operations` are `#[doc(hidden)]`, as
  `contracts/rust-api.md` lists. `connection_state_hint` gains the `(Stopped, SupervisorPanicked)` row, with no new
  shell string. No `contracts/` file changes. The new direct dependency `libyaml-rs =0.3.0` was already locked
  through `yaml_serde` (the `Cargo.lock` diff only adds it to `studio-core`'s dependency list), and the supply-chain
  gate passes.

## Test quality

The merge base has 246 `#[test]`/`#[tokio::test]` functions and HEAD has 309. None was removed: the diff deletes no test
attribute. The changes to existing tests are mechanical:
- `loopback(p)` became `try_from(SocketAddr)` plus `expect`;
- `CARGO_BIN_EXE_…` became `fake_service()`.

No assertion is loosened. The only `#[ignore]` is the NFR-003 latency measurement, unchanged from main. I found no
conditional assertion or silent skip in the new files. The one early `return` (`parse_bound.rs:97`) is in the
test's HTTP server loop.

The new tests assert observable behaviour through the public API or the hidden seams. For example,
`owner_scan_blocking.rs` measures timer lateness on a current-thread runtime while an injected 300 ms probe runs.
`routes_classify.rs` ties the classifier to `forward` both ways. Each phase's red evidence is committed and `tdd-check`
is `pass` for all four phases.

## Checks run

All local checks ran on candidate **0ffd283f9c38d15aedc63a8fdf02c7a150c97688**, with a fresh cargo target directory
outside the repository. The tree was clean before and after.

| Check | Result |
|-------|--------|
| `cargo fmt --all -- --check` | pass |
| `cargo clippy --workspace --all-targets -- -D warnings` | pass |
| `cargo test --workspace` | pass: 308 passed, 1 ignored (NFR-003 latency, as on main), 0 failed |
| `cargo test --workspace --doc` | pass |
| `cargo build --release --workspace`, then listing `target/release` | pass: no `studio-fake-service`, and `examples/` is empty (SC-005) |
| `RUSTDOCFLAGS="-D warnings" cargo doc -p studio-core --no-deps` | pass |
| `RUSTDOCFLAGS="-D warnings" cargo doc --workspace --no-deps` | fail in untouched `studio-stub`, already on main (L1-05); not a CI gate |
| `npm run hygiene` (`sync-check.mjs` + `check-hygiene.mjs`) | pass, 0 findings |
| `npm run test:terminology` | pass |
| `node scripts/supply-chain/check.mjs --online` | pass (63 crates at least 14 days old, 0 entries) |
| `node scripts/gate-proof.mjs leg --gate rust` | pass: "rust proven (clean 0, planted 1)" |
| `git merge-tree --write-tree origin/main HEAD` | exit 0 |
| `units.sh --require-all`, `units.sh` | ok, `[]` |
| `pnpm test:scripts`; gates contract, mission-shell, eslint, stylelint, no-io, data-driven, manifest and vendor; the other proof legs; proof coverage and assembly | **not run** (L1-01) |
| GitHub CI, runs 52848089011 (0ffd283f) and 52847979927 (2435b4fd) | **not run**: jobs were not started (account billing lock, an infrastructure block); not counted as a result (L1-01) |

## Earlier findings

None. This is the first landing round. Every phase has an approved phase review under `reviews/phase-N/`.
