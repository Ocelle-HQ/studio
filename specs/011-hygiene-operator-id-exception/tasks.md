---
description: "Tasks for the hygiene exception for the operator id in flow records"
---

# Tasks: Hygiene exception for the operator id in flow records

**Input**: `specs/011-hygiene-operator-id-exception/` — plan.md (D1-D6), spec.md (US1-US4, FR-001..FR-014),
research.md, data-model.md, quickstart.md.

**Tests**: required (constitution VIII, FR-012). The phase starts with one tests-only red commit (T001-T005),
recorded with `red.sh 1 phase`; implementation follows.

**One phase** (plan, Structure Decision): the rule, its listing, the harness change, the plants and the docs cannot go
green separately. Story labels show which user story each task serves.

**The id** is never spelled out in any file this phase touches outside the allowed record paths (FR-007, SC-004): tests
and plants assemble it from fragments, as `scripts/hygiene/public-repo.test.mjs` and the existing plant do.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an open task)
- **[Story]**: US1-US4 from spec.md

---

## Phase 1: Operator-id exception, test-first (User Stories 1-4)

**Goal**: the bare id passes in markdown flow records and governance approvals files in the repository scan; it stays a
finding everywhere else and in every reference form; the exception is listed, documented, proven by plants and has a
sunset.

**Independent test**: `pnpm test:scripts` and `pnpm hygiene` pass on the branch (its own triage record and
`approvals.md` carry the bare id); `node scripts/gate-proof.mjs local --only hygiene` passes; quickstart.md steps 1-8.

### Red: tests first (one tests-only commit, then `red.sh 1 phase`)

- [X] T001 [P] [US1] Create `scripts/hygiene/operator-id.test.mjs` with the id helper (fragments, as in `public-repo.test.mjs`), the namespace import `import * as rules from './rules.mjs'` and the `repoScan` / `plainScan` helpers of plan.md D3; add T-ALLOW (every allowed path and position of plan.md D3, including `ops/002-y/reviews/phase-1/operator-accepted.md` with `accepted_by: "human:<id>"`, a multi-row `approvals.md`, `docs/governance/scorecard-approvals.md`, each bare neighbour, upper/lower/mixed case of the id, CRLF). Test titles carry no bracketed rule id.
- [X] T002 [US2] [US3] In `scripts/hygiene/operator-id.test.mjs` add T-PATH (every excluded and near-miss path of plan.md D3, including the `docs/governance/` negatives of US2 sc. 6), T-MODE (unit half with `plainScan`; end-to-end half asserting on stdout lines, not exit codes, per plan.md D3), T-REF (every reference form of plan.md D3, including `org:`, `user:`, `owner=`, `&#47;`, `%2F`, `\/`, `@` e-mail, `scheme://`, tab, `**<id>**`, `[<id>]`, `Human:<id>`, `HUMAN:<id>`, a reference form in a governance approvals row, and a line with one bare and one reference match), T-OTHER (repository names and other rules still fire on an allowed line), T-AT (`@<id>/name` is no finding in a record, in `docs/x.md` and in `packages/x/a.ts`) and T-LINK (`rules.checkSymlinks` reports a committed link at each record path).
- [X] T003 [US4] In `scripts/hygiene/operator-id.test.mjs` add T-LIST (`rules.RULE_EXCEPTIONS` frozen at every level, one entry, its four `filePatterns` sources equal to the FR-002 text in order; neither its JSON nor the `--list-allowed` output matches the organisation pattern; data-model.md `RuleException.rule`, `RuleException.filePatterns`, `RuleException.scope`, `RuleException.reason`) and T-PLANT-CONTROL bound to `gates/plants/hygiene/plant.json` as plan.md D3 describes (run all three new generators in a temp directory; plant (b)'s target matches an exception pattern and yields one finding, and the same path with only the bare `human:<id>` row yields none; the targets of plants (a) and (c) match no pattern).
- [X] T004 [P] [US4] In `scripts/gate-proof/gate-proof.test.mjs` add T-RESTORE-DIRS as plan.md D3 describes (scratch repository, `applyPlant(dir, dir, plant, created)` / `restorePlant(dir, written, created)`, depth-sorted removal, the kept-non-empty-directory case, clean `git status`). Existing `applyPlant`/`restorePlant` tests stay unchanged.
- [X] T005 [P] [US4] In `scripts/hygiene/hygiene.test.mjs` edit the two existing tests named in plan.md D3: `--list-allowed` expects two lines (first unchanged, second starting `private-repo-ref ` with the four pattern sources joined by ` | `), retitled; the plant-descriptor test appends the three new `expectFailPattern` values at the end and asserts each new generator creates its directory and writes exactly its target. Leave the `ALLOW_LIST.length === 1` test unchanged.
- [X] T006 Commit T001-T005 alone (tests only, `test(hygiene): …` subject, signed off) and run `.specify/extensions/story/scripts/red.sh 1 phase`; the result must be `red: true` with every test file loading (failures are assertions only, as plan.md D3 "Red state" lists).

### Green: implementation

- [X] T007 [US1] [US2] [US3] In `scripts/hygiene/rules.mjs` add the frozen `RULE_EXCEPTIONS` export (plan.md D1; data-model.md `RuleException.rule`, `RuleException.filePatterns`, `RuleException.scope`, `RuleException.reason`), `isOperatorRecord(file)` and the fail-closed `onlyBareOwner(lineText)` (plan.md D2; data-model.md match classification and bare-neighbour table, built from `PRIVATE_OWNER.source`, no second copy of the id), and the `operatorRecords` option of `scanText` consumed in `publicRepoLineFindings` (data-model.md § Scan mode, `operatorRecords`; § Line outcome). `ALLOW_LIST`, `isAllowed`, `stripAllowed`, `PRIVATE_OWNER`, the repository-name matchers and every other rule stay unchanged.
- [X] T008 [US2] [US4] In `scripts/check-hygiene.mjs` pass `operatorRecords: true` only at the repository-scan call site (paths from `git ls-files`), never for `--record` or `--scan-dir` (plan.md D2; data-model.md § Scan mode, `operatorRecords`), and make `--list-allowed` print the `RULE_EXCEPTIONS` line after the `ALLOW_LIST` lines in the format of plan.md D1.
- [X] T009 [P] [US4] In `scripts/gate-proof/lib.mjs` add the optional `created` parameter to `applyPlant` and `restorePlant` and pass a per-plant array from `runLeg` (plan.md D4; data-model.md § Plant-created directories, `created`): record the directories a generator or source overlay created that did not exist before; on restore, sort a copy by path depth, deepest first, and remove each only if it exists and is empty. The return value of `applyPlant` stays the list of written targets.
- [X] T010 [P] [US4] Append the three plants of plan.md D4 to `gates/plants/hygiene/plant.json` (same `gate` and `ciCommand`; generators assemble the id from fragments, create the directory, write exactly the target): `plant-hygiene-operator-id.txt`, `ops/999-plant-hygiene/approvals.md` (Operator `human:<id>`, Note with `<id>/x`), `ops/999-plant-hygiene/contracts/x.md`.
- [X] T011 [P] [US4] Update `docs/hygiene.md` as plan.md D5 lists: the `private-repo-ref` row (qualified Rejects cell, Notes cell without a raw pipe), the Redacting rows, the allow-list policy (path entries and the rule exception, exact paths incl. the governance pattern, reference-form rule, rationale, sunset, symlink note and local-only gap, `--list-allowed`), and the plants paragraph.
- [X] T012 [P] [US4] Update the hygiene allow-list bullet in `README.md` (plan.md D5): `--list-allowed` prints the vendored-README entry and the record-path rule exception.
- [X] T013 Run `pnpm test:scripts` and `pnpm hygiene` (expect 0 findings), `node scripts/check-hygiene.mjs --list-allowed`, and `node scripts/gate-proof.mjs local --only hygiene`; then quickstart.md steps 5-8 (leg in the working checkout leaves no `ops/999-plant-hygiene/`; `--record` on the D6 PR text saved outside record paths; literal-id search of `git diff main...HEAD` outside allowed record paths; markdown-it render of the rule-table row). Check FR-013: `git diff --stat main...HEAD` touches no flow script (`decide.sh`, `op-new.sh`, `record-gate.sh`, any `accept.sh`, in `.specify/` or `tooling/speckit/`) and rewrites no existing record outside this feature's own directory and triage record. Check that plan.md D6 names scope, rationale and sunset (FR-010), since `/ocelle-land` copies it into the PR body. Commit the implementation (`feat(hygiene): …`, signed off).

**Checkpoint**: all tests green, hygiene gate green on the branch, gate proof green; ready for `tdd-check.sh 1` and review.

---

## Dependencies & execution order

- T001-T005 before T006 (red commit); T006 before T007-T013.
- T001 → T002 → T003 (same file). T004 and T005 are independent of them and of each other.
- T007 before T008 (the CLI uses the new export and option). T009, T010, T011, T012 are independent of each other
  and of T007/T008. T013 last.
- The D6 pull request text is not a file in this phase: `/ocelle-land` copies plan.md D6 into the PR body; T013 checks
  it with `--record`.

## Parallel example

```text
Red:   T001 (operator-id.test.mjs) | T004 (gate-proof.test.mjs) | T005 (hygiene.test.mjs)
Green: T007 → T008  |  T009 (lib.mjs)  |  T010 (plant.json)  |  T011 (docs/hygiene.md)  |  T012 (README.md)
```

## Implementation strategy

One phase, one red commit, one implementation commit (or a few), then `tdd-check.sh 1` and the phase review with the
security, ci-perf and docs-hygiene lenses. US1 alone is not shippable: allowing records without US2/US3's confinement
would relax the gate beyond the operator's decision, so the stories land together.
