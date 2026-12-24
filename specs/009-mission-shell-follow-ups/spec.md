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

**Independent Test**: Logic tests on the snapshot: `chromeOf` output checked against the table in scenario 1, and the
banner body checked across navigation within one degraded episode and across a recovery. No rendered output is
compared (the browser project is dormant, see Context).

**Acceptance Scenarios**:

1. **Given** each row of the table below (connection `condition` crossed with the chrome status the destination's
   data gives), **When** the snapshot is computed, **Then** `chromeOf` returns the expected chrome `status` and
   `errorMessage`, which are the values the view derives today.

   | `condition` | Chrome status from data | Expected `status` | Expected `errorMessage` |
   |-------------|-------------------------|-------------------|-------------------------|
   | `service-missing` | `error` | `ready` | empty |
   | `service-missing` | not `error` (e.g. `loading`, `ready`) | unchanged | empty |
   | `contract-mismatch` | `error` | `ready` | empty |
   | `contract-mismatch` | not `error` | unchanged | empty |
   | `connecting`, `reconnecting`, `live-updates-off` | `error` | `error` | the chrome error text, unchanged |
   | `connecting`, `reconnecting`, `live-updates-off` | not `error` | unchanged | unchanged (empty) |
   | `null` (no banner) | `error` | `error` | the chrome error text, unchanged (includes "no project open") |
   | `null` (no banner) | not `error` | unchanged | unchanged (empty) |

   Only the two degraded conditions (`service-missing`, `contract-mismatch`) suppress the chrome error (CP-1 A1);
   every other condition and `null` leave the chrome as the data gives it. Whether data is loaded changes the banner
   copy, not the chrome.
2. **Given** the view, **When** it renders, **Then** it reads chrome status and error from the snapshot and derives
   none itself.
3. **Given** a degraded connection and a banner showing, **When** the user navigates between destinations with and
   without loaded data, **Then** the banner title and body in the snapshot (`connection.copy`) stay unchanged by
   that navigation, so the notice has no text change to announce: the with-data or without-data body chosen when the
   degraded episode starts is latched for the episode. When the connection recovers (the condition is no longer
   `service-missing` or `contract-mismatch`), or the client is replaced (`setClient`), the episode ends and a later
   degraded episode chooses its body afresh. Whether a screen reader announces the notice once is not verified in this
   mission (the banner renders only in the dormant browser project); it is verified when the banner moves to Ocelle
   (#9–#14).
4. **Given** a degraded episode has ended by recovery, **When** the connection degrades again with a different
   data-loaded state, **Then** the new episode's body matches that state.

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

1. **Given** the `via` hop is kept, **When** a logic test resolves a nested tag through the hop alone, with no
   hosting-tag call made first, **Then** the intent reaches the expected command, and breaking or removing the hop
   fails that test. The existing `via` entries of the intent table stay.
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

1. **Given** the shell calls `routeChanged`, **When** the route changes, **Then** the call carries an optional second
   argument `{ replace }` with the value in this table, and a host that ignores the second argument stays correct.

   | Call site (shell controller) | When it fires | `replace` |
   |------------------------------|---------------|-----------|
   | Shell-made navigation (`navigate`) | the user or the shell moves to another destination | `false` (push) |
   | Shell-made navigation (`navigate`) re-selecting the current destination | the canonical route is unchanged (the destination's data is re-read, like Refresh) | `true` (re-selection) |
   | Host-set route normalised (`setRoute`) | the route the host set was not canonical, or was coerced | `true` (canonical) |
   | Client replaced (`setClient`) with a given route | the given route was not canonical | `true` (canonical) |
   | Client replaced (`setClient`) without a route | the default route moves the host's screen | `true` (default) |
   | Refresh on `artifacts` or `ops` | Refresh completes | `true` (Refresh-triggered) |
   | Initial mount | the `route` option was not canonical | `true` (canonical) |
2. **Given** Refresh on `artifacts` or `ops` without a route change, **When** it completes, **Then** the host does not
   receive a call with `replace` other than `true`.
3. **Given** the README and `kitty-specs/mission-shell-01M50D2J/contracts/shell-api.md`, **When** the behaviour
   changes, **Then** both describe it.

---

### User Story 5 - Tests and gate proofs check what they claim (Priority: P3)

A maintainer reading the tests and the gate proof trusts them: no test passes by checking its own setup, and the
stylelint plant fails for the planted reason, not any colour rule.

**Why this priority**: Hygiene; small, independent of the rest.

**Independent Test**: Read the binding test; run the stylelint proof leg for `PlantStylelint.svelte.plant`.

**Acceptance Scenarios**:

1. **Given** `test/binding.test.ts`, **When** it is read, **Then** the self-checking control (which sets and removes
   `loadingmore` itself) is gone, and a comment names #9–#14 as the place for a binding-exercising replacement.
2. **Given** the stylelint plant `PlantStylelint.svelte.plant` (target
   `packages/mission-shell/src/PlantStylelint.svelte`, payload `color: #ff0000`), **When** the proof leg runs, **Then** a
   plant entry whose expected failure text is specific to that payload is matched in the gate's output for the plant,
   and that text appears in no passing run; the existing entry for the same overlay that proves `property-allowed-list`
   on `.svelte` stays and still passes.

---

### User Story 6 - External-link risks are written down (Priority: P3)

A host author implementing `openExternalLink` reads the JSDoc and the shell contract and learns the residual risks
beyond the scheme check: userinfo in URLs, IDN and homograph hosts, very long URLs.

**Why this priority**: Documentation only; no behaviour changes.

**Independent Test**: Docs-only: review of the `core/host.ts` JSDoc and `shell-api.md`. No failing test can show it.

**Acceptance Scenarios**:

1. **Given** `core/host.ts` and `shell-api.md`, **When** read, **Then** both name these risks and say which side
   (shell or host) handles each.

---

### Edge Cases

- A host passes an unknown option key at run time (JavaScript host): behaviour is unchanged from today; the exact-keys
  check is a type-level guarantee only.
- The connection recovers and degrades again: the latched banner body resets between episodes (User Story 2,
  scenario 4).
- The condition changes from one degraded condition to the other within an episode: the banner's condition, title and
  body follow the new condition as today; only the with-data or without-data choice stays latched.
- The host switches project (`setClient`) while degraded: the episode of the released client ends with it; if the new
  client is degraded too, a new episode starts and chooses its body from the new client's data (for example, a client
  degraded with data replaced by a degraded client with nothing loaded shows the without-data body).
- A host override of a degraded body (`ShellOptions.copy`) is shown as given, as today; the latch does not change it.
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
  for every row of the table in User Story 2, scenario 1; the values MUST equal what the view derives today, and the
  view MUST NOT derive them.
- **FR-006**: The degraded banner body MUST be latched for the degraded episode: the snapshot's banner title and body
  (`connection.copy`) MUST stay unchanged by navigation within an episode, and the with-data or without-data choice
  MUST reset when the connection recovers or the client is replaced, pinned by logic tests on the snapshot. The README and
  `kitty-specs/mission-shell-01M50D2J/contracts/connection-presentation.md` (CP-1 amendment A2) MUST describe the
  latch.
- **FR-007**: The `via` hop MUST be kept, with a logic test that resolves a nested tag through the hop alone (no
  hosting-tag call first) and fails when the hop is broken or removed.
- **FR-008**: Partial-data and epoch-guard behaviour MUST each have a logic test that fails when the guard is broken.
- **FR-009**: `routeChanged` MUST take an optional second argument `{ replace }`, passed at each call site as in the
  table of User Story 4, scenario 1, pinned by logic tests on a fake `ShellHost`. The change MUST be additive (a host
  that ignores the argument stays correct) and documented in the README and `shell-api.md`.
- **FR-010**: The self-checking control MUST be removed from the binding test.
- **FR-011**: `gates/plants/stylelint/plant.json` MUST gain a second entry for the stylelint plant
  `PlantStylelint.svelte.plant` (target `packages/mission-shell/src/PlantStylelint.svelte`, same overlay) whose expected
  failure text is specific to its payload; the existing `property-allowed-list` entry for that overlay MUST stay.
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

- **SC-001**: Renaming any one field of any exported detail type consumed by an intent command fails the
  `mission-shell` gate; for the three binding-sample types (`SkSearchDetail`, `SkLoadMoreDetail`,
  `SkFilterChangeDetail`) it fails on the binding-test sample as well.
- **SC-002**: Each of the mutations in User Story 3 (break the hop, `.some` → `.every`, drop the epoch check),
  removing the chrome rule from `chromeOf` (in either the project or the mission layout), removing the banner latch,
  keeping the episode open across `setClient`, and dropping the `replace` value at any
  `routeChanged` call site fails at least one logic test.
- **SC-003**: `packages/mission-shell/src/ui/MissionShell.svelte` contains no derivation of chrome status or error
  (a review check, not a failing test).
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
- The latched banner departs from the CP-1 A2 rule as written (degraded body chosen by `dataLoaded` at every render);
  `connection-presentation.md` is updated with the latch (FR-006).
