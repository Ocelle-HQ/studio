---
analyzed_at: 2026-12-29T00:18:59Z
input_digest: sha256:4ee38d0eced4970b8eecf27ba3b31d4c37edee62b0aa1bff9abe66f327fe72a9
critical: 0
high: 0
medium: 0
low: 0
coverage: 100
---

## Specification Analysis Report

Feature `specs/005-rust-crate-rename` at `2f7419dd` (branch `claude/w1-design-rust-005-rename`). This re-run follows
the previous report (772e853c, no finding) and the tasks gate approval at 772e853c. Since then, two changes touch
analysed inputs:

- tasks.md: phases 1-3 ticked as implemented, and 2f7419dd (operator decision (a), tasks-only fix) rewrites T054 and
  T055 and adds the Notes line "Plant leg index after missions 009/010" (tasks.md:335, :339, :531-533).
- `.specify/memory/constitution.md` 1.0.0 to 1.1.0 (via the merge of `origin/main`): II now allows the Spec Kit reader
  adapter, and VI lets the custom elements and events that issue #6 renames be renamed screen by screen. Neither
  touches crates, so plan.md:78 (VI: every crate-owned name renamed together) still passes.

spec.md, plan.md, research.md, data-model.md, contracts/names.md and quickstart.md are byte-identical to 772e853c and
to c961f5d (the last plan approval). `.specify/extensions.yml` has no `hooks.before_analyze` or `hooks.after_analyze`
entries.

### The T054/T055 fix against the current tree

I checked it against `scripts/hygiene/hygiene.test.mjs` and `gates/plants/hygiene/plant.json` at 2f7419dd
(`origin/main` fd58bb47 is an ancestor of HEAD and also has 29 legs):

- plant.json holds 29 legs, indices 0-28; the last is `[email-address] SECURITY.md` (index 28), so the next index is
  29, as T054 and T055 say.
- The descriptor test's expected `expectFailPattern` list (hygiene.test.mjs:831-869) ends with the SECURITY.md entry
  (:868); T054 appends after it. With the leg absent, the `deepEqual` at :831 fails first with an assertion error, so
  the red is an assertion red, not a crash on `plants[29]` being undefined.
- The generated-target loop is `[...plants.slice(7, 14), ...plants.slice(15, 17)]` (:874); T054's
  `[..., plants[29]]` matches it. T055's generator contains `writeFileSync('plant-hygiene-crate-name.txt'`, which is
  what the loop asserts.
- `assert.equal(plants.length, 29)` is at :926; T054 raises it to 30.
- Legs 18-28 have their own index assertions (:879-925; 27 and 28 have none beyond the list). Appending at the end
  shifts none of them, so research R7's reason ("appending keeps the existing index assertions valid") still holds.
- The allow-list anchor that T054 leaves alone is the comment at :204 and the `for` line at :205. That is what
  `EXCLUDED` item 4 in `scripts/hygiene/crate-names.mjs` anchors on, and T054 now names it by content, not by line.
- The other readers of the hygiene plant.json (`operator-id.test.mjs:326`, `security-age-exception.test.mjs:122`,
  `scripts/supply-chain/plant-entry.test.mjs:116`) look up legs by `expectFailPattern`, so the new leg does not affect
  them. The FR-010 item 7 exclusion (`crate-names.mjs` `PLANT_PATTERN`, scope `plant-leg`) matches by pattern, not by
  index.

**Operator-decided, not a finding:** plan.md:142, :229, research.md:95, :191-200 and data-model.md:85 still say
"index 18" / "the other 18 legs". The Notes line (tasks.md:531-533) records the operator's decision (a) to fix this in
tasks only and says T054/T055 govern. The positional wording in data-model.md ("appended as the last leg") agrees with
T055, and no field constraint (`target`, `expectFailPattern`) differs, so this is not an F-pass field mismatch.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|

No finding.

### Previous findings

| Previous | Was | Status at 2f7419dd | Where |
|----------|-----|--------------------|-------|
| I4 | medium | Resolved at 2125025; unchanged. | tasks.md:384-389, :521-527 |
| I3 | medium | Resolved at 70e6996; unchanged. | tasks.md:381, :471 |

The edit adds no requirement or path and does not change task order or prerequisites (T054 after T053, T055 after
T054). Phase 4 still opens red before green.

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 | Yes | T008, T010, T016 | |
| FR-002 | Yes | T008, T011, T012, T013 | |
| FR-003 | Yes | T020, T021, T022, T028 | binary names in the phase-2 scaffold; check-2 red under amendment 4 (T002 iii) |
| FR-004 | Yes | T021, T025, T029 | |
| FR-005 | Yes | T022, T023, T027 | |
| FR-006 | Yes | T022, T024, T027 | |
| FR-006a | Yes | T021, T022, T030 | thread name guarded from phase 3 on by the tree test (T032 note) |
| FR-007 | Yes | Rules; T026, T032, T057 | |
| FR-008 | Yes | T014, T015, T056 | |
| FR-009 | Yes | T045, T046, T047, T048 | |
| FR-010 | Yes | T038, T043, T050 | |
| FR-011 | Yes | T037, T045 | |
| FR-012 | Yes | T035–T044, T049, T055, T056 | wired in red-first through T040's default-mode case |
| FR-013 | Yes | T037, T043, T045, T046 | |
| SC-001 | Yes | T041, T050, T060 | |
| SC-002 | Yes | T032, T057 | Rust and Node counts |
| SC-003 | Yes | T014, T015, T056 | |
| SC-004 | Yes | T050, T058 | |
| SC-005 | Yes | T045, T059 | |
| SC-006 | Yes | T063 | full gate on the merged head |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| Workspace member.package | data-model.md:5-14 | T008, T011 | consistent |
| Workspace member.path | data-model.md:5-14 | T008 | consistent |
| Workspace member.library | data-model.md:5-14 | T011 | consistent (T012 implements) |
| Checked name.group | data-model.md Checked name | T036, T043 | consistent (A, B, C) |
| Checked name.pattern | data-model.md Checked name | T036, T043 | consistent |
| Checked name.exception | data-model.md Checked name | T036, T043 | consistent |
| Finding.rule | data-model.md Finding | T039, T043 | consistent (`old-crate-name`) |
| Finding.file | data-model.md Finding | T039, T043 | consistent |
| Finding.line | data-model.md Finding | T039, T043 | consistent (1-based, line of `kitty`) |
| Finding.message | data-model.md Finding | T039, T043 | consistent (fixed withheld text) |
| Exclusion.scope | data-model.md Exclusion | T038, T043 | consistent (closed list of seven) |
| AllowedForm | data-model.md AllowedForm | T037, T043 | cited without a field name; consistent |
| Gate plant leg.target | data-model.md:83-85 | T054, T055 | consistent: appended as the last leg; the index is computed from plant.json (29 at 29 legs) per the tasks.md Notes line, which supersedes the stale "(index 18)" |
| Gate plant leg.expectFailPattern | data-model.md Gate plant leg | T054, T055 | consistent |

**Constitution Alignment Issues:** none. The spec, plan (re-approved at c961f5d) and tasks (772e853c) gates are
recorded with the operator's id. The 1.1.0 amendments (II Spec Kit reader; VI screen-by-screen element renames) do
not apply to this crate rename. The check-2 results the operator accepted (Q2, Q3, Q5) are recorded through
`accept.sh` (VIII, IX) and are not findings. The tasks fix changes tasks.md after the tasks approval, so the tasks gate
needs to record a new answer.

**Unmapped Tasks:** none. T001-T006 and T062-T063 are preconditions and landing tasks with no story, by design.

**Metrics:**

- Total Requirements: 20 (14 FR, 6 SC)
- Total Tasks: 63
- Coverage: 100% (20 of 20 requirements with at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- No finding of any severity. The T054/T055 fix matches the current descriptor test and plant.json (29 legs). Next
  leg is 29; the length assertion becomes 30.
- The tasks gate needs a fresh operator answer on the changed tasks.md, then phase 4 (T053) can start.
- No spec or plan change is needed. Per operator decision (a), the stale "index 18" wording in plan.md, research.md
  and data-model.md stays, and the tasks.md Notes line governs.
