# Squad round 1: fixes 1

Confirmed fixes and the operator's fork decisions (commit 99ff700) applied to the plan artifacts. The duplicates are
covered by their originals: PLAN-A11Y-1-001, PLAN-CORRECTNESS-1-002 → PLAN-FRONTEND-1-002; PLAN-CORRECTNESS-1-001,
PLAN-TESTABILITY-1-001 → PLAN-FRONTEND-1-001; PLAN-CORRECTNESS-1-005 → PLAN-TESTABILITY-1-002;
PLAN-FRONTEND-1-003 → PLAN-CORRECTNESS-1-006; PLAN-FRONTEND-1-004 → PLAN-CORRECTNESS-1-003.

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-A11Y-1-002 | fixed | spec.md US2-3, FR-006 (snapshot title and body unchanged by navigation; announcement not verified here); research.md R5 Proof (whole `connection.copy`) and "What is not verified here"; plan.md Constitution Check IV |
| PLAN-CI-PERF-1-001 | decided: (a) | research.md R10 (existing `property-allowed-list` entry kept, second entry with same overlay and `#ff0000 is a literal`, cost); spec.md FR-011, US5-2; plan.md Summary, Scale/Scope, Structure Decision, source tree, Phase 4, Risks; quickstart.md step 4 |
| PLAN-CORRECTNESS-1-003 | fixed | research.md R4 (`controller.test.ts:328` becomes `'ready'`, errorMessage empty; citation corrected), R9 (`safeRouteChanged` `replace` required; `host.test.ts:115`, `:120`, `:124` pass it); data-model.md; plan.md Phase 2 and Phase 3 Touches, source tree |
| PLAN-CORRECTNESS-1-004 | decided: (a) | spec.md US4 table (navigate re-selecting the current destination → `true`); research.md R9 call sites and Proof; data-model.md routeChanged; contracts/shell-surface.md; plan.md Phase 3 red evidence, source tree; quickstart.md step 3 |
| PLAN-CORRECTNESS-1-006 | fixed | research.md R3 (literal shape check kept against `shell.MountedShell`, ReturnType check added beside it); plan.md source tree |
| PLAN-CORRECTNESS-1-007 | fixed | research.md R2 (mutual `toEqualTypeOf<Omit<ShellControllerOptions, 'afterRender'>>()`); data-model.md ShellOptions invariant; contracts/shell-surface.md |
| PLAN-DOCS-HYGIENE-1-001 | decided: (b) | plan.md Constitution Check VII (Pending: depends on triage 011 landing on main and main merged in before this branch lands; passing hygiene run required then), post-design re-check, Risks, Complexity Tracking. No record reworded |
| PLAN-DOCS-HYGIENE-1-002 | fixed | research.md R9 Docs (README `:60`, `:113-126`, `:169`; `host.ts:20-22` JSDoc; `shell-api.md:38-40`, all call sites); plan.md Phase 3 Touches, source tree |
| PLAN-DOCS-HYGIENE-1-003 | fixed | research.md R5 Docs (rewrite `README.md:150-151` and `connection-presentation.md:25-28` to the episode-start rule); plan.md Phase 2 Touches, source tree |
| PLAN-DOCS-HYGIENE-1-004 | fixed | plan.md Risks ("Issue references": `studio#N` in kitty-specs, `Studio #N` in code and test comments, hygiene check before each docs commit); quickstart.md step 4 |
| PLAN-FRONTEND-1-001 | fixed | research.md R1 (field name tied to the detail type at the read site; mechanism left to the implementer; rename fails in `shell-controller.ts`); plan.md Phase 1 red evidence and Touches; quickstart.md step 1 |
| PLAN-FRONTEND-1-002 | fixed | research.md R5 (episode is per-client, closed in `detach`; transitions in attach, presenter onChange and onState, never in `build()`; setClient test case and mutation); data-model.md Banner episode; spec.md Edge Cases (project switch while degraded), US2-3, FR-006, SC-002; contracts/shell-surface.md; quickstart.md step 2; plan.md Phase 2 |
| PLAN-TESTABILITY-1-002 | fixed | research.md R8 (`leakyClient` for `a`; b's reads stay empty with a positive control; `connection` unchanged after `reconnecting` and the grace time; one mutation run per guard); plan.md Phase 4, source tree (`connection.test.ts` dropped); quickstart.md step 4 |
| PLAN-TESTABILITY-1-003 | fixed | research.md R2 (exact keys and mutual equality are regression guards; "not derived by `Omit`" verified by review); data-model.md; plan.md Phase 1 red evidence; quickstart.md step 1 |
| PLAN-TESTABILITY-1-004 | fixed | research.md R4 (degraded rows on a project-layout and a mission-layout destination; per-layout mutations); spec.md SC-002; plan.md Phase 2 red evidence; quickstart.md step 2 |
