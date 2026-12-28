---
analyzed_at: 2026-12-28T00:43:43Z
input_digest: sha256:0bd4deed15da538522b7ba3ab3b54c16cf8c334b323397693b009823bdea1b08
critical: 0
high: 1
medium: 2
low: 2
coverage: 100
---

## Specification Analysis Report

Feature: `specs/026-gate-row-review-freshness` (artifacts: spec.md, plan.md, tasks.md, data-model.md, research.md,
quickstart.md; constitution 1.0.0). No `before_analyze` or `after_analyze` hooks are registered
(`.specify/extensions.yml` has none).

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C1 | Coverage | HIGH | tasks.md:L60-67 (T006), tasks.md:L72-80 (T009), data-model.md:L16-23 | The constrained fields `Gate row.at`, `Gate row.gate`, `Gate row.choice`, `Gate row.operator`, `Gate row.head` and `Gate row.note` have no explicit `data-model.md` + `Entity.field` citation in an implementing task. T006 says "every field rule of data-model.md Gate row" and T009 "the same limits as T006 (data-model.md Gate row)": entity-level references only. Only T001 (test-only, which does not count) names the six fields. | In T006 and T009, cite each field explicitly, e.g. "enforce data-model.md `Gate row.at`, `Gate row.gate`, `Gate row.choice`, `Gate row.operator`, `Gate row.head`, `Gate row.note`". No values need restating; none of the task prose contradicts data-model.md. |
| U1 | Underspecification | MEDIUM | spec.md:L163-164 (Edge Cases), spec.md:L192-193 (FR-007), plan.md:L108-109 (D2 step 7), plan.md:L205-228 (D7 table), tasks.md:L34-43 (T001) | The edge case "object format cannot be read, or is neither `sha1` nor `sha256`: no appended row is a gate row (stale)" has no test case. D7's S/T cases cover a HEAD of the wrong length in each format (T8) but never a failing or unknown `git rev-parse --show-object-format`, so this fail-closed branch of D2 step 7 is untested in both implementations. | Add a T case to D7 and T001: node through injected `gitText`/`gitBytes` readers where `rev-parse --show-object-format` throws or returns another value; bash through a `git` shell function or a PATH shim doing the same. Expected: different in both. |
| I1 | Inconsistency | MEDIUM | spec.md:L66-68 (Terms, Gate-only change), data-model.md:L29 (condition 1), plan.md:L101-103 (D2 step 4), plan.md:L224 (T11) | The spec's definition of a gate-only change does not require the file to be a regular non-executable file (mode 100644) in both commits. data-model.md, plan D2 step 4 and test T11 do (a 100755 file with a row appended must be different). The plan is narrower, so it fails safe, but read literally the spec's Terms would count the T11 case as gate-only and the T11 expectation would contradict it. Plan D2 records that it "settles SPEC-1-03", but the spec was not amended. | Amend spec Terms "Gate-only change" (and FR-002's list) to include "a regular, non-executable file (mode 100644) in both commits", as data-model.md condition 1 has it. |
| I2 | Inconsistency | LOW | spec.md:L57-65 (Terms, Gate row), data-model.md:L13-23 | Field names drift: the spec names the cells `<time>` and `<HEAD>`, while data-model.md and the plan grammar name them `at` and `head`. Same concept, two names. | Use the data-model.md names (`at`, `head`) in the spec's Terms, or note the alias once. |
| U2 | Underspecification | LOW | spec.md:L200-201 (FR-011), plan.md:L267-270 (D10), tasks.md:L81-82 (T010), tooling/speckit/bin/scope-check.sh:L17-18 | The glob `*/approvals.md` matches in `[[ == ]]` with `*` crossing `/`, so it denies any file named `approvals.md` at any depth (for example a future test fixture under `tooling/speckit/test/`), not only `specs/*/approvals.md` and `ops/*/approvals.md`. No such file is tracked today (all 11 tracked `approvals.md` files are feature-level), so nothing breaks now. | Consider `specs/*/approvals.md ops/*/approvals.md` instead (the D10 test already uses one path of each kind), or record the broader match as intended. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 gate-only-change-is-same | Yes | T001 (S1-S7), T002 (E1, E2), T003, T006, T009 | |
| FR-002 other-approvals-change-is-stale | Yes | T001 (T4-T11, T13), T003 (stale receipt), T006, T009 | |
| FR-003 outside-change-stays-stale | Yes | T001 (T1-T3), T002 (E3), T006, T009 | |
| FR-004 grammar-no-wider-than-record-gate | Yes | T001 (S5, S6, T8), T006, T009 | See C1 for field citations |
| FR-005 bash-node-parity | Yes | T001 (every case through both), T006, T009 | |
| FR-006 consumers-inherit-via-comparison | Yes | T002 (E1: units, verdict, phase-status), T003 (receipt CLI), T006, T009 | |
| FR-007 fail-closed | Yes | T001 (T9, T10, T12, T14), T006, T009 | Object-format failure untested (U1) |
| FR-008 story-copies-identical | Yes | T008, T013 | |
| FR-009 test-first | Yes | T001-T005 | Red commit, `red.sh 1 phase` |
| FR-010 documentation | Yes | T006 (comment), T009 (doc comment, provenance), T012 (docs) | research.md R-1 already written |
| FR-011 scope-check-denies-approvals | Yes | T002 (D10 test), T010, T012 | |
| FR-012 one-way-order | Yes | T001 (T13), T002 (E2, E3), T007, T008 | |
| SC-001 gate-rows-only-pass-require-all | Yes | T002 (E1, E2), T007 | |
| SC-002 every-story-2-case-stale | Yes | T001 (T1-T13), T002 (E3), T003 | |
| SC-003 parity-100-percent | Yes | T001 | |
| SC-004 existing-suites-and-sync-pass | Yes | T008, T013 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Gate row.at` | data-model.md:L18 | T006, T009 (entity-level only) | No explicit field citation (C1); no contradiction |
| `Gate row.gate` | data-model.md:L19 | T006, T009 (entity-level only) | No explicit field citation (C1); no contradiction |
| `Gate row.choice` | data-model.md:L20 | T006, T009 (entity-level only) | No explicit field citation (C1); no contradiction |
| `Gate row.operator` | data-model.md:L21 | T006, T009 (entity-level only) | No explicit field citation (C1); no contradiction |
| `Gate row.head` | data-model.md:L22 | T006, T009 (entity-level only; both restate the object-format length, consistent) | No explicit field citation (C1); no contradiction |
| `Gate row.note` | data-model.md:L23 | T006, T009 (entity-level only) | No explicit field citation (C1); no contradiction |

The Approvals file mode rule (data-model.md:L5) and the six Gate-only change conditions (data-model.md:L29-34) are
cited by T006 ("each condition of data-model.md Gate-only change") and spelled out step by step in T009. No task
states a constraint that contradicts data-model.md.

**Constitution Alignment Issues:** none. VIII (test-first): the red commit T005 holds tests only, and `package.json`
moves to the green commit (T011) so `tdd-check.sh` accepts the red commit. VII (hygiene): fixtures use
`example.invalid` identities and a fixture operator id set in the child environment only. IX: the narrowed staleness
rule rests on the triage decision, the Q1 and Q2 answers and the four round-1 fork decisions, and its single-writer
precondition is enforced for delegated roles (T010). X: T005 and T013 commit signed off with conventional subjects.

**Unmapped Tasks:** none. T004 and T011 (test-list check, `test:scripts` entry) serve the constitution's quality
gate (CI runs only `test:scripts`) and SC-004. T005, T008 and T013 are process tasks for FR-009, FR-008 and SC-004.

**Checked and found consistent:** the code anchors cited by the tasks exist today (`units.sh:82` in both copies with
the `"$thead" "$rhead"` order, `architecture-evidence.mjs:316` calling `sameArchitectureContent` with four
arguments, `verdict.sh:40` and `:58`, `docs/development-workflow.md` lines 85 and 154, `scope-check.sh`'s `$decisions`
and `operator` sets, and `ROLES` in `architecture-gates.test.mjs`). Every tracked `tooling/speckit/test/*.test.mjs`
is listed in `test:scripts` today, so T004's check goes green once T011 adds the new suite. The T005 red/green
expectations match today's behaviour. The comparison suite uses an `ops/` feature and the end-to-end suite a
`specs/` feature, which covers the edge case "ops/ and specs/ are treated the same".

**Metrics:**

- Total Requirements: 16 (FR-001 to FR-012, SC-001 to SC-004)
- Total Tasks: 13
- Coverage %: 100 (16 of 16 requirements with at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- No CRITICAL issues: `/speckit-implement` is not blocked by this analysis.
- Resolve C1 (HIGH) before implementing: manually edit tasks.md so T006 and T009 cite each `Gate row.<field>` of
  data-model.md explicitly.
- Recommended: add the object-format failure case to plan D7 and T001 (U1, edit plan.md and tasks.md), and amend
  the spec's "Gate-only change" term with the mode 100644 condition (I1, run /speckit-specify with refinement or edit
  spec.md).
- Optional: align the field names (I2) and narrow the scope-check glob (U2) if the operator wants that.
