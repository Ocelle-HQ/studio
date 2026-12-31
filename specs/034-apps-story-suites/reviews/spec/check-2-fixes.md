# Spec check 2: fixes

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-2-01 | answered | Operator (2026-12-31), option (b). spec.md FR-008: the `[NEEDS CLARIFICATION]` is replaced by the rule: the cargo suite's scope is every workspace member except those only an opt-in leg runs (`studio-desktop`), whatever `default-members` says; `default-members` governs only a plain `cargo test`; `studio-stub` and `studio-workspace-check` are in the scope. US4 intro and scenarios 1-3 and 5 (no longer conditioned on `default-members`; scenario 2 now pins 016's `default-members` with a `studio-stub` change judged by the run); SC-003 (the one intended change on `main`: the cargo suite no longer tests `studio-desktop`); Context (016 phase 1's `default-members`, crate renamed `studio-workspace-check` per the hosts lane); checklists/requirements.md note 3 |
| SPEC-2-02 | fixed | spec.md US1 scenario 3 (a type error replaced by an import of a relative module that does not exist); new US1 scenario 9 (a type error in `apps/desktop/test/**` outside the unresolved set is 1) |
| SPEC-2-03 | fixed | spec.md FR-008 (a member's inputs include files outside its directory that its tests read; `apps/desktop/ipc-fixtures/**` is an input of `studio-desktop`), FR-007 (`apps/desktop/ipc-fixtures/**` also selects `cargo`, which is 2 naming the `studio-desktop` leg unless it ran), new US4 scenario 4 (replaces the old "no `default-members` runs `studio-desktop`" scenario, which option (b) removes), Edge Cases |
| SPEC-2-04 | fixed | spec.md new FR-020 (a file only the `e2e-faults` leg compiles: cargo suite 2 naming the file and the leg unless that leg ran, even when `studio-desktop` gave 0; recognition defined by the plan, independent of the opt-in record, pinned by fixtures), new US4 scenario 9 (old 9 is now 10), Edge Cases |
| SPEC-2-05 | fixed | spec.md FR-002 (adds "a report that could not be parsed" and "a tool exit code other than 0 or 1") |
| SPEC-2-06 | fixed | spec.md FR-019 (a path selecting the suite through FR-007 counts as owned: 2 when the package is absent, subject to FR-012) |

Hosts-lane facts: 016's crate is named `studio-workspace-check` (Context, FR-008, US4). The spec never named 016 as a
prerequisite of 017, so nothing changed for that fact.

Open question for the operator (raised by applying SPEC-2-01, not answered here): option (b) holds "whatever
`default-members` says", so on `main` (no `default-members`, no `apps/desktop` package) the cargo suite already stops
testing `studio-desktop`. A range that changes the crate before 016 phase 3 is then 2 without the `studio-desktop`
leg, and with it the leg is 2 too (`build:minimal` has no package to run, FR-009), so such a change has no path to a
usable result until 016 phase 3 adds the package. SC-003 states the change; confirm it is intended, or name the rule
for a `studio-desktop` that does not need the frontend yet.
