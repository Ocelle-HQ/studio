---
check: 3
verdict: issues
input_digest: sha256:b8a21ccbd92b9465bbf7aea0559f569fb49d4a5cdcbaeefe9cfcdb129ef71b8a
---

# Spec check 3

Earlier checks: the blocking finding of check 2 is resolved as `check-2-fixes.md` says. SPEC-2-01: FR-032 adds the
landing record, FR-016, FR-018, FR-028, FR-029 and FR-030 read only committed facts, and US7 scenarios 13 and 14 run
on a squash-merged history. The operator answer to SPEC-2-02 is applied in the intro (l. 17-19), FR-031 (l. 582-585),
US9 and the Assumptions (l. 645-648). The notes SPEC-2-03 to SPEC-2-08 are addressed where the fix note says. The
history map that FR-018 relies on already has a producer, `tooling/speckit/bin/fold-history.sh` (header, l. 14-15).
No `[NEEDS CLARIFICATION]` markers remain. View-state, theme and host failure-path edge cases do not apply because the
feature changes governance tooling only. FR-031 does not conflict with the constitution: the Governance section
allows amendments through a governance-security pull request with operator approval, and the spec makes the
operator's approval at the spec gate the record of the ruling. US9 scenario 2 agrees with FR-031 because Version and
Last Amended share one line of the constitution (l. 117).

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-3-01 | blocking | spec.md Words "Phase commit range" (l. 42-45); FR-032 (l. 537-540); FR-016, FR-018; `.specify/extensions/story/scripts/base.sh` l. 20; `.claude/skills/ocelle-run/SKILL.md` step 4 (l. 115-131) | The defined range ends one commit short. `base.sh` writes `git rev-parse HEAD` into `base.sha`, and `/ocelle-run` runs `base.sh N+1` only after phase N is complete (and optionally folded). Phase N+1's base commit is therefore the last commit of phase N, for example the `chore(phase-N): red/green check after the fold` commit or the verdict commit. The spec's range for phase N stops at "the last commit before the next phase's base commit", and phase N+1's range starts "after" that base commit. So the last commit of every phase except the last belongs to no phase. Every per-phase commit count in the landing record is one too low. A revert or CI head on that commit becomes "unattributed". Planning on this definition would build a count that is systematically wrong, and fixture tests derived from the spec would encode the error. | Define the range as the non-merge first-parent commits after the phase's base commit up to and including the next phase's base commit (for the last phase, up to the head at landing). Or state explicitly which commit closes a phase and why. Add a fixture case with two phases that checks the count of phase 1. |
| SPEC-3-02 | note | spec.md Words "Phase commit range" (l. 43-44), FR-032 (l. 538-540); `.claude/skills/ocelle-land/SKILL.md` steps 5-8 | For the last phase, the range runs to the branch head when the landing record is written. That head comes after the landing steps: remediation fix rounds for any phase (step 5), the second-opinion round (step 6), the landing fold and its remap commit (step 7) and the merge of `main` (step 7). The non-merge commits among these all count toward the last phase, so its commit count includes landing work on other phases. | Say whether landing commits belong to the last phase, to the phase a fix round names, or to no phase (for example a feature-level "landing" bucket in the landing record). |
| SPEC-3-03 | note | spec.md FR-012 (l. 466-471); `tooling/speckit/governance/classes.json` `area_paths`; `tooling/speckit/bin/review-plan.mjs` `suggestAreas` (l. 162-169) and `plan` (l. 56-59); `.claude/agents/triage-tara.md` l. 31 | `area_paths` does more than pick phase lenses. `review-plan.mjs areas` uses it to suggest a change's triage areas. `plan()` turns those areas into the squad and review lenses of the whole feature. Under FR-012 the `frontend` patterns no longer match `packages/mission-ui/**` or `packages/mission-shell/**`, so triage stops suggesting `frontend` for changes in those packages. This works against FR-012's "the `frontend` lens stays for plan squads". If `lit` and `svelte` get `area_paths` entries of their own, they also become triage areas and plan-squad lenses. The spec states neither effect. FR-013 already keeps the stack-lens path patterns apart, and those patterns could carry the phase split without changing the triage suggestion. | State whether the narrowing applies to triage area suggestion (and so to plan squads) or only to the per-phase stack lenses of FR-013, and whether `lit` and `svelte` become triage areas. |

Counts: blocking 1, operator 0, note 2.
