---
phase: 3
round: 3
reviewer: reviewer-renata
verdict: approved
base: 6907b9e6364dff8d8900dc339d9daa25932b4283
head: 1b741e10e6ac287df3680ea6d3b171ca54bc26d6
tdd_check: pass
lenses: [rust-host, docs-hygiene]
---

# Phase 3 review, round 3

Tested candidate: 1b741e10 (HEAD). It differs from the fix round's code commit 889aa31c only in the red/green check
outputs under `reviews/phase-3/`. Lenses come from `node tooling/speckit/bin/review-plan.mjs phase 3`: class `feature`,
stack lens `rust-host`, area lens `docs-hygiene`, with `ci-perf` dropped. Architect Andy does not apply
(`architecture-check.sh required` prints `{"applicable":false}`). The change under review in this round is the
round 2 fix round: 6626e15e (red), 58b5009b, 71365e13 and 344ef33d (green and docs), 889aa31c (fix note), plus the
operator-approved spec, plan and tasks updates (approvals.md, 2026-12-30).

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R3-01 | note | docs-hygiene | rust-host | crates/studio-core/README.md:115-117; research.md R11 leftover-parse row | The README gives a peak of "about 0.5 GB" for the largest admitted alias expansions and 0.21 GB for the tag shape, but no peak for admitted alias-free documents. Those go higher. In release, through `digest_of` on the candidate's code, 4 MiB at flow depth 126 of explicit keys (`? a,`) peaked at 965 MB, and of implicit pairs (`a: b,`) at 833 MB, both `parsed`. A host could read 0.5 GB as the parse's worst-case memory. This is not a requirement breach: FR-007 bounds the parse in time, and the plan derives both caps as "about twice the alias-free work". | Optional: in R11 and the README, give the alias-free peak (about 1 GB at 4 MiB) beside the alias figures. |
| R3-02 | note | other | rust-host | crates/studio-core/README.md:114-115; research.md R11 | The published worst case of 6.33 s (release, worst of 5) for content held at flow depth 127 is machine-dependent. On this machine three single runs of the same shape took 5.81, 6.60 and 6.76 s in release. None of the eight other admitted 4 MiB shapes I built beat it (2.27 to 4.36 s). The bound and the shape stand, and only the absolute figure varies by machine. | None required. Optionally, say that the figure was measured on one machine. |

## Contract fidelity

- **Order of checks** (`contract.rs:217-236`): JSON routing, then `libyaml_events::tag_directive_ahead`, then
  `events_pass`, then `yaml_serde::from_slice`, with nothing else changed. This matches plan § Operator decisions
  R2-01 and R2-02 (Order of checks, U19 (a)) and tasks T034-R2 item 2.
- **Token scan** (`contract.rs:551-596`): it refuses at `YAML_TAG_DIRECTIVE_TOKEN`. It stops at STREAM-END or
  NO-TOKEN, at a DOCUMENT-START once `opened` is set, at the collection-start token that makes the depth 129, and at a
  scan failure. `opened` is set by every token other than STREAM-START and VERSION-DIRECTIVE, and the depth never goes
  below 0. This is exactly the U19 bullet. Nothing else of a token is read.
- **Events pass and budget** (`contract.rs:238-453`): I checked it against `yaml_serde` 0.10.7's `loader.rs` L44-128 in
  the local registry. The loader takes `id = anchors.len()` before the insert and writes `aliases[id]` at the node's
  start event, so the final map binds the last anchor written to an id. `Budget::anchor` takes the id the same way and
  refuses the overwrite of a used slot (`REUSED_ANCHOR`). An alias to an `Open` slot gives the events detail. A
  collection's size is its own events and bytes since its start plus the change in the total over the same span. The
  events cap is checked before the bytes cap. The first document is counted from its DOCUMENT-START to its
  DOCUMENT-END. Depth is checked over two documents and before `budget.start`. The pass admits at the second
  DOCUMENT-END, at STREAM-END, at an unknown alias and at a libyaml error. One case the plan covers only in its prose:
  an inner anchor that takes over its enclosing collection's slot is bound to the inner node in `yaml_serde`, and the
  pass's end event then raises the slot to the enclosing size. That only over-counts.
- **Unsafe wrapper**, the review focus of `round-2-fixes.md`, read line by line (`contract.rs:461-709`):
  - each parser lives in a `Box<MaybeUninit<yaml_parser_t>>`, so its address is stable when the `Parser` value moves;
  - `PhantomData<&'input [u8]>` ties the input borrow to the parser;
  - `Drop for Parser` calls `yaml_parser_delete`, and it runs only on a `Parser` built after a successful
    `yaml_parser_initialize`;
  - `TokenSlot` and `EventSlot` start zeroed and delete in `Drop`, so each token or event is freed before the next
    loop iteration or `next()` call, and on every early `return`, the `.fail` paths included;
  - anchor and alias names are copied (`CStr::to_bytes().to_vec()`) before the slot drops;
  - the DOCUMENT-START check compares the two pointers only;
  - every `unsafe` in the file is inside the submodule (lines 461-709; the two at 455-456 are doc text), and each block
    has a `// SAFETY:` comment.

  The two denies sit at lines 462-463, and `evidence-round-2-unsafe-lint.log` shows both negative runs failing as
  required. I found no soundness problem.
- **My boundary probes**, run on a disposable `git archive` copy of HEAD under the scratch directory, never committed.
  The copy added one hidden function that returns the pass's own and total counts; the counting code itself was
  unchanged.
  - *Randomised alias budget*: 800,000 generated documents (seeds 1 to 4, 200,000 each). They used reused names, inner
    anchors over an enclosing name, aliases to open and closed nodes, and nested flow collections. For every document
    the pass admitted and `yaml_serde` parsed (about 85,000), the expanded `serde_json::Value` had no more events than
    own − aliases + counted total, and no more string bytes than the counted bytes plus the document size. No admitted
    document hit `yaml_serde`'s recursion or repetition limit. That would have meant a self-reference the pass missed.
  - *Depth stop*: 15,000 documents with 120 to 140 openers in random mixes (compact `- `, `? `, keys on deeper lines,
    `[`, `{a: `, `[a: `, `[? `, line breaks in flow), each followed by `...` and 30,000 distinct `%TAG` directives.
    This tests whether the scan can stop at depth 129 while the events pass admits, which would let libyaml run its
    quadratic duplicate check. No document took more than 150 ms. The outcomes were `"%TAG directive"`,
    `"nesting deeper than 128"` or an earlier libyaml or type error.
  - *Round 2's R2-01 reproduction*: the 100 kB document `a: &a [1,…]` / `b: [*a,…]`, n = 20,000, which aborted the host
    in round 2, is now refused with `"alias expansion over 4194304 bytes"` in 20 ms with a 3 MB peak (release, 8 GB
    `ulimit -v`). n = 2,048 with `x` items parses in 0.99 s with a 446 MB peak. n = 2,049 is refused in 1 ms. These
    match the R11 figures.
  - *R2-03 shapes*: `x: ` + `[?` × 100, `- ` + 127 `[` + `?a` and `a:\n  b:\n  ` + 127 `- ` are each refused with
    `"nesting deeper than 128"`. The fix note claimed this.
  - *Other edge cases*: `\u{FEFF}%TAG …` keeps libyaml's scanner error. `...` then `---` then a directive gives "did
    not find expected node content". A third-document directive gives "more than one document". Each matches plan
    U19.
- **Spec, plan and tasks changes**: FR-007 and US5 scenario 1 were amended to the decided design, and the spec, plan
  and tasks gates were re-approved by the operator on 2026-12-30 (approvals.md). contracts/rust-api.md § Host guidance
  and the README "Host guidance" paragraph list the same five details. Every task of `## Phase 3:` is ticked, the
  review round 2 items T030-R2 to T042-R2 included, and each one's work is present.
- **Dependency**: `libyaml-rs = "=0.3.0"` is exactly pinned with its publication comment. `Cargo.lock` gains only
  `"libyaml-rs",` in studio-core's list and no package. The supply-chain log passes with 0 entries.
- **Docs hygiene**: the changed docs, the new evidence logs and the rewritten `check-*.log` files contain no sandbox,
  home or temporary path. `npm run hygiene` reports 0 findings.

## Test quality

- `red-fix-2.log` (6626e15e, `fix-2` in `red-commits`): all six functions fail on assertions:
  - the five new ones, and the adjusted round 1 function, which still gives `TOO_DEEP` for the five libyaml-error
    documents;
  - `a_tag_directive…`: `None` against `Some("%TAG directive")`;
  - `laughs()`: "repetition limit exceeded" against the bytes detail;
  - `laughs() + deep()`: `TOO_DEEP` against `BYTES`;
  - function 6: `None` against `TAGS` on run 0.

  Each failure is missing behaviour. None is a setup error, an abort or a signal.
- `git diff 6626e15e HEAD -- crates/studio-core/tests/` is empty, so no test changed after its red commit.
- Every assertion is on the observable `digest_of` detail or digest. `not_refused_by` passes on `Ok` or on another
  detail. That is the property under test (not refused by these checks), not a skipped assertion. Each guard list sits
  next to an exact-detail refusal of the same shape family, so a pass that refused nothing would fail. Function 6
  asserts the detail before any timing, and its time bound has a margin of several hundred times (R11: 0.732 ms worst
  of the fastest-of-three under load, against 250 ms).
- The alias shape at size has no automated test. Analysis C5 accepted this, with the `leftover_parse` example as the
  evidence. A test at size would run on the scaffold in `tdd-check.sh` check 3 and could exhaust memory there. I accept
  that reasoning and re-ran the shape myself (Contract fidelity).

## Checks run

| Command | Candidate | Result |
|---|---|---|
| `cargo fmt --all --check` | 1b741e10 | exit 0 |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` (fresh target dir) | 1b741e10 | exit 0 |
| `cargo test -p studio-core --frozen` (same fresh target dir) | 1b741e10 | exit 0. Every binary passed, `parse_bound` 13 of 13 in 18.6 s; 1 ignored (`latency`, as on base) |
| `cargo test --workspace --frozen` | 1b741e10 | exit 0: 285 passed, 0 failed, 1 ignored |
| `npm run hygiene` | 1b741e10 | exit 0, 0 findings, sync-check in sync |
| `.specify/extensions/story/scripts/tdd-check.sh 3` (separate `STORY_CARGO_TARGET_DIR`) | 1b741e10 | `pass`, `problems: []`, `head` 1b741e10. Base: exit 2, E0432 only (`spawn_transient.rs`), counted as compile-red. Scaffold exit 1, head exit 0, red commits phase, fix-1 and fix-2 each exit 1. The committed `tdd-check.json` recorded 889aa31c, so I re-ran the check. A first run was stopped at the 1 h background limit before it wrote `tdd-check.json`. The second, complete run rewrote `tdd-check.json` and the six `check-*.log` files, which are left uncommitted in this directory with this review |
| randomised alias-budget probe, depth-stop probe, R2-01 reproduction, R2-03 shapes, 4 MiB admitted-shape timings and peaks (release; disposable copy of HEAD, never committed) | 1b741e10 code | see Contract fidelity, R3-01 and R3-02 |
| `leftover_parse` example, full re-run | not run | I timed the worst admitted shape and the alias boundary directly instead (R3-02). Round 2 reproduced the example's earlier figures, and the new figures are the implementer's (`evidence-leftover-parse-{test,release}.log`) |
| `parse_bound` 100 runs under load | not run | the implementer's 100 of 100 at 344ef33d (`evidence-parse_bound-round-2.log`) is the repeat evidence. The test code is unchanged since then, and my single run passed |
| supply-chain gate online | not run | the implementer's log (`evidence-round-2-supply-chain.log`, 0 entries) and CI's gate. The lockfile diff, which I checked, adds no package |

## Earlier findings

- **R2-01 (blocking; alias expansion aborts the host): resolved.** It is fixed under operator decision R2-01 option (b),
  refined and weighted (U15 (a), I23, I25), with red test 6626e15e (`fix-2`). The pass counts replayed events and bytes
  as `yaml_serde` binds them, which I checked against the loader source. My randomised probe found no under-count. The
  round 2 reproduction document is now refused in 20 ms instead of aborting. The README no longer has the unsupported
  "about 100 kB … can exhaust memory" sentence. Its alias figures come from committed logs, and round 2's figures are
  attributed to `round-2.md` in R11.
- **R2-02 (note; `%TAG`): resolved.** Every `%TAG` directive in the first two documents is refused at its token, before
  libyaml's duplicate check (U16, U19 (a)). My depth-stop probe found no path to the duplicate check.
- **R2-03 (note): resolved** by U18 (b). Depth is counted on libyaml's events, and the three shapes are refused.
- **R2-04 (note): resolved.** R11's rows for `parse_bound` 1 to 3 now give 205.6, 229.1 and 193.0 ms and cite every
  run.
- **R2-05 (note)**: no change was required, and none was made.
