---
check: 2
verdict: clean
input_digest: sha256:bd50b1195361e653e24518ca966a656bcf942f3a83f70bf9ad4f5d7fc775193c
---

# Spec check 2

Earlier check: check 1 and `check-1-fixes.md`. Each blocking finding is resolved as the fix note says:

- SPEC-1-01: FR-013 now requires the refusing stage in log and fragment, determined without changing the command,
  with before stages from the stage-by-stage measurement and after stages from CI; FR-001, FR-010, US1, US2
  scenario 2 and SC-002 refer to it.
- SPEC-1-02: FR-004 matches planted runs to plants by position and `expectFailPattern` and fails on missing,
  duplicated or unknown runs; US3 scenarios 2, 4 and 5 cover it. The 27 `expectFailPattern`s in
  `gates/plants/hygiene/plant.json` are unique, so the identity key holds.
- SPEC-1-03: SC-004 is now a structural property (clean run and setup once per leg, one full-`ciCommand` planted run
  per plant), with no wall-time bound.
- SPEC-1-04: SC-001 judges each of at least two final-head CI runs on main's head; FR-011 requires them and excludes
  the base and local headroom runs from SC-001.
- SPEC-1-05 (operator): answered (option C) and written into FR-011, SC-001, US2 and Assumptions.
- SPEC-1-06: the dispute is correct; `git branch --show-current` gives `claude/op-027-proof-leg-time`, which the
  header states.

Facts re-checked: all 27 plants share one `ciCommand`, equal to the command in Background; the `proof-leg` matrix
gives hygiene `timeout: 10`. No constitution conflict found: no product code, contract, screen or host is touched,
FR-010 keeps test-first (VIII), and any narrowing is an operator fork (IX, Assumptions).

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-2-01 | note | spec.md FR-011 "After #150 lands on main"; Assumptions | The CI re-measure after #150 lands is stated as a MUST, but it is unclear whether it is a condition for accepting this feature (which would make the merge wait for #150) or a follow-up done only if #150 lands first. No criterion judges that run: SC-001 excludes only the base and headroom runs by name. This follows the operator's answer to SPEC-1-05, so it is not reopened here. | Optionally say "if #150 lands on main before this feature merges" (or "as a follow-up") and whether SC-001 applies to that run. |
