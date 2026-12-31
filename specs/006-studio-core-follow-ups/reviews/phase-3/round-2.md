---
phase: 3
round: 2
reviewer: reviewer-renata
verdict: changes_requested
base: 6907b9e6364dff8d8900dc339d9daa25932b4283
head: 5670485f7e21393f098c6c79fccb1ef3ee9d8f45
tdd_check: pass
lenses: [rust-host, docs-hygiene]
---

# Phase 3 review, round 2

Tested candidate: 28d026fe. HEAD 5670485f differs from it only under `specs/006-studio-core-follow-ups/reviews/`
(`git diff 28d026fe 5670485f` outside that directory is empty), so every check below that ran at HEAD ran on the
candidate's code. Lenses come from `node tooling/speckit/bin/review-plan.mjs phase 3`: class `feature`, stack lens
`rust-host`, area lens `docs-hygiene`, with `ci-perf` dropped. Architect Andy does not apply
(`architecture-check.sh required` prints `{"applicable":false}`).

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R2-01 | blocking | contract-fidelity | rust-host | crates/studio-core/src/contract.rs:176-191; crates/studio-core/README.md:84-94; research.md R6 "Leftover work" | **Implementer's open item, aliases: this breaks US5 scenario 1, SC-003 and FR-007 as written.** The scenario says a large, pathological served document makes the start check fail within the remaining start budget. An alias document passes the pre-pass, and `yaml_serde` makes a copy of the anchor for every alias. The start check never fails: the host process aborts. I reproduced this through the production start path (`spawn_supervisor_with_hooks` with `SupervisorHooks::default()`, the `parse_bound` serving harness copied into a disposable `git archive` of HEAD and never committed). The served document was `a: &a [1,…]` / `b: [*a,…]` with n = 20,000 (100,015 bytes), the start budget was the default 10 s, the build was `--release`, and the address space was capped at 8 GB (`ulimit -v`). The test process died after 3.0 s with `memory allocation of 2359296 bytes failed` (SIGABRT, exit 134), and no `Ready`, `Crashed` or `Stopped` was published. With n = 2,000 (10 kB) the same harness gave `Stopped` after 414 ms. Peak RSS for a direct `digest_of` call in release: n = 2,000 → 0.30 GB, n = 4,000 (20 kB) → 1.18 GB, n = 8,000 (40 kB) → 4.69 GB and 7.9 s, n = 16,000 (80 kB) → abort under a 6 GB cap. The allocation error handler aborts the process, so the abort kills the host, not only a blocking-pool thread. This is not a regression: the base's `digest_of` (6907b9e6, contract.rs:157-165) reaches the same `yaml_serde` path. But phase 3 is the phase that claims US5 scenario 1 and FR-007, and operator decision PLAN-RUST-HOST-1-001 (a) covers nesting only, so nothing that has been decided covers this. The README's "about 100 kB … can exhaust memory" has no committed log. My figures show it is reached sooner. | An operator decision is needed before the phase can pass. Options: **(a)** extend the linear pre-pass to refuse alias nodes (`*name` outside quoted scalars and comments) as `Unparseable`, or anchors and aliases together. The pin and the service bundle are generated OpenAPI with no anchors (the pin is JSON), so only hand-written YAML that uses aliases would change outcome, to a final mismatch. Land it with a red test (the 100 kB document is refused by the pre-pass within budget + 100 ms). **(b)** cap aliases at a small count. Weaker: an anchor near 4 MiB times even 64 aliases is still hundreds of MiB, so the cap would also need a bound on anchor size, which a linear pass cannot measure exactly. **(c)** run the YAML parse in a child process with memory and CPU rlimits, killed at the deadline. This bounds every shape, including unknown ones, but needs a process, packaging and a new failure mode. **(d)** accept the gap in writing as a pre-existing known limit with a follow-up issue, and narrow US5 scenario 1 and SC-003 to nesting ("pathological nesting") so that the spec no longer claims it. Under (a), (b) or (c), also commit the measurement behind the README's memory figure. Under (d), correct the figure to the measured one (40 kB → 4.7 GB in release). |
| R2-02 | note | contract-fidelity | rust-host | crates/studio-core/src/contract.rs:468; research.md R6 refinement 3 | **Implementer's open item, `%TAG`: a follow-up, not a requirement breach.** The directive check is quadratic but uses only CPU, and memory stays flat (64,000 directives, 1.27 MB: 12.9 s in release, 13.7 MB peak; 8,000: 0.11 s). The start check still ends at the deadline (a `Transport(Timeout)`, then `BudgetSpent`), so FR-007, US5 scenario 1 and SC-003 hold. What it leaves is a leftover parse of over a minute in release at 4 MiB (the README extrapolation, consistent with 0.11 s → 3.1 s → 12.9 s for 8 k → 32 k → 64 k), which a `Runtime` drop waits for. That is the residual PLAN-RUST-HOST-1-001 objected to, so (a) does not fully meet the intent of SPEC-1-10. The README, R6 and R11 now state it accurately. | Put it to the operator with R2-01. The same pre-pass extension can refuse `%TAG` beyond a small count (or any `%TAG`), at no cost for generated bundles. Otherwise record it as a follow-up issue. |
| R2-03 | note | test-quality | rust-host | crates/studio-core/src/contract.rs:468 | The pre-pass still counts some single lines too low, against its own "never shallower on one line" (contract.rs:197). In a flow collection, libyaml treats `?` as an explicit key whether or not a blank follows. So `[?a` and `[?[` open an implicit pair that the `b'?' if node_start && is_blank_or_end(next)` arm does not count: `x: ` + `[?` × 100 (real depth about 200) is admitted, and `- ` + 127 `[` + `?a` reaches `yaml_serde`'s depth limit. The column-0 refinement (R6 item 5) also has an indented counterpart (`a:\n  b:\n  ` + 127 `- `, off by one). That is multi-line and inside R6's documented staircase allowance. Neither changes the time bound: these shapes repeated to 4 MiB took 0.66 to 1.00 s in release (worst of 3), under the published 1.68 s. | Count `?` in a flow collection as an explicit key whatever follows it, add the shape to the refused list in `parse_bound`, or narrow the doc comment. |
| R2-04 | note | docs-hygiene | docs-hygiene | research.md:371-373 (R11 rows for `parse_bound` 1 to 3) | The rows for cases 1 to 3 still give the d48f3859 worst cases (164.8, 158.3 and 92.5/144.4 ms). The round 1 runs at d2df18eb measured higher worst cases (205.6, 229.1 and 193.0 ms), which appear only inside the document-marker row. All of them are far inside budget + 100 ms. | Put the larger worst case in each row, or cite both runs there. |
| R2-05 | note | test-quality | rust-host | crates/studio-core/tests/parse_bound.rs:252-275 (`nesting_after_…_refused_within_the_budget`, line 256) | The 4 MiB timing regression (`--- ` + `[`, BOM + `- `) was added with the fix (befdafac), not in the red commit. The red commit fc0684d1 covers the same behaviour on small documents (refused by the pre-pass rather than by `yaml_serde`), and `red-fix-1.log` shows it failing for that reason, so the behavioural fix has a red test. | None required. |

## Contract fidelity

- **R1-01 fix** (`contract.rs:196-505`): a document marker (`---`/`...` at column 0, then a blank or the line end)
  resets the scanner and scans the rest of the line as a node start. A byte-order mark at column 0 counts as one
  column. Implicit pairs in flow sequences, the block indicators before a multi-line flow collection (`flow_base`) and
  a column-0 sequence under a column-0 key (`root_key`/`root_sequence`) are counted. The code matches R6 refinements
  1 to 5. I re-probed it with my own cases in a scratch crate outside the repository that calls the public
  `digest_of` on the candidate's code, in release. Of 71 hand-written shapes, the round 1 marker and BOM shapes
  (`--- [`, `--- !!seq [`, `%YAML 1.2` then `--- [`, `--- {`, BOM + 129 and 128 compact) and the implementer's three
  extra shapes (implicit pairs `[a: `, `["a":`, `[? `; `- [` continued on the next line, also after 60 `- `; the
  column-0 sequence under a column-0 key, also after a comment line, an anchor or a tag) are all refused by the
  pre-pass. So are my variants: `---` followed by CR, CRLF or a tab, `--- - [`, `--- ? - -`, `--- a: - -`, `...` then
  `--- [`, `%TAG` then `--- [`, `--- |` followed by a block and then nesting, flow mappings, `[{a: `, `[a: {a: `,
  multi-line implicit pairs, and quoted scalars with escapes before nesting. The only remaining depth under-counts are
  those in R2-03 and a BOM followed by `[`, which is JSON-led, so `serde_json`'s limit applies by design. A randomised
  single-line comparison of my own (2 × 300,000 and 4 × 500,000 generated documents, junk tokens mixed with deep runs,
  JSON-led and alias documents excluded) found one under-count shape, the `?` one in R2-03.
- **Deadline and leftover** (R6): unchanged from round 1 and correct for the check itself. The leftover parse is
  bounded for nesting (the measured worst is under the published figure, see Checks run) and not for aliases or
  `%TAG` (R2-01, R2-02).
- **R1-04 correction**: research.md R7 now records that `foreign_listener` goes through the probe race and that an
  exit during it gives `Exited`. That matches `supervisor/mod.rs` (unchanged since round 1).
- **New example and CI**: `crates/studio-core/examples/leftover_parse.rs` depends only on `studio_core` (no new
  crate in `Cargo.lock`). CI (`.github/workflows/ci.yml:93`) checks it in `clippy --all-targets` and links it in
  `cargo test --workspace`, but does not run it: cargo builds examples under `cargo test` without running them, and my
  workspace test log contains no line from it. Rebuilding it after a touch took 0.28 s (dev profile). It adds no CI
  job and no runtime. It writes nothing and needs no network.
- **Docs hygiene**: no sandbox, home or temporary path in the changed files or the new evidence logs. `npm run
  hygiene` reports 0 findings.

## Test quality

- `red-fix-1.log` (fc0684d1, `fix-1` in `red-commits`): `nesting_after_a_document_marker_or_a_byte_order_mark_is_refused_by_the_pre_pass`
  fails, listing every shape as reaching `yaml_serde` ("recursion limit exceeded", "more than one document", and so
  on) instead of the pre-pass refusal. That is missing behaviour, not a setup error. The admitted-side test passes
  on the red commit, as a guard should.
- `git diff fc0684d1 HEAD -- crates/studio-core/tests/`: the red test is unchanged. The changes are the 4 MiB timing
  regression (R2-05) and the case 4 rewrite. Case 4 is stricter: a fixed 150 ms budget, a document whose fastest of
  three parses must be at least 5 × the budget, the digest asserted to match the pin on every parse, and the same
  outcome assertions (`Crashed`, `CAUSE_BUDGET`, no `CAUSE_BUDGET_503`).
- The admitted-side test (`parse_bound.rs:505-529`) uses `if let Err` to accept either success or a non-pre-pass
  error. That is the property under test (not refused by the pre-pass), not a skipped assertion.
- R1-03 checked independently: case 4 under load (see Checks run) never came near flaking. The fastest parse was at
  least 1.88 s (12.5 × the budget), and the worst outcome was 169.9 ms against the 150 ms budget + 100 ms.

## Checks run

| Command | Candidate | Result |
|---|---|---|
| `cargo fmt --all --check` | 5670485f (code of 28d026fe) | exit 0 |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` (fresh target dir) | 5670485f | exit 0 |
| `cargo test --workspace --frozen` (same fresh target dir) | 5670485f | exit 0: 280 passed, 0 failed, 1 ignored |
| `npm run hygiene` | 5670485f | exit 0, 0 findings, sync-check in sync |
| `.specify/extensions/story/scripts/tdd-check.sh 3` (separate `STORY_CARGO_TARGET_DIR`) | 5670485f | `pass`, `problems: []`, `head` 5670485f. The rewritten `tdd-check.json` and `check-*.log` files are left uncommitted in this directory for the orchestrator to commit |
| `parse_bound` test binary, 30 runs under a concurrent `cargo test --workspace` loop (9 load iterations, all exit 0) | 5670485f | 30 of 30 passed (8 tests each). Case 4: worst outcome 169.9 ms (budget 150 ms), fastest parse at least 1.88 s. Cases 1 to 3 and the marker/BOM refusals: worst 135.8 ms against a 2 s budget |
| `cargo run -p studio-core --example leftover_parse --frozen --release`, then without `--release` (unloaded) | 5670485f | Every figure in `evidence-leftover-parse-{release,test}.log` reproduced at or below the committed value. Worst nesting shape: 1.51 s release (marker form), 6.58 s test profile (duplicate keys). `%TAG` 8,000: 98 ms / 1.50 s. Aliases 2,000: 440 ms / 2.44 s |
| published figures against committed logs (README "Known limits", R6, R11, `round-1-fixes.md`) | 5670485f | 7.91 s, 1.68 s, the `%TAG` and alias timings, case 4 (100 of 100, 171.5 ms, 1.75 s) and release case 4 (925 ms) each have a committed log. The "about 190,000 fit in 4 MiB … over a minute" is stated as an extrapolation. "About 100 kB … can exhaust memory" has no log (R2-01) |
| pre-pass shape probe and randomised comparison (scratch crate outside the repo, never committed) | 28d026fe code | see Contract fidelity, R2-03 |
| 4 MiB timing of the R2-03 shapes and the indented key/sequence staircase, release, worst of 3 | 28d026fe code | 0.66 to 1.00 s; staircase 6 ms (stops at the depth limit) |
| alias and `%TAG` memory and time, release (`digest_of` direct, and the production start path in a disposable `git archive` copy) | 28d026fe code | R2-01, R2-02 |
| example build cost | 5670485f | 0.28 s incremental rebuild; not run by `cargo test` |
| 100-run repeats | not run | my repeat is 30 runs; the 100-run evidence is the implementer's at d2df18eb (`evidence-parse_bound-round-1.log`) |

## Earlier findings

- **R1-01 (pre-pass under-counts after a marker and a BOM): resolved.** fc0684d1 is the red commit and befdafac the
  fix. Every round 1 shape and each of the three extra under-counts the implementer found is refused by the pre-pass,
  which I re-probed independently (Contract fidelity). `--- ` + 4 MiB of `[` is now refused in milliseconds; before
  the fix it ran 12.8 to 20.7 s. The residual single-line `?` shape (R2-03) does not reach the time bound R1-01 was
  about.
- **R1-02 (published leftover bound wrong and without logs): resolved for nesting.** The README and R11 quote 7.91 s
  and 1.68 s with committed logs (`evidence-leftover-parse-test.log`, `-release.log`), and the marker and BOM shapes
  are among the measured shapes. My re-run reproduces the figures, and no shape I built exceeds them. Both texts now
  state that each restart can leave one more leftover parse. The alias memory sentence has no log and understates
  the effect (R2-01).
- **R1-03 (case 4 flaky under load): resolved.** The fixed budget and a document slow by construction come with a
  positive control on the factor. 30 of 30 runs under load passed with at least a 12.5 × margin.
  `evidence-parse_bound-round-1.log` records 100 of 100.
- R1-06 (case 4 failing under `--release`) is resolved by the same change (`evidence-parse_bound-release.log`). R1-04's
  note is corrected in research.md R7. R1-05, R1-07 and R1-08 needed no change.
