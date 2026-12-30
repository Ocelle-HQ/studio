# Squad round 1: fixes 2

Resolves the one row verify 1 left unresolved, and applies the operator's decisions and facts relayed by the
orchestrator for this pass (source: the orchestrator's relay of the operator's decisions, squad round 1 fix pass 2).

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-TESTABILITY-1-003 | fixed | plan D2 retired-selector guard (one `retired-names.ts` module per package, files read, exclusions by name, #201 test files), § Evidence scaffolds (phases 2 and 3), Project Structure; registration.md § Guards; quickstart § 3 |

Operator decisions and facts applied (relay as source):

| Item | Resolution | Where |
|------|------------|-------|
| O-1 | decided: (a) | plan § Open questions (closed), § Phases step 0 (gate self-tests, 032's D-2); research § R4 |
| Selection pin and transition flag | applied | plan § Phases step 0 and phase 1 (transition-flag task, scope-check admission noted, not made), Constraints, F1 (a), Complexity Tracking |
| Pin corrections to 032 (commands, transition on `main`, exit 2 signal and cause, `STORY_BROWSER_CACHE`) | applied | plan § Phases step 0 (still checked against 032's approved plan before phase 1); quickstart § 2 |
| #203 phase 3 dependency | applied | plan § Phases step 0 and phase 3, § Evidence phase 3, Constitution Check VIII; research § R4 |
| research § R4 load counts and offline start | applied | research § R4 and R3; plan Summary, F2, § Evidence phase 1, Complexity Tracking |
| Absolute container path | fixed | research § R4 (now "the shared browser cache") |

New fact found while fixing: G2 changes `packages/mission-shell/test/shell/banners.test.ts`, which selects
mission-shell's browser `unit` project once the flag is on, and that project cannot start before #203. Written as
open question O-2 in `plan.md` for the operator.
