---
analyzed_at: 2026-12-30T02:53:16Z
input_digest: sha256:f129a830132f00a9d43b588fdf63857bed2ae56e16260650e364b6c6269cabd1
critical: 0
high: 1
medium: 0
low: 2
coverage: 100
---

## Specification Analysis Report

Feature: `specs/006-studio-core-follow-ups`. This re-analysis is at `b3a0443f`, which applies the operator's U18
option (b) across plan.md, research.md, data-model.md, contracts/rust-api.md, quickstart.md and tasks.md. Under
option (b), nesting and `%TAG` move onto the libyaml events pass, the textual scan is dropped, and only a byte-0
`%TAG` early-out remains.

Inputs: those artifacts, spec.md and the constitution. Also read:
- `contract.rs` (`parse_document`, `check_contract`), `supervisor/mod.rs` (`await_ready`) and `tests/parse_bound.rs`
  at HEAD;
- yaml_serde 0.10.7 `de.rs` L102-148 and `loader.rs`;
- libyaml-rs 0.3.0 `parser.rs` (`yaml_parser_process_directives` L1174-1315, `yaml_parser_append_tag_directive`
  L1318-1355, `yaml_parser_parse_document_end` L376-379) and `lib.rs` (`strcmp` L163-167, which calls two `strlen`s and
  compares the full slices).

`.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hook.

**Summary.** U18 is resolved by the design and by T030-R2's planned cases. A scratch prototype of the planned
`parse_document` refuses every P38-P41 shape, at 600 bytes and at 4 MiB, in under 20 ms. It also passes all 110
T030-R2 cases. The two-documents scope matches `yaml_serde`. T030-R2 is red-safe on the red commit and on the
scaffold, and it gives `E0432` only on the phase base. The six libyaml early-stop cases give the details the plan
states.

One new HIGH finding, U19, from the open measurement the operator asked for. When the early-out is evaded, libyaml's
`%TAG` duplicate check runs before the events pass can refuse, and its cost is quadratic:
- **At 4 MiB:** one blank line, then 318,915 distinct `%TAG` directives. The events pass spends **465 s** in release
  before it refuses with `"%TAG directive"`.
- **The deadline:** the start check still reports a timeout at the deadline (10 s by default). The `spawn_blocking`
  thread, though, stays busy for about 455 s after it.

### Measurement: libyaml's `%TAG` duplicate check before DOCUMENT-START (task 1)

**Setup.** A scratch prototype of the planned `parse_document`, built in release with `ulimit -v` 4 GB. It has:
- JSON routing;
- the byte-0 early-out (`%TAG` then a space or a tab);
- the events pass, set up as `yaml_serde`'s parser (heap parser, UTF-8, input string), with:
  - depth +1/-1 on collection start and end events, refusing at 129;
  - a `%TAG` check at DocumentStart (`tag_directives.start != end`);
  - the weighted alias budget with `used` slots, on the first document only;
  - admission at the second DocumentEnd, at StreamEnd, at an unknown alias or at a libyaml error;
- then `yaml_serde`.

The timed region is the events pass alone, one call. The early-out is evaded in every row, and every row ends with
`Refuse("%TAG directive")` at DocumentStart. Each size ran once, in its own process, while at most one other run used
a second of the machine's 4 cores. VmHWM is the whole process.

**Shapes.**
- *Blank*: `\n` + n × `%TAG !<h>! p\n` + `---\na: 1\n`. The handles `<h>` are distinct words over `[0-9a-zA-Z_-]` in
  shortlex order, so the lines are as short as possible: n is the most directives that fit.
- *T041-R2*: the planned form, `%YAML 1.2\n` + `%TAG !h<i>! p\n` for i = 1..n + `---\na: 1\n`.
- *Comment* (`# c\n` first) and *second document* (`a: 1\n...\n` first, `---\nb: 1\n` last): the same lines as
  blank.
- *Long handle*: `!x<9 digits>!`.

| Shape | Size | n (most that fit) | Events pass to refusal (release) | VmHWM |
|-------|------|-------------------|----------------------------------|-------|
| blank | 256 KiB | 20,489 | 1.17-1.56 s | 6 MB |
| blank | 1 MiB | 80,983 | 25.7 s, 31.4 s (two runs) | 16 MB |
| blank | 2 MiB | 161,643 | **120.5 s** | 30 MB |
| blank | **4 MiB** | **318,915** | **465.0 s** | 56 MB |
| T041-R2 (`%YAML 1.2`, `!h<i>!`) | 1 MiB | 66,228 | 21.1 s | 14 MB |
| T041-R2 | 2 MiB | 129,896 | 76.6 s | 25 MB |
| T041-R2 | 4 MiB | 253,258 | 323.1 s | 46 MB |
| comment | 1 MiB | 80,983 | 25.2 s | 16 MB |
| second document (after `...`) | 1 MiB | 80,983 | 27.5 s | 16 MB |
| long handle | 1 MiB | 52,428 | 11.3 s | 12 MB |

**Findings from the table.**
- **Growth.** The time grows with n², about 4× per doubling. Memory stays linear.
- **Evasions.** All of them cost the same for the same n, so a single leading `\n` is the cheapest.
- **Handle length.** Short handles are worst. libyaml-rs's `strcmp` costs two `strlen`s and a slice compare per
  pair, so a longer handle only lowers n.
- **The planned shape is not the worst.** T041-R2's shape gets 21 % fewer directives into 4 MiB than the blank
  shape, and runs 30 % shorter.
- **HEAD's code runs the same check.** `yaml_serde` on the 1 MiB blank document takes 24.1 s and returns `Ok`.
  HEAD's code has no `%TAG` check, so this is today's leftover parse too. The README's round 1 figure, "about 190,000
  fit in 4 MiB, which extrapolates to over a minute in release", understates it.

**Against the default start budget (10 s).**
- **The start check itself.** It still ends at the deadline, as `Actual::Transport(Timeout)` and then "budget spent".
  `check_contract` stops waiting at `deadline` (contract.rs L631-633), so SC-003's start budget plus 100 ms holds.
- **The blocking-pool thread.** The thread that runs `digest_of` cannot be cancelled. From 1 MiB up, it runs past the
  deadline:
  - 1 MiB: about 15-21 s past it;
  - 2 MiB: about 110 s past it;
  - 4 MiB: **about 455 s (7.6 minutes) past it**, one core at 100 %, before it refuses.
- **Repeated attempts (code reading, not measured).** `await_ready` (supervisor/mod.rs L765-772) runs one
  `check_contract` per attempt. Each attempt or retry that fetches the same document would therefore start another
  such thread.
- **Against the plan's own bounds.**
  - FR-007 requires "that the parse a deadline cuts off is bounded as well".
  - R11's leftover bound is 7.91 s unoptimised and 1.68 s in release.
  - At 4 MiB the leftover parse is about 60 times the unoptimised bound, and about 275 times the release one.

### U18 resolved (task 2)

- **By design.** With depth counted on libyaml's events, the P38-P41 shapes can no longer hide nesting. The same holds
  for a `%TAG` directive placed behind them: libyaml itself decides what is a scalar and what is a directive.
  - **At small size**, through the prototype:
    - the five U18 `%TAG` documents of T030-R2 function 2 each give exactly `"%TAG directive"`;
    - the five 129-level documents of function 3 each give exactly `"nesting deeper than 128"`, in 28-43 µs;
    - the staircase (389 bytes) also gives exactly `"nesting deeper than 128"`.
  - **At 4 MiB** (T041-R2's sizes):
    - each P38-P41 prefix + `[` up to 4 MiB is refused for nesting in 1.6-2.3 ms, with a 7 MB peak. At 556b4ec5
      these took 51-53 s at 128 KiB.
    - P36c (`%TAG !e! tag:` + a 2 MiB prefix, then `- !e!x 1` lines) behind `%YAML 1.2\n`, `\n`, `a: b\n  "\n`,
      `- |\n "\n` or `k: [#,"\n]\n` is refused with `"%TAG directive"` in 12-19 ms, with a 13 MB peak. So no tag copy
      is made.
- **By the planned tests.** T030-R2 function 2 carries the five U18 `%TAG` shapes and the four break kinds. Function 3
  carries the five U18 nesting shapes and the staircase. T041-R2 measures the shapes at size. R6's "about 8 Ki" claim
  is corrected (research.md L141-147, plan.md L705-707).
- **Existing tests under the prototype.**
  - Refused with `"nesting deeper than 128"` in under 4 ms: `parse_bound` case 2 (`x: ` + 4 MiB of `[`), case 3
    (4 MiB of `- `), `--- ` + 4 MiB of `[`, and a BOM + 4 MiB of `- `.
  - Admitted:
    - case 3's 128-level line;
    - case 4's `openapi:` line (real depth 128);
    - the four documents of the round 1 admitted function (a BOM, `--- ` and 129 `[` stay a plain scalar).
  - `\u{FEFF}%TAG …` gives libyaml's scanner error, as plan.md L586-589 states.

### Two-documents scope against `yaml_serde` (task 3)

- **What `yaml_serde` loads and replays** (`de.rs` L127-147). `de()` loads the first document and replays it
  (`f(...)?`). It returns that document's parse error if there is one. Only then does it call `next_document()` once
  more, which loads the second document in full and replays nothing. A third document is never pulled.
- **The parser state between documents.** `yaml_parser_parse_document_end` (L376-379) empties the parser's tag stack.
  So a second document's directives start from an empty stack, and the duplicate check above applies there unchanged
  (the second-document row).
- **What the second document builds** (`loader.rs` L59-115). It builds:
  - one `Event` per libyaml event, with the scalar value and the tag copy;
  - an `anchors` map and a `document.aliases` map, both fresh for that document.

  Nothing is replayed from it.
- **What bounds each part.**
  - Scalar values and anchor names: linear in the document.
  - Tag copies: the `%TAG` refusal at the second DocumentStart covers them. Only the default prefixes remain.
  - Aliases: resolved to ids only.

  So the budget does not need to count the second document.
- **Depth in the second document.** It adds no cost hazard (the loader keeps a flat `Vec`), but checking it is
  harmless: such a stream is refused by `yaml_serde` anyway, with "more than one document".
- **Libyaml's state stacks.** They grow with depth at most up to the 129th collection.
- **The pass stopping first.** When the pass stops at an unknown alias or a libyaml error in the first document,
  `yaml_serde` returns that document's error before it loads the second.
- **Where the pass ends.** It ends at the second DocumentEnd, where `yaml_serde` stops pulling events.
- **Verdict.** The scope is right. Nothing is replayed or built from the second document that the budget or the
  `%TAG` refusal leaves uncovered. The exception is the pre-DOCUMENT-START duplicate check of U19, which hits the
  second document's directives exactly as it hits the first's.

### T030-R2 red-commit safety and base-buildability (task 4; scratch copies via `git archive`, outside the repository, removed afterwards)

T030-R2's four functions and the item 5 adjustment were written as specified: every document, constant and helper,
with each document asserted under 1 kB. They were included into a scratch `parse_bound.rs`, which replaced the round 1
refused-nesting function by its item 5 form. The scratch build checks:
- `defs()` is 342 bytes and `laughs()` 347;
- `D` is 93 bytes, `shared_text` 188 and `expanded_text` 665;
- the U18 documents are 52-58 bytes (`%TAG`) and 138-146 bytes (nesting);
- the break-kind documents are 49-57 bytes;
- the U16 small form is 850 bytes.

Debug builds ran with `ulimit -v` 4 GB.

- **Red commit (HEAD `b3a0443f` code):** exit 101 in 0.03 s. Each of the five functions fails on a detail assertion,
  with no signal, abort or allocation failure:

  | Function | First failing case | Result there |
  |----------|--------------------|--------------|
  | 1 | `laughs()` | `"not YAML (repetition limit exceeded)"`, not `BYTES` |
  | 2 | `tag()` + `---\na: !e!x 1\n` | `Ok` |
  | 3 | `laughs()` + `deep()` (`deep()` + `laughs()` holds) | `TOO_DEEP`, not `BYTES` |
  | 4 | `long_head(X)` + `p: *b5\n` | the repetition limit |
  | item 5 | `--- - - …` | `TOO_DEEP` |

  A diagnostic run of all 110 cases, none asserted:
  - every case ends within 15 ms, under 1 kB of input;
  - all 45 guards, digest twins and bundles hold;
  - every refusal case gives `Ok`, the repetition limit, the recursion limit, "more than one document" or `TOO_DEEP`.
- **Scaffold (`ba1759ae`, the four phase 3 test files overlaid):** the five functions fail on assertions in 0.03 s,
  with no abort:
  - functions 1 and 4: `"not JSON (expected value …) and not YAML (repetition limit exceeded)"`;
  - function 2: `Ok`;
  - function 3: the recursion limit at `deep()` + `laughs()`;
  - item 5: the recursion limit at `--- [`.
- **Phase base (`6907b9e6`, the same overlay; own target directory):** `cargo test -p studio-core --test parse_bound
  --frozen --no-run` gives exactly one error, `E0432`, at the `use` of `spawn_supervisor_with_hooks` /
  `SupervisorHooks` (L25).
- **Model check (prototype of the planned pass):** all 110 cases pass, in five functions.

### libyaml early-stop cases whose expected detail changed (task 5)

Through the prototype (planned pass, then `yaml_serde`):

| Document | Pass | Detail | Agrees with |
|----------|------|--------|-------------|
| `--- ` + 129 compact `- ` | admits (libyaml error) | "block sequence entries are not allowed in this context at line 1 column 5" | plan.md L625-626, tasks.md T030-R2 item 5 |
| `a: 1\n... ` + 129 `[` | admits | "deserializing from YAML containing more than one document is not supported" | plan.md L626-627 |
| `'text\n--- ` + 129 `[` | admits | "found unexpected document indicator at line 2 column 1, while scanning a quoted scalar" | plan.md L627 |
| `a: [\n--- ` + 129 `[` | admits | "did not find expected node content at line 2 column 1, while parsing a flow node" | plan.md L628 |
| `a: 1\n` + BOM + 129 compact `- ` | admits | "did not find expected key at line 2 column 2, while parsing a block mapping" | plan.md L628-629 |
| `--- \|\ntext\n` + `tag()` + `---\nb: 1\n` | admits | "more than one document" (not `TAGS`) | plan.md L629-631, T030-R2 function 2 guard |
| `--- \|\n  text\n` + `tag()` + `---\nb: 1\n` | refuses | `"%TAG directive"` | plan.md L631-633 |

The other fourteen documents of the round 1 function each give exactly `"nesting deeper than 128"`. In every
early-stop case libyaml fails before a 129th open collection, so every event `yaml_serde` loads has passed the
depth check, as plan.md L428-433 states.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| U19 | Underspecification | HIGH | plan.md:L599-608 (U18 bullet, "Open measurement … this plan does not presume it"), L478-481, L711-712, L719-723 (Risks: "Two parts are not yet bounded by measurement"); research.md:L182-190 (R6), L282-284; tasks.md:L774-781 (T041-R2 open measurement), L743 (T040-R2 removes "the directive-count timings"), L800 (T041-R2 drops "the round 1 `%TAG` directive-count figures"); crates/studio-core/README.md:L88-91 | **Measured (table above).** With the byte-0 early-out evaded by one leading `\n`, a comment, `%YAML 1.2` or a `...` document boundary, libyaml-rs's `yaml_parser_process_directives` processes every directive before it emits DOCUMENT-START. Through `yaml_parser_append_tag_directive` it compares each new handle with every earlier one, so the events pass can refuse only after about n²/2 `strcmp`s, each costing two `strlen`s. In release, before the `"%TAG directive"` refusal, it takes 25-31 s at 1 MiB, 120 s at 2 MiB and **465 s at 4 MiB** (318,915 directives, 56 MB peak). The start check still times out at the deadline (SC-003 holds), but the `spawn_blocking` thread stays busy for about 455 s past a 10 s budget. That leftover parse is about 60 times R11's unoptimised bound (7.91 s), against FR-007's "the parse a deadline cuts off is bounded as well". So the plan's claim that the leftover parse is "bounded by the larger of the nesting worst case and the largest admitted expansion" (research.md L280-281, plan.md L707-712) does not hold. T040-R2 and T041-R2 would remove the README's and R11's `%TAG` known limit, which stays true: the limit is real, and worse than the README's "over a minute". T041-R2's planned shape (`%YAML 1.2`, `!h<i>!`) is not the worst case: 253,258 directives take 323 s. And T041-R2's "Each must be refused" conflicts with its 60 s child limit at 2 and 4 MiB. The early-out was introduced by U18 (b), and the plan defers this point to the analysis and the operator (L606-608). | **Operator decision** (it changes how PLAN-RUST-HOST-1-001 (a) / U18 (b) bounds `%TAG`). Either bound the directive count before libyaml's parser processes directives, or accept the cost and record it. Options seen, none chosen here: **(A)** an events-pass precursor that runs libyaml-rs's own scanner (`yaml_parser_scan`, tokens only) and refuses at the first `TAG-DIRECTIVE` token. The scanner decides, so no textual tracking returns. It is linear, but it adds a second scan of the first two documents (about 0.26 s at 4 MiB, by the planner's figure for one scan). A column-0 `%TAG` that the parser would reject as misplaced then gets `"%TAG directive"` instead of libyaml's error. **(B)** a textual cap: refuse when more than K line-start `%TAG` sequences appear, with libyaml's break set. It over-counts directives (column-0 `%TAG` text inside multi-line quoted scalars counts too), so it bounds the duplicate check to K² and can only over-refuse. This brings back a line splitter that U18 (b) removed. **(C)** accept it. Then T040-R2 must keep, not remove, the README's `%TAG` known limit, with the measured figures (465 s at 4 MiB, release). T041-R2 must keep it in R11, use the shortest-handle blank-lead shape, and record over-limit sizes without "must be refused". plan.md Risks and research.md R6/R11 must name the leftover bound as including it. Whatever is chosen, add T030-R2 cases only if they stay red-safe (a few hundred directives finish in milliseconds on the red commit). |
| I19 | Inconsistency | LOW | research.md:L520 (R11 leftover-parse row, "**Not bounded by the pre-pass**"); crates/studio-core/README.md:L88-91 | Carried forward: both still say that `%TAG` directives and aliases are not bounded by the pre-pass. T040-R2 and T041-R2 are the pending edits. For aliases, that edit stands. For `%TAG`, it now depends on U19's outcome: under (C) the statement stays true. | None beyond T040-R2 and T041-R2, adjusted as U19 decides. |
| U9 | Underspecification | LOW | tasks.md:L353-364 (T029); research.md R5 Test; quickstart.md:L51 | Carried forward unchanged: T029 asserts only the total after `stop()` (3), which merges US5 scenarios 4 and 7. | Optional: also assert `count == 2` after the drained `Stopped`. |

### Previous findings

| ID (sev.) | Status | Evidence |
|-----------|--------|----------|
| U18 (HIGH) | **Resolved** under option (b) | See "U18 resolved" above. The prototype refuses every P38-P41 shape for nesting or `%TAG`, at 600 bytes and at 4 MiB, in 2-19 ms. T030-R2 carries the cases, T041-R2 the sizes, and R6's 8 Ki claim is corrected. The open measurement the decision left became U19 |
| A2 (LOW) | **Resolved** | research.md R6 was rewritten; it now says "neither an upper nor a lower bound" (L140) |
| I6 (LOW) | **Resolved** (moot) | The qualifier belonged to the textual count. Under real depth, a column-0 line of 128 compact `- ` is 128 levels (research.md L128), and no artifact still carries the qualifier |
| I19 (LOW), U9 (LOW) | Open | above |
| U17, C7, A4, I26, U16, L17, A3, I25, I23, U15, L16, I24, U11-U14, I20-I22, C6, I16, C3, I17, U10, C4, I18, C5, U8, I14, I15, I7, I8-I13, U5-U7, A1, I5, C1, C2, I1-I4, U1-U4 | Resolved or decided earlier; unchanged | U17's splitter is withdrawn with the textual scan (plan.md L539-543); its four break-kind cases stay in T030-R2 function 2 and pass in the model. C4's quoted-scalar guard stays as a not-refused case and passes |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 route-classification | Yes | T002, T003, T005, T006, T010, T011 | phase 1 approved |
| FR-002 digest-is-unavailable | Yes | T014, T015, T019 | |
| FR-003 pin-unreadable-kind-and-docs | Yes | T014, T015, T019, T023, T024, T025 | |
| FR-004 stream-generation | Yes | T014, T016, T021, T023, T024, T025 | |
| FR-005 terminal-state-after-panic | Yes | T002, T004, T007, T008, T010, T011, T012 | phase 1 approved |
| FR-006 retry-drain | Yes | T029, T036, T041 | U9 optional |
| FR-007 parse-bound (nesting, alias budget, `%TAG`) | Yes | T030, T034, T035, T040, T041; T030-R2, T034-R2, T040-R2, T041-R2, T042-R2 | U19: the `%TAG` refusal comes after libyaml's quadratic directive check when the early-out is evaded |
| FR-008 owner-scan-off-worker | Yes | T027, T028, T031, T037, T041 | D2 |
| FR-009 transient-spawn-retry | Yes | T028, T032, T038, T039 | D2 |
| FR-010 supervisor-pin-mapping | Yes | T015, T020 | |
| FR-011 loopback-refuses-port-0 | Yes | T014, T017, T018, T022 | D1 |
| FR-012 scratch-and-claim-dirs | Yes | T043, T044, T047, T048, T051 | D3 |
| FR-013 fake-out-of-release | Yes | T009, T045, T046, T048, T051, T053 | |
| FR-014 no-dependency-on-tests | Yes | T043, T047, T053 | D3 |
| FR-015 no-unread-logs | Yes | T045, T049 | |
| FR-016 readiness-race-integration | Yes | T050, T052 | |
| FR-017 red-first-evidence | Yes | T013, T026, T042, T030-R2, T042-R2, T053 | verified: the fix-round red fails on assertions on the red commit and the scaffold, and gives `E0432` only on the base |
| FR-018 phase-1-holds-FR-001-FR-005 | Yes | T001-T013 | |
| SC-001 items-traceable | Yes | item table, T053 | |
| SC-002 panic-terminal-1s | Yes | T004, T012 | |
| SC-003 parse-4MiB-budget | Yes | T030, T041, T041-R2, T042-R2 | holds at the deadline; U19's leftover parse is 465 s at 4 MiB |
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
| `Actual.Unparseable.detail` (pre-pass details) | data-model.md § Actual | T030, T034, T030-R2, T034-R2 | consistent: the five details and the stream-order precedence match in spec, data-model, plan, R6, contracts, quickstart and tasks; the prototype gives each one exactly |
| `ChangeStream.endpoint` / `ChangeStream.generation` | data-model.md § ChangeStream | T014, T021 | consistent |
| `ServiceEndpoint.loopback` | data-model.md § ServiceEndpoint::loopback | T014, T017, T022 | consistent |
| `SupervisorHooks.ownership_probe` | data-model.md § SupervisorHooks and spawn_supervisor_with_hooks | T028, T031, T037 | consistent |
| `SupervisorHooks.spawn_fault` | same | T028, T032, T038 | consistent |
| `SupervisorConfig.hooks` | removed by D2 | none | no task or artifact still names it |

**Constitution Alignment Issues:** none.

- VIII: the fix round's red commit is test-only, in `tests/`. It fails on detail assertions, without exhausting memory,
  on the red commit and on the scaffold, and adds no base build error (verified).
- III: no file under the repository's `contracts/` changes.
- IX: U19 is recorded for the operator. The plan defers the decision to the analysis and the operator (plan.md
  L606-608), and every option changes how `%TAG` is bounded or recorded.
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

- No CRITICAL finding. Put **U19** to the operator before the fix round starts (T030-R2). Choose (A), a token-scan
  refusal at the first `TAG-DIRECTIVE` token; (B), a textual cap on line-start `%TAG`; or (C), accept it and record
  465 s at 4 MiB as a known limit. Under (C), adjust T040-R2 and T041-R2 so that they keep the `%TAG` limit instead of
  removing it, and T041-R2 uses the shortest-handle shape. Then run `/speckit-squad-analyze` again.
- LOW: I19 stays with T040-R2 and T041-R2, and its `%TAG` half follows U19. U9 can wait.
- Holding without change: U18 is resolved by design and by the planned tests. The two-documents scope is right. Every
  T030-R2 document is red-safe on the red commit and the scaffold. Phase 3 base-buildability holds (`E0432` only).
