# Spec check 1 fixes

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-1-01 | answered | spec.md Input (operator answer Q1); FR-012 (native menu Retry item only, enabled only while the open project is degraded); US2 scenarios 6 and 7; FR-011 (texts name the Retry item); FR-023 (`packages/mission-shell` unchanged); Assumptions (017 inherits no shell member) |
| SPEC-1-02 | answered | spec.md Input (operator answer Q2); FR-021 (`aarch64-apple-darwin` only); SC-005; US7 scenario 4; US2 scenario 4 (x64 only reached by a build from source); FR-022 |
| SPEC-1-03 | answered | spec.md Input (operator answer Q3); FR-021 (pushes to `main`, `workflow_dispatch`, pull requests touching `apps/desktop/**` or the installer workflow; runner-minute cost per run in `docs/ci.md`); US7 scenario 4 |
| SPEC-1-04 | answered | spec.md Input (operator answer Q4); FR-016 (cross-target compilation plus Linux-runnable unit tests; native runtime "not run in CI" in README and review evidence); FR-015; FR-022; US6 independent test and scenarios 2 to 4; Assumptions |
| SPEC-1-05 | fixed | spec.md new FR-024 (binds the adapter to the port's "Subscription lifecycle" and maps each core stream outcome: change, undecodable change, `UnknownEvent`, declared refusal, every `UnavailableReason`, generation drop); FR-003 (undecodable body and body over the cap are `transport`); US1 scenarios 4, 5, 7, 8, 9; Edge Cases; SC-010 |
| SPEC-1-06 | fixed | spec.md FR-008 (end-to-end run on Linux CI with the real webview and the shell mounted; native-only runs do not count; two failing observations of webview requests: the webview's resource-timing record and a loopback listener); US1 independent test and scenario 6; SC-001; SC-002 |
| SPEC-1-07 | fixed | spec.md FR-014 (OS About dialog with name, version, licence name and `NOTICE`; menu items open the full `LICENSE`, `NOTICE` and third-party notices; keyboard is the OS's; no Studio UI, story, baseline or `visual` area); US5 rewritten; SC-009 (Linux tests of the About text, menu definition and bundled files; OS dialog keyboard run recorded as not run in CI) |
| SPEC-1-08 | fixed | spec.md FR-013 (native OS confirmation dialog, full destination, labelled Open and Cancel, decline path, constitution IV obligations, test seam); US4 independent test and scenarios 2 to 5 (decline and keyboard-only scenarios added); SC-011 |
| SPEC-1-09 | fixed | spec.md SC-003 (six texts; OS and architecture injected on Linux); FR-011 (one selection function tested per OS and architecture); US2 independent test |
| SPEC-1-10 | fixed | spec.md FR-011 (copy set before any degraded state reaches the shell; texts valid with and without loaded data; long path wraps, shell-owned); US2 scenario 8 |
| SPEC-1-11 | fixed | spec.md FR-015 (menu Quit, last window closed, `SIGTERM` including Linux session end, `SIGINT`; macOS and Windows per FR-016; `SIGKILL` excluded); US6 scenario 1; SC-004 |
| SPEC-1-12 | fixed | spec.md Edge Cases (body up to the core's 16 MiB cap, test near the cap; over the cap is `transport`); FR-003 |
| SPEC-1-13 | fixed | spec.md US3 scenarios 6 (`listFolders`, unreadable location) and 7 (`onWindowRefocus`); Edge Cases (moved or deleted recent project, unreadable folder, corrupt recent-projects store) |
| SPEC-1-14 | fixed | spec.md FR-007 (test asserts the exact capability permission set, main window and app origin only, no event-emit permission); FR-002 (a failing check that stream data does not use the event system) |
| SPEC-1-15 | fixed | spec.md FR-021 ("an AppImage only, in this mission"); US7 narrative and scenario 4 |
| SPEC-1-16 | fixed | spec.md FR-006 (shared fixtures in `apps/desktop/ipc-fixtures/`, read by both runtimes' tests) |
