---
analyzed_at: 2026-12-21T21:50:48Z
input_digest: sha256:5bf91d4d44f6b0e549fea8df19906f8356018d0f1c446301f781d5da58d12ae6
critical: 0
high: 0
medium: 1
low: 0
coverage: 100
---

## Specification Analysis Report

Feature `specs/005-rust-crate-rename` at `70e6996` (branch `claude/w1-design-rust-005-rename`). This re-run follows
the previous report (face804, at ab88b48: I3 medium). Since then, only 70e6996 has changed an analysed file. It edits
tasks.md: T062 (:381), the "History fold" note (:384-392), the T062 prerequisites row (:470) and Notes, U2 (:520-525).
spec.md, plan.md, research.md, data-model.md, contracts/names.md and quickstart.md are byte-identical to ab88b48.
Because the plan did not change, the plan approval recorded at 60ca6c8 (HEAD c961f5d) still covers it.

Check failures the operator has accepted (phase 1 and phase 4 check 2; Q2, Q3, Q5) are not findings.

I checked the tasks text against `tooling/speckit/bin/fold-history.sh`, `.claude/skills/ocelle-land/SKILL.md` §2 steps
2 and 7, `.claude/skills/ocelle-run/SKILL.md` §4 step 4, and the branch history (`git rev-list --merges`,
`git merge-base HEAD origin/main`). `.specify/extensions.yml` has no `hooks.before_analyze` or `hooks.after_analyze`
entries.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I4 | Inconsistency | MEDIUM | tasks.md:384-392 ("History fold" note, first alternative), :520-525 (Notes, U2); against `tooling/speckit/bin/fold-history.sh:48`, `.claude/skills/ocelle-land/SKILL.md:90-91`; branch history (merge commit b05069b) | The note gives two ways for the landing fold to reach phase 1: (1) "no per-phase fold is run for phases 2 and 3", or (2) if one was run, use phase 1's `base.sha` as the range base. It names a base only for (2). Under (1), the landing pass uses the ocelle-land step 7 default, `<latest remap commit or PR base>`. With no per-phase fold there is no remap commit (`git log --grep='remap evidence SHAs after the history fold'` finds none on the branch), so the base is the PR base. The PR base is the merge-base with `main`, currently 753b212. The range from there to HEAD already holds the design-time merge commit b05069b (`git rev-list --merges 753b212..HEAD` counts 1), and T003 will add another. `fold-history.sh:48` refuses that range ("history has merge commits; fold before merging main"). So alternative (1), as written, does not let the fold reach phase 1. Only a base at or after phase 1's `base.sha` works. That base is valid in both cases: phase 1's `base.sha` is BASE or later (tasks.md:29-30), and ocelle-run §4 step 4.1 forbids merging `main` during a run, so the range holds no merge commit. The impact matches I3's: folding is optional, so a refused fold leaves phases 1 and 4 unfolded, and the evidence and acceptances stay intact. But the plan statement "the landing pass folds phases 1 and 4" (plan.md:175, :80) would not hold. | In the "History fold" note and Notes U2, say that the landing fold's range base is always phase 1's `FEATURE/reviews/phase-1/base.sha`, whether or not phases 2 and 3 were folded per phase. It replaces ocelle-land step 7's default "latest remap commit or PR base", because the range from the PR base holds b05069b and T003's merge. Keep the I3 sentence. |

### Previous findings

| Previous | Was | Status at 70e6996 | Where |
|----------|-----|-------------------|-------|
| I3 | medium | **Resolved.** T062 now lists "T061 and the landing-pass fold of phases 1 and 4 ... which runs before this merge" as prerequisites. The prerequisites table row agrees. The "History fold" note and Notes U2 both say that the fold runs before T062's merge of `origin/main`, and give `fold-history.sh`'s refusal of merge commits and of commits on `main` as the reason. This matches ocelle-land step 7 (fold, then `git merge --signoff origin/main`). T063 still runs "on the merged head", after the fold. The I3 recommendation to say that no `main` merge happens between phases is covered by ocelle-run §4 step 4.1 ("never merge `main` during a run"), which binds the implementation run. The tasks do not need to repeat it. One gap remains in the base the fold uses: see I4 (new). | tasks.md:381, :391-392, :470, :524-525 |

No other finding. The edit adds no requirement, task or path, and does not change task order except to place the fold
before T062. Nothing in it touches the constitution.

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
I4 does not touch the constitution: folding is optional, and the evidence and acceptances stay intact whether or not
the fold runs.

**Unmapped Tasks:** none. T001–T006 and T062–T063 are preconditions and landing tasks with no story, by design.

**Metrics:**

- Total Requirements: 20 (14 FR, 6 SC)
- Total Tasks: 63
- Coverage: 100% (20 of 20 requirements with at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- No CRITICAL or HIGH finding. I3 is resolved. You may go to the tasks gate.
- I4 (medium) can be fixed now or at landing. Fixing it now means one tasks.md edit to the "History fold" note and
  Notes U2, saying that the landing fold always starts from phase 1's `base.sha`. That edit changes the tasks digest
  and needs another analysis run before the tasks gate. If it is left open, the landing pass must still pass phase
  1's `base.sha` to `fold-history.sh` instead of the PR base. Otherwise the fold is refused and phases 1 and 4 stay
  unfolded, which does no harm.
- No plan change is needed. I4 is a detail inside the approved plan's "the landing pass folds phases 1 and 4".
