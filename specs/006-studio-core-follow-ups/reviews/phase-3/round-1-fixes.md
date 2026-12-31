# Phase 3, review round 1: fixes

Review: `round-1.md` (changes_requested). Red commit: fc0684d1 (`fix-1` in `red-commits`, `red-fix-1.log`).
Implementation: befdafac (pre-pass and case 4), d2df18eb (the `leftover_parse` measurement example), 28d026fe (README,
research.md, quickstart). Tested candidate: 28d026fe.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | fixed | `nesting_after_a_document_marker_or_a_byte_order_mark_is_refused_by_the_pre_pass` (fc0684d1; red on every listed shape, see `red-fix-1.log`) | `crates/studio-core/src/contract.rs` (`NestingScan`); regressions in `crates/studio-core/tests/parse_bound.rs`: the admitted side (128 levels after a marker, 127 after a BOM or under a column-0 key, BOM + `---` read as a plain scalar) and `--- ` + 4 MiB of `[` and BOM + 4 MiB of `- ` refused within budget + 100 ms |
| R1-02 | fixed (open item below) | none: docs and evidence | `crates/studio-core/README.md` (Known limits), research.md R6 (Leftover work) and R11 (leftover row), `crates/studio-core/examples/leftover_parse.rs`, `evidence-leftover-parse-test.log`, `evidence-leftover-parse-release.log` |
| R1-03 | fixed | none: test-quality finding, the test is strengthened in befdafac | `crates/studio-core/tests/parse_bound.rs` case 4; research.md R6 (case 4) and R11; `evidence-parse_bound-round-1.log` |
| R1-04 | fixed (claim corrected, behaviour kept) | none: the behaviour is accepted as the design of R7 | research.md R7 (`foreign_listener`, review round 1) |
| R1-05 | no change (note, none required) | none | none |
| R1-06 | fixed, same root cause as R1-03 | none | `crates/studio-core/tests/parse_bound.rs` case 4; `evidence-parse_bound-release.log` |
| R1-07 | no change (note, none required) | none | none |
| R1-08 | no change (note, none required) | none | none |

## R1-01

The pre-pass now treats a document marker (`---` or `...` at column 0, then a blank or the line end) as YAML does. It
ends everything open: an open quoted scalar or flow collection is an error there in `yaml_serde`, and a block scalar
ends. What follows the marker on the same line is scanned as a node start. A byte-order mark at column 0 is skipped as
one column, which is how `yaml_serde` skips it, so the line counts as indented. As a result BOM + 129 compact levels is
refused, and so is BOM + 128 (the mark is one column of indentation). `---` after a byte-order mark is not a marker in
`yaml_serde`. It parses `BOM --- [[[…` as a plain scalar, so the pre-pass counts that line as a plain scalar too. Treating
it as a node start without a reset was tried and under-counted `BOM --- '[a: [a: …`.

I re-checked other prefixes with a randomised comparison against `yaml_serde`: four seeds of one million generated
single-line documents, mixing junk prefixes and suffixes with deep runs. The harness is a scratch file outside the
repository and is not committed. It found three more single-line under-counts. They are fixed in the same commit and
are in the red test:
- an implicit single-pair mapping in a flow sequence (`[a: b]`, `["a":b]`, `[? a]`), one level per entry: depth up to
  2 × 128 was admitted;
- the block indicators before a flow collection that continues on later lines (`- [[…` then `[[…` on the next line):
  they stopped counting at the line end, so nesting up to 2 × 128 was admitted;
- a block sequence at column 0 under a column-0 key (`a:` then `- - …`): off by one.

After the fix, the comparison finds no document that `yaml_serde` refuses for depth and the pre-pass admits. The only
other hits are self-referencing aliases, which `yaml_serde` also reports as "recursion limit exceeded" but which are not
nesting. Multi-line staircases stay admitted by design (R6).

## R1-02

The README and R11 now quote only figures that have committed logs, measured at d2df18eb by the committed
`leftover_parse` example, worst of 5 each, unloaded. The worst admitted 4 MiB nesting shape takes 7.91 s in the test
profile (flow nesting held at 128) and 1.68 s in release (the same behind a document marker). The document-marker and
byte-order-mark shapes are among the measured shapes. Both texts now state that each restart under the policy can leave
one more leftover parse, up to `give_up_at` starts before the policy gives up, and more after a `retry()`. The under-load
5.97 s figure from d48f3859 is no longer quoted.

**Open item for the operator (escalated, not fixed):** the re-measurement found that nesting is not the only thing
that makes `yaml_serde` slow. Two shapes pass the pre-pass and grow with the square of their size:
- `%TAG` directives: each one is checked against every earlier one in `libyaml-rs`. 8,000 directives (151 kB) take
  1.47 s in the test profile and 0.13 s in release, and about 190,000 fit in 4 MiB.
- Aliases: `yaml_serde` materialises a copy of the anchor for every alias, within a jump limit of 100 × the event count.
  2,000 aliases to a 2,000-item anchor (10 kB) take 3.70 s in the test profile and 0.59 s in release. A document of
  about 100 kB yields hundreds of millions of items and can exhaust memory.

The start is still bounded by its budget. The leftover parse is not. Bounding these shapes would change which documents
are refused (aliases or directives would become `Unparseable`). R6's operator decision (PLAN-RUST-HOST-1-001 (a)) covers
nesting only, so this needs an operator decision. The README and R6 state the limit, and R11 records the measured
growth.

## R1-03 and R1-06

Case 4 now has a fixed budget of 150 ms and a document that is slow by construction. The pinned bundle in YAML form is
preceded by lines `openapi: [[…]]`: flow nesting at the pre-pass limit, under duplicates of the bundle's own key. The
last value of a duplicated key wins, so the digest is the pin's, which the positive control asserts on every parse.
Before the start the test parses the document three times, and the fastest parse must take at least five times the
budget. Load can only slow a measurement down, so a contended measurement widens the margin and never narrows it. The
document is half of `DOCUMENT_CAP` in the test profile and all of it in an optimised build.

100 of 100 runs passed under load, with the full gate looping alongside (28 iterations, no failure), at d2df18eb
(`evidence-parse_bound-round-1.log`). The worst case-4 outcome was 171.5 ms against the 150 ms budget, 21.5 ms past it
with 100 ms allowed. The fastest parse was 1.75 s at its lowest, 11.7 times the budget. Under `cargo test --release` case
4 now passes (`evidence-parse_bound-release.log`): the fastest parse was 925 ms, 6.2 times the budget. The release margin
is thinner. On a machine about 1.2 times faster than this one, the positive control would fail loudly in release, never
pass by chance. The gate runs the test profile.

## R1-04

The behaviour stays: `foreign_listener` runs the probe through the same race as `owner_check`, which is R7's "the same
way". A leader that exits during the probe ends the attempt as `Exited`, not as `Mismatch`. The phase 3 green commit
(d48f3859) said the branch "keeps its behaviour". That note was wrong: off Linux the old code kept the mismatch. The
correction is in research.md R7. I cannot amend the commit message, because it is history.

## Checks at the candidate 28d026fe

| Command | Log | Result |
|---|---|---|
| `cargo fmt --all --check` | `evidence-round-1-fmt.log` | exit 0 |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` | `evidence-round-1-clippy.log` | exit 0, no warning |
| `cargo test --workspace --frozen` | `evidence-round-1-test.log` | exit 0: 280 passed, 0 failed, 1 ignored (277 before, plus the three new `parse_bound` tests) |
| `pnpm lint` | `evidence-round-1-lint.log` | exit 0 |
| `npm run hygiene` | `evidence-round-1-hygiene.log` | exit 0, 0 findings, sync-check in sync |
| `parse_bound`, 100 runs under load | `evidence-parse_bound-round-1.log` | 100 of 100 passed (8 tests each), at d2df18eb (the code of the candidate) |
| `cargo test -p studio-core --release --test parse_bound` | `evidence-parse_bound-release.log` | 8 passed |
| `leftover_parse`, test profile and release | `evidence-leftover-parse-test.log`, `evidence-leftover-parse-release.log` | measured, not asserted |

28d026fe differs from d2df18eb only in `crates/studio-core/README.md`, `research.md` and `quickstart.md`.
