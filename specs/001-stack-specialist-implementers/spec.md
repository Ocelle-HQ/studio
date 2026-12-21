# Feature Specification: Stack-specialist implementer profiles with path-based routing

**Feature Branch**: `claude/w1-design-52`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "Stack-specialist implementer profiles (rust-randy, lit-lilly, svelte-sven) next to
implementer-ivan, with test-first path-based routing in route-implementer.mjs, a sync-checked shared test-first
contract, a review lens per stack, and a script-generated profile scorecard with a recurring-finding amendment rule
and its guard rails, per #52 (body and operator comment) and triage 001. Also (#52, comment of 2026-12-21): the
routing script itself refuses any profile that is not an implementer profile."

Triage: `triage/001-stack-specialist-implementers.md` (mission, class `governance-security`, areas `security`,
`docs-hygiene`, approved by the operator). The operator decided at the triage gate that the scorecard stays in this
mission as a later (P3) story. At the spec gate (2026-12-21) the operator added one constitution change to the
scope, for principle VI only (FR-031).

## Background

The Studio flow (`docs/development-workflow.md`) delegates "implement phase N" and "fix phase N" to the profile that
`tooling/speckit/bin/route-implementer.mjs N` prints. Today that script always prints `implementer-ivan`. This
feature adds three stack specialists, routes each phase to one of them or to Ivan by the paths the phase's tasks
touch, keeps the test-first contract identical across all implementers, gives each stack a review lens, and measures
how each profile performs from the flow's own records.

Words used below:

- **Implementer profile**: one of `implementer-ivan`, `rust-randy`, `lit-lilly`, `svelte-sven`. Only these may
  implement or fix a phase.
- **Specialist**: an implementer profile other than `implementer-ivan`, with its own path set and stack section.
- **Phase paths**: the repository paths named in the tasks of one `tasks.md` phase.
- **Shared contract**: the section of the implementer profiles that states the test-first rules; it is identical
  (byte for byte) in every implementer profile.
- **Stack section**: the part of a specialist's profile that holds its stack knowledge; it differs per profile.
- **General notes section**: a small section of `implementer-ivan`'s profile, outside the shared contract, that an
  amendment for Ivan changes (Ivan has no stack section).
- **Configured specialist**: a specialist whose entry (path patterns) is in the routing configuration. A specialist's
  entry joins the configuration only in the change that lands its profile.
- **Phase commit range**: the commits after the phase's recorded base commit (`reviews/phase-N/base.sha`) up to and
  including the last commit before the next phase's base commit, or the branch head for the last phase.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A phase is routed to the right implementer by script (Priority: P1)

The orchestrator runs `/ocelle-run` on a mission. For each phase it asks the routing script which profile implements
it. A phase whose tasks touch only Rust paths goes to `rust-randy`, only mission-ui paths to `lit-lilly`, only
mission-shell paths to `svelte-sven` (each once its profile has landed); every other phase goes to
`implementer-ivan`. The orchestrator never picks the profile itself.

**Why this priority**: The routing is the core of #52 and the single point every later story builds on. Without it
the specialists cannot be used, and wave 1 routes the first Rust work to Randy.

**Independent Test**: Give the routing script feature fixtures whose phases name paths of one specialist, of two
specialists, of a specialist plus an unmatched path, and of no specialist; check the printed profile and rule for
each. Delivers value alone: with only this story and one specialist profile (`rust-randy`), Rust phases go to Randy.

**Acceptance Scenarios**:

1. **Given** a feature whose phase 2 tasks name only paths under `crates/` and `apps/desktop/src-tauri/`, **When**
   the routing script runs for phase 2, **Then** it prints profile `rust-randy` and rule `stack:rust-randy`.
2. **Given** `lit-lilly` and `svelte-sven` are configured specialists and a phase whose tasks name only paths under
   `packages/mission-ui/`, **When** routed, **Then** the profile is `lit-lilly` (rule `stack:lit-lilly`); for only
   `packages/mission-shell/` paths it is `svelte-sven`.
3. **Given** a phase whose tasks name paths of two configured specialists (for example `crates/` and
   `packages/mission-ui/`), **When** routed, **Then** the profile is `implementer-ivan` and the rule is `mixed`.
4. **Given** a phase whose tasks name one configured specialist's paths plus a path no configured specialist owns
   (for example `docs/` or `tooling/`), **When** routed, **Then** the profile is `implementer-ivan` and the rule is
   `mixed`.
5. **Given** a phase whose tasks name only paths no configured specialist owns (for example only `docs/` or
   `tooling/` paths), or no path at all, **When** routed, **Then** the profile is `implementer-ivan` and the rule is
   `unmatched`.
6. **Given** a phase number that does not exist in `tasks.md`, or no current feature, **When** routed, **Then** the
   script fails with a non-zero exit and prints no profile.
7. **Given** `lit-lilly` has not landed (no entry in the routing configuration) and a phase whose tasks name only
   paths under `packages/mission-ui/`, **When** routed, **Then** the profile is `implementer-ivan` and the rule is
   `unmatched`; the same holds for `svelte-sven` and `packages/mission-shell/`.
8. **Given** phase N is routed in the implement step, **When** the routing script runs, **Then** it writes its JSON
   output as the phase's routing record (FR-027), and a later routing of phase N that would choose a different
   profile exits non-zero naming both profiles.

---

### User Story 2 - The routing script refuses non-implementer profiles (Priority: P1)

An operator or agent edits the routing data so that a phase would go to a profile that is not an implementer (for
example `reviewer-renata`). The script itself refuses to print it and exits non-zero, so the flow stops instead of
letting a reviewer implement.

**Why this priority**: The PR #47 re-check showed the script exits 0 with a non-implementer default and only its test
fails. Role separation (constitution IX) depends on this point.

**Independent Test**: Run the script against a fixture whose configured default or stack profile is
`reviewer-renata`, an unknown name, and a profile with no `.claude/agents` file; each must exit non-zero with a
message naming the profile.

**Acceptance Scenarios**:

1. **Given** the routing configuration names `reviewer-renata` as the default, **When** the script runs for any
   phase, **Then** it exits non-zero, prints no profile and names `reviewer-renata` as not an implementer.
2. **Given** a stack entry names a profile outside the implementer set, **When** any phase is routed, **Then** the
   same refusal happens, even if no phase would match that stack.
3. **Given** an implementer profile with no `.claude/agents/<profile>.md`, **When** a phase routes to it, **Then** the
   script exits non-zero (as today).

---

### User Story 3 - Every implementer carries the same test-first contract (Priority: P1)

The specialists add stack knowledge but never a different test-first rule. `sync-check` fails when the shared
contract section of any implementer profile differs from the others, and a plant proves the check fires.

**Why this priority**: #52 requires the contract to be verbatim; a specialist with a weaker rule would undermine
constitution VIII for its whole stack.

**Independent Test**: Run sync-check on the repository (passes), then on a copy where one profile's shared contract
section has one word changed (fails, naming the profile), and on a copy where that section is missing (fails).

**Acceptance Scenarios**:

1. **Given** all existing implementer profiles with identical shared contract sections, **When** sync-check runs,
   **Then** it reports no contract problem.
2. **Given** one specialist's shared contract differs by a single character, **When** sync-check runs, **Then** it
   fails and names that profile.
3. **Given** an amendment that changes the shared contract in all existing implementer profiles identically,
   **When** sync-check runs, **Then** it passes (the contract changes only for all profiles at once).
4. **Given** a profile file whose name follows the implementer set but has no shared contract section, **When**
   sync-check runs, **Then** it fails.
5. **Given** the plant for this check (a committed fixture with a drifted contract), **When** the check's test runs,
   **Then** it proves sync-check fails on it.
6. **Given** `/ocelle-run` or `/ocelle-land` names `rust-randy`, `lit-lilly` or `svelte-sven`, **When** sync-check
   checks the profiles those skills name, **Then** it accepts them as implementer profiles when their agent files
   exist, and reports a missing file otherwise.

---

### User Story 4 - Each stack is reviewed through its own lens by the one reviewer (Priority: P2)

When a phase touches a stack, `reviewer-renata` reviews it with that stack's lens in addition to the class's lenses.
No implementer profile ever reviews or approves.

**Why this priority**: Specialist implementation needs matching specialist review; it is not needed before the first
specialist phase runs.

**Independent Test**: Ask the review plan for a phase whose paths are Rust only, mission-ui only, mission-shell only
and mixed; check the lenses it lists.

**Acceptance Scenarios**:

1. **Given** a phase routed to `rust-randy`, **When** the review lenses for that phase are computed, **Then** they
   include the Rust stack lens plus the class's review lenses.
2. **Given** a phase routed to `lit-lilly` or `svelte-sven`, **When** the review lenses for that phase are computed,
   **Then** they include the Lit or the Svelte stack lens respectively.
3. **Given** a mixed phase routed to `implementer-ivan`, **When** the review lenses for that phase are computed,
   **Then** they include the stack lens of every stack the phase touches.
4. **Given** a review file whose `reviewer` is an implementer profile, **When** the verdict script reads it,
   **Then** it is not accepted as a review.

---

### User Story 5 - The specialists exist with their stack knowledge (Priority: P2)

`rust-randy`, `lit-lilly` and `svelte-sven` exist as agent profiles with the paths and stack knowledge #52 names.
`rust-randy` lands first; the operator may land `lit-lilly` and `svelte-sven` in the same change or later. A
specialist's path patterns join the routing configuration only in the change that lands its profile; until then its
paths belong to no configured specialist, so mission-ui and mission-shell phases go to `implementer-ivan`.

**Why this priority**: Profiles are prose; their value appears only through routing (US1) and contract checks (US3).

**Independent Test**: Read each profile: tools, inputs and outputs equal Ivan's; the stack section names the paths
and the knowledge from #52; sync-check passes.

**Acceptance Scenarios**:

1. **Given** the profiles, **When** they are read, **Then** each has the same tools as `implementer-ivan` (Read,
   Grep, Glob, Edit, Write, Bash), the same procedures (`/speckit-story-implement`, `/speckit-story-fix`) and the
   shared contract verbatim.
2. **Given** `rust-randy`, **When** its profile is read, **Then** its stack section covers cargo, clippy and the
   pinned toolchain, deterministic async (tokio) tests, the Tauri and loopback-proxy security boundaries, and that
   Rust red tests go in `tests/`.
3. **Given** `lit-lilly`, **When** its profile is read, **Then** its stack section covers Lit and the Ocelle
   elements, no I/O in screens, data in through properties, intents out through events, accessibility and visual
   baselines.
4. **Given** `svelte-sven`, **When** its profile is read, **Then** its stack section covers Svelte 5 runes,
   svelte-check and the intent table.
5. **Given** a specialist whose profile has not landed, **When** the routing configuration is read, **Then** it has
   no entry for that specialist, and phases with only that specialist's paths are routed to `implementer-ivan`
   (US1 scenario 7).
6. **Given** a configured specialist whose `.claude/agents/<profile>.md` is missing (for example removed later),
   **When** a phase matches its paths, **Then** routing fails closed (US2 scenario 3) rather than silently falling
   back.
7. **Given** the change that lands a specialist's profile, **When** it is checked, **Then** the same change adds that
   specialist's entry to the routing configuration.

---

### User Story 6 - The governance docs and the flow skills name the routing (Priority: P2)

A contributor reading `docs/development-workflow.md`, `/ocelle-run` or `/ocelle-land` learns that the implementer is
chosen by the routing script from the phase paths, which profiles exist and which paths each owns, and that Ivan is
the default.

**Why this priority**: Required by #52's acceptance; documentation only.

**Independent Test**: Read the three documents; sync-check and the hygiene scan pass.

**Acceptance Scenarios**:

1. **Given** the docs, **When** they are read, **Then** the profile table lists the implementer profiles and their
   paths, the routing rule (single configured stack → specialist; mixed or unmatched → Ivan), that a specialist's
   paths are routed to it only once its profile has landed, and the refusal of non-implementers.
2. **Given** `/ocelle-run` step 4, **When** it is read, **Then** it still delegates only to the profile the script
   prints, and no longer says "today always implementer-ivan".

---

### User Story 7 - The orchestrator sees how each profile performs (Priority: P3)

After phases are implemented and reviewed, the orchestrator runs a measurement script. It reads the flow's records
per phase (the routed profile, review rounds, findings, `tdd-check.json`, commits, the pull request and post-merge
history) and regenerates `docs/governance/profile-scorecard.md`, which compares each specialist with Ivan's baseline
and shows sample sizes.

**Why this priority**: The operator kept it in this mission, but it has no specialist data until specialists have run
phases; routing and contract come first.

**Independent Test**: Run the script against fixture features with known review rounds, findings, tdd-check results
and commits; compare the generated scorecard with an expected file. Run it twice: the output is identical.

**Acceptance Scenarios**:

1. **Given** a fixture with two phases by `implementer-ivan` and one by `rust-randy`, **When** the script runs,
   **Then** the scorecard shows per profile: phases (n), review rounds until approval, blocking and non-blocking
   findings by lens and by category, red-first failures, commits per phase, and post-merge signals, with n next to
   each aggregate.
2. **Given** a profile with fewer phases than the minimum sample size, **When** the scorecard is generated, **Then**
   its comparison with Ivan is marked as insufficient data rather than shown as a trend.
3. **Given** a phase with no routing record (`reviews/phase-N/route.json` missing), **When** the script runs,
   **Then** that phase is counted under "unattributed", listed by feature and phase, and never under any profile.
4. **Given** the scorecard was edited by hand, **When** the script runs in check mode, **Then** it fails because the
   file differs from what the script generates from the committed inputs.
5. **Given** the same committed inputs (FR-030), **When** the script runs twice, on any machine and with or without
   network access, **Then** the output is byte-identical.
6. **Given** the remote-signal snapshot records that a source (for example the CI history of a pull request) could
   not be read, **When** the scorecard is generated, **Then** that signal is reported as "unknown" for the affected
   phases, never as zero.
7. **Given** a source that was read in full and holds no event for a phase (no revert names a commit of the phase, no
   commit carries a follow-up trailer for it, no CI rerun on a head commit in its phase commit range), **When** the
   scorecard is generated, **Then** that signal is 0 for the phase.
8. **Given** an event found in a source that cannot be tied to a phase (for example a CI rerun on a head commit that
   lies in no phase commit range), **When** the scorecard is generated, **Then** it is counted in an "unattributed"
   row for that signal, never under a profile.
9. **Given** a mission pull request whose head commits lie in the phase commit ranges of phases 1 and 2, **When** a
   CI rerun on one head commit is attributed, **Then** it counts for the phase whose phase commit range contains that
   head commit.
10. **Given** a commit with the trailer `Follow-up-of: <feature-dir>/phase-<N>` naming an implemented phase, **When**
    the script runs, **Then** it counts as one follow-up fix of that phase; a trailer naming no known phase is counted
    as unattributed.
11. **Given** a triage record that names the phase a change follows up (FR-028), **When** an implementer commits
    for that change with the implement or fix procedure, **Then** every commit carries the trailer
    `Follow-up-of: <feature-dir>/phase-<N>`, and a history fold keeps it.
12. **Given** the hygiene gate, sync-check, CI and every status or gate script, **When** they run, **Then** none of
    them runs the scorecard script or its check mode, and none reads the scorecard, the remote-signal snapshot or
    the measurement output (FR-024).

---

### User Story 8 - A recurring finding triggers a reviewed amendment, never a relaxed gate (Priority: P3)

When the same finding category recurs for one profile in two or more phases routed to it, the measurement script
lists it as an amendment candidate, quoting the findings. The orchestrator then opens a governance change that amends
only that profile's stack section (for `implementer-ivan`: its general notes section), which goes through triage,
review and operator approval like any other change. The shared contract is never amended for one profile.

**Why this priority**: Depends on US7 data.

**Independent Test**: Fixture with one category in two `rust-randy` phases and the same category once each for two
different profiles; only the first is a candidate, with both findings quoted.

**Acceptance Scenarios**:

1. **Given** category C appears in blocking or non-blocking findings of two phases routed to `rust-randy`, **When**
   the script runs, **Then** the scorecard lists `rust-randy` / C as an amendment candidate with the finding IDs,
   phases and quotes.
2. **Given** category C appears once for `rust-randy` and once for `lit-lilly`, **When** the script runs, **Then**
   no candidate is listed.
3. **Given** an amendment change edits one profile's shared contract section only, **When** sync-check runs,
   **Then** it fails (US3).
4. **Given** an amendment candidate, **When** the script runs, **Then** nothing in the scripts changes a gate, lens,
   bound or class automatically; the candidate is a report only.
5. **Given** a later amended profile, **When** the scorecard is generated, **Then** it shows phases before and after
   the amendment separately so the operator can see whether it helped.
6. **Given** category C appears in findings of two phases routed to `implementer-ivan`, **When** the script runs,
   **Then** `implementer-ivan` / C is listed as a candidate, and the `/ocelle-run` procedure says that it leads to an
   amendment of Ivan's general notes section only, never the shared contract.

---

### Edge Cases

- A phase's tasks name a glob or a directory rather than a file (`crates/kitty-core/**`): it matches by the same
  path patterns; a path that is neither a file nor a directory in the repository still counts as named.
- A task names a path in backticks inside prose with other backticked words that are not paths: only tokens that
  look like repository paths count (see FR-003).
- A phase's tasks include `specs/<feature>/tasks.md` itself or the feature's own records: feature-record paths
  (`specs/**`, `ops/**`) are ignored for routing, because every phase ticks its tasks.
- Test files of a stack (`crates/kitty-core/tests/`, `packages/mission-ui/**/*.test.ts`) belong to that stack.
- Root files shared by a stack (`Cargo.toml`, `Cargo.lock`, `rust-toolchain.toml`) belong to Rust; `pnpm-lock.yaml`
  and root `package.json` belong to no specialist, so a phase that adds a dependency to mission-ui goes to Ivan.
- An op (`ops/NNN-slug`) is routed the same way as a mission phase.
- A configured specialist's profile is later removed: routing to it fails closed until the configuration is changed.
- `lit-lilly` or `svelte-sven` has not landed yet: its paths belong to no configured specialist, so a mission-ui-only
  phase is `unmatched` and a phase mixing Rust and mission-ui paths is `mixed`; both go to `implementer-ivan`.
- A review fix round goes to the same profile as the implement step (the flow already requires this); the routing
  record written at the implement step (FR-027) lets the scorecard attribute the phase, and a re-routing that
  disagrees with it fails closed.
- The remote-signal snapshot is refreshed where the GitHub API is unavailable: the snapshot records each remote
  source as not read, so those signals are "unknown"; local signals are still reported. Regenerating the scorecard
  never needs the network.
- New phases are merged after the scorecard was generated: check mode then fails, which means "regenerate", not a
  defect; check mode is not a gate (FR-030).
- A phase accepted by the operator without approval (`accept.sh`) is counted, with "accepted without approval" shown
  instead of rounds until approval.

## Requirements *(mandatory)*

### Functional Requirements

**Routing (US1, US2)**

- **FR-001**: The implementer for phase N of the current feature (mission or op) MUST be chosen only by
  `tooling/speckit/bin/route-implementer.mjs N`, from the phase paths, using one versioned routing configuration that
  lists each specialist and its path patterns, and the default profile.
- **FR-002**: The path patterns MUST be: `rust-randy` → `crates/**`, `apps/desktop/src-tauri/**`,
  `apps/dashboard/server/**`, `Cargo.toml`, `Cargo.lock`, `rust-toolchain.toml`; `lit-lilly` →
  `packages/mission-ui/**`; `svelte-sven` → `packages/mission-shell/**`. The default is `implementer-ivan`. A
  specialist's entry (its path patterns) MUST join the routing configuration only in the change that lands its
  profile; until then its paths belong to no configured specialist and its phases go to `implementer-ivan`
  (operator answer to spec check 1, question 1).
- **FR-003**: Phase paths MUST be taken from the task lines of that phase in `tasks.md`: every backticked token, or
  token after "in"/"at", that is a repository-relative path (contains `/` or is a known root file, has no spaces, no
  scheme, no leading `/` or `~`). Paths under `specs/` and `ops/` MUST be ignored.
- **FR-004**: The rule MUST be exactly one of three, decided on the phase paths that remain after FR-003, against the
  configured specialists only:
  - `stack:<profile>`: at least one path remains and every path matches the patterns of the same one specialist
    `<profile>`; that specialist is chosen.
  - `unmatched`: no path matches any configured specialist, including a phase with no remaining path; the default
    is chosen.
  - `mixed`: every other case (paths of two or more specialists, or one specialist's paths plus a path no configured
    specialist owns); the default is chosen.
- **FR-005**: The output MUST be one JSON line with at least `phase`, `profile`, `rule` and the matched `paths`, so
  the scorecard can attribute the phase; the existing exit codes stay (0 routed, 1 refused or missing profile,
  2 usage), with a missing phase or feature reported as exit 1.
- **FR-006**: The script MUST exit non-zero and print no profile when the default or any stack entry in the routing
  configuration names a profile outside the implementer set {`implementer-ivan`, `rust-randy`, `lit-lilly`,
  `svelte-sven`}, whether or not the current phase would use it, and when the chosen profile has no
  `.claude/agents/<profile>.md`.
- **FR-007**: The routing script and its configuration MUST be developed test-first: a red commit with cases for each
  specialist, mixed paths, unmatched paths (including a phase with only `docs/` or `tooling/` paths and a phase
  whose specialist is not configured), ignored feature-record paths, the routing record and its disagreement
  refusal, and each refusal, then the implementation.
- **FR-027**: In the implement step, the routing script itself (not the orchestrator by hand) MUST write its JSON
  output line as the phase's routing record, `FEATURE_DIR/reviews/phase-N/route.json`, next to `base.sha`, the first
  time phase N is routed; the implement procedure commits it with the phase's evidence. When the record exists and
  a new routing of phase N would choose a different profile, the script MUST exit non-zero, print no profile and
  name both profiles. `/ocelle-run` MUST route a fix round from the recorded profile.

**Shared contract and profiles (US3, US5)**

- **FR-008**: Each implementer profile MUST contain one marked shared contract section (the test-first rules,
  outputs that are never theirs, escalation and the "Always" rules of `implementer-ivan` today) and, for a
  specialist, one stack section, or, for `implementer-ivan`, one general notes section outside the shared contract;
  everything outside those sections MUST follow the existing profile structure.
- **FR-009**: `sync-check` MUST fail when the shared contract section of any implementer profile is missing or
  differs byte for byte from `implementer-ivan`'s, naming the profile. A committed plant (a drifted fixture) and a
  test MUST prove it fails.
- **FR-010**: `sync-check` MUST recognize the specialist names as implementer profiles when checking the profiles
  that `/ocelle-run` and `/ocelle-land` name, without renaming them to `<role>-<name>`.
- **FR-011**: The specialists MUST have exactly `implementer-ivan`'s tools and procedures; no implementer profile may
  be given the reviewer's procedure.

**Review (US4)**

- **FR-012**: Each stack MUST have a review lens in `tooling/speckit/governance/classes.json`: the existing
  `rust-host` lens for Rust, and new `lit` and `svelte` lenses for mission-ui and mission-shell (the existing
  `frontend` lens stays for plan squads and for frontend paths outside those packages).
- **FR-013**: The review lenses for a phase MUST be the class's review lenses plus the stack lens of every stack the
  phase paths touch, computed by script (`review-plan.mjs` or the routing script), not by the orchestrator.
- **FR-014**: `reviewer-renata` MUST remain the only reviewer profile; the verdict script MUST reject a review file
  whose `reviewer` is an implementer profile.

**Docs (US6)**

- **FR-015**: `docs/development-workflow.md`, `/ocelle-run` and `/ocelle-land` MUST describe the routing rule, the
  implementer profiles and their paths (including that a specialist is routed to only once its profile has landed),
  the refusal, the routing record and the stack lenses; the canonical sources and installed copies MUST stay in
  sync.

**Measurement and scorecard (US7)**

- **FR-016**: A measurement script MUST read, per implemented phase of every feature in `specs/` and `ops/`: the
  routed profile (from the routing record, FR-027), review rounds until approval (or "accepted without approval"),
  blocking and non-blocking findings by lens and by category, whether `tdd-check.json` failed in any round, the
  commit count of the phase, and post-merge signals.
- **FR-017**: Findings MUST carry a category from a fixed list kept in the governance configuration; the reviewer
  writes it in a new `Category` column of the findings table. Reviews without the column count under category
  "uncategorized".
- **FR-018**: Post-merge signals MUST be attributed only by evidence: a revert whose message names a commit in the
  phase commit range; a follow-up fix whose commit carries the trailer of FR-028 naming the phase; a CI rerun or
  flaky test on a pull request head commit, attributed to the phase whose phase commit range contains that head
  commit. CI history is read through the read-only GitHub API without changing GitHub state, and only into the
  remote-signal snapshot (FR-030).
- **FR-028**: A follow-up fix MUST be marked by the commit trailer `Follow-up-of: <feature-dir>/phase-<N>` (for
  example `Follow-up-of: 001-stack-specialist-implementers/phase-2`; `<feature-dir>` is the directory name under
  `specs/` or `ops/`). The triage procedure MUST record the followed-up phase in the triage record (one field, in
  the same `<feature-dir>/phase-<N>` form) when it traces the work to a defect of an earlier phase; the implement and
  fix procedures MUST add the trailer to every commit of a change whose triage record names such a phase. The
  history fold already keeps trailers and MUST keep this one.
- **FR-029**: Each post-merge signal of a phase MUST take exactly one of these values: a count (including 0) when its
  source was read in full; "unknown" when its source could not be read (as recorded in the snapshot for remote
  sources). An event found in a source that cannot be tied to a phase (no phase commit range contains its commit,
  or its trailer names no known phase) MUST be counted in an "unattributed" row of that signal, never under a
  profile and never dropped.
- **FR-019**: The script MUST regenerate `docs/governance/profile-scorecard.md` deterministically, with a header
  saying it is generated and must not be edited; a check mode MUST fail when the file differs from the output
  generated from the committed inputs (FR-030).
- **FR-030**: Generating and checking the scorecard MUST read only committed inputs: the repository content and git
  history at the checked-out commit and a committed remote-signal snapshot; they MUST NOT use the network, and the
  output MUST hold no clock time, host-dependent value or absolute path. Remote signals MUST be fetched only by a
  separate refresh mode of the script that writes the snapshot (each source with its values, or marked as not
  read); the orchestrator runs refresh and regeneration and commits the snapshot and the scorecard together. Check
  mode is not a gate: it MUST NOT be run by the hygiene gate, sync-check, CI or any status or gate script; the
  orchestrator or the operator runs it on demand. A stale result after new phases means "regenerate".
- **FR-020**: The scorecard MUST show n for every aggregate, compare each specialist with Ivan's baseline, and mark a
  comparison "insufficient data" below a minimum sample size kept in the governance configuration (default 5
  phases per profile).
- **FR-021**: A phase MUST count only toward the profile it was routed to; phases without a recorded routing are
  "unattributed".

**Amendment rule and guard rails (US8)**

- **FR-022**: The script MUST list as an amendment candidate every (profile, category) seen in findings of two or
  more phases routed to that profile, quoting each finding (ID, phase, lens, text). This includes
  `implementer-ivan` (operator answer to spec check 1, question 2).
- **FR-023**: The orchestrator procedure (`/ocelle-run`, "After a run") MUST say that a candidate leads to a new
  governance change (an issue, then triage) that amends only that profile's stack section, or for
  `implementer-ivan` only its general notes section, never the shared contract; the change is reviewed like any
  change and is never self-approved; nothing is changed automatically.
- **FR-024**: No script that decides a gate, a lens, a bound, a class or a verdict MAY read any metric, candidate,
  scorecard value or remote-signal snapshot, or run the scorecard script in any mode. A test MUST check that
  `review-plan.mjs`, the verdict, status and gate scripts, sync-check and the CI workflow do neither.
- **FR-025**: The scorecard MUST NOT be passed to the reviewer: the review procedure and `/ocelle-run` MUST say so,
  and the review procedure MUST not list `docs/governance/` among its inputs. This rule is procedural (constitution
  IX); the operator checks it before merge.
- **FR-026**: The scorecard MUST show phases before and after each amendment of a profile separately, identified by
  the commit that changed the profile's stack section (for `implementer-ivan`, its general notes section).

**Constitution (operator ruling)**

- **FR-031**: Constitution principle VI MUST be amended so that renaming the #6 screen elements and events screen by
  screen during the Ocelle migration (#9 to #14) is explicitly allowed; "not piecemeal" MUST keep applying to every
  other rename. This is the only constitution change in scope; every other constitution change stays out of scope.
  The amendment goes through this governance-security pull request with operator approval, as the constitution's
  Governance section requires, and is verified by review of the amended text. Provenance: operator ruling of
  2026-12-21 (MOES-Media, relayed by the orchestrator, answer "Rule now: screen by screen is allowed
  (Recommended)"); it extends triage 001's scope by this one constitution change only.

### Key Entities

- **Routing configuration**: default profile, the implementer set, and per configured specialist its path patterns
  and stack lens.
- **Routing record**: the JSON line the routing script printed for a phase, written by the script at
  `reviews/phase-N/route.json` the first time the phase is routed (FR-027).
- **Follow-up trailer**: the commit trailer `Follow-up-of: <feature-dir>/phase-<N>` that marks a follow-up fix of a
  phase (FR-028).
- **Remote-signal snapshot**: a committed file holding the remote post-merge signals per source, or the mark that a
  source was not read; written only by the refresh mode (FR-030).
- **Phase measurement**: feature, phase, profile, rounds to approval or accepted, findings (lens, category, severity),
  red-first failure, commit count, post-merge signals (count, or "unknown"); events that fit no phase are counted as
  unattributed.
- **Scorecard**: generated document of per-profile aggregates with n, comparisons with Ivan, amendment candidates and
  before/after splits.
- **Finding category**: an entry in a fixed list in the governance configuration.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For every fixture case in the routing tests (at least one per specialist, two mixed, two unmatched
  (only `docs/` or `tooling/` paths; no path), one specialist not yet configured, one ignored-record-path, one
  routing-record disagreement and three refusals), the routing script prints the expected profile and rule or
  refuses, in 100% of cases.
- **SC-002**: A one-character change to the shared contract in any one implementer profile makes sync-check fail in
  100% of plant runs; identical changes in all existing implementer profiles pass.
- **SC-003**: Pointing the routing configuration at any non-implementer profile stops the flow at the routing step
  (non-zero exit) every time, with no profile printed.
- **SC-004**: Regenerating the scorecard twice from the same committed inputs (FR-030) gives identical files, on any
  machine and without network access, and a hand edit is detected by check mode every time.
- **SC-005**: Every aggregate on the scorecard shows its sample size, and no comparison with fewer phases than the
  minimum is presented as a trend.
- **SC-006**: Zero gate, lens, bound, class or verdict decisions read metric output or run the scorecard script
  (checked by test).
- **SC-007** (post-merge observation, not an acceptance criterion of this feature): the first Rust phase after this
  change (the kitty-core flaky-test op) is routed to `rust-randy` without the orchestrator choosing.

## Assumptions

- PR #47 is merged (5af9972), so the flow, `classes.json`, `sync-check.mjs` and `route-implementer.mjs` exist on
  `main`.
- The mission's own phases are routed by the script as it is when each phase starts; they touch `tooling/`,
  `.claude/` and `docs/`, so they go to `implementer-ivan`.
- The profiles' names stay as the operator chose them; the role check treats the named set as implementers rather
  than requiring the `implementer-` prefix.
- The finding category list starts small (for example: test-quality, red-first, contract-fidelity, boundary-io,
  security, a11y, visual, docs-hygiene, scope, other) and is amended by governance changes.
- The minimum sample size is 5 phases per profile; it is a display rule only.
- Reading CI history uses the read-only GitHub REST API, only in the refresh mode; where unavailable, the snapshot
  marks the source as not read and its signals are "unknown".
- The flaky kitty-core test fix is a separate op (lane W1-B) and is out of scope here; SC-007 is observed when that
  op runs.
- The specialists need no constitution change: they are implementers under principles VIII and IX. The only
  constitution change in scope is FR-031 (principle VI, by operator ruling); triage 001 listed every constitution
  change as out of scope, and the ruling extends it by that one change only.
