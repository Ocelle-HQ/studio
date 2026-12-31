# Phase 3, review round 2: fixes

Review: `round-2.md` (changes_requested). Operator decisions: plan.md § Operator decisions R2-01 and R2-02 (R2-01
option (b) refined and weighted, with U15 (a), I23 and I25; R2-02 as changed by U16, refuse every `%TAG`; U18 (b); U19
(a) with the two-documents scope; U17 withdrawn with the textual scan). Tasks: tasks.md § Review round 2 fixes,
T030-R2, T034-R2, T040-R2, T041-R2, T042-R2.

Red commit: 6626e15e (`fix-2` in `red-commits`, `red-fix-2.log`; its record d4a964b8). Implementation: 58b5009b
(manifests, token scan, events pass, textual scan removed), 71365e13 (README), 344ef33d (`leftover_parse` example,
research.md R11, the two leftover logs). Tested candidate: 344ef33d.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R2-01 | fixed: option (b) refined and weighted (U15 (a), I23 and I25 included), U18 (b) for depth | `alias_expansion_over_the_budget_is_refused_by_the_pre_pass`, `replayed_bytes_and_rebound_aliases_are_refused_by_the_pre_pass`, `the_first_refusal_in_stream_order_decides`, and the adjusted `nesting_after_a_document_marker_or_a_byte_order_mark_is_refused_by_the_pre_pass` (6626e15e; each failed on an assertion, see `red-fix-2.log`) | `crates/studio-core/src/contract.rs` (`parse_document`, `events_pass`, `Budget`, `mod libyaml_events`); `Cargo.toml`, `crates/studio-core/Cargo.toml`, `Cargo.lock`; `crates/studio-core/README.md`; `crates/studio-core/examples/leftover_parse.rs`; research.md R6 and R11 |
| R2-02 | fixed: U16 (every `%TAG` directive refused), refused at its token under U19 (a) | `a_tag_directive_is_refused_by_the_pre_pass`, `many_tag_directives_after_a_blank_line_are_refused_before_the_duplicate_check`, and the `%TAG` cases of `the_first_refusal_in_stream_order_decides` (6626e15e) | `crates/studio-core/src/contract.rs` (`libyaml_events::tag_directive_ahead`, the DOCUMENT-START backstop in `events_pass`); README; `leftover_parse`; R11 |
| R2-03 | note, resolved by U18 (b): no textual counter remains, depth is counted on libyaml's events | none (note). The review's three shapes (`x: ` + `[?` × 100; `- ` + 127 `[` + `?a`; `a:\n  b:\n  ` + 127 `- `) are each refused with `"nesting deeper than 128"` at 344ef33d (a scratch run, not committed); real depth is tested by `the_first_refusal_in_stream_order_decides` | `crates/studio-core/src/contract.rs` (the textual `NestingScan` is removed) |
| R2-04 | note, fixed | none: docs | research.md R11, rows `parse_bound` 1 to 3 now give the larger worst case (205.6, 229.1 and 193.0 ms at d2df18eb) and cite every run, round 2 included |
| R2-05 | note, none required | none | none |

## R2-01

`parse_document` now runs, after the JSON-led branch, a token scan, then an events pass, then `yaml_serde` unchanged.
The events pass is one events-only libyaml-rs parse of the same bytes, set up as `yaml_serde` 0.10.7 sets up its own.
It refuses at the 129th open collection (`"nesting deeper than 128"`, counted over the first two documents). On the
first document only it keeps the alias budget of plan.md: anchor ids as `yaml_serde`'s loader assigns them (`names`,
`slots` with a `used` flag), sizes in node events and scalar bytes (`data.scalar.length`), and a running total of
replayed content. It refuses with `"alias expansion over 6291456 events"` (over `DOCUMENT_CAP / 2 * 3`, or at an alias
to an `Open` slot), `"alias expansion over 4194304 bytes"` (over `DOCUMENT_CAP`), or
`"alias expansion through a reused anchor name"` (an anchor that overwrites a used slot). It admits at the second
DOCUMENT-END, at STREAM-END, at an unknown alias in the first document and at a libyaml error. The textual
`NestingScan` and its helpers are removed. `libyaml-rs = "=0.3.0"` is a direct dependency. It is the version
`yaml_serde` already locks, so `Cargo.lock` gains one line and no package (`evidence-round-2-lockfile.log`), and the
supply-chain gate passes with 0 entries (`evidence-round-2-supply-chain.log`).

The alias shape at size (the review's 100 kB abort) has no automated test (analysis C5, accepted). A test at size
would also run on the scaffold in `tdd-check.sh` check 3, where no budget exists, and could exhaust memory there. The
`leftover_parse` example is the evidence (`evidence-leftover-parse-{test,release}.log`):
- the R2-01 shape grown to 4 MiB is refused with the bytes detail in 301 ms in release (2.25 s unoptimised);
- P33 (a 2 MiB scalar and aliases filling 4 MiB) is refused in 117 ms;
- the largest admitted expansions take 0.64 s in release with a peak of about 0.5 GB: events, n = 2,507; bytes,
  n = 2,048; one 4,096-byte scalar with 1,024 aliases takes 9.6 ms and 15 MB. Each is refused at n + 1.

## R2-02

The token scan, the first of the two passes, is a second heap-allocated libyaml-rs parser driven only by
`yaml_parser_scan`. It refuses at the first TAG-DIRECTIVE token with `"%TAG directive"`. It stops, refusing nothing, at
STREAM-END, at the second document's DOCUMENT-START, at the token that opens the 129th collection, and at a scanner
error. It runs before libyaml's parser compares any `%TAG` handles. T030-R2 item 6's document (a blank line, then 8,192
directives, 121,780 bytes) is refused in 0.73 ms at worst, against a 250 ms bound, over 100 runs under load
(`evidence-parse_bound-round-2.log`). The analysis's four 4 MiB duplicate-check shapes are each refused within 0.14 ms
in release and 0.44 ms unoptimised, each in its own process with a 7.4 MB peak at most. Under U18 (b) they took 25 s to
465 s in release. P36c is refused in 15 ms (release) at byte 0 and behind `%YAML 1.2`. The events pass keeps the
DOCUMENT-START check (`tag_directives.start != end`, compared without a dereference) as the backstop of U19 (a).

**U18, decided under option (b)**: nesting is real collection depth on the events pass. The staircase and the U18
shapes (P38-P41) are refused (the 4 MiB forms in about 3 ms in release). `x: ` + 127 `[` + `http://x` is admitted. The
five round 1 documents libyaml stops on keep `yaml_serde`'s own detail (T030-R2 item 5).

**U19, decided under option (a)**: the token scan refuses `%TAG` first. The evidence is T030-R2 item 6 and the 4 MiB
refusals of T041-R2. The two-documents scope is accepted: the scan, the depth check and the backstop cover the first
two documents, and the alias budget covers the first.

**Analysis C5**: accepted, with the `leftover_parse` example as evidence (above).

## Leftover bound (measured, for the reviewer)

The leftover parse is now bounded by the largest of the nesting worst case and the largest admitted expansions. Every
admitted YAML-led document is scanned three times: by the scan, by the events pass and by `yaml_serde`'s loader. The
nesting worst case went up. The worst shape is content held at flow depth 127 (the token scan's slowest shape): 6.33 s
in release and 32.0 s unoptimised. Flow nesting held at 128 takes 3.00 s and 26.6 s. Round 1's figures were 1.68 s and
7.91 s. The README and R11 state the new figures. A scratch breakdown in release, kept outside the repository, gave
1.34 s for the scan, 1.28 s for the events pass and 1.67 s for `yaml_serde` on the flow-depth-127 shape.

## Review focus: the libyaml-rs wrapper

The two `deny` lints on `mod libyaml_events` (`clippy::undocumented_unsafe_blocks`, `unsafe_op_in_unsafe_fn`) are
checked by the clean clippy run and two negative runs on scratch copies outside the repository. Each negative run fails
as required (`evidence-round-2-unsafe-lint.log`). The lints cannot check the following, so please review them:
- both parsers live in a `Box<MaybeUninit<yaml_parser_t>>` and never move after `yaml_parser_initialize`;
- each parser borrows its input for its whole life (`PhantomData<&'input [u8]>`);
- `Drop for Parser` calls `yaml_parser_delete` once;
- every token and every event is held in a zeroed slot (`TokenSlot`, `EventSlot`) whose `Drop` calls
  `yaml_token_delete` or `yaml_event_delete`. So each token and event is deleted before the next one is read and on
  every early return, the error paths included (deleting a zeroed slot frees nothing);
- anchor and alias names are copied out before the event's slot drops.
