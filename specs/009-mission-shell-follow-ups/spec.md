# Feature Specification: Mission-shell follow-ups

**Feature Branch**: `claude/w1-design-c-shell`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "Harden packages/mission-shell per triage 009: an explicit ShellOptions with an exact-keys type test and an exported MountedShell type (#30); the degraded chrome rule moved into chromeOf (#30); typed intent commands so a renamed detail field fails svelte-check (#30), and binding-test samples typed by the exported detail types (#28); a decision on routeChanged push or replace (#30); the degraded banner body latched or the re-announce recorded as accepted (#30); logic tests for the via hop, partial data and the epoch guards (#30); the self-checking control removed (#28); a payload-specific stylelint plant token (#28); the openExternalLink residual risks documented (#30). Leave the picker clock to #17, the fixture alignment, the --ocelle-* plant context to #9 and the navigation model as deferred, as the record says."

Triage record: `triage/009-mission-shell-follow-ups.md` (approved). Issues: #28, #30.

## Context

`packages/mission-shell` is checked in CI by the `mission-shell` gate (`svelte-check`, which covers `test/**`, and
the Node `logic` test project), plus `eslint` and `stylelint`. The browser test project (`test/binding.test.ts`,
`test/shell/*`) and the `unit-tests`, `visual` and `storybook-build` gates are dormant until mission-ui moves to Ocelle
(#9–#14). Every requirement here is therefore provable by type checking or by logic tests; nothing relies on a
browser test running.

## User Scenarios & Testing *(mandatory)*

The users are host authors (the desktop and dashboard hosts, #20 and #21) who mount the shell and implement
`ShellHost`, maintainers of the shell, and screen-reader users of the shell.

### User Story 1 - A typed, explicit shell surface (Priority: P1)

A host author mounts the shell with options and holds the mounted handle. The options type lists exactly the keys a
host may pass, the handle type is importable from `./shell`, and a renamed intent detail field is a type error in the
shell and in its binding test, not a silent `undefined` at run time.

**Why this priority**: It turns three classes of silent run-time breakage into `svelte-check` failures in an active
gate, and it must land before the `sk-*` → `studio-*` rename (#6) so the compiler checks that rename.

**Independent Test**: Type tests (`expectTypeOf` or `@ts-expect-error`) under `svelte-check`.

**Acceptance Scenarios**:

1. **Given** the declared `ShellOptions`, **When** a type test compares its keys with the documented set, **Then** an
   added or removed key fails `svelte-check`.
2. **Given** a host imports `MountedShell` from the package's `./shell` entry, **When** it type-checks, **Then** the
   import resolves and the README surface table lists it.
3. **Given** an intent command receives a detail, **When** a detail field is renamed in the screen's exported detail
   type, **Then** the shell fails `svelte-check`.
4. **Given** the binding test's samples for `sk-search`, `sk-load-more` and `sk-filter-change`, **When** a field of
   `SkSearchDetail`, `SkLoadMoreDetail` or `SkFilterChangeDetail` is renamed, **Then** `svelte-check` fails on the
   sample.

---

### User Story 2 - The snapshot owns the degraded rules (Priority: P2)

When the connection degrades, the chrome status and error shown by the shell are computed by the snapshot
(`chromeOf`), not by the view, so the rule is tested in the logic project and survives the Ocelle rebuild of the view
(#10, #14). The degraded banner's body does not change merely because the user navigates.

**Why this priority**: It moves an untested rule into tested code and fixes an accessibility defect: an `announce`
banner whose body flips on navigation is re-announced to screen-reader users.

**Independent Test**: Logic tests on the snapshot; a comparison showing the rendered chrome values are unchanged for
every connection state.

**Acceptance Scenarios**:

1. **Given** each connection state (healthy, degraded with data, degraded without data, offline), **When** the
   snapshot is computed, **Then** `chromeOf` returns the same chrome status and error the view derives today.
2. **Given** the view, **When** it renders, **Then** it reads chrome status and error from the snapshot and derives
   none itself.
3. **Given** a degraded connection and a banner showing, **When** the user navigates between destinations with and
   without loaded data, **Then** [NEEDS CLARIFICATION: (a) the banner body is latched for the degraded episode, so it
   is announced once and reset when the connection recovers; or (b) the body follows the destination and the
   re-announce is recorded as accepted behaviour in the README. Recommended: (a).]

---

### User Story 3 - Logic tests cover the guards that exist (Priority: P2)

A maintainer changes the intent table, the snapshot or the client wiring. The logic tests fail if the `via` hop
breaks, if partial data is treated as no data or all data, or if a released client's late change or state reaches
the shell.

**Why this priority**: Each of these has code but no test that would fail if it broke (`controller.test.ts` line 657
passes even with a broken hop).

**Independent Test**: Mutate each guard (break the hop, `.some` → `.every`, remove the epoch check) and see a logic
test fail.

**Acceptance Scenarios**:

1. **Given** the `via` hop, **When** [NEEDS CLARIFICATION: (a) it is kept and a test resolves a nested tag through it
   alone, with no hosting call first; or (b) it is deleted together with its type, because shipped wiring never passes
   a nested tag. Recommended: (a) if any planned screen (#11, #12) nests a hosting tag, else (b).], **Then** breaking or
   removing it is detected.
2. **Given** some but not all destinations have data, **When** the snapshot computes `dataLoaded`, **Then** a test
   pins the partial result, and changing `.some` to `.every` fails it.
3. **Given** `setClient` has replaced a client, **When** the released client emits a change or a state, **Then** the
   shell ignores it, and removing the epoch guard fails a test.

---

### User Story 4 - The host knows when a route change replaces history (Priority: P3)

A host keeps browser or window history in step with the shell. It can tell a navigation the user made (push) from a
canonicalisation or refresh (replace), so Back does not walk through duplicate entries.

**Why this priority**: No host exists yet (#20, #21), so it is cheapest to settle now, but nothing is broken today.

**Independent Test**: Logic tests on the calls the controller makes to a fake `ShellHost`.

**Acceptance Scenarios**:

1. **Given** the user navigates, **When** the route changes, **Then** [NEEDS CLARIFICATION: (a) `routeChanged(route,
   { replace: false })`, with canonical, default and Refresh-triggered changes passing `{ replace: true }`, the second
   argument optional so a host that ignores it is still correct; or (b) no API change: Refresh stops firing
   `routeChanged` for an unchanged route, and the README states that every call is a push except the documented
   canonical and default cases. Recommended: (a).]
2. **Given** Refresh on `artifacts` or `ops` without a route change, **When** it completes, **Then** the host does not
   receive a call that would add a history entry.
3. **Given** the README and `kitty-specs/mission-shell-01M50D2J/contracts/shell-api.md`, **When** the behaviour
   changes, **Then** both describe it.

---

### User Story 5 - Tests and gate proofs check what they claim (Priority: P3)

A maintainer reading the tests and the gate proof trusts them: no test passes by checking its own setup, and the
stylelint plant fails for the planted reason, not any colour rule.

**Why this priority**: Hygiene; small, independent of the rest.

**Independent Test**: Read the binding test; run the stylelint proof leg.

**Acceptance Scenarios**:

1. **Given** `test/binding.test.ts`, **When** it is read, **Then** the self-checking control (which sets and removes
   `loadingmore` itself) is gone, and a comment names #9–#14 as the place for a binding-exercising replacement.
2. **Given** the stylelint plant for `color: #ff0000`, **When** the proof leg runs, **Then** its expected failure text
   is specific to that payload, appears in the gate's output for the plant, and appears in no passing run.

---

### User Story 6 - External-link risks are written down (Priority: P3)

A host author implementing `openExternalLink` reads the JSDoc and the shell contract and learns the residual risks
beyond the scheme check: userinfo in URLs, IDN and homograph hosts, very long URLs.

**Acceptance Scenarios**:

1. **Given** `core/host.ts` and `shell-api.md`, **When** read, **Then** both name these risks and say which side
   (shell or host) handles each.

---

### Edge Cases

- A host passes an unknown option key at run time (JavaScript host): behaviour is unchanged from today; the exact-keys
  check is a type-level guarantee only.
- The connection recovers and degrades again: a latched banner body resets between episodes (if User Story 2 (a)).
- `setClient` is called twice quickly: only the newest client's events apply.
- `routeChanged` throws in the host: the shell's existing `safeRouteChanged` guard still applies.
- The binding-test edits are verified by `svelte-check` only; a reviewer must not count them as run-time evidence.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `ShellOptions` MUST be declared explicitly (not derived by `Omit`), with a type test that fails when its
  keys change.
- **FR-002**: `MountedShell` MUST be exported from the `./shell` entry and listed in the README surface table.
- **FR-003**: Intent command details MUST be typed by the screens' exported detail types, so a renamed field fails
  `svelte-check`.
- **FR-004**: The binding test samples MUST be typed with `SkSearchDetail`, `SkLoadMoreDetail` and
  `SkFilterChangeDetail`.
- **FR-005**: The degraded chrome status and error MUST be computed in the snapshot (`chromeOf`), with logic tests
  for each connection state, and the rendered values MUST stay as they are today.
- **FR-006**: The degraded banner body MUST behave as chosen in User Story 2, pinned by a logic test or recorded in
  the README.
- **FR-007**: The `via` hop MUST be either tested on its own or removed with its type, as chosen in User Story 3.
- **FR-008**: Partial-data and epoch-guard behaviour MUST each have a logic test that fails when the guard is broken.
- **FR-009**: `routeChanged` MUST behave as chosen in User Story 4; any API change MUST be optional and additive, and
  documented in the README and `shell-api.md`.
- **FR-010**: The self-checking control MUST be removed from the binding test.
- **FR-011**: The stylelint plant's expected failure text MUST be specific to its payload.
- **FR-012**: The `openExternalLink` JSDoc and `shell-api.md` MUST document the residual risks.
- **FR-013**: Every behaviour change MUST be introduced test-first (a failing type or logic test committed before the
  change); the `mission-shell`, `eslint` and `stylelint` gates MUST stay green.

### Key Entities

- **ShellOptions / MountedShell**: what a host passes to mount the shell, and the handle it gets back.
- **Snapshot**: the controller's computed view state (`chromeOf`, `dataLoaded`, banner copy).
- **Intent table and commands**: map screen events (with typed details) to controller commands, possibly through a
  `via` hop.
- **ShellHost**: the host's side of the contract (`routeChanged`, `openExternalLink`, …).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Renaming any one field of the three exported detail types fails the `mission-shell` gate.
- **SC-002**: Each of the mutations in User Story 3 (break the hop, `.some` → `.every`, drop the epoch check) and
  removing the chrome rule from `chromeOf` fails at least one logic test.
- **SC-003**: The view file contains no derivation of chrome status or error.
- **SC-004**: All active gates stay green; no dormant gate is needed to verify any requirement.

## Assumptions

- The work stays in `packages/mission-shell`, `gates/plants/stylelint/plant.json` and docs
  (`README`, `kitty-specs/mission-shell-01M50D2J/contracts/*.md`).
- Out of scope, per triage 009: the picker story clock (#17); the `--ocelle-*` plant context (#9); a
  binding-exercising control and an `afterRender` flush proof (wait for #9–#14); the fixture alignment
  (`contracts/fixtures`, with #17 or its own triage); the navigation model (deferred by #30). #28 and #30 stay open
  with these residual items.
- The typed-detail work lands before the #6 rename, or is rebased onto it.
- No host implements `ShellHost` yet, so an additive change to `routeChanged` breaks nobody.
