---
analyzed_at: 2026-12-21T16:46:11Z
input_digest: sha256:3139f0afbfd7d3765c38430c901224985a74e38cce346bdf8fd07bd8af9ea343
critical: 0
high: 0
medium: 1
low: 6
coverage: 100
---

## Specification Analysis Report

Feature `specs/003-security-age-exceptions`. This is a re-analysis after tasks.md changed at commit 64319ed to address
the previous report (commit 8519c31). Only tasks.md changed since then. spec.md, plan.md, research.md, data-model.md,
contracts/ and quickstart.md are unchanged. No `before_analyze` or `after_analyze` hooks are registered in
`.specify/extensions.yml`.

Status of the previous findings:

- C1 (CRITICAL): resolved. T004 (Phase 1 red) now tests `editExclusions` for insert, replace, remove, a
  byte-identical rest of the file, and refusal (R-08). Its implementation in T012 comes after the red commit T008.
- C2: resolved. tasks.md § Landing condition says the pull request is ready only when `Gate: hygiene` and `Gate: all`
  pass on the head after `main` (with triage 011) is merged in, through `/ocelle-land`, which merges and never
  rebases. T037 re-measures after that merge if the times differ.
- E1 and E2: resolved. T021 now covers the live-mismatch cases (package not listed, version not patched, id or alias
  mismatch) and the offline form `check.mjs`.
- E3, E4 and E5: resolved. T010 cites `Advisory entry.fixes` and `Advisory entry.evidence.affected`. T011 cites every
  constrained `Entry`, `Advisory entry.evidence.*` and `Linked entry.parent` field.
- E6 and E7: resolved by the extended T036.
- U1: partly resolved, still MEDIUM (see below).
- U2: lockfiles and the per-entry vs file-level rule are now in T015. Only the refusal-message case is still open, now
  LOW.
- U3, D1 and I1: unchanged, because the spec and plan were not edited.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| U1 | Ambiguity | MEDIUM | tasks.md:L84 (T020); data-model.md:L102, L105; contracts/cli.md:L3-6 | The new T020 text lists "404, withdrawn, live id ≠ `evidence.osv_id`, malformed or non-OSV JSON, (the first three exit 1 …), HTTP 5xx, network errors and the deadline (exit 2)". Malformed or non-OSV JSON now falls in neither exit group, but data-model.md L105 gives it exit 2 (fail closed). "HTTP 5xx" is also narrower than the canonical "HTTP error other than 404", so a 403 or 429 has no test. | Move "malformed or non-OSV JSON" into the exit-2 group, and write "HTTP errors other than 404 (for example 403, 429, 5xx)". |
| U2 | Underspecification | LOW | tasks.md:L50 (T005), L63 (T015); research.md:L181 (R-07); spec.md:L96-97 | R-07 says a refusal caused by an invalid file or entry "names the entry's problem". Neither T005 nor T015 says so, and spec US1 scenario 2 only requires "the age message, as today". | Decide whether the locked fetch's refusal names the entry defect. If it does, add that case to T005 and T015. If not, align R-07 with the spec. |
| U3 | Underspecification | LOW | tasks.md:L26-27, L51 (T006), L52 (T007), L66 (T018), L88 (T024); plan.md:L141-160 | Tasks reference files missing from the plan's source tree: `scripts/hygiene/security-age-exception.test.mjs`, `scripts/hygiene/supply-chain-gate.test.mjs`, `scripts/hygiene/index.js` (existing, changed), `scripts/supply-chain/fixtures/` and `gates/plants/supply-chain/generate-entry.test.mjs` (named only in the plan's `package.json` comment). | Add them to plan § Project Structure, or accept them as task-level detail. |
| U4 | Underspecification | LOW | tasks.md:L63 (T015); data-model.md:L52, L86; research.md:L176-180 (R-07) | T015 says "an entry-level defect removes only that entry". `no parent` checks only that the parent exists with the same advisory, not that it is valid. So a linked entry whose parent has its own defect (for example `not a fix`) still grants its version while the parent's is refused. The effect is small, because the parent's young version is still refused. But neither T015 nor R-07 says whether a defective parent invalidates its linked entries. | State in T015 (and R-07) whether a linked entry is granted only when its parent entry is also valid, and test that case in T005. |
| D1 | Duplication | LOW | spec.md:L379-380, L385-386 | Two Assumptions both state that api.osv.dev is reachable from GitHub-hosted runners without a credential. | Merge into the second bullet, which also names the registries. |
| I1 | Inconsistency | LOW | spec.md:L18, L199, L204, L371; plan.md:L32 | "The four places" means the four enforcement points in spec Context, and the four documentation places in US4, SC-006 and plan § Summary. | Write "the four documentation places" in US4, SC-006 and the plan summary. |
| I2 | Inconsistency | LOW | plan.md:L179-183; tasks.md:L49 (T004), L60 (T012), L64 (T016), L87 (T023) | Plan § Phases puts "the line editor" and the plant generator in Phase 2. tasks.md now tests and builds `editExclusions` in Phase 1 (T004, T012), and the generator is in Phase 1 (T016). This is valid test-first ordering, but the plan and tasks disagree. T023 also repeats the `editExclusions` refusal case already in T004 (minor redundancy). | Update plan § Phases to place the line editor and generator in Phase 1, or note in tasks.md that they move there. Drop the repeated refusal case from T023, or keep it as an integration check through `add`. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 single exceptions file | Yes | T013, T003 | |
| FR-002 advisory and linked entry fields | Yes | T001, T002, T003, T009, T010, T011 | Field citations now in T010, T011 |
| FR-003 exact exclusion items | Yes | T004, T011, T012 | |
| FR-004 minimumReleaseAge stays 20160 | Yes | T004, T012 | |
| FR-005 locked fetch honours valid npm entries | Yes | T005, T015 | Lockfile inputs now stated; U2, U4 |
| FR-006 exact-version exemption, linked entries | Yes | T003, T004, T005, T011, T012, T015, T023, T029 | |
| FR-007 offline hygiene rule, every defect | Yes | T003, T004, T006, T011, T012, T014 | |
| FR-008 effective expiry | Yes | T003, T011, T023, T029 | |
| FR-009 online check every run, fail closed | Yes | T020, T021, T026, T027, T030 | Live mismatches now tested; exit group of malformed JSON (U1) |
| FR-010 red tests and plants, no skip as pass | Yes | T001-T008, T017, T020-T025, T030, T031 | |
| FR-011 Cargo file, comment, age check | Yes | T022, T028, T032, T034 | |
| FR-012 docs and comments | Yes | T015, T030, T033, T034, T035 | |
| FR-013 approval is the operator's merge | Yes | T011, T034 | |
| FR-014 CI budget, timeouts, no new action | Yes | T019, T024, T030, T037 | |
| FR-015 `fix available` at `added` | Yes | T021, T023, T027, T029 | |
| FR-016 `not required` at `added` | Yes | T021, T023, T027, T029 | |
| FR-017 `age override` | Yes | T004, T006, T012, T014, T017 | |
| FR-018 entry listing in summary and warning | Yes | T021, T027, T034 | |
| SC-001 accepted with entry, refused without | Yes | T005, T015, T022, T028 | |
| SC-002 every offline defect code red-first, plant | Yes | T003, T004, T017 | |
| SC-003 online mismatches, errors, zero entries | Yes | T020, T021, T031 | |
| SC-004 transitive refused without linked entry | Yes | T005 | |
| SC-005 unchanged results, measured budgets | Yes | T036, T037 | Installed packages now checked (T036); measured after the landing merge if different |
| SC-006 documentation agreement | Yes | T033, T034, T035, T036 | Cargo wording and gate lists now verified |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Entry.kind` | data-model.md:L18 | T011 | Cited; no task-stated constraint |
| `Entry.ecosystem` | data-model.md:L19 | T011 | Cited; no task-stated constraint |
| `Entry.package` | data-model.md:L20 | T011 | Cited; tested T003 |
| `Entry.version` | data-model.md:L21 | T011 | Cited; T001 wording matches |
| `Entry.advisory` | data-model.md:L22 | T011 | Cited; T003 shapes match |
| `Entry.reason` | data-model.md:L23 | T011 | Cited; tested T003 |
| `Entry.added` | data-model.md:L24 | T011 | Cited; T003 R-11 boundaries consistent |
| `Entry.published` | data-model.md:L25 | T011 | Cited; tested T003 |
| `Entry.expires` | data-model.md:L26 | T011 | Cited; "expired at the boundary instant" matches "now ≥" |
| `Advisory entry.fixes` | data-model.md:L37 | T010 | Cited; tested T002 |
| `Advisory entry.evidence.osv_id` | data-model.md:L38 | T011 | Cited; `malformed` on a bad id matches |
| `Advisory entry.evidence.modified` | data-model.md:L40 | T011 | Cited |
| `Advisory entry.evidence.withdrawn` | data-model.md:L41 | T011 | Cited; `withdrawn` tested T003 |
| `Advisory entry.evidence.affected` | data-model.md:L42 | T010, T011 | Cited; `not affected`, `unsupported range` tested T002, T003 |
| `Linked entry.parent` | data-model.md:L52 | T011 | Cited; tested T003 (see U4 for the locked fetch) |

`Advisory entry.evidence.aliases` (data-model.md:L39) has no constraint and is cited in T011. No task-stated constraint
contradicts data-model.md.

**Constitution Alignment Issues:** none open.

- Principle VIII (test-first): every implementation task now follows a red test in its phase. `editExclusions` is
  tested in T004 and implemented in T012. The offline form of `check.mjs` is tested in T021 and implemented in T027.
- Principle VII (hygiene gate must pass on every commit that lands): tasks.md § Landing condition makes a green
  `Gate: hygiene` and `Gate: all` on the merged head, after triage 011 is on `main`, the condition for readiness. The
  operator approved the plan with VII "blocked on triage 011" (commit a2dd176). This analysis reads "lands" as the
  merged result handed to the operator. Any stricter reading is for the operator to decide.

**Unmapped Tasks:** none. T008, T018, T019, T025 and T036 are process tasks (red commits, test registration, phase
checks) that serve FR-010 and the constitution.

**Metrics:**

- Total Requirements: 24 (18 FR, 6 SC)
- Total Tasks: 37
- Coverage %: 100 (24 of 24 requirements with at least one task)
- Ambiguity Count: 1
- Duplication Count: 1
- Critical Issues Count: 0

## Next Actions

- No CRITICAL or HIGH issues remain. `/speckit-implement` may proceed.
- It would help to fix U1 in tasks.md first (T020: malformed or non-OSV JSON is exit 2, and cover HTTP errors other
  than 404). It is a one-line edit and keeps the fail-closed split testable as the data model defines it.
- The LOW items are optional:
  - U2 and U4: a decision on the locked fetch's refusal message and on linked entries with a defective parent.
    Edit R-07 and tasks.md T005 and T015.
  - I2 and U3: a plan edit (`/speckit-plan`) to move the line editor and generator to Phase 1 and list the extra files.
  - D1 and I1: spec wording.
- If tasks.md, spec.md or plan.md are edited again, re-run `/speckit-squad-analyze`, because this report's
  `input_digest` will then be stale.
