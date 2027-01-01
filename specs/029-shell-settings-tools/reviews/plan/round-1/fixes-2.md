# Squad round 1: fixes 2

Fix pass for the one `unresolved` row of `verify-1.md`. The operator's fork decisions in `refute.md` are not
reopened: the `setClient(client, route?, projectId?)` signature (F1 = a) and the guard edge from
`src/ui/MissionShell.svelte` to `src/settings/session` (PLAN-SVELTE-1-003) stay in the design, so the spec now names
these two kinds of amendment. The two notes verify 1 records on resolved rows are applied as clarifications:
PLAN-CORRECTNESS-1-002 (the module-graph walk follows runtime edges only and skips `import type`, with a planted
control) and PLAN-SVELTE-1-007 (the shell imports the view types type-only from the deep path
`@moes-media/mission-ui/src/logic/external-tools-types` in every phase, never from the root).

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-CORRECTNESS-1-001 | fixed | spec FR-004 (amendments of exactly three kinds: pinned-set extensions, the trailing optional project id of `setClient`, the one allowed guard edge), SC-003 (each amendment one of those kinds, 0 of any other); research R13 (intro and Kind column), R11 item 4; plan D1, Spec deltas item 4; contracts/shell-options.md; quickstart |
| PLAN-CORRECTNESS-1-002 (note) | fixed | research R1 (module-graph walk skips type-only edges, planted control); plan Phase 1 tests |
| PLAN-SVELTE-1-007 (note) | fixed | research R7 (`external-tools-types.ts`); data-model § Where types live; plan Phase 3 Touches |
