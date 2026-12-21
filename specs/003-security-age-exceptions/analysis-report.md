---
analyzed_at: 2026-12-21T16:42:41Z
input_digest: sha256:b44421d15bbac433d7a2d33843d40165e1cdee778bf2371c53557247c4466faa
critical: 1
high: 6
medium: 3
low: 4
coverage: 100
---

## Specification Analysis Report

Feature `specs/003-security-age-exceptions`, artifacts at commit 35ebfa9 (spec.md, plan.md, tasks.md, with
research.md, data-model.md, contracts/ and quickstart.md). No `before_analyze` or `after_analyze` hooks are
registered in `.specify/extensions.yml`.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C1 | Constitution | CRITICAL | tasks.md:L60 (T012), tasks.md:L49 (T004), tasks.md:L87 (T023); plan.md:L179-183; research.md:L194-199 | `editExclusions` (the `pnpm-workspace.yaml` line editor) is implemented in Phase 1 by T012, but no Phase 1 red test covers it: T004 tests only `checkWorkspaceAgreement` and `checkAgeOverrides`. Its only test is T023 in Phase 2, written after the implementation, so it can never be red. This breaks Principle VIII ("Behaviour changes start with a failing test committed on its own (red), then the implementation"). It also contradicts the plan, which puts "the line editor" in Phase 2. T023 also lists only the refusal case, while R-08 requires tests for insert, replace, remove and refusal. | Move `editExclusions` out of T012 into a Phase 2 implementation task after T023, as plan § Phases says, or add a Phase 1 red test for it (insert, replace, remove, refusal per R-08) to T004. Do this before `/speckit-implement`. |
| C2 | Constitution | HIGH | tasks.md:L40-42, L67 (T019), L77-80, L103 (T036), L104 (T037); plan.md:L68, L74-76, L197-199; constitution VII | Principle VII says "The hygiene gate must pass on every commit that lands". The plan records VII as blocked on triage 011, and the tasks accept a hygiene result of "only the known operator-id findings" (T019, T036) and "CI green except the triage 011 dependency" (Phase 2 independent test). No task merges `main` after triage 011 lands and shows that `hygiene` and `all` pass before the pull request is ready. T037 records the SC-005 hygiene-job time from a run whose hygiene gate is red. No artifact plans to land red, so this is not a conflict yet. But the tasks never make the landing condition explicit. | Add a final task: once triage 011 is on `main`, merge `main` in, re-run CI, and require `hygiene` and `all` green, with T037's measurements taken from that run. Otherwise the operator must record an explicit exception under constitution § Governance. |
| E1 | Coverage | HIGH | tasks.md:L84 (T020), L85 (T021); spec.md:L144-150 (US2 scenario 11), L286-297 (FR-009), L358-361 (SC-003); data-model.md:L102 | Several online failure results in spec US2 scenario 11, FR-009 and data-model "Online check results" have no red test: the live record does not list the package, the live record does not show the version as patched, and the entry's advisory id is neither the live `id` nor an alias. T020 covers only 404, withdrawn and the id mismatch at the client level. T021 covers printed differences, `publish time mismatch` and necessity. SC-003 requires these mismatches to be "shown by tests". | Add these three live-mismatch cases (exit 1, entry named) to T021. |
| E2 | Coverage | HIGH | tasks.md:L94 (T027), L85 (T021); contracts/cli.md:L32 | T027 implements the offline form `check.mjs` (no `--online`: `validateEntries` only, no workspace checks). No test task covers it, because T021 tests only `--online`. Principle VIII requires a red test for every behaviour, and the tasks preamble (tasks.md:L10-12) says the same. | Add the offline form to T021 (or a new red test): it prints `validateEntries` findings, exits 1 on a defect, and does not report `exclusion` or `age override`. |
| E3 | Coverage | HIGH | data-model.md:L16-26; tasks.md:L46 (T001), L48 (T003), L59 (T011) | Constrained `Entry` fields (`Entry.kind`, `Entry.ecosystem`, `Entry.package`, `Entry.version`, `Entry.advisory`, `Entry.reason`, `Entry.added`, `Entry.published`, `Entry.expires`) are cited as data-model.md `Entry.field` only in the test tasks T001 and T003. `Entry.kind` and `Entry.ecosystem` are cited nowhere. The implementing task T011 cites only "every V defect of data-model.md § Defects" and the schema, which are generic references. | Add explicit data-model.md `Entry.<field>` citations to T011 for each field it enforces. |
| E4 | Coverage | HIGH | data-model.md:L35-42; tasks.md:L47 (T002), L48 (T003), L58 (T010), L59 (T011) | Constrained `Advisory entry` fields (`Advisory entry.fixes`, `Advisory entry.evidence.osv_id`, `Advisory entry.evidence.modified`, `Advisory entry.evidence.withdrawn`, `Advisory entry.evidence.affected`) are cited only in the test tasks T002 and T003. `evidence.modified`, `evidence.withdrawn` and `evidence.affected` are cited nowhere. The implementing tasks T010 and T011 do not cite them. | Cite data-model.md `Advisory entry.fixes` in T010, and the `Advisory entry.evidence.*` fields in T011. |
| E5 | Coverage | HIGH | data-model.md:L50-52; tasks.md:L48 (T003), L59 (T011) | `Linked entry.parent` (an advisory entry with the same ecosystem exists, with an equal `advisory`) is cited only in the test task T003. Implementing task T011 does not cite it. | Cite data-model.md `Linked entry.parent` in T011. |
| U1 | Ambiguity | MEDIUM | tasks.md:L84 (T020); data-model.md:L102, L105; contracts/cli.md:L3-6 | T020 lists "404, withdrawn, live id ≠ `evidence.osv_id`, malformed or non-OSV JSON, HTTP 5xx and network errors (exit 2)". This reads as exit 2 for all of them. The data model gives 404, withdrawn and `osv id mismatch` exit 1 (a rule refused), and only malformed responses, HTTP errors other than 404, network errors and the deadline exit 2. | Split T020's list by exit code to match data-model "Online check results". |
| U2 | Underspecification | MEDIUM | tasks.md:L63 (T015), L50 (T005); research.md:L174-183 (R-07); contracts/cli.md:L14, L56-60 | The locked fetch calls `validateEntries(file, lockfiles, now)`, but T015 and the contract do not say which lockfiles it passes. Without `Cargo.lock`, valid cargo entries would read as `unused entry`. They also do not say whether a file-level defect (`malformed`, `duplicate`) or a sibling entry's defect invalidates the npm entries ("entries that pass validateEntries" is per entry). R-07 requires the refusal message to name the entry's problem, which no task tests. | State in T015 the lockfiles passed and the per-entry vs file-level rule (R-07: an invalid file grants nothing). Add the message case to T005. |
| E6 | Coverage | MEDIUM | tasks.md:L103 (T036); spec.md:L199-200, L371-372 (SC-006) | T036 verifies only that no place says "no exclusions" unqualified. SC-006 and US4's independent test also require that no tracked file claims review-only Cargo enforcement unqualified (today docs/ci.md § Supply chain, Cargo bullet), and that every gate list and count includes `supply-chain` (for example docs/ci.md "Jobs per run: 18: 8 gates"). No task verifies these. | Extend T036 to check the Cargo "review only" phrasing and every gate list and count. |
| U3 | Underspecification | LOW | tasks.md:L26-27, L51 (T006), L52 (T007), L66 (T018), L88 (T024); plan.md:L141-160 | Tasks reference files missing from the plan's source tree: `scripts/hygiene/security-age-exception.test.mjs`, `scripts/hygiene/supply-chain-gate.test.mjs`, `scripts/hygiene/index.js` (existing, changed), `scripts/supply-chain/fixtures/` and `gates/plants/supply-chain/generate-entry.test.mjs` (named only in the plan's `package.json` comment). | Add them to plan § Project Structure, or accept them as task-level detail. |
| D1 | Duplication | LOW | spec.md:L379-380, L385-386 | Two Assumptions both state that api.osv.dev is reachable from GitHub-hosted runners without a credential. | Merge into the second bullet, which also names the registries. |
| I1 | Inconsistency | LOW | spec.md:L18, L199, L204, L371; plan.md:L32 | "The four places" means the four enforcement points (pnpm, locked fetch, Dependabot, Cargo) in spec Context. It means the four documentation places (docs/ci.md, README, the `pnpm-workspace.yaml` and `.github/dependabot.yml` comments) in US4, SC-006 and plan § Summary. | Write "the four documentation places" in US4, SC-006 and the plan summary. |
| E7 | Coverage | LOW | spec.md:L364 (SC-005); tasks.md:L103-104 (T036, T037) | SC-005 claims "the installed packages are unchanged" with the empty file. No task checks it (for example that `pnpm-lock.yaml` is untouched by the feature). | Add a one-line check to T036 (no diff in `pnpm-lock.yaml` or `Cargo.lock` across the feature). |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 single exceptions file | Yes | T013, T003 | |
| FR-002 advisory and linked entry fields | Yes | T001, T002, T003, T009, T010, T011 | Field citations only in test tasks (E3-E5) |
| FR-003 exact exclusion items | Yes | T004, T011, T012 | |
| FR-004 minimumReleaseAge stays 20160 | Yes | T004, T012 | |
| FR-005 locked fetch honours valid npm entries | Yes | T005, T015 | Lockfile inputs underspecified (U2) |
| FR-006 exact-version exemption, linked entries | Yes | T003, T005, T011, T015, T023, T029 | |
| FR-007 offline hygiene rule, every defect | Yes | T003, T004, T006, T011, T012, T014 | |
| FR-008 effective expiry | Yes | T003, T011, T023, T029 | |
| FR-009 online check every run, fail closed | Yes | T020, T021, T026, T027, T030 | Live mismatch tests incomplete (E1) |
| FR-010 red tests and plants, no skip as pass | Yes | T001-T008, T017, T020-T025, T030, T031 | |
| FR-011 Cargo file, comment, age check | Yes | T022, T028, T032, T034 | |
| FR-012 docs and comments | Yes | T015, T030, T033, T034, T035 | |
| FR-013 approval is the operator's merge | Yes | T011 (no approval field: `malformed` on unknown field), T034 | |
| FR-014 CI budget, timeouts, no new action | Yes | T019, T024, T030, T037 | |
| FR-015 `fix available` at `added` | Yes | T021, T023, T027, T029 | |
| FR-016 `not required` at `added` | Yes | T021, T023, T027, T029 | |
| FR-017 `age override` | Yes | T004, T006, T012, T014, T017 | |
| FR-018 entry listing in summary and warning | Yes | T021, T027, T034 | |
| SC-001 accepted with entry, refused without | Yes | T005, T015, T022, T028 | |
| SC-002 every offline defect code red-first, plant | Yes | T003, T004, T017 | |
| SC-003 online mismatches, errors, zero entries | Yes | T020, T021, T031 | Partial (E1) |
| SC-004 transitive refused without linked entry | Yes | T005 | |
| SC-005 unchanged results, measured budgets | Yes | T037 | Hygiene red on the run (C2); installed packages unchecked (E7) |
| SC-006 documentation agreement | Yes | T033, T034, T035, T036 | Verification partial (E6) |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Entry.kind` | data-model.md:L18 | none cited | Not cited anywhere (E3) |
| `Entry.ecosystem` | data-model.md:L19 | none cited | Not cited anywhere (E3) |
| `Entry.package` | data-model.md:L20 | none cited | Test-only citation T003 (E3) |
| `Entry.version` | data-model.md:L21 | none cited | Test-only citation T001; T001 constraint wording matches (E3) |
| `Entry.advisory` | data-model.md:L22 | none cited | Test-only citation T003 (E3) |
| `Entry.reason` | data-model.md:L23 | none cited | Test-only citation T003 (E3) |
| `Entry.added` | data-model.md:L24 | none cited | Test-only citation T003; consistent (E3) |
| `Entry.published` | data-model.md:L25 | none cited | Test-only citation T003 (E3) |
| `Entry.expires` | data-model.md:L26 | none cited | Test-only citation T003; "expired at the boundary instant" matches "now ≥" (E3) |
| `Advisory entry.fixes` | data-model.md:L37 | none cited | Test-only citation T002 (E4) |
| `Advisory entry.evidence.osv_id` | data-model.md:L38 | none cited | Test-only citation T003; `malformed` on a bad id matches (E4) |
| `Advisory entry.evidence.modified` | data-model.md:L40 | none cited | Not cited anywhere (E4) |
| `Advisory entry.evidence.withdrawn` | data-model.md:L41 | none cited | Not cited; the `withdrawn` defect is tested in T003 (E4) |
| `Advisory entry.evidence.affected` | data-model.md:L42 | none cited | Not cited; the `not affected` and `unsupported range` defects are tested in T002, T003 (E4) |
| `Linked entry.parent` | data-model.md:L52 | none cited | Test-only citation T003 (E5) |

No task-stated constraint contradicts data-model.md.

**Constitution Alignment Issues:**

- Principle VIII (test-first): C1, a CRITICAL conflict. `editExclusions` is implemented (T012, Phase 1) before its only
  test (T023, Phase 2). E2 adds a behaviour with no red test task.
- Principle VII (hygiene gate must pass on every commit that lands): C2. The plan marks VII as blocked on triage 011,
  and the operator approved the plan in that state (commit a2dd176). The tasks lack the landing condition. This
  analysis does not resolve that question. It belongs to the operator.

**Unmapped Tasks:** none. T008, T018, T019, T025 and T036 are process tasks (red commits, test registration, phase
checks) that serve FR-010 and the constitution.

**Metrics:**

- Total Requirements: 24 (18 FR, 6 SC)
- Total Tasks: 37
- Coverage %: 100 (24 of 24 requirements with at least one task)
- Ambiguity Count: 1
- Duplication Count: 1
- Critical Issues Count: 1

## Next Actions

- A CRITICAL issue exists. Resolve C1 before `/speckit-implement`. Edit tasks.md so the line editor's red test comes
  before its implementation: either move `editExclusions` into Phase 2 after T023, as plan § Phases has it, or give it
  a Phase 1 red test covering insert, replace, remove and refusal (R-08).
- Then fix the HIGH items in tasks.md:
  - C2: add the landing task (merge `main` after triage 011, then `hygiene` and `all` green, then measure).
  - E1 and E2: add the missing red tests.
  - E3 to E5: add explicit data-model.md `Entity.field` citations to T010 and T011.
- The MEDIUM items (U1, U2, E6) are worth fixing in the same tasks.md edit. The LOW items (U3, D1, I1, E7) can be fixed
  with it or left alone: U3 by a plan edit (`/speckit-plan`), D1 and I1 by a spec wording fix.
- Re-run `/speckit-squad-analyze` after editing, because the report's `input_digest` will then be stale.
