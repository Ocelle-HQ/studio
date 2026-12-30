---
analyzed_at: 2026-12-30T00:25:07Z
input_digest: sha256:4c15cf43f3858a0d6497a652d1185def7db3a1e64c0a5916d93c12d5d16d817a
critical: 0
high: 7
medium: 0
low: 5
coverage: 100
---

## Specification Analysis Report

Feature: `specs/006-studio-core-follow-ups`. Inputs: spec.md, plan.md, tasks.md, research.md, data-model.md,
contracts/rust-api.md, quickstart.md and the constitution. Also read: `crates/studio-core/src/contract.rs` (the
pre-pass at HEAD), `crates/studio-core/tests/parse_bound.rs`, the `yaml_serde` 0.10.7 sources (`src/loader.rs`,
`src/de.rs`) and `reviews/phase-3/base.sha`. This re-analysis is at `e39dfea8`, which replaces R2-01 (a) ("refuse
every alias") with the operator's revised R2-01 (b), an alias expansion budget (`ALIAS_EXPANSION_CAP = DOCUMENT_CAP`,
detail `"alias expansion over 4194304 bytes"`), defined in plan.md § Operator decisions R2-01 and R2-02 (L270-355), and
which fixes I16, C3, I17, U10, C4, I18 and C5. `.specify/extensions.yml` registers no `before_analyze` or
`after_analyze` hook.

**Consistency of the new text.** All seven artifacts give the same cap, detail string, strict "over" comparison and
precedence rule, and cite plan.md for the definitions. The budget definitions themselves are the problem. As written,
they under-count `yaml_serde`'s replay in at least five valid-YAML shapes. Each shape is an unbounded bypass, or a
self-reference with about 128× amplification, which is the production abort R2-01 was raised for. Every refused case in
T030-R2 uses single-line anchors, so a pass with these gaps (or a coarser one) passes the red test. The findings
U11-U14, I20, I21 and C6 cover this. None is CRITICAL: no constitution principle is violated, and the operator's choice
of (b) stands (IX). What has to change is the definition and its tests, not the decision.

### Soundness probes (scratch builds, `yaml_serde` 0.10.7 as locked; peak = `VmHWM`; 4 GB `ulimit -v`; test profile)

Each document below is valid for `yaml_serde` (or, for P21, fails only after the replay has run). The column "plan.md
literally" says what the written rules count.

| Probe | Document (shape) | `yaml_serde` result | plan.md literally |
|-------|------------------|---------------------|-------------------|
| P1 | `a:\t&x [1, 2]\nb:\t*x\n`; also `a: &x\t[1, 2]`, `{a:\t&x [1], b: *x}` | `Ok`, `b` = `[1, 2]` | list items 1 and 8 say "after `: `" and "a blank" with a literal space. If a tab is not read as separation, the anchor is missed, every alias to it is "undefined" and counts 0 |
| P2 | `a:\n  &x\n  b: 1\n  c: 2\nd: *x\n` (anchor alone on its line); also `a:\n  !!map &x\n  b: 1`, `-\n  &x\n  b: 1` | `Ok`, `d` = `{b: 1, c: 2}` | owner column defined only for `key: &x`, `- &x`, `? &x` (L318-319). For an anchor that starts its line there is none. Taking the anchor's own column ends the span at `  b: 1`, so the span is 2 bytes |
| P3 | `&x\na: [1, …]\nz: *x\n` (root anchored without `---`, self-reference) | `recursion limit exceeded` after replaying the root 128 times: 6 kB 0.11 s / 22 MB; 60 kB 1.19 s / 186 MB; **600 kB 11.7 s / 1.82 GB** (linear, so about 13 GB at 4 MiB) | same gap as P2. The root span closes at once, `*x` is `Closed(2)`, and the open-span refusal never fires |
| P4 | `a: &x\n  k: [0,\n1, 1, …]\nb: [*x, *x, …]\n` (column-0 continuation of a flow collection nested in a block-anchored node) | `Ok`; n = 4,000 (28 kB): **1.33 GB peak** | block rule: the span ends before the first line indented at most to the owner column (L317-319). `1, 1, …]` at column 0 ends it, so about 10 bytes per alias |
| P5 | `a: &x\n  k: "abc\nzzz"\nb: *x\n` (column-0 line of a quoted scalar nested in a block-anchored node) | `Ok`, `b` = `{k: "abc zzz"}` | same as P4 |
| P6 | `? &x\n- a\n- b\n: v\nc: *x\n` | `Ok`, `c` = `[a, b]` (libyaml allows an indentless sequence as an explicit key) | the same-column `- ` exception covers only "the value of a block mapping key" (L319-322). The span of `? &x` ends at `- a` |
| P7 | `? k\n: &x\n- a\n- b\nc: *x\n` | `Ok`, `c` = `[a, b]` | owner = the line-leading `:` at column 0. Whether the exception applies is unclear, and if it does not, the span ends at `- a` |
| P8 | `a: &a 1\nb: &b 2\nc: &a 3\nd: &c [9, 9, 9]\ne: *a\n` | `Ok`, **`e` = `[9, 9, 9]`** | "the most recent earlier anchor with that name" (L330-331) makes `e` = `3`. `yaml_serde`'s loader numbers anchors `id = anchors.len()` (`loader.rs` L91-111). Reusing a name does not grow the map, so the next new anchor takes the same id and overwrites the alias target |
| P8b | `a: &a 1\nb: &a 2\nc: &c\n  a: [1, …]\n  z: *a\n` | `*a` resolves to the open `c`: 60 kB 1.12 s / 185 MB, the same profile as P3 | `*a` is `Closed(1)`, so no open-span refusal |
| P9 | `k: [&x # ,\n [1, 2, 3], *x]\n` | `Ok`, the anchor is on `[1, 2, 3]` | the flow span ends "before the next `,` at the anchor's flow depth". Nothing excludes a `,` inside a comment or quoted scalar |
| P21 | `a: &a [1 ×2000]\nb: [*a ×2000]\nc: *undefined\n` (14 kB) | `unknown anchor`, but only **after 2.0 s / 294 MB** of replay. The same with a trailing syntax error (P20): 1.8 s / 294 MB | plan.md L336-339 claims that the loader stops at the first unknown alias "before anything is built". `de.rs` L131-145 runs the deserializer over the partial event list first and returns `document.error` after it |

Probes that confirm the plan: the PyYAML form `key: &x` then `- ` at the key's column parses as the key's value
(`history: &h\n- a\n- b\nother: *h`, nested `- k: &h\n  - a`, and with a comment after the anchor). The exception is
right for that form. `&k a: 1\nb: *k` anchors the key scalar (`b` = `"a"`). `-\t*x` and `?\t…` are scanner errors, so
only `:` and node properties need the tab rule. A `[` or `]` inside a flow plain scalar is a `yaml_serde` error.

**Other attack paths checked.** Name reuse is unsafe (I20). The open-span self-reference is caught only where the span
rules hold (P3, P8b). Flow/block mixing is unsafe (P4, P5, P9). Document markers are safe: `yaml_serde` resets anchors
per document, refuses a second document after deserialising the first, and libyaml reads a column-0 `---`/`...` as a
marker or an error in every context. Ending every span at a marker and resolving names over the whole stream
therefore only over-count. The pass's own cost is linear as stated: amortised stack pops, O(1) expected hash lookups,
SipHash with random keys. Over-counts (`[&x a: b]`, a reused outer name overwriting an inner one at close, trailing
comment lines inside a block span, names counted with their spans) can only refuse documents early, and an alias-free
equivalent within 4 MiB stays within the budget give or take those bytes. None of them is dangerous for a generated
bundle.

### Red-commit safety and base-buildability (scratch builds, removed afterwards)

I added T030-R2's three functions exactly as specified to a scratch copy of HEAD's `parse_bound.rs` (`git archive
e39dfea8`; the code under `crates/` is the round-1 pre-pass with no budget). The copy contained `defs()` (280 bytes,
asserted), `laughs()` (347 bytes, asserted), `tags(n)`, `deep()`, every listed refused shape, guard and precedence
case, and the shared-ref bundle with its hand-expanded twin. Every document was asserted under 1 kB. Run under
`ulimit -v 4000000`:

- *Red commit:* exit 101, all three functions `FAILED` on their first detail assertion, 0.29 s in total, no signal,
  abort or allocation failure. `laughs()` and `defs()` plus each C3 position fail inside `yaml_serde` with
  `"not YAML (repetition limit exceeded)"`. `a: &a [1, *a]` fails with `"recursion limit exceeded at line 1 column 4"`.
  17 `%TAG` lines parse (`Ok`), and the split 9+8 stream gives `"more than one document"`. Precedence gives
  `TOO_DEEP`, `TOO_DEEP` (expected), then two repetition-limit errors. Every guard holds (each gives the
  repetition-limit error, which is "not refused by `BUDGET` or `TOO_DEEP`"). 16 directives equal `digest_of(b"a: 1\n")`
  with and without `%YAML 1.2`. The three `%TAG` guards are `Ok`.
- *Shared-ref bundle:* `digest_of(shared)` is `Ok` and **equals** `digest_of(expanded)` on the current code. The
  merge key stays a key `<<` in both, as T030-R2 says.
- *Arithmetic:* `f` = 2,621,435, the definitions = 2,995,640 and one more `*f` = 5,617,075. `laughs()` crosses the
  cap at the third alias of `l6` (4,430,599). All of these match T030-R2.
- *Phase base* (`6907b9e6`, with the four final phase 3 test files overlaid, the prototype included):
  `cargo test --test parse_bound --no-run` gives exactly one error, `E0432` at the `use` of
  `spawn_supervisor_with_hooks` / `SupervisorHooks`. A probe with a deliberate type error in a new function added
  `E0308` beside it, so rustc type-checks the new code despite the `E0432`. T042-R2's expectation is reachable.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| U11 | Underspecification | HIGH | plan.md:L317-323 (block span, owner column); research.md:L164-167; tasks.md:L547-549 (T034-R2) | The owner column is defined only for `key: &x`, `- &x` and `? &x`. Three cases have none: an anchor that is the first token of its line (P2: `a:\n  &x\n  b: 1`, also after a tag, or under `-\n`), the root anchored without `---` (P3: `&x\na: …`) and an anchor on an implicit key (`&k a: 1`). Closing the span at the next line at the anchor's own column under-counts every alias to it. On the root it also disables the open-span refusal. A 600 kB self-referencing root reached 1.82 GB in 11.7 s and grows linearly (about 13 GB at 4 MiB, an allocation abort). | Define the end for these cases: an anchor that starts its line ends before the first later line indented *less* than the anchor's column. The root without `---` behaves like the root after `---` (the next marker or the end). An anchor followed by an implicit key on the same line (`&k a:`) may conservatively own the whole entry (an over-count). |
| U12 | Underspecification | HIGH | plan.md:L312-319 (flow and block span ends); research.md:L164-167 | The block "otherwise" rule ends a span at any line indented at most to the owner column, even when that line continues a flow collection or quoted scalar opened inside the node (P4, P5: libyaml does not enforce indentation there). With column-0 continuation lines, an anchor of any size counts about 10 bytes, and the R2-01 shape gets past the budget (P4: 28 kB, 1.33 GB). The flow rule's "next `,`" does not exclude commas in comments or quoted scalars (P9). | State that span ends are taken on the nesting scan's token stream: a line never ends a block span while a flow collection or quoted scalar opened after the anchor is still open, and `,` and closers count only outside quoted scalars and comments. |
| U13 | Underspecification | HIGH | plan.md:L319-322 (the `- ` exception); research.md:L166 | The same-column `- ` exception covers only "the value of a block mapping key". libyaml also takes an indentless sequence as an explicit key (P6: `? &x\n- a\n- b\n: v`) and as an explicit value (P7: `: &x\n- a`), and there the span would end at the first `- ` line, a bypass of the same kind as U12. For the PyYAML form it targets, the exception holds (probes above). | Extend the exception to an anchor after `? ` and after a line-leading `: `, when only a tag or comment follows it on its line. Or, more simply: a `- ` line at exactly the owner column stays inside whenever the anchor's line holds nothing after the anchor and tag. |
| I20 | Inconsistency | HIGH | plan.md:L329-331 ("as libyaml resolves it"), L346-350 (name table); research.md:L168-169; tasks.md:L549-551 (T034-R2) | Resolution does not match `yaml_serde` 0.10.7. Its loader assigns `id = anchors.len()` and keys the alias table by id (`loader.rs` L91-111), so after a reused name the next *new* anchor takes the same id and every later alias to the reused name replays the new anchor (P8: `e: *a` gives `[9, 9, 9]`, not `3`). The plan's `name → Closed(size)` table then under-counts without limit, and it misses self-references (P8b: `*a` resolves to the still-open `c`, 128× replay). | Mirror `yaml_serde` exactly: keep `name → id` with `id = map.len()` at each definition and an `id → Open/Closed(size)` table overwritten in definition order, and resolve an alias through both. Or refuse a reused anchor name (PyYAML never reuses one). Add P8 and P8b to T030-R2 (both are under 1 kB and red-safe). |
| U14 | Underspecification | HIGH | plan.md:L295-305 (node-start list: "after `: `", "a blank"); research.md:L170-173; tasks.md:L545-547 | The node-start list writes the separators with a literal space. `yaml_serde` accepts a tab after a block `:`, after a flow `:` and between a property and its node (P1). A pass that reads only `: ` misses `a:\t&a [big]`, and every alias to it then counts 0 as "undefined" (I21), which is a total bypass (`b:\t*a` repeated). | Say "a blank (space or tab)" wherever the list names a separator, as libyaml does. Add a tab-separated anchor and alias to T030-R2. |
| I21 | Inconsistency | HIGH | plan.md:L335-339 (undefined alias); research.md:L174-175 | The reason given for counting an undefined alias as 0 is false. `yaml_serde` stops *loading* at an unknown alias, but it then deserialises (and replays) every event before it, and returns the error only afterwards (`de.rs` L131-145; P21: 2.0 s and 294 MB before `unknown anchor`; a trailing syntax error behaves the same, P20). The rule makes the budget fail open: any anchor the pass fails to recognise (U14, or a future gap) makes all its aliases free. | Refuse an alias to a name with no recognised earlier anchor with the budget detail (the outcome is `Unparseable` either way; only the detail changes), or charge it the remaining budget. Correct the rationale in plan.md and R6. |
| C6 | Coverage | HIGH | tasks.md:L479-540 (T030-R2 item 1) | Every over-budget case uses single-line anchors (`defs()`, `laughs()`, `a: &a [1, *a]`), and the only multi-line anchor (the bundle's `actor: &id001`) is checked only for admission. A pass that ends every block span at the anchor's line end, ignores the `- ` exception, or never closes the root span after `---` still passes T030-R2. The span rules are the security property, so none of them is tested. | Add red-safe `defs()` variants in which the last anchor `f` spans lines and only the span rule makes `p: *f` exceed the cap: (a) `l5: &f\n  k1: *e\n  …\n  k8: *e`; (b) `l5: &f\n- *e\n…` (the PyYAML exception); (c) `? &f\n- *e …\n: v` (U13); (d) a column-0 flow continuation `l5: &f\n  k: [*e,\n*e, …]` (U12); (e) `l5:\n  &f\n  k1: *e …` (U11); (f) `--- &f` root with `*f` inside (open span); (g) P8/P8b (I20); (h) tab separation (U14). Each has about 60 events, so the repetition limit stops it on the red commit. |
| I22 | Inconsistency | LOW | plan.md:L290-291; tasks.md:L574 (T041-R2) | "The budget admits that shape up to n = 1,446": under plan.md's counting the span of `&a [1,1,…]` is 2n + 4 bytes (from `&` through `]`, no line break), so n(2n + 4) ≤ 4,194,304 gives n = 1,447 (4,193,406). 1,446 matches a span that includes the line break, which L317 excludes. T041-R2 finds n empirically, so a correct pass prints 1,447 and contradicts the expectation. | Say 1,447, or "about 1,450", in both places. |
| I19 | Inconsistency | LOW | research.md:L428 (R11 leftover-parse row) vs research.md:L211-216 (R6); crates/studio-core/README.md Known limits | Carried forward unchanged: R11 and the crate README still say "Not bounded by the pre-pass". These are pending edits of T040-R2 and T041-R2, which name them. | None beyond T040-R2 and T041-R2. |
| U9 | Underspecification | LOW | tasks.md:L353-368 (T029); research.md R5 Test; quickstart.md:L51 | Carried forward unchanged: T029 asserts only the total after `stop()` (3), which merges US5 scenarios 4 and 7. | Optional: also assert `count == 2` after the drained `Stopped`. |
| A2 | Ambiguity | LOW | research.md:L133-135 (R6) | Carried forward unchanged: "over-counts" (L133) and "a lower bound on true YAML depth" (L135) read as contradictory. | Reword L135 to "not an upper bound". |
| I6 | Inconsistency | LOW | research.md R6 Tests case 3; quickstart.md:L52; tasks.md:L380-381 (T030 case 3) | Carried forward unchanged: only T030 carries the qualifier "starts at column 0 and has no other block indicator" for the admitted 128-level line. | Add the qualifier to R6 case 3 and to the quickstart row. |

### Previous findings, one by one

| ID (sev.) | Status | Evidence |
|----|--------|----------|
| I16 (HIGH) | **Resolved** | R2-01 is now option (b). spec.md FR-007 and US5 scenario 1, research.md R6, data-model.md § Actual and contracts/rust-api.md L37-42 no longer claim that bundles contain no alias. They admit shared-object bundles within the budget. plan.md L381-385 records the open point as resolved by the revision. The shared-ref bundle (PyYAML `&id001` under a column-0 sequence, merge key, repeated small anchors) has the digest of its alias-free form on the current code. |
| C3 (MEDIUM) | **Resolved** | T030-R2 item 1 now covers the implicit key `*f : 1`, the compact nested `- - *f`, the flow continuation `p: [1,\n  *f]` and the guard `p: foo\n  *f`. All refused cases fail on the red commit and the guard holds (prototype). |
| I17 (LOW) | **Resolved** | There is one position list (plan.md L294-310). R6 and T034-R2 cite it, and T030-R2 numbers its cases by it. |
| U10 (LOW) | **Resolved** | T030-R2 item 3 has four precedence pairs. On the red commit the first gives `TOO_DEEP` and the third and fourth give `yaml_serde` errors, so the function fails on an assertion. |
| C4 (LOW) | **Resolved** | There is a column-0 `%TAG` guard inside a multi-line quoted scalar (`Ok` on the red commit), and plan.md and R6 say that at column 0 only the quoted-scalar exclusion decides. |
| I18 (LOW) | **Resolved** | T042-R2 now says "build errors only `E0432`, only in new binaries (cargo may stop after the first failing target)" and "not an abort, a signal or a build error". |
| C5 (LOW) | **Resolved** | T041-R2 measures the largest admitted expansion and the refused blowups and records C5 as accepted with the example as evidence. |
| I19, U9, A2, I6 (LOW) | Unchanged | Carried forward above. |
| U8, I14, I15, I7, I8-I13, U5-U7, A1, I5, C1, C2, I1-I4, U1-U4 | Resolved or decided earlier; unchanged | `e39dfea8` touches none of their evidence. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 route-classification | Yes | T002, T003, T005, T006, T010, T011 | phase 1 approved |
| FR-002 digest-is-unavailable | Yes | T014, T015, T019 | |
| FR-003 pin-unreadable-kind-and-docs | Yes | T014, T015, T019, T023, T024, T025 | |
| FR-004 stream-generation | Yes | T014, T016, T021, T023, T024, T025 | |
| FR-005 terminal-state-after-panic | Yes | T002, T004, T007, T008, T010, T011, T012 | phase 1 approved |
| FR-006 retry-drain | Yes | T029, T036, T041 | U9 optional |
| FR-007 parse-bound (nesting, alias budget, `%TAG`) | Yes | T030, T034, T035, T040, T041; T030-R2, T034-R2, T040-R2, T041-R2, T042-R2 | U11-U14, I20, I21 (definition under-counts), C6 (span rules untested) |
| FR-008 owner-scan-off-worker | Yes | T027, T028, T031, T037, T041 | D2 |
| FR-009 transient-spawn-retry | Yes | T028, T032, T038, T039 | D2 |
| FR-010 supervisor-pin-mapping | Yes | T015, T020 | |
| FR-011 loopback-refuses-port-0 | Yes | T014, T017, T018, T022 | D1 |
| FR-012 scratch-and-claim-dirs | Yes | T043, T044, T047, T048, T051 | D3 |
| FR-013 fake-out-of-release | Yes | T009, T045, T046, T048, T051, T053 | |
| FR-014 no-dependency-on-tests | Yes | T043, T047, T053 | D3 |
| FR-015 no-unread-logs | Yes | T045, T049 | |
| FR-016 readiness-race-integration | Yes | T050, T052 | |
| FR-017 red-first-evidence | Yes | T013, T026, T042, T030-R2, T042-R2, T053 | fix-round red fails on assertions and builds on the base with `E0432` only (prototype) |
| FR-018 phase-1-holds-FR-001-FR-005 | Yes | T001-T013 | |
| SC-001 items-traceable | Yes | item table, T053 | |
| SC-002 panic-terminal-1s | Yes | T004, T012 | |
| SC-003 parse-4MiB-budget | Yes | T030, T041, T041-R2, T042-R2 | the bound holds only if U11-U14, I20 and I21 are fixed |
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
| `Actual.Unparseable.detail` (pre-pass details) | data-model.md § Actual | T030, T034, T030-R2, T034-R2 | consistent: `"nesting deeper than 128"`, `"alias expansion over 4194304 bytes"` and `"more than 16 %TAG directives"` match in data-model, plan, R6, contracts, quickstart and tasks |
| `ChangeStream.endpoint` / `ChangeStream.generation` | data-model.md § ChangeStream | T014, T021 | consistent |
| `ServiceEndpoint.loopback` | data-model.md § ServiceEndpoint::loopback | T014, T017, T022 | consistent |
| `SupervisorHooks.ownership_probe` | data-model.md § SupervisorHooks and spawn_supervisor_with_hooks | T028, T031, T037 | consistent |
| `SupervisorHooks.spawn_fault` | same | T028, T032, T038 | consistent |
| `SupervisorConfig.hooks` | removed by D2 | — | no task or artifact still names it |

**Constitution Alignment Issues:** none. VIII: the fix round's red commit is test-only, in `tests/`, fails on detail
assertions without exhausting memory on the red commit, and adds no base build error (prototype). III: no file under
`contracts/` changes. IX: R2-01 (b) carries the operator and the relaying session. The findings above ask for the
definition to be completed, not for the decision to change. VII: this report names no absolute or temporary path, and
the scratch copies lived outside the repository and were removed.

**Unmapped Tasks:** none.

**Metrics:**

- Total Requirements: 26 (FR-001 to FR-018, SC-001 to SC-008)
- Total Tasks: 57 active (T001 to T053 with T033 removed, plus T030-R2, T034-R2, T040-R2, T041-R2, T042-R2)
- Coverage %: 100
- Ambiguity Count: 1
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- No CRITICAL finding. Seven HIGH findings, all in the R2-01 (b) definition and its tests. Resolve them before the
  phase 3 fix round starts (T030-R2), because T034-R2 implements "exactly as plan.md defines it":
  - complete the span rules in plan.md § Operator decisions R2-01 (owner column for an anchor that starts its line,
    for the unmarked root and for an implicit-key anchor, U11; span ends taken outside open flow collections, quoted
    scalars and comments, U12; the indentless-sequence exception for `? &x` and `: &x`, U13);
  - accept a tab as separation (U14);
  - mirror `yaml_serde`'s anchor-id resolution or refuse reused names (I20);
  - refuse undefined aliases with the budget detail, and correct the "before anything is built" rationale (I21);
  - add the red-safe multi-line, reuse and tab cases to T030-R2 (C6).

  These are manual edits to plan.md, research.md R6, and tasks.md T030-R2 and T034-R2. No spec change is needed:
  FR-007's wording ("the expanded size of its aliases … exceeds 4 MiB") already requires a sound count.
- LOW: I22 (1,447) can go into the same edit. I19 stays with T040-R2 and T041-R2. U9, A2 and I6 can wait.
- Once those are fixed, T030-R2 as now written stays test-first and base-buildable. The prototype confirms that
  every function fails on its detail assertion on the red commit, in 0.3 s, under a 4 GB memory cap.
