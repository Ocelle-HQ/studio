---
analyzed_at: 2026-12-30T02:15:53Z
input_digest: sha256:df12a8668daf5efda42a93135bf1ef38d310ec5c2e32062ba153e6523758209f
critical: 0
high: 1
medium: 0
low: 4
coverage: 100
---

## Specification Analysis Report

Feature: `specs/006-studio-core-follow-ups`. This re-analysis is at `5edf9755`, which applies U17 (one line splitter
for the whole textual pre-pass), C7, A4 and I26 of the 19f3597d analysis across spec.md, plan.md, research.md,
data-model.md, contracts/rust-api.md, quickstart.md and tasks.md.

Inputs: those artifacts and the constitution. Also read: `contract.rs` (`parse_document`, `NestingScan`) and
`tests/parse_bound.rs` at HEAD, plus libyaml-rs 0.3.0 `src/scanner.rs`: `scan_to_next_token`, `fetch_next_token`,
plain, block and flow scalar scanning. `.specify/extensions.yml` registers no `before_analyze` or `after_analyze`
hook.

**Summary.** U17, C7, A4 and I26 are resolved. T030-R2's four functions, written as specified, fail on detail
assertions with no abort, on the red commit and on the scaffold. The four break-kind cases parse `Ok` on the red
commit. The planner's unrun claim about the `\r` nesting case holds. The phase base gives `E0432` only.

One new HIGH finding, U18. The nesting count and the planned `%TAG` check both decide "inside a quoted scalar" from
textual tracking that departs from libyaml's scanner in four places. In each one, a `"` or `'` that libyaml reads as
plain text or comment opens a quoted scalar in the pre-pass, which then hides the lines after it. Measured:
- **Nesting.** With HEAD's own pre-pass, 128 KiB documents are admitted and take 51-53 s in `yaml_serde` (release).
  At 4 MiB the plain-continuation shape is still running when a 60 s timeout kills it.
- **`%TAG`.** A model of the planned check (one splitter, then a column-0 `%TAG` outside a quoted scalar) admits each
  shape. At 334 kB each reaches a 2.05 GB peak. At 4 MiB, `yaml_serde` aborts on an allocation failure.

Tabs in indentation give nothing new: in block context libyaml stops with a scanner error before any nesting.

### Fixes of the 19f3597d analysis, verified

- **U17.**
  - **Definition.** plan.md R2-02 L501-513 ("What a line is"), research.md R6 L174-183 and T034-R2 L648-656 now
    define one splitter. It breaks at `\n`, `\r\n`, a lone `\r`, NEL, LS and PS, and every line-based check uses it.
  - **Tests.** T030-R2 function 2 adds the four break-kind documents (L580-584), and function 3 adds
    `# c\r` + 129/128 × `- ` + `x\r` (L595-597). quickstart.md and research.md L314 list them.
  - **Model check.** A model of the planned pre-pass, run against T030-R2's own documents, refuses every `TAGS` and
    `TOO_DEEP` case of functions 2 and 3 and admits every guard.
- **C7.** T041-R2 L732-736 uses `k: [` + `!!a,` × n + `a]\n`, which must be `parsed`. plan.md L604-605 agrees.
- **A4.** plan.md L494-495 defines the label. L536-537 names the report's (a) and (c) as not chosen. No `U16 (a)`
  is left in spec, plan, research, data-model, contracts, quickstart or tasks (searched).
- **I26.** tasks.md L618 and research.md L295 say 93 bytes. quickstart.md agrees. The scratch build asserts
  `D.len() == 93`, `shared_text` 188 and `expanded_text` 665, and all three pass.

### Red-commit safety and base-buildability (scratch copies via `git archive`, outside the repository, removed afterwards)

T030-R2's four functions and helpers were written as specified and appended to a scratch `parse_bound.rs`. Every
document is asserted under 1 kB. Debug build, `ulimit -v` 4 GB:

- **Red commit (HEAD `5edf9755` code):** exit 101, 0.46 s. Each function fails on its first detail assertion, with no
  signal, abort or allocation failure:
  - function 1: `laughs()` gives the repetition limit, not `BYTES`;
  - function 2: `tag()` + `---\na: !e!x 1\n` gives `None` (`Ok`), not `TAGS`;
  - function 3: `tag()` + `---\n` + `laughs()` gives the repetition limit, not `TAGS`;
  - function 4: `long_head(X)` + `p: *b5\n` gives the repetition limit, not `BYTES`.

  A diagnostic run of every case, none asserted:
  - the four break-kind documents each give `Ok` in 17-32 µs;
  - `# c\r` + 129 × `- ` + `x\r` reaches `yaml_serde` and gives "recursion limit exceeded at line 2 column 257" in
    0.32 ms, not `TOO_DEEP`. Line 2 shows that libyaml takes the `\r` as a break. The 128 form is `Ok` in 0.24 ms.
    So the planner's unrun claim holds;
  - every other case gives `Ok`, the repetition limit or the recursion limit within 16 ms.

  Every guard and digest twin of the four functions holds (a separate run with the refusals left out: `1 passed`).
- **Scaffold (`ba1759ae`, the four final phase 3 test files overlaid):** the four functions fail on assertions, in
  0.07 s, with no abort:
  - functions 1, 3 and 4: `"not JSON (expected value at line 1 column 1) and not YAML (repetition limit exceeded)"`;
  - function 2: `None`.
- **Phase base (`6907b9e6`, the same overlay):** `cargo test -p studio-core --test parse_bound --frozen --no-run`
  gives exactly one error, `E0432`, at the `use` of `spawn_supervisor_with_hooks` / `SupervisorHooks` (L25).

### Probes: the pre-pass's scalar and comment tracking against libyaml (release, `ulimit -v` 4 GB; scratch build)

"HEAD" is `digest_of` at `5edf9755`, the round 1 pre-pass. "Model" is the planned pre-pass: the one splitter, then a
line starting `%TAG` at column 0 while the scan is outside a quoted scalar, then the unchanged nesting count. `[`ⁿ is
n opening brackets. `T` is `%TAG !e! tag:` + prefix + `\n---\n` + 8,000 × `- !e!x 1\n`.

| # | Rule in libyaml-rs 0.3.0 | Pre-pass (`contract.rs`) | Nesting document | 129 levels: HEAD / model / `yaml_serde` | At size, `digest_of` (HEAD) | `%TAG` document | Model; `yaml_serde` at 334 kB |
|---|--------------------------|--------------------------|------------------|------------------------------------------|-----------------------------|-----------------|-------------------------------|
| P38 | A plain scalar continues onto any later line indented at least `parser.indent + 1`, in flow at any indent (`scan_plain_scalar`, L2524, L2660); a `"` there is text | Every line starts with `node_start = true` (L393), so a leading `"`/`'` opens a quoted scalar | `a: b\n  "\nc: ` + `[`ⁿ (also with `'`, and in flow `k: [a\n "\n, ` + `[`ⁿ) | admitted / admitted / recursion limit at line 3 column 131 | 128 KiB: **51.5 s**; 4 MiB: **killed at 60 s** | `a: b\n  "\n` + `T` | admitted; **2.05 GB**, then "more than one document" |
| P39 | Block-scalar content starts at `parser.indent + 1`, the enclosing collection's indent, at least 1; `\|N` gives `parser.indent + N` (L1930-1934, L2096-2104) | `parent` is the column after `- `/`? ` (L459-461, L490); the indicator digit is ignored and the first content line fixes the indent (L346-351) | `- \|\n "\n- ` + `[`ⁿ; `? \|\n "\n: ` + `[`ⁿ; `a: \|1\n  x\n "\nb: ` + `[`ⁿ | admitted / admitted / recursion limit at line 3 or 4 | `- \|`: 0.40 s at 128 KiB, **12.4 s** at 4 MiB (679 MB); `\|1`: 128 KiB **52.1 s** | `- \|\n "\n` + `T`; `a: \|1\n  x\n "\n` + `T` | admitted; **2.05 GB** each; 4 MiB `- \|` form (2 MiB prefix): **`memory allocation of 2097157 bytes failed`** (abort) |
| P40 | `#` starts a comment at any token start (`scan_to_next_token` L944), also right after `[`, `{`, `,` or a closing quote | A comment only at column 0 or after a space/tab (L423); the comment's text is scanned, so its `]`/`}` close a flow level and a `,"` in it opens a quote | `k: [#]\n` + n × `[#]\n`; `k: [#,"\n` + `[`ⁿ | admitted / admitted / recursion limit at line 128 / line 2 | 128 Ki levels: **52.0 s** (512 KiB) / **53.1 s** | `k: [#,"\n]\n` + `T` | admitted; **2.05 GB** |
| P41 | In flow, a `:` at a token start is a value indicator even with no space after it (`fetch_next_token` L276-278), so `"a":"b"` is two quoted scalars | After an adjacent flow `:` the next byte is not a node start (L477), so the value's opening `"` is not tracked, and a later `,"` opens a quote libyaml does not have | `k: {"a":","}\nc: ` + `[`ⁿ | admitted / admitted / recursion limit at line 2 column 131 | 128 KiB: **53.2 s** | `k: {"a":","}\n` + `T` | admitted; above 1.5 GB (aborts under a 1.5 GB cap) |

For comparison, the shapes the pre-pass is built for are refused at once: `x: ` + `[`¹²⁹ and `- ` + `[`¹²⁹ give
`TOO_DEEP` from both HEAD and the model. Tabs: `a:\n\t"\nc: ` + `[`¹²⁹ and a tab-indented plain continuation stop in
libyaml with a scanner error ("found character that cannot start any token", "found a tab character that violates
indentation") before any nesting, so no tab shape gets past. `%TAG\t!e! …` at column 0 is refused by the model,
which matches lines that start with `%TAG`. `k: {"a":"b"}` is `Ok` in both.

Small forms of every `%TAG` shape above, with `tag()` + `---\na: !e!x 1\n` after the prefix line (52-58 bytes), give
"more than one document" through HEAD's `digest_of` in 21-145 µs, and the model admits each one. The 129-level forms
(138-523 bytes) give the recursion limit in under 1 ms. All of them are red-safe as T030-R2 cases.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| U18 | Underspecification | HIGH | plan.md:L499-503 (directive "outside quoted scalars and block-scalar content", using "the quoted-scalar, comment and block-scalar tracking of analysis C4"), L514-518; research.md:L124-158 (R6 nesting counts and refinements), L135-140 ("bounds real nesting to about 8 Ki within 4 MiB"), L169-171; tasks.md:L643-656 (T034-R2 step 2: "the nesting count as today plus the directive check"); crates/studio-core/src/contract.rs:L346-351, L393, L423, L459-461, L477, L490 | The pre-pass decides "inside a quoted scalar" textually, and in four places that decision departs from libyaml-rs 0.3.0's scanner (P38-P41 above): (1) a quote at the start of a plain-scalar continuation line; (2) block-scalar content below `- \|`/`? \|`, or with an indentation indicator `\|N`, indented less than the pre-pass expects; (3) a comment that starts right after `[`, `{`, `,` or a closing quote; (4) the quoted value after an adjacent flow `:` (`"a":"b"`). In each case the pre-pass opens a quoted scalar that libyaml does not have, or closes a flow level that libyaml keeps, and it then skips the lines after it. **Nesting (FR-007, SC-003; in HEAD's code today):** 129-level documents are admitted where `x: ` + `[`¹²⁹ is refused. At 128 KiB, `yaml_serde` takes 51-53 s (release); at 4 MiB the P38 shape was still running when a 60 s timeout killed it. So R6's bound of "about 8 Ki" real nesting within 4 MiB does not hold, and neither does the leftover-parse worst case that T041-R2 measures. **`%TAG` (R2-02):** the planned check skips a column-0 `%TAG` while the scan is inside one of these false quoted scalars. libyaml reads it as a directive of a second document, which `yaml_serde` loads in full: 2.05 GB at 334 kB, and an allocation-failure abort at 4 MiB. This reopens U16 a third way. FR-007 already requires both refusals, so no spec change is needed. | **Option A, no operator decision** (it keeps the textual design of PLAN-RUST-HOST-1-001 (a) and only states libyaml's rules). In plan.md R2-02 and research.md R6, define the scan's token state as libyaml-rs does, with the scanner line references, and make T034-R2 implement it on the one splitter: (1) a line that continues a plain scalar (in flow at any indent; in block context when indented deeper than the enclosing block indent) does not start a node, so a leading quote there is text; (2) block-scalar content starts at the enclosing block collection's indent + 1 (the column of `-` or `?` + 1 for `- \|` and `? \|`), and at that indent + N for an indicator `\|N`/`>N`; (3) `#` starts a comment at any token start, including right after `[`, `{`, `,`, `]`, `}` and a closing quote; (4) in flow, the byte after a `:` that follows a quoted scalar (or `]`, `}`) starts a node. Add red-safe cases to T030-R2: to function 2, each exactly `TAGS`: `a: b\n  "\n`, `- \|\n "\n`, `a: \|1\n  x\n "\n`, `k: [#,"\n]\n` and `k: {"a":","}\n`, each followed by `tag()` + `---\na: !e!x 1\n`. To function 3, each exactly `TOO_DEEP`: the P38-P41 nesting documents with 129 levels, `a: b\n  "\nc: ` + `[`¹²⁹ among them. Every existing case must still pass. In the same edit, correct R6's "about 8 Ki" claim. **Option B, operator decision** (it changes how PLAN-RUST-HOST-1-001 (a) bounds nesting): let the events-only libyaml pass decide both. It would refuse at the 129th open collection, counted on START/END events, stopping there so that libyaml's scan stays linear. It would also refuse at a DOCUMENT-START event that carries a tag directive, before any node event, which needs the pass to read up to the second document's start. The textual pre-pass would stay as a first filter. B also refuses deep documents the textual counter admits today (the staircase of R6), so it changes outcomes. |
| I19 | Inconsistency | LOW | research.md:L496 (R11 leftover-parse row, "**Not bounded by the pre-pass**"); crates/studio-core/README.md Known limits | Carried forward unchanged: both still say that `%TAG` directives and aliases are not bounded by the pre-pass. These are pending edits of T040-R2 and T041-R2, which name them. | None beyond T040-R2 and T041-R2. |
| U9 | Underspecification | LOW | tasks.md T029; research.md R5 Test; quickstart.md:L51 | Carried forward unchanged: T029 asserts only the total after `stop()` (3), which merges US5 scenarios 4 and 7. | Optional: also assert `count == 2` after the drained `Stopped`. |
| A2 | Ambiguity | LOW | research.md:L135 (R6) | Carried forward unchanged: "over-counts" (L133) and "a lower bound on true YAML depth" (L135) read as contradictory. | Reword to "not an upper bound". |
| I6 | Inconsistency | LOW | research.md R6 Tests case 3; quickstart.md:L52; tasks.md T030 case 3 | Carried forward unchanged: only T030 carries the qualifier "starts at column 0 and has no other block indicator" for the admitted 128-level line. | Add the qualifier to R6 case 3 and to the quickstart row. |

### Previous findings

| ID (sev.) | Status | Evidence |
|-----------|--------|----------|
| U17 (HIGH) | **Resolved** | See "Fixes … verified" above. On the red commit the four break-kind cases parse `Ok` and the `\r` nesting case reaches `yaml_serde` (the recursion limit in 0.32 ms), each after its function's first failing assertion. U18 is a separate gap in the same pre-pass: which bytes are inside a scalar, not where a line ends |
| C7 (MEDIUM) | **Resolved** | T041-R2 L732-736; plan.md L604-605. The 19f3597d analysis measured the shape at 0.34 s and 211 MB |
| A4 (LOW) | **Resolved** | plan.md L494-495, L536-537; no `U16 (a)` remains |
| I26 (LOW) | **Resolved** | tasks.md L618, research.md L295; the lengths are asserted in the scratch build |
| U16, L17, A3, I25 | Resolved earlier; `5edf9755` keeps their cases (every guard and digest twin re-run above) | U16 is reopened through U18's quoted-scalar gap, not through anything U16's own fix changed |
| I23, U15, L16, I24, U11-U14, I20-I22, C6, I16, C3, I17, U10, C4, I18, C5, U8, I14, I15, I7, I8-I13, U5-U7, A1, I5, C1, C2, I1-I4, U1-U4 | Resolved or decided earlier; unchanged | |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 route-classification | Yes | T002, T003, T005, T006, T010, T011 | phase 1 approved |
| FR-002 digest-is-unavailable | Yes | T014, T015, T019 | |
| FR-003 pin-unreadable-kind-and-docs | Yes | T014, T015, T019, T023, T024, T025 | |
| FR-004 stream-generation | Yes | T014, T016, T021, T023, T024, T025 | |
| FR-005 terminal-state-after-panic | Yes | T002, T004, T007, T008, T010, T011, T012 | phase 1 approved |
| FR-006 retry-drain | Yes | T029, T036, T041 | U9 optional |
| FR-007 parse-bound (nesting, alias budget, `%TAG`) | Yes | T030, T034, T035, T040, T041; T030-R2, T034-R2, T040-R2, T041-R2, T042-R2 | U18 (the nesting count and the `%TAG` check rely on scalar tracking that departs from libyaml) |
| FR-008 owner-scan-off-worker | Yes | T027, T028, T031, T037, T041 | D2 |
| FR-009 transient-spawn-retry | Yes | T028, T032, T038, T039 | D2 |
| FR-010 supervisor-pin-mapping | Yes | T015, T020 | |
| FR-011 loopback-refuses-port-0 | Yes | T014, T017, T018, T022 | D1 |
| FR-012 scratch-and-claim-dirs | Yes | T043, T044, T047, T048, T051 | D3 |
| FR-013 fake-out-of-release | Yes | T009, T045, T046, T048, T051, T053 | |
| FR-014 no-dependency-on-tests | Yes | T043, T047, T053 | D3 |
| FR-015 no-unread-logs | Yes | T045, T049 | |
| FR-016 readiness-race-integration | Yes | T050, T052 | |
| FR-017 red-first-evidence | Yes | T013, T026, T042, T030-R2, T042-R2, T053 | verified: the fix-round red fails on assertions on the red commit and on the scaffold, and gives `E0432` only on the base; U18's proposed cases are red-safe |
| FR-018 phase-1-holds-FR-001-FR-005 | Yes | T001-T013 | |
| SC-001 items-traceable | Yes | item table, T053 | |
| SC-002 panic-terminal-1s | Yes | T004, T012 | |
| SC-003 parse-4MiB-budget | Yes | T030, T041, T041-R2, T042-R2 | U18: admitted documents of 128 KiB take 51-53 s, and at 4 MiB a parse runs past 60 s or aborts the host |
| SC-004 owner-scan-50ms | Yes | T031, T041 | |
| SC-005 no-test-binaries-release | Yes | T053 | |
| SC-006 double-retry-one-discovery | Yes | T029, T041 | U9 optional |
| SC-007 hosts-no-copied-table | Yes | T003 | |
| SC-008 readiness-race-100 | Yes | T050, T052 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `RouteMatch.Read.operation_id` | data-model.md § RouteMatch | T002, T006 | consistent |
| `DegradedReason.SupervisorPanicked` | data-model.md § DegradedReason | T002, T004, T007, T008 | consistent |
| `Digest.is_unavailable` | data-model.md § Digest | T014, T019 | consistent |
| `Actual.PinUnreadable.detail` | data-model.md § Actual | T014, T019, T020 | consistent |
| `Actual.Unparseable.detail` (pre-pass details) | data-model.md § Actual | T030, T034, T030-R2, T034-R2 | consistent: the five details match in spec, data-model, plan, R6, contracts, quickstart and tasks |
| `ChangeStream.endpoint` / `ChangeStream.generation` | data-model.md § ChangeStream | T014, T021 | consistent |
| `ServiceEndpoint.loopback` | data-model.md § ServiceEndpoint::loopback | T014, T017, T022 | consistent |
| `SupervisorHooks.ownership_probe` | data-model.md § SupervisorHooks and spawn_supervisor_with_hooks | T028, T031, T037 | consistent |
| `SupervisorHooks.spawn_fault` | same | T028, T032, T038 | consistent |
| `SupervisorConfig.hooks` | removed by D2 | none | no task or artifact still names it |

**Constitution Alignment Issues:** none.

- VIII: the fix round's red commit is test-only, in `tests/`. It fails on detail assertions, without exhausting memory,
  on the red commit and on the scaffold, and adds no base build error (verified). U18's proposed cases keep that: each
  is under 600 bytes and ends in under 1 ms on the red commit.
- III: no file under the repository's `contracts/` changes.
- IX: U18 option A needs no operator decision, because FR-007 already requires both refusals and A only states
  libyaml's rules. Option B changes how PLAN-RUST-HOST-1-001 (a) bounds nesting and is the operator's choice.
- VII: this report names no absolute or temporary path. The scratch copies lived outside the repository and were
  removed.

**Unmapped Tasks:** none.

**Metrics:**

- Total Requirements: 26 (FR-001 to FR-018, SC-001 to SC-008)
- Total Tasks: 57 active (T001 to T053 with T033 removed, plus T030-R2, T034-R2, T040-R2, T041-R2, T042-R2)
- Coverage %: 100
- Ambiguity Count: 1 (A2)
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- No CRITICAL finding. Resolve the HIGH before the fix round starts (T030-R2), because T034-R2 implements the
  directive check "exactly as plan.md defines it" and the nesting count "as today":
  - U18: either take option A (state libyaml's four scanner rules in plan.md R2-02 and R6, implement them in T034-R2,
    and add the red-safe `TAGS` and `TOO_DEEP` cases to T030-R2 functions 2 and 3), or put option B to the operator.
    In either case, correct R6's "about 8 Ki" claim.
- LOW: I19 stays with T040-R2 and T041-R2. U9, A2 and I6 can wait.
- Holding without change: U17, C7, A4 and I26 are resolved. U16, L17, A3, I25, I23, U15, L16 and I24 hold for the
  cases they cover. Every planned document is red-safe on the red commit and the scaffold. Phase 3 base-buildability
  holds (`E0432` only).
