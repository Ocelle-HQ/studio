# Spec check 1: fixes

The 030 dependency now references commit `08e7b8ef` (the approved 030 spec, unchanged since `9bd41f26`, plus the
operator's plan fork decisions): `not-permitted`, no locations or device scope without `tools.edit-path`, apply patch
without a project identity, entry points from `@moes-media/mission-shell/shell`, one result validator. 029 still adds
nothing to the 030 contract (FR-030, SC-008).

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-1-01 | fixed | FR-035 (inventory and snapshot reads on entry, on project change, after apply and reset; saved value from the snapshot device scope, source from the inventory; unknown without a snapshot; re-read failure); FR-023; FR-013; US4 AS5, AS6, AS9; Key Entities "Row editing state", "External tools view" |
| SPEC-1-02 | fixed | FR-021 (repeat activation = same action, row and candidate; Test available for a new draft, which supersedes); FR-037 (test result applied only when its candidate equals the current draft, separate from the helper); US4 AS1, AS2; SC-005 |
| SPEC-1-03 | fixed | FR-021 (no second Rescan while one is pending); FR-036 (of accepted inventory answers, the latest-issued request wins, across reads and rescans); US4 AS7 rewritten |
| SPEC-1-04 | fixed | FR-035 (read on entering External tools and on project change, guarded entry point); FR-013 (view state as a property); FR-015 (loading and error distinct from scan states, `never` is `empty`); FR-038 (presentation per 030 failure code, including `not-permitted`, for the reads and each action; `stale` never shown); FR-023 (failed test includes a non-`available` observation); US3 AS7; US4 AS10; FR-027 stories per view state; SC-009 |
| SPEC-1-05 | fixed | FR-016 (Diagnostics link only when the row lists `open-diagnostics` and the Diagnostics section is offered); FR-039 (`studio-open-diagnostics` pushes Diagnostics with the tool id; changes nothing when not offered; better than a fallback move, since in the live default the landing section is External tools itself); FR-001, FR-003 (Diagnostics may name a tool); US3 AS2, AS6 (live default, no link) |
| SPEC-1-06 | fixed | FR-031 ("Close settings" top-bar control, pressed, toggling the Settings action; "Back to missions" sidebar item, from the SET prototype; tab order, Enter and Space; Escape does not close); FR-032 (return point cleared on arriving outside Settings; Back to the return destination restores focus; Forward or any entry from outside remembers a new return point); US1 AS6, AS7; SC-002 |
| SPEC-1-07 | fixed | FR-033 (settings and project-section routes wait for the first capability resolution and project state, with a loading state and no notification, then resolve once); Edge Cases (a host that never answers); US2 AS7 (deferred capabilities); SC-002 |
| SPEC-1-08 | answered | Operator: C. FR-016 (no setup guidance link until a guidance target exists, #85 or #81); FR-039 (no behaviour mapped to `studio-open-setup-guidance`); Diagnostics stays a link behind the in-development switch; US3 text and AS2; Assumptions |
| SPEC-1-09 | fixed | FR-011 (static placeholder content or content supplied through the testing entry, never 030 fixtures at runtime) |
| SPEC-1-10 | fixed | FR-034 (Settings action, sidebar and close composed by the shell from Ocelle elements; no new `studio-` event; needing one returns to triage) |
| SPEC-1-11 | fixed | FR-002 (landing section defined once: first offered section in sidebar order, else the default destination); Key Entities "Section offer" |
| SPEC-1-12 | fixed | FR-018 (Rescan rendered only when `tools.scan` is granted) |
| SPEC-1-13 | fixed | US4 AS8; FR-023 (successful browse sets the draft, untested, saved path unchanged) |
| SPEC-1-14 | fixed | Edge Cases (long values at 390 CSS pixels); FR-027 (External tools story at the mobile tier with long values) |
| SPEC-1-15 | fixed | Assumptions (mapping note: without `diagnostics.read` no link, and the intent changes nothing; the plan tests it); FR-016, FR-039 |

Also added, from the 030 decisions at `08e7b8ef` and 030's late-result subjects: FR-014 and US3 AS8 (no paths without
`tools.edit-path`); FR-020 (entry points from the shell settings module; apply takes the patch without a project
identity); FR-040 (Apply and Reset of all rows share the subject `studio-settings-patch` + `device`, so one
device-scope patch at a time, or a row would wait for an answer the helper drops); US4 AS11; Edge Cases (project
change while External tools is shown; location sent without `tools.edit-path`).
