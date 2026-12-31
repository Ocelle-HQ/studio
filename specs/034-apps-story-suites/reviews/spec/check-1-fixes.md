# Spec check 1: fixes

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-1-01 | fixed | spec.md FR-019 (new): a `desktop` or `dashboard-web` suite selected only through a shared input whose package is absent is recorded as not run (never a pass, exit unchanged); owned-path selection keeps 014 US3-10's 2; FR-012 defines "absent" by the package manifest; FR-014 lists US3-10 among the amendments; Edge Cases; US1 scenarios 7 (shared-input-only on `main`) and 8 (one package present, one absent); SC-003 and SC-004 reconciled; Key Entities "Not-run record" |
| SPEC-1-02 | fixed | spec.md US4 scenario 3 (precondition `default-members` excluding `studio-desktop`; one term: the cargo suite is 2 with a log line naming the leg, the file is not `uncovered`), new US4 scenario 4 (no `default-members`, runs as today) |
| SPEC-1-03 | fixed | spec.md FR-008 (any changed file of a member outside the scope that ran, test or not, with no leg that ran it: cargo suite 2 naming the member and leg, constitution VIII), new US4 scenario 5. The scope itself is left to the operator as a `[NEEDS CLARIFICATION]` in FR-008: 016's pinned `default-members` also leaves out `studio-stub` and `workspace-check`, so a literal default-members scope would make those changes 2 with no leg to run them |
| SPEC-1-04 | fixed | spec.md FR-012 (quantifies (i) over overlaid `*.test.ts` files a vitest leg collects: a failed assertion and no file-level error; (ii) over helpers and `*.spec.ts`: no diagnostic other than test-located ones outside the unresolved set), new US2 scenario 5 (helper and dormant spec overlaid) |
| SPEC-1-05 | fixed | spec.md FR-013, Key Entities "Problem entry" (a string, svelte-check's current shape, unchanged), US5 intro and scenarios 1-4 (exact shape and leading text; svelte-check entries unchanged) |
| SPEC-1-06 | fixed | spec.md Edge Cases (reference now FR-012) |
| SPEC-1-07 | fixed | spec.md FR-013 (closed list of tool-level causes; every other FR-002 cause keeps its own record), US5 scenario 3 |
| SPEC-1-08 | fixed | spec.md Edge Cases (`*.test.mjs` under `apps/` stays with `node`; `apps/desktop/e2e/**` outside the test tree, a diagnostic there is 2), US1 scenario 6 |
| SPEC-1-09 | fixed | spec.md SC-006 (no new package dependency without a recorded operator gate) |
| SPEC-1-10 | fixed | spec.md Assumptions (a leg id rename needs a matching change in 016 T031) |

Open question for the operator (FR-008 `[NEEDS CLARIFICATION]`): which members form the cargo suite's scope once the
root manifest declares `default-members`: (a) `default-members` as triage 034 says, (b) every member except those only
an opt-in leg runs (`studio-desktop`), or (c) another rule.
