# Contract: settings routes (shell-internal, `core/routes.ts`)

This is the shell's own route grammar, not a cross-runtime contract: hosts see only canonical route strings through
`routeChanged` and `setRoute`, as today. No `ShellHost` member changes (FR-030).

| Route | Destination | Canonical? |
|---|---|---|
| `/settings` | landing section (first offered) | no: one replace to the landing section's route |
| `/settings/general` | `{ settings, general }` | yes |
| `/settings/appearance` | `{ settings, appearance }` | yes |
| `/settings/tools` | `{ settings, tools }` | yes |
| `/settings/tools/<tool>` | `{ settings, tools, tool }` when `<tool>` is a known tool id | yes |
| `/settings/tools/<other>` | `{ settings, tools }` | no: one replace |
| `/settings/diagnostics` | `{ settings, diagnostics }` | yes |
| `/settings/diagnostics/<tool>` | as for tools | as for tools |
| `/settings/project` | `{ settings, project }` | yes |
| `/settings/dashboard-layout` | `{ settings, dashboard-layout }` | yes |
| any other `/settings/...` (unknown section, extra segment, trailing slash, empty segment, bad percent-encoding) | landing section | no: one replace |

Resolution order for a settings route (controller):

1. Syntax (`parseRoute`, pure, total): known section, at most one tool segment matching `^[a-z][a-z0-9-]{0,63}$` for
   `tools`/`diagnostics`.
2. Wait (FR-033) while the offer is `'pending'`, or for `project`/`dashboard-layout` while the client state is unknown.
3. Membership: unknown tool id → the section without a tool.
4. Offer: section not offered (capabilities, project state, in-development switch) → landing section; empty offer →
   the shell's ordinary default destination (`/missions`, or `/projects` with a null client on the desktop).
5. Notify per the existing rules (push for a user move; one replace for any coercion in 1, 3 or 4; none for a canonical
   host-set route).

Round trip: for every destination `d` with `isValidDestination(d)`, `parseRoute(formatRoute(d))` deep-equals `d`.
Existing routes and their canonical forms are unchanged; `/projects` on the dashboard is still Missions.
