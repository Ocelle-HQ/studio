---
analyzed_at: 2026-12-30T03:55:02Z
input_digest: sha256:920e7577e06ea53942ca63d874cf6e386b2f759f5ab21b0a7e78ef82fa787f41
critical: 0
high: 0
medium: 0
low: 1
coverage: 100
---

## Specification Analysis Report

Feature: `specs/006-studio-core-follow-ups`. This re-analysis is at `610e79fb`. Since the previous analysis
(`ac6df127`), `610e79fb` changes only plan.md wording (`git diff ac6df127 610e79fb`: one file, 9 insertions, 5
deletions, two hunks), so no new build or measurement was run; the results below, measured at `02a023af`, still hold.
The two hunks:
- L683-689: the scan stop rule now names the leading-`...` exception, with the measurement this report recorded;
- L767-769: I27's example is now the YAML-led `k: [a,\n%TAG …\n]\n`.

Both were checked against this report's measurements and against `parse_document` (`crates/studio-core/src/contract.rs`
L174-181: after an optional BOM, a first non-whitespace byte of `{` or `[` routes to `serde_json` only), and both are
correct. I27 is resolved. No other text changed.

The earlier analysis was at `02a023af`. That commit applies the operator's U19
option (a) across plan.md, research.md, data-model.md, contracts/rust-api.md, quickstart.md and tasks.md:
- a token-only libyaml-rs scan runs first and refuses at the first TAG-DIRECTIVE token;
- the scan stops at the second document's DOCUMENT-START, at STREAM-END, at the 129th open collection token, or at a
  scanner error;
- then come the events pass (depth, alias budget, DOCUMENT-START backstop) and `yaml_serde`;
- the byte-0 early-out is gone;
- T030-R2 gains item 6.

Inputs: those artifacts, spec.md and the constitution. Also read: libyaml-rs 0.3.0 `scanner.rs`
(`yaml_parser_fetch_more_tokens` L178-211, `yaml_parser_fetch_next_token` L213-325, `yaml_parser_stale_simple_keys`
L327-371) and `parser.rs` (`yaml_parser_parse_document_start` L200-345, `yaml_parser_parse_document_end` L362-390).
`.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hook.

**Summary.** U19 is resolved by the design and by the planned tests, and I19 is resolved with it. A scratch prototype
of the planned `parse_document` was built on HEAD's tree, with JSON routing, the token scan exactly as the U19 bullet
specifies, the events pass and then `yaml_serde`. Under it:
- no `%TAG` directive that libyaml's parser would apply escaped the scan, in source reading, in 22 targeted cases or in
  1.2 million random documents;
- the scan is linear on 4 MiB inputs;
- the worst admitted 4 MiB document takes 3.8 s end to end in release, which matches the plan's figure;
- all 13 `parse_bound` functions pass, T030-R2's included, and item 6 passes in 20 of 20 suite runs under load.

On HEAD's code, the six T030-R2 functions fail on detail assertions; item 6 fails after 1.32 s, with no allocation
failure. On the phase base the only build error is `E0432`. The one LOW finding raised then (I27, a JSON-led plan
example) is now resolved; U9 stays open.

### Soundness of the scan's stop rules (task 1)

**By the source.**
- libyaml's parser processes directives only in `yaml_parser_parse_document_start`, for an explicit document.
- In the stream's first document state (`implicit` true), any first token other than VERSION-DIRECTIVE, TAG-DIRECTIVE,
  DOCUMENT-START or STREAM-END starts an implicit document with no directives. So until the first content token or
  the first `---`, every token the parser can apply is a directive token, and the scan refuses at the first
  TAG-DIRECTIVE.
- After the first document, `yaml_parser_parse_document_end` empties the tag stack. The next document's directives
  must be followed by its `---`, or the parser fails with "did not find expected <document start>". The scan sees
  every token before that `---`, so it refuses at any directive there.
- Scanner errors: the scan and both later stages drive the same deterministic scanner over the same bytes. Their token
  streams are therefore identical up to the error, and the parser can only stop earlier. A TAG-DIRECTIVE token still
  held back for simple-key lookahead when the error comes is never delivered to the parser either.
- `%YAML` does not set `opened`, and a second `%YAML` is `yaml_serde`'s existing error. A reserved directive is a
  scanner error ("found unknown directive name").

**One gap in the stated argument, harmless as measured, now stated in the plan.** plan.md L683-684 said (before
`610e79fb`) that the DOCUMENT-START that stops the scan "is exactly the `---` of the second document". That is not true when the stream starts with a `...` marker. The
DOCUMENT-END token sets `opened`, so the scan stops at the first document's `---`. In the first document state
libyaml does not skip a DOCUMENT-END token: it opens an implicit document on it, and parsing fails at once with "did
not find expected node content". So no directive after it is ever processed. Measured on
`...\n---\na: 1\n` + n `%TAG` lines + `---\nb: 1\n`, at 48 B, 64 KiB and 256 KiB:
- the scan stops after 3 tokens;
- the events pass admits at the libyaml error in 0.07-0.12 ms, with no duplicate check;
- `digest_of` gives `"not YAML (did not find expected node content, while parsing a block node)"`.

No finding was raised, because the outcome is safe. `610e79fb` adds the sentence (plan.md L684-689); its claims
(DOCUMENT-END sets `opened`, the stop at the first document's `---`, the implicit document opened on `...`, the error
text, 3 tokens, the three sizes) match the measurement above exactly.

**Measured, differential.** 1.2 million random documents were built from 51 fragments: brackets, indicators, `...`,
`---`, `%TAG`, `%YAML`, `%FOO`, anchors, aliases, tags, quotes, block-scalar headers, comments, every libyaml line
break, a BOM, 130-deep `[`, `- ` and `{a: ` runs, and `...`/`%TAG`/`---` tails. Four seeds of 300,000 documents each
gave:
- about 262,000 refused by the scan;
- about 118,000 depth stops;
- **0 documents** where the scan went on and the events pass then refused with `"%TAG directive"`. The backstop never
  fired, so the scan missed no directive the parser applied;
- **0 documents** where the scan stopped at depth and `yaml_serde` then parsed `Ok`. The claim "token depth never
  exceeds event depth" held.

**Targeted cases (prototype, `digest_of`):**
- refused with `"%TAG directive"` by the scan:
  - `---\na: 1\n...\n` + `tag()` + `---\nb: 1\n`;
  - `a: 1\n` + `tag()` + `---\nb: 1\n` (implicit end, no `...`);
  - `a: 1\n%YAML 1.2\n` + `tag()` + …;
  - `&a\n` + `tag()` + …;
  - `--- |\n  text\n` + `tag()` + …;
- left to `yaml_serde`'s error, as the plan states:
  - a third document's directive (scan stops at the second `---`; "more than one document");
  - `---\n---\n` + `tag()` + … (the directive heads a third document);
  - `\u{FEFF}%TAG …` (scanner error, "found character that cannot start any token");
  - `%FOO x\n` + `tag()` ("found unknown directive name");
  - `--- |\ntext\n` + `tag()` + `---\nb: 1\n`: scanner error, then "more than one document";
- not refused: C4 `--- "abc\n%TAG !e! x\n"\n` gives `Ok`.

### Linearity of the scan (task 2)

**Per token.** The only depth-dependent work per token is the walk over the simple-key slots, done in
`yaml_parser_stale_simple_keys` and in the loop of `yaml_parser_fetch_more_tokens`. Each token is fetched once, and
each fetch walks at most the open flow levels. The depth stop holds those at 129, plus the bounded lookahead of one
stale window (one line, or 1,024 characters). The cost is therefore at most a constant of about 2 × 129 slot checks
per token. The densest token shapes (`a,` or `[],`, one token per byte) at depth 126-127 reach that bound.

**Measured** (release, one run each, unloaded): `x: ` + 127 `[` + `a,`… + `a` + 127 `]`.

| Size | Scan | Events pass | `yaml_serde` | `digest_of` end to end | VmHWM |
|------|------|-------------|--------------|------------------------|-------|
| 1 MiB | 0.28 s | 0.28 s | 0.38 s | 0.96 s | 123 MB |
| 2 MiB | 0.71 s | 0.57 s | 0.76 s | 1.89 s | 242 MB |
| 4 MiB | 1.09 s | 1.14 s | 1.52 s | **3.80 s** | 482 MB |

End to end, the time doubles with the size. Depth stops stay fast: `x: ` + 4 MiB of `[` is refused within
milliseconds, and `parse_bound` cases 2 and 3 pass.

### Flow depth and the events pass and `yaml_serde` (task 3)

Both stages drive the same scanner. On admitted inputs each therefore pays the same bounded per-token constant as the
scan. The cost grows with depth up to the cap but stays linear in size; it is not superlinear. Neither stage ever runs
past a 129th open collection: the events pass refuses there, and `yaml_serde` never runs on such a document.

The worst admitted 4 MiB shapes, end to end through `digest_of` (scan + events + `yaml_serde` + canonical JSON +
SHA-256):

| Shape (4 MiB) | Release | Test profile |
|---------------|---------|--------------|
| `x: ` + 126 `[`, `a,`… (depth 127) | 3.86 s | — |
| `x: ` + 127 `[`, `a,`… (depth 128) | 3.80 s | **13.99 s** |
| `x: ` + 126 `[`, `[],`… | 3.57 s | 9.57 s |
| `x: ` + 126 `[`, `{},`… | 3.38 s | — |
| HEAD's "flow nesting held at 128" (`- ` + 127 `[`, repeated) | 2.71 s (VmHWM 1.0 GB) | 13.38 s |
| depth 127, many simple keys (`{a: b, …}`) | 2.45 s | — |
| depth 127, one item per line | 2.52 s | — |
| depth 127, `'',` | 2.45 s | — |
| depth 64 | 2.84 s | — |
| `k: v` lines | 0.78 s | — |

- **Against the plan.** plan.md L870 records "about 3.8 s in all" in release for the depth-127 shape, which matches.
- **Against R11.** The R11 leftover bound rises from 7.91 s (test profile) and 1.68 s (release) to about 14.0 s and
  3.9 s. T041-R2 already re-measures these shapes with both passes and updates R11 when the new run is higher, so this
  is recorded, not a gap.
- **Against the start budget.** The start check still ends at the deadline (SC-003). In the test profile the
  `spawn_blocking` thread runs about 4 s past a 10 s budget. In release it finishes inside the budget.

### Precedence and outcome changes (task 4)

All three changes the planner listed (U19 bullet, "Outcomes that change", plan.md L756-773) were checked through the
prototype:

| Change | Document | Result |
|--------|----------|--------|
| directive in a second document behind an earlier alias refusal | `laughs()` + `...\n` + `tag()` + `---\nb: 1\n` | `"%TAG directive"` (the events pass alone gives the bytes detail) |
| behind a depth refusal the token count does not reach | `z: ` + 65 × `[a: ` + `x\n...\n` + `tag()` + `---\nb: 1\n` (event depth 130, token depth 66) | `"%TAG directive"` (alone: `"nesting deeper than 128"`) |
| misplaced column-0 directive in a multi-line flow collection | `k: [a,\n` + `tag()` + `]\n` | `"%TAG directive"`, where libyaml alone errors. The plan's earlier example `[a,\n%TAG …\n]\n` was JSON-led and gave `"not JSON (expected value at line 1 column 2)"` (I27); `610e79fb` replaces it with this measured document (I27 resolved) |

The "unchanged" list holds:
- `deep()` + `...\n` + `tag()` gives `TOO_DEEP` (depth stop after 133 tokens);
- `tag()` + `---\n` + `deep()` gives `TAGS`;
- the third-document directive, `\u{FEFF}%TAG`, the C4 guard and `--- |\ntext\n` + `tag()` are as above.

### T030-R2 built against HEAD (task 5; scratch copies via `git archive`, outside the repository, removed afterwards)

All six were written as specified, with every constant, helper, document and size assertion: functions 1-4 and 6, and
the item 5 split of the round 1 function. The sizes asserted were:
- `defs()` 342 B and `laughs()` 347 B;
- U18 `%TAG` documents under 60 B, and the U16 form 850 B;
- the `\r` compact document 264 B, and the U18 nesting documents 138-146 B;
- the staircase 389 B;
- P30 50 B and P32 361 B;
- `D` 93 B, `shared_text` 188 B and `expanded_text` 665 B;
- item 6 exactly 121,780 B.

All debug builds ran under `ulimit -v`.

**HEAD `02a023af` (red commit).** Each function exits 101 on a detail assertion:

| Function | Time | Result |
|----------|------|--------|
| 1 | 0.03 s | `laughs()`: `"not YAML (repetition limit exceeded)"`, not `BYTES` |
| 2 | 0.01 s | `tag()` + `---\na: !e!x 1\n`: `Ok`, not `TAGS` |
| 3 | 0.01 s | `laughs()` + `deep()`: `TOO_DEEP`, not `BYTES` |
| 4 | 0.02 s | `long_head(X)` + `p: *b5\n`: the repetition limit |
| item 5 | 0.01 s | `--- - - …` gives `TOO_DEEP` |
| **6** | **1.33 s** | the first call, after **1.32 s**: `Ok`, not `TAGS`. No timing is asserted. It fails the same way under a 400 MB address-space cap, so no OOM |

**Scaffold `ba1759ae`** (the four phase 3 test files overlaid). Every function exits 101 on an assertion, with no
abort. Functions 1 and 4 give the JSON-then-YAML repetition limit, function 2 gives `Ok`, and function 3 gives the
recursion limit. Function 6 gives `Ok` after 1.32 s.

**Phase base `6907b9e6`** (same overlay, own target directory). `cargo test -p studio-core --test parse_bound --frozen
--no-run` gives exactly one error, `E0432`, at the `use` of `spawn_supervisor_with_hooks` / `SupervisorHooks`.

**Prototype (model of T034-R2).** All 13 `parse_bound` functions pass (14.7 s), cases 1-4 and the round 1 admitted
function included. The lockfile change is one added line, `"libyaml-rs",`.

### Item 6's timing bound (task 6)

| Configuration (test profile) | Time per call |
|------------------------------|---------------|
| After the fix, unloaded | 0.27-0.36 ms |
| A fix relying on the backstop alone (events pass, without the scan) | 1.25-1.32 s, which fails the bound by 5× |
| `yaml_serde` on the red commit | 1.32 s |

**Under load.** The whole `parse_bound` binary ran 20 times while 8 CPU hogs used the machine's 4 cores. Every suite
passed. Fastest of three: median 0.30 ms, worst 0.34 ms. Worst single call: 12.3 ms.

**Verdict: not flaky.** The margin is about 700× on the fastest of three. One descheduled call cannot fail the
assertion, because it takes the minimum of three. The only weakness is in what the bound can tell apart, and it is
accepted. The bound separates the scan from the backstop by 5× on this machine. A runner about 5× faster could let a
backstop-only fix pass, but the detail assertion and the fix review still apply. CI runs the test profile
(`ci.yml` L93), which is where the bound separates the two.

### Findings

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| U9 | Underspecification | LOW | tasks.md:L353-364 (T029); research.md R5 Test; quickstart.md:L51 | Carried forward unchanged: T029 asserts only the total after `stop()` (3), which merges US5 scenarios 4 and 7. | Optional: also assert `count == 2` after the drained `Stopped`. |

### Previous findings

| ID (sev.) | Status | Evidence |
|-----------|--------|----------|
| U19 (HIGH) | **Resolved** under option (a) | **By design:** the scan refuses at the first TAG-DIRECTIVE token, before `yaml_parser_process_directives` runs. Its stop rules miss no directive the parser applies (source reading, 22 targeted cases, 1.2 M random documents with 0 backstop firings). **Linear:** 3.8 s end to end at 4 MiB, scaling linearly from 1 MiB. **By tests:** T030-R2 item 6 fails on HEAD after 1.32 s, passes the prototype in 0.3 ms and fails a backstop-only fix at 1.25 s. T041-R2 measures the four 4 MiB duplicate-check shapes as refusals under a 60 s child limit, and its "must be refused" now holds. T040-R2 keeps the 465 s figure as the reason, not as a limit |
| I27 (LOW) | **Resolved** at `610e79fb` | plan.md L767-769 now gives `k: [a,\n%TAG …\n]\n`, the YAML-led document measured above (`"%TAG directive"`, where libyaml alone errors), and notes that a document whose first byte is `[` goes to `serde_json` only, which matches `parse_document` (`contract.rs` L176-177) |
| I19 (LOW) | **Resolved** | Its `%TAG` half depended on U19. Under (a), T040-R2's and T041-R2's removal of "not bounded by the pre-pass" (README L88-91, R11) is correct for both `%TAG` and aliases, and both tasks carry the replacement figures |
| U9 (LOW) | Open | above |
| U18, A2, I6, U17, C7, A4, I26, U16, L17, A3, I25, I23, U15, L16, I24, U11-U14, I20-I22, C6, I16, C3, I17, U10, C4, I18, C5, U8, I14, I15, I7, I8-I13, U5-U7, A1, I5, C1, C2, I1-I4, U1-U4 | Resolved or decided earlier; unchanged | The U18 cases still pass in the prototype: function 2's five `%TAG` shapes and function 3's five nesting shapes and the staircase. The item 5 split holds |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 route-classification | Yes | T002, T003, T005, T006, T010, T011 | phase 1 approved |
| FR-002 digest-is-unavailable | Yes | T014, T015, T019 | |
| FR-003 pin-unreadable-kind-and-docs | Yes | T014, T015, T019, T023, T024, T025 | |
| FR-004 stream-generation | Yes | T014, T016, T021, T023, T024, T025 | |
| FR-005 terminal-state-after-panic | Yes | T002, T004, T007, T008, T010, T011, T012 | phase 1 approved |
| FR-006 retry-drain | Yes | T029, T036, T041 | U9 optional |
| FR-007 parse-bound (nesting, alias budget, `%TAG`) | Yes | T030, T034, T035, T040, T041; T030-R2, T034-R2, T040-R2, T041-R2, T042-R2 | U19 resolved; worst admitted 4 MiB end to end 3.8 s release, 14.0 s test profile |
| FR-008 owner-scan-off-worker | Yes | T027, T028, T031, T037, T041 | D2 |
| FR-009 transient-spawn-retry | Yes | T028, T032, T038, T039 | D2 |
| FR-010 supervisor-pin-mapping | Yes | T015, T020 | |
| FR-011 loopback-refuses-port-0 | Yes | T014, T017, T018, T022 | D1 |
| FR-012 scratch-and-claim-dirs | Yes | T043, T044, T047, T048, T051 | D3 |
| FR-013 fake-out-of-release | Yes | T009, T045, T046, T048, T051, T053 | |
| FR-014 no-dependency-on-tests | Yes | T043, T047, T053 | D3 |
| FR-015 no-unread-logs | Yes | T045, T049 | |
| FR-016 readiness-race-integration | Yes | T050, T052 | |
| FR-017 red-first-evidence | Yes | T013, T026, T042, T030-R2, T042-R2, T053 | verified: the six fix-round functions fail on assertions on HEAD and the scaffold; `E0432` only on the base |
| FR-018 phase-1-holds-FR-001-FR-005 | Yes | T001-T013 | |
| SC-001 items-traceable | Yes | item table, T053 | |
| SC-002 panic-terminal-1s | Yes | T004, T012 | |
| SC-003 parse-4MiB-budget | Yes | T030, T041, T041-R2, T042-R2 | holds at the deadline |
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
| `Actual.Unparseable.detail` (pre-pass details) | data-model.md § Actual | T030, T034, T030-R2, T034-R2 | consistent: the five details and the precedence (a directive the scan reaches first, then stream order in the events pass) match in spec, data-model, plan, R6, contracts, quickstart and tasks. The prototype gives each one exactly |
| `ChangeStream.endpoint` / `ChangeStream.generation` | data-model.md § ChangeStream | T014, T021 | consistent |
| `ServiceEndpoint.loopback` | data-model.md § ServiceEndpoint::loopback | T014, T017, T022 | consistent |
| `SupervisorHooks.ownership_probe` | data-model.md § SupervisorHooks and spawn_supervisor_with_hooks | T028, T031, T037 | consistent |
| `SupervisorHooks.spawn_fault` | same | T028, T032, T038 | consistent |
| `SupervisorConfig.hooks` | removed by D2 | none | no task or artifact still names it |

**Constitution Alignment Issues:** none.

- VIII: the fix round's red commit is test-only, in `tests/`. It fails on detail assertions, with no allocation
  failure, on HEAD and on the scaffold. Item 6 fails in 1.3 s. It adds no base build error beyond `E0432` (verified).
- III: no file under the repository's `contracts/` changes.
- IX: U19 was decided by the operator (option (a)). Nothing in this report needs a new decision.
- VII: this report names no absolute or temporary path. The scratch copies lived outside the repository and were
  removed.

**Unmapped Tasks:** none.

**Metrics:**

- Total Requirements: 26 (FR-001 to FR-018, SC-001 to SC-008)
- Total Tasks: 57 active (T001 to T053 with T033 removed, plus T030-R2, T034-R2, T040-R2, T041-R2, T042-R2)
- Coverage %: 100
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- There is no CRITICAL, HIGH or MEDIUM finding, so the fix round (T030-R2 onward) may start.
- I27 is resolved, and the leading-`...` case is now stated in plan.md L684-689.
- LOW U9 can wait.
- Holding without change:
  - U19, I19 and I27 are resolved;
  - the scan's stop rules are sound, and the scan is linear;
  - the worst admitted 4 MiB document matches the plan's 3.8 s in release (14.0 s in the test profile, for T041-R2's R11
    update);
  - T030-R2 is red-safe, and base-buildability holds (`E0432` only);
  - item 6's 250 ms bound is not flaky.
