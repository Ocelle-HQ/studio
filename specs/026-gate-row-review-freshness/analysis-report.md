---
analyzed_at: 2026-12-28T00:45:40Z
input_digest: sha256:91d2cd3f9390ecabb4b879e240e779317798fde04b1ca9837faea6b2cdafeebc
critical: 0
high: 0
medium: 1
low: 3
coverage: 100
---

## Specification Analysis Report

Feature: `specs/026-gate-row-review-freshness` (artifacts: spec.md, plan.md, tasks.md, data-model.md, research.md,
quickstart.md; constitution 1.0.0). No `before_analyze` or `after_analyze` hooks are registered
(`.specify/extensions.yml` has none).

Re-run after commit de1e569, which changed tasks.md only (T001, T006, T009). spec.md, plan.md and data-model.md are
unchanged since the previous report, so their line references below still hold.

Resolved since the previous report:

- **C1 (was HIGH)**: T006 (tasks.md:L64-68) now cites each constrained field explicitly (`Gate row.at`,
  `Gate row.gate`, `Gate row.choice`, `Gate row.operator`, `Gate row.head`, `Gate row.note`, "all in data-model.md").
  T009 (tasks.md:L82-83) cites `Gate row.at` and the other five in short form in one data-model.md parenthetical.
  The restated values match data-model.md:L18-23 (see the field table).
- **U1 (was MEDIUM)**: T001 (tasks.md:L41-43) adds T16, a failing or unknown `git rev-parse --show-object-format`
  for both implementations, expected different. That covers the spec's Edge Case (spec.md:L163-164) and D2 step 7's
  fail-closed branch. See I3 for what remains.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I1 | Inconsistency | MEDIUM | spec.md:L66-68 (Terms, Gate-only change), data-model.md:L29 (condition 1), plan.md:L101-103 (D2 step 4), plan.md:L224 (T11) | The spec's definition of a gate-only change does not require the file to be a regular non-executable file (mode 100644) in both commits. data-model.md, plan D2 step 4 and test T11 do (a 100755 file with a row appended must be different). The plan is narrower, so it fails safe, but read literally the spec's Terms would count the T11 case as gate-only and the T11 expectation would contradict it. Plan D2 records that it "settles SPEC-1-03", but the spec was not amended. (Unchanged from the previous report.) | Amend spec Terms "Gate-only change" (and FR-002's list) to include "a regular, non-executable file (mode 100644) in both commits", as data-model.md condition 1 has it. |
| I2 | Inconsistency | LOW | spec.md:L57-65 (Terms, Gate row), data-model.md:L13-23 | Field names drift: the spec names the cells `<time>` and `<HEAD>`, while data-model.md, the plan grammar and now T006/T009 name them `at` and `head`. Same concept, two names. (Unchanged.) | Use the data-model.md names (`at`, `head`) in the spec's Terms, or note the alias once. |
| I3 | Inconsistency | LOW | tasks.md:L34-45 (T001, "per plan D7", T16), plan.md:L195-232 (D7 comparison table, T1-T15) | T16 exists only in tasks.md: plan D7's comparison table, which T001 says it follows, still ends at T15, so the plan no longer lists every comparison case. Also, for node T16 says "an injected reader" without naming which: the plan does not say whether the implementation asks `git` or `gitBytes` for the object format, so a test that breaks only one of them can pass or fail depending on that unstated choice. | Add the T16 row to plan D7's table. In T001, have node T16 make `rev-parse --show-object-format` fail (and, in a sub-case, answer another value) in both injected readers, so the result does not depend on which reader the implementation uses. |
| U2 | Underspecification | LOW | spec.md:L200-201 (FR-011), plan.md:L267-270 (D10), tasks.md:L87-88 (T010), tooling/speckit/bin/scope-check.sh:L17-18 | The glob `*/approvals.md` matches in `[[ == ]]` with `*` crossing `/`, so it denies any file named `approvals.md` at any depth (for example a future test fixture under `tooling/speckit/test/`), not only `specs/*/approvals.md` and `ops/*/approvals.md`. No such file is tracked today, so nothing breaks now. (Unchanged.) | Consider `specs/*/approvals.md ops/*/approvals.md` instead (the D10 test already uses one path of each kind), or record the broader match as intended. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 gate-only-change-is-same | Yes | T001 (S1-S7), T002 (E1, E2), T003, T006, T009 | |
| FR-002 other-approvals-change-is-stale | Yes | T001 (T4-T11, T13), T003 (stale receipt), T006, T009 | |
| FR-003 outside-change-stays-stale | Yes | T001 (T1-T3), T002 (E3), T006, T009 | |
| FR-004 grammar-no-wider-than-record-gate | Yes | T001 (S5, S6, T8), T006, T009 | Fields now cited one by one in T006 |
| FR-005 bash-node-parity | Yes | T001 (every case through both), T006, T009 | |
| FR-006 consumers-inherit-via-comparison | Yes | T002 (E1: units, verdict, phase-status), T003 (receipt CLI), T006, T009 | |
| FR-007 fail-closed | Yes | T001 (T9, T10, T12, T14, T16), T006, T009 | Object-format failure now tested (T16; see I3) |
| FR-008 story-copies-identical | Yes | T008, T013 | |
| FR-009 test-first | Yes | T001-T005 | Red commit, `red.sh 1 phase` |
| FR-010 documentation | Yes | T006 (comment), T009 (doc comment, provenance), T012 (docs) | research.md R-1 already written |
| FR-011 scope-check-denies-approvals | Yes | T002 (D10 test), T010, T012 | |
| FR-012 one-way-order | Yes | T001 (T13), T002 (E2, E3), T007, T008 | |
| SC-001 gate-rows-only-pass-require-all | Yes | T002 (E1, E2), T007 | |
| SC-002 every-story-2-case-stale | Yes | T001 (T1-T13, T16), T002 (E3), T003 | |
| SC-003 parity-100-percent | Yes | T001 | |
| SC-004 existing-suites-and-sync-pass | Yes | T008, T013 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Gate row.at` | data-model.md:L18 | T006 (tasks.md:L64-65), T009 (tasks.md:L82) | Cited. "bounded UTC time" paraphrases the rule; no contradiction |
| `Gate row.gate` | data-model.md:L19 | T006 (tasks.md:L65), T009 (tasks.md:L82, short form `.gate`) | Cited. "at most 40 bytes, not `architecture`" matches |
| `Gate row.choice` | data-model.md:L20 | T006 (tasks.md:L65), T009 (tasks.md:L82, `.choice`) | Cited. "at most 24 bytes" matches |
| `Gate row.operator` | data-model.md:L21 | T006 (tasks.md:L66), T009 (tasks.md:L83, `.operator`) | Cited, no value restated |
| `Gate row.head` | data-model.md:L22 | T006 (tasks.md:L66-67), T009 (tasks.md:L82-83, `.head`) | Cited. Object-format length, any other answer or an error stale: matches data-model.md and Gate-only change condition 5 |
| `Gate row.note` | data-model.md:L23 | T006 (tasks.md:L67-68), T009 (tasks.md:L83, `.note`) | Cited. "`-`, or at most 1200 bytes with at most 200 outside 0x80-0xBF, no `|` or control byte" matches (the lower bound of 1 byte is implied by the `-` alternative) |

T006 cites every field in full `Entity.field` form, which is enough for coverage. T009's short forms sit in a single
data-model.md parenthetical that opens with `Gate row.at`, so the association is explicit. The Approvals file mode
rule (data-model.md:L5) and the six Gate-only change conditions (data-model.md:L29-34) are cited by T006 and spelled
out step by step in T009. No task states a constraint that contradicts data-model.md.

**Constitution Alignment Issues:** none. VIII (test-first): the red commit T005 holds tests only, and `package.json`
moves to the green commit (T011) so `tdd-check.sh` accepts the red commit. T16 passes on today's code (any
`approvals.md` change already reports different), so it falls under T005's "All T cases ... pass" expectation. VII
(hygiene): fixtures use `example.invalid` identities and a fixture operator id set in the child environment only; the
T16 `git` wrapper lives on the test's `PATH` only. IX: the narrowed staleness rule rests on the triage decision, the
Q1 and Q2 answers and the four round-1 fork decisions, and its single-writer precondition is enforced for delegated
roles (T010). X: T005 and T013 commit signed off with conventional subjects.

**Unmapped Tasks:** none. T004 and T011 (test-list check, `test:scripts` entry) serve the constitution's quality
gate (CI runs only `test:scripts`) and SC-004. T005, T008 and T013 are process tasks for FR-009, FR-008 and SC-004.

**Checked and found consistent:** the code anchors cited by the tasks are unchanged since the previous report
(`units.sh:82` in both copies, `architecture-evidence.mjs:316`, `verdict.sh:40` and `:58`,
`docs/development-workflow.md` lines 85 and 154, `scope-check.sh`'s `$decisions` and `operator` sets, `ROLES` in
`architecture-gates.test.mjs`). The T005 red/green expectations still match today's behaviour with T16 added.

**Metrics:**

- Total Requirements: 16 (FR-001 to FR-012, SC-001 to SC-004)
- Total Tasks: 13
- Coverage %: 100 (16 of 16 requirements with at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- No CRITICAL or HIGH issues: `/speckit-implement` is not blocked by this analysis.
- Recommended: amend the spec's "Gate-only change" term with the mode 100644 condition (I1; run /speckit-specify
  with refinement or edit spec.md).
- Optional: add the T16 row to plan D7 and have node T16 break both injected readers (I3; edit plan.md and
  tasks.md), align the field names (I2), and narrow the scope-check glob (U2) if the operator wants that.
