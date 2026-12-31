---
check: 3
verdict: issues
input_digest: sha256:10b1efcf35df2bd8c2149d42342e91479935fe1ddca54b7dabf25d05e0bf7ae5
---

# Spec check 3

Earlier checks: check 1 with `check-1-fixes.md`, and check 2 (clean, one note). Check 2 had no blocking finding;
its note SPEC-2-01 was answered by the operator in `approvals.md` (spec approve at 6f55359: the CI re-measure after
#150 is a non-blocking follow-up, before merge if #150 lands first), and FR-011 and the Assumptions agree with that
answer. Nothing from check 1 has come back.

This check covers the spec as amended by 152defd8 (`docs(spec): amend SC-001 per operator decision on the D8
trigger`). That commit changes SC-001 and one Assumptions bullet. The rest of the spec is the text check 2 judged.
Facts re-checked: `ci.yml` gives the hygiene `proof-leg` entry `deadline_ms: 480000` with a 10-minute timeout, so
"480 s (600 s minus 120 s)" is correct. In `scripts/gate-proof/lib.mjs` (`legRuns`), reaching `--deadline-ms` kills
every live run and returns no fragment, so the leg fails and is not proven.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-3-01 | operator | spec.md SC-001 (History), Assumptions (#150 bullet); approvals.md | The amendment lowers the acceptance bar of the main story from 300 s to 480 s, and the spec says this follows an operator decision (2026-12-28, option A on the D8 trigger). `approvals.md` has no record of that decision. The last spec approval is at bdadeac, before the amendment, and the feature approval at 4d2a09c says "landing must show two CI runs <=300 s". Constitution VIII judges acceptance on "operator decisions with the operator's id", and IX says approving a spec belongs to the operator and standards "are not relaxed without explicit operator approval". The only sources for the decision are the agent-written spec text, the agent commit 152defd8 and the coordinator's message to this check. None of those is an operator record, so this check cannot treat the relaxed criterion as approved. | The operator confirms or rejects the amended SC-001 through `record-gate.sh` (spec gate, at a head that contains 152defd8), naming the D8 option A decision and the move of the 300 s goal to #179/#180. If the operator rejects it, SC-001 goes back to 300 s. |
| SPEC-3-02 | note | spec.md SC-001 | The 480 s bound is the leg's own `--deadline-ms`. Reaching it already makes the leg fail (no fragment), so "proven" in effect implies the duration bound. The second clause, "below the serial post-#150 baseline (about 592 s when it was cancelled)", follows from 480 < 592. The baseline is also only a lower bound, because that run was cancelled. As amended, SC-001 can still fail, but only by the leg not being proven in two final-head CI runs. The duration clauses add no separate check, and nothing records a speed-up from this feature. This follows the stated operator decision, so it is recorded and not reopened. | Optional: say outright that SC-001 now amounts to "proven in each of two final-head CI runs, within the leg deadline", or give a bound below the deadline if a measured improvement is meant to be judged. |
| SPEC-3-03 | note | spec.md US2 title and narrative ("fits comfortably", "well within its 10-minute job timeout"); Background last paragraph ("fit comfortably") | The story text still promises comfortable headroom. The amended SC-001, which US2 scenario 1 points to, accepts up to 80% of the job timeout, and the post-#150 figures (about 328-342 s) use about 55-57%. The story and its criterion now describe different goals. | Optional: make US2's wording match SC-001 (fits within the leg deadline), or point to #179/#180 for the comfortable-headroom goal. |
