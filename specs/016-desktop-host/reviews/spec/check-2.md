---
check: 2
verdict: clean
input_digest: sha256:82dfcb2c9ad4bff7f0c02099338485b187046d05471bda0301328d7a02c064ba
---

# Spec check 2

Checked: `spec.md` and `checklists/requirements.md` (the digest above), against `.specify/memory/constitution.md`,
`reviews/spec/check-1.md` and `check-1-fixes.md`, the port and its "Subscription lifecycle"
(`kitty-specs/phase0-bootstrap-01M4V5KK/contracts/client-port.md`), `ShellHost` (`packages/mission-shell/src/core/host.ts`),
`setCopy` and `bannerCopy` (`packages/mission-shell/src/core/connection.ts`, `src/controller/shell-controller.ts`) and
the core on this branch (`crates/kitty-core`: `UnavailableReason`, `BODY_CAP` = 16 MiB, `SupervisorPanicked`,
`tests/panic_probe.rs`).

Earlier checks: all four operator questions of check 1 are answered on the spec's Input line and carried into FR-012,
FR-016, FR-021, FR-022, FR-023, US2, US6, US7 and the Assumptions. The four blocking findings are resolved as the fix
note says: SPEC-1-05 by FR-024 (every `UnavailableReason` on the branch is listed, plus `Diagnostic(UnknownEvent)`,
declared refusal and generation drop), FR-003 and US1 scenarios 7 to 9; SPEC-1-06 by FR-008 (real webview, shell
mounted, two observations that can fail); SPEC-1-07 by FR-014 and US5 (OS About dialog, tests on Linux, keyboard run
recorded as not run in CI); SPEC-1-08 by FR-013 and US4 scenarios 2 to 5 (OS dialog, seam, decline and keyboard
scenarios). The notes SPEC-1-09 to SPEC-1-16 are fixed where the fix note says. No `[NEEDS CLARIFICATION]` remains.

No blocking or operator finding. The notes below can be settled in the plan.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-2-01 | note | spec.md FR-024, US1 scenarios 5 and 7, FR-005 | FR-024 states as a general rule that "`connection.onChange` listeners hear a state change before the subscription hears its `resync`", but also makes a stream-only reopen (any `UnavailableReason`) a reconnect with one `resync` while "one stream ending does not change" the connection state. For a stream-only reopen there is no state change, so the ordering rule as written cannot hold and a test written from it would fail a correct adapter. The spec also does not say how the two triggers coalesce when the whole connection drops (the state goes `reconnecting` to `connected` and the subscription's stream ends with `Dropped` or `ConnectRefused`), nor whether a reopen that fails again before it is accepted produces a further `resync`; US1 scenarios 5 and 7 require "exactly one". The "exactly one" wording keeps both cases testable, so this is not blocking. | Scope the ordering clause to reconnects that move the connection state; state that a stream-only reopen delivers one `resync` without a state change, that one outage (state change plus stream end, or several failed reopens) yields one `resync` per subscription, delivered when the reopened stream is accepted. |
| SPEC-2-02 | note | spec.md SC-003, US2 scenario 6, Edge Cases (supervisor panics), Assumptions | SC-003 requires the `SupervisorPanicked` banner "in the running app", and US2 scenario 6 and the edge case require Retry to restart the core after a panic. On the core the panic is only reached by injecting a panicking `Discovery` (`crates/kitty-core/tests/panic_probe.rs`); the running app has no such input. The Assumptions exclude only stub scenarios from release builds, not a host-side fault-injection hook. | State how the running-app test reaches `SupervisorPanicked` (a test-only injection that no release build contains, checked like FR-019), or move that case of SC-003 to a native-side test with the injected discovery. |
| SPEC-2-03 | note | spec.md FR-011, FR-005, US2 scenario 8 | `NotFound`, `CannotExecute`, `Crashing` and `SupervisorPanicked` all surface as the one state `degraded: service-missing`, and FR-005 forwards no repeated state, so when the cause changes while the state stays the same (for example after Retry the binary is found but now crashes, or the supervisor panics while already degraded) no state reaches the shell and only a new `setCopy` call changes the text. FR-011 requires copy "before any degraded state reaches the shell" but not an update on a cause change; the shell does re-render on `setCopy` (`shell-controller.ts` `setCopy` calls `mutate`). | Require `setCopy` whenever the cause changes, whether or not the forwarded state changes, and add a US2 scenario for a cause change within `degraded: service-missing`. |
| SPEC-2-04 | note | spec.md US2 scenarios 2, 3 and 5 | The trigger is "When the app starts", but FR-009 and US3 scenario 2 start no core until a project is opened, so at start alone there is no state to degrade; scenario 1 says "the app starts and a project is opened". | Word the trigger of scenarios 2, 3 and 5 as "a project is opened". |
| SPEC-2-05 | note | spec.md US5 scenario 2, FR-014 | "opens read-only in the system default viewer": the host cannot make a system viewer read-only, so "read-only" cannot be shown by a test. The FR-014 tests check that each licence item resolves to a bundled file but not that the system opener receives that file, although FR-013's opener seam would allow it. | Drop "read-only" or restate it as "the bundled file itself is opened, never a writable copy"; have the menu test assert through the opener seam that each item opens its bundled file. |
| SPEC-2-06 | note | spec.md Edge Cases (recent project moved or deleted), FR-013 | The edge case requires "a native message that the folder is missing", a third OS dialog that FR-013 and FR-014 do not name, so its text, its keyboard obligations (OS's own, as for the other two) and its test seam are unstated. | Add it to FR-013 with the same seam and the same "not run in CI" record for its keyboard run, or replace it with a state the shell already shows. |
