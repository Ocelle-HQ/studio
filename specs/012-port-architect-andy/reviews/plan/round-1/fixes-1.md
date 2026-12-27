# Squad round 1: fixes 1

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-CORRECTNESS-1-002 | fixed | plan.md D3 (stale partial is phase-only; stale execution receipt gives N+1, exit 0), D5, D10; research.md R-6; contracts/cli.md; data-model.md "State per stage"; quickstart.md §3 |
| PLAN-CORRECTNESS-1-006 | fixed | plan.md D3 "History" (delete/modify refused with no redact exception, as D7 keeps redaction off receipts; added-alone check), D10; spec.md FR-007, edge cases; data-model.md; contracts/cli.md |
| PLAN-CORRECTNESS-1-008 | fixed | plan.md D1 (new keys only for classes with Andy), D10; quickstart.md §2 |
| PLAN-CORRECTNESS-1-009 | fixed | plan.md D8 (six spelled-out `$F`/`$O` globs in `receipts`), D10 scope-check cases; quickstart.md §4 |
| PLAN-CORRECTNESS-1-010 | fixed | plan.md D1 (+4 minimum; +1 per extra phase, fix round and later squad round) |
| PLAN-CORRECTNESS-1-011 | fixed | plan.md D10 (FR-018 by review of `.claude/agents/triage-tara.md`; FR-021 diff on `origin/main...HEAD`); quickstart.md §5 |
| PLAN-DOCS-HYGIENE-1-001 | fixed | spec.md SC-004 and Assumptions; plan.md Constitution Check VII; quickstart.md §1 |
| PLAN-DOCS-HYGIENE-1-002 | fixed | plan.md Constitution Check VII, D3 "Redaction", D7 "Redaction", D10; data-model.md; contracts/cli.md; spec.md edge cases |
| PLAN-DOCS-HYGIENE-1-004 | fixed | plan.md Technical Context (7 new: 5 ported from 161, 2 Studio-only tests), Project Structure |
| PLAN-DOCS-HYGIENE-1-005 | fixed | spec.md Assumptions; research.md R-1 (issue #52, `specs/001-stack-specialist-implementers`, branch `claude/w1-design-52`, not on main) |
| PLAN-FRESH-1-002 | decided: (b) | spec.md FR-010, FR-013, US2 scenarios 5-6, edge cases; plan.md D1 (round.sh writes the marker from activation, lenses stay class-based), D10 "legacy round 1, new round 2"; research.md R-1 (001 example corrected); data-model.md squad round input |
| PLAN-FRESH-1-003 | fixed | plan.md D7 (receipt in §4 after step 7, step 8, §3 docs and the retrospective, which moves up from 4.2; remediation via operator round and phase fix, re-merge, N+1, no fold across the merge), D9, D10; research.md R-11; contracts/cli.md Callers; quickstart.md §7; spec.md US5 |
| PLAN-FRESH-1-004 | decided: (a) | plan.md D3 "Numbering", D6 (`architecture_receipt` and `architecture_digest`; operator rounds bind nothing), D10; research.md R-9; data-model.md receipt and phase review round; contracts/cli.md; schema `$comment`; spec.md FR-009, US3 scenario 7 |
| PLAN-FRESH-1-005 | decided: (a) | spec.md FR-004, FR-008, US3 scenarios 3 and 6, edge cases, Key Entities; plan.md D11 (record only through `tooling/speckit/bin/record-gate.sh architecture`; operator id only in Markdown flow records, never in receipts, outputs or test fixtures), D5, D6, D7, D8, D10; research.md R-10; data-model.md; contracts/cli.md |
| PLAN-FRESH-1-006 | fixed | plan.md D6 (one blocking row per non-overruled blocking id; row pattern `(R[0-9]+-[0-9]+\|ARCH-[0-9]+)` in verdict.sh and summary.sh), D10; data-model.md |
| PLAN-FRESH-1-007 | fixed | plan.md D5 (every `tasks` choice except `reject` runs `execution-status`), D10; spec.md FR-014, US4 scenario 3; contracts/cli.md; quickstart.md §4 |
| PLAN-SECURITY-1-001 | decided: (b) | spec.md FR-010, US2 scenarios 3 and 6, edge cases, Key Entities; plan.md D1 (`architecture_legacy` in classes.json; activation never reads a round; missing key on an Andy feature's latest round refused), D10 one- and two-round tamper tests; research.md R-1; data-model.md squad round input and class configuration; contracts/cli.md; quickstart.md §6 |
