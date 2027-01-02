# Contract: settings routes (shell-internal, `core/routes.ts`)

This is the shell's own route grammar, not a cross-runtime contract: hosts see only canonical route strings through
`routeChanged` and `setRoute`, as today. No `ShellHost` member changes (FR-030).

| Route | Pure result (`normaliseRoute`) | Resolved destination (controller) | Canonical? |
|---|---|---|---|
| `/settings` | `{ settings, general }`, `settings: 'landing'` | landing section (first offered) | no: one replace to the landing section's route |
| `/settings/general` | `{ settings, general }` | as parsed, if offered | yes |
| `/settings/appearance` | `{ settings, appearance }` | as parsed, if offered | yes |
| `/settings/tools` | `{ settings, tools }` | as parsed, if offered | yes |
| `/settings/tools/<tool>`, `<tool>` matching `^[a-z][a-z0-9-]{0,63}$` | `{ settings, tools, tool }` | with the tool when `isKnownTool(tool)`, else `{ settings, tools }` | yes when known; else no: one replace |
| `/settings/tools/<segment>` failing that syntax (for example `Git`, `a_b`) | `{ settings, tools }`, `settings: 'section'` | `{ settings, tools }` | no: one replace (same as an unknown id, FR-003) |
| `/settings/diagnostics[/<tool>]` | as for tools | as for tools | as for tools |
| `/settings/project` | `{ settings, project }` | as parsed, if offered (needs an open project) | yes |
| `/settings/dashboard-layout` | `{ settings, dashboard-layout }` | as parsed, if offered (needs an open project) | yes |
| any other `/settings/...` (unknown section, extra segment, trailing slash, empty segment, bad percent-encoding) | `{ settings, general }`, `settings: 'landing'` | landing section | no: one replace |

The public `parseRoute(route, mode)` returns the pure result's destination; for a `'landing'` route that is the
provisional `{ screen: 'settings', section: 'general' }`, which the controller re-resolves. Non-settings routes keep
their pure results unchanged.

Resolution order for a settings route (controller):

1. Syntax (`normaliseRoute`, pure, total): the table above.
2. Wait (FR-033) while the offer is `'pending'`: settings layout, view state `loading`, no notification. The project
   state never waits: it is known from the client (`client !== null`) at mount and at each `setClient`.
3. Null-client exemption: a settings destination is not coerced to `projects` for a null client on the desktop.
4. Membership: a syntactically valid but unknown tool id → the section without a tool.
5. Offer: a `'landing'` marker, or a section not offered (capabilities, project state, in-development switch) → the
   landing section; empty offer → the shell's ordinary default destination (`/missions`, or `/projects` with a null
   client on the desktop).
6. Notify per the existing rules (push for a user move; one replace for any coercion in 1, 4 or 5; none for a
   canonical host-set route; no second notification when the host's callback sets the route it was just told).

Round trip: for every destination `d` with `isValidDestination(d)` and a known tool (if any),
`parseRoute(formatRoute(d))` deep-equals `d`. Existing routes and their canonical forms are unchanged; `/projects` on
the dashboard is still Missions.
