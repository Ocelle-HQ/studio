---
analyzed_at: 2026-12-21T21:52:50Z
input_digest: sha256:99aa40950d3c93662afcedb9a4705e5ee9c23c462769b43147bb6eb74793760b
critical: 0
high: 0
medium: 0
low: 0
coverage: 100
---

## Specification Analysis Report

Feature `specs/005-rust-crate-rename` at `2125025` (branch `claude/w1-design-rust-005-rename`). This re-run follows
the previous report (9a70fb4, at 70e6996: I4 medium). Since then, only 2125025 has changed an analysed file. It edits
tasks.md: the "History fold" note (:384-389) and Notes U2 (:521-524). spec.md, plan.md, research.md, data-model.md,
contracts/names.md and quickstart.md are byte-identical to c961f5d, so the plan approval recorded at HEAD c961f5d
still covers them.

Check failures the operator has accepted (phase 1 and phase 4 check 2; Q2, Q3, Q5) are not findings.

I checked the edit against `tooling/speckit/bin/fold-history.sh` (:47-53: ancestor check, merge-commit refusal,
refusal of commits on `main`; :62-73: kept commits for every phase's `base.sha`, scaffold and red commits),
`.claude/skills/ocelle-land/SKILL.md` §2 step 7, `.claude/skills/ocelle-run/SKILL.md` §4 step 4, tasks.md:29-30
(`BASE` is T003's merge commit) and the branch history (`git rev-list --merges <merge-base>..HEAD` counts 1, the
design-time merge). `.specify/extensions.yml` has no `hooks.before_analyze` or `hooks.after_analyze` entries.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|

No finding.

### Previous findings

| Previous | Was | Status at 2125025 | Where |
|----------|-----|-------------------|-------|
| I4 | medium | **Resolved.** The "History fold" note and Notes U2 now say that the landing fold's range base is always phase 1's `FEATURE/reviews/phase-1/base.sha`, whether or not phases 2 and 3 were folded per phase, and that this replaces ocelle-land step 7's default "latest remap commit or PR base", with the reason (the range from the PR base holds the design-time merge commit and T003's merge; a later remap commit would leave phase 1 out). This works with `fold-history.sh`: phase 1's `base.sha` is `BASE` (T003's merge commit) or later, so `base.sha..HEAD` excludes that merge; ocelle-run §4 step 4.1 forbids merging `main` during a run, so the range holds no merge commit and no commit on `main`; and the fold runs before T062's merge (I3 sentence kept). If phases 2 and 3 were folded per phase, the landing fold re-folds them from phase 1's base; the script keeps every phase's `base.sha`, scaffold and red commits and appends to `history-map.txt`, so the evidence stays intact. | tasks.md:384-389, :521-527 |
| I3 | medium | Resolved at 70e6996; unchanged. | tasks.md:381, :471 |

The edit adds no requirement, task or path and does not change task order. Nothing in it touches the constitution.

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
| Gate plant leg.target | data-model.md Gate plant leg | T054, T055 | consistent (index 18) |
| Gate plant leg.expectFailPattern | data-model.md Gate plant leg | T054, T055 | consistent |

**Constitution Alignment Issues:** none. The spec gate and the plan gate (re-approved at HEAD c961f5d) are recorded
with the operator's id. Since then, no planning artifact other than tasks.md has changed. The operator-accepted
check-2 results (Q2, Q3, Q5) are recorded through `accept.sh` with the operator's id (VIII, IX) and are not findings.

**Unmapped Tasks:** none. T001–T006 and T062–T063 are preconditions and landing tasks with no story, by design.

**Metrics:**

- Total Requirements: 20 (14 FR, 6 SC)
- Total Tasks: 63
- Coverage: 100% (20 of 20 requirements with at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- No finding of any severity. I3 and I4 are resolved. You may go to the tasks gate.
- No spec, plan or tasks change is needed.
