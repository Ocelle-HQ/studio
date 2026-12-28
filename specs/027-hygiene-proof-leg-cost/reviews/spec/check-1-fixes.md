# Fixes for spec check 1

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-1-01 | fixed | spec.md FR-013 (new: refusing stage named in log and fragment, determined without changing the command; before stages from the stage-by-stage measurement on the base, after stages from CI); FR-001, FR-010, US1 narrative and scenarios 1-2, US2 scenario 2, SC-002, Assumptions (research exception) |
| SPEC-1-02 | fixed | spec.md FR-004 (one planted run per declared plant, matched by position and `expectFailPattern`, which are unique across the 27 plants; fail on missing, duplicated or unknown run); US3 narrative, Independent Test, scenario 2, new scenarios 4 (duplicate one, skip another) and 5 (unknown run) |
| SPEC-1-03 | fixed | spec.md SC-004 restated as a structural property: clean run and per-leg setup once per leg, exactly one full-`ciCommand` planted run per plant; no wall-time bound |
| SPEC-1-04 | fixed | spec.md SC-001 (each of at least two CI runs at the final head on main's head; base run and local headroom run not judged); FR-011 (at least one base run, at least two final-head runs; the base gives only the leg duration, as the old leg logs no per-run breakdown) |
| SPEC-1-05 | answered | Operator option C (2026-12-28). spec.md FR-011 (acceptance on main's head in CI; local headroom measurement on a local merge with #150's head, branch `claude/tooling-story-test-suites`, head SHA recorded, no extra CI run; CI re-measure after #150 lands and main is merged), SC-001, US2 narrative, Assumptions |
| SPEC-1-06 | disputed: the feature branch is `claude/op-027-proof-leg-time` (`git branch --show-current`); only the feature directory is `027-hygiene-proof-leg-cost`, so the header is correct | spec.md line 3 (unchanged) |
| SPEC-1-07 | fixed | No change needed, as the check says; the spec already follows the measurement |
