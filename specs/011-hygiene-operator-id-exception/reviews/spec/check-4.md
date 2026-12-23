---
check: 4
verdict: clean
input_digest: sha256:aa828670447e20efb0d308e53d0ddd877b35c550dc6b72b2d77894d5d461265c
---

# Spec check 4

The id is never spelled out here. "The id" is the string that the `private-repo-ref` organisation pattern matches.

This check runs past the cap of 3 by an explicit operator exception (relayed by the orchestrator, 2026-12-21: "spec
check over cap after scope amendment"). It covers what changed after check 3: the minimal spec edits from the squad
round 1 fork decisions (`reviews/plan/round-1/fixes-1.md`: PLAN-CI-PERF-1-001, PLAN-SECURITY-1-001, PLAN-SECURITY-1-002)
and operator scope amendment 1 (`reviews/plan/operator-amendment-1.md`). The operator's "keep it strict" confirmation
(relayed with this check) is applied: `human:` is case-sensitive; a tab, `**<id>**` and `[<id>]` stay findings.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-4-01 | note | spec.md Edge Cases (lines 161-168) | The bare-context list says "exactly `human:`" but does not say the prefix is case-sensitive, while the next edge case says "the allowance and the reference-form test apply whatever the case" (meant for the id). A reader can take the second sentence to cover `Human:<id>` and `HUMAN:<id>` too. The operator confirmed `human:` is case-sensitive, and plan.md D2 (line 124) pins it, but no acceptance scenario and no planned test (plan.md T-REF, lines 172-178) checks a differently cased prefix. A tab, `*` and `[` are named in the spec and in T-REF. | Add "(case-sensitive; `Human:<id>` and `HUMAN:<id>` are reference forms)" after "exactly `human:`" in Edge Cases, and add those two cases to T-REF. |

## Earlier checks

Check 3 had no blocking or operator findings. Its resolutions of checks 1 and 2 still hold: SC-004, FR-008, SC-005,
User Story 4 scenarios 2 and 3, FR-014, the symlink edge case, the secrets assumption and the branch header
(`git branch --show-current` is still `claude/op-hygiene-operator-id`) are unchanged.

## Changes since check 3

- Fork PLAN-SECURITY-1-001 (b): the Edge Cases bare-context list is now exhaustive and FR-004 fails closed ("a match is
  bare only between the neighbours listed in Edge Cases"). The list, FR-004's three mandatory reference forms and
  Key Entities "Bare occurrence" agree. Each named form (`org:<id>`, `user:<id>`, `owner=<id>`, `<id>&#47;x`,
  `<id>%2Fx`, `<id>\/x`, `<id>@…`, a tab, `*`, `[`) falls outside the bare list, so each is a finding. Every bare
  position User Story 1 writes (`"human:<id>"`, `| human:<id> |`, prose between spaces) falls inside it.
- Fork PLAN-SECURITY-1-002 (a): FR-002 limits the allowance to the repository scan. User Story 2 scenario 5 pins
  `--record`, `--scan-dir` and built output, for a flow record and for a governance approvals file.
- Fork PLAN-CI-PERF-1-001 (b): FR-009 adds removal of plant-created directories, pinned by a gate-proof test. `leg`
  is the existing `scripts/gate-proof.mjs leg` mode. FR-013 is unaffected; the harness is not a flow script.
- Operator scope amendment 1: the fourth FR-002 pattern `^docs/governance/[a-z0-9][a-z0-9-]*-approvals\.md$` matches
  User Story 1 scenario 5 and User Story 3 scenario 5 (`docs/governance/scorecard-approvals.md`). It rejects every
  User Story 2 scenario 6 path (`scorecard.md`, `x-approvals.json`, `sub/x-approvals.md`, `Scorecard-approvals.md`,
  `-approvals.md`, `scorecard-approvals.MD`, `docs/Governance/...`, `scorecard-approvals.md.bak`). FR-003, FR-010,
  Background, Key Entities and Assumptions carry it. Reading the glob closed is narrower than a shell glob, and is
  recorded in the amendment. That is the fail-closed direction and matches "Nothing else is relaxed", so it needs no
  operator question.

Also checked, no finding:

- No `[NEEDS CLARIFICATION]` is left. Each story has a priority, an independent test and Given/When/Then scenarios
  that can be observed as scan findings or command output.
- Every FR and SC maps to a story or scenario. The new scenarios map to FR-002, FR-003 and FR-004.
- `docs/governance/` does not exist on this branch and is not git-ignored. No existing test under `scripts/` or
  `gates/` uses a `docs/governance` path, so SC-005 can still be met.
- SC-004 still holds: the change creates no file under `docs/governance/` (Background, Assumptions).
- Constitution: the amendment is an operator-approved exception with scope, rationale and sunset (Governance; FR-010,
  FR-011). It records operator decisions with the operator's id (VIII) and keeps every other hygiene rule (VII,
  FR-006). No conflict.

## Operator questions

None.
