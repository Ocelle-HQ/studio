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
mission as a later (P3) story.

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

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A phase is routed to the right implementer by script (Priority: P1)

The orchestrator runs `/ocelle-run` on a mission. For each phase it asks the routing script which profile implements
it. A phase whose tasks touch only Rust paths goes to `rust-randy`, only mission-ui paths to `lit-lilly`, only
mission-shell paths to `svelte-sven`; every other phase goes to `implementer-ivan`. The orchestrator never picks the
profile itself.

**Why this priority**: The routing is the core of #52 and the single point every later story builds on. Without it
the specialists cannot be used, and wave 1 routes the first Rust work to Randy.

**Independent Test**: Give the routing script feature fixtures whose phases name paths of one specialist, of two
specialists, of a specialist plus an unmatched path, and of no specialist; check the printed profile and rule for
each. Delivers value alone: with only this story and one specialist profile (`rust-randy`), Rust phases go to Randy.

**Acceptance Scenarios**:

1. **Given** a feature whose phase 2 tasks name only paths under `crates/` and `apps/desktop/src-tauri/`, **When**
   the routing script runs for phase 2, **Then** it prints profile `rust-randy` and says the rule was a single-stack
   match.
2. **Given** a phase whose tasks name only paths under `packages/mission-ui/`, **When** routed, **Then** the profile
   is `lit-lilly`; for only `packages/mission-shell/` paths it is `svelte-sven`.
3. **Given** a phase whose tasks name paths of two specialists (for example `crates/` and `packages/mission-ui/`),
   **When** routed, **Then** the profile is `implementer-ivan` and the rule says the phase is mixed.
4. **Given** a phase whose tasks name one specialist's paths plus a path no specialist owns (for example `docs/` or
   `tooling/`), **When** routed, **Then** the profile is `implementer-ivan` (mixed).
5. **Given** a phase whose tasks name no specialist path, or no path at all, **When** routed, **Then** the profile is
   `implementer-ivan` and the rule says unmatched.
6. **Given** a phase number that does not exist in `tasks.md`, or no current feature, **When** routed, **Then** the
   script fails with a non-zero exit and prints no profile.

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

1. **Given** all four implementer profiles with identical shared contract sections, **When** sync-check runs,
   **Then** it reports no contract problem.
2. **Given** one specialist's shared contract differs by a single character, **When** sync-check runs, **Then** it
   fails and names that profile.
3. **Given** an amendment that changes the shared contract in all four profiles identically, **When** sync-check
   runs, **Then** it passes (the contract changes only for all profiles at once).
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
2. **Given** a phase routed to `lit-lilly` or `svelte-sven`, **Then** they include the Lit or the Svelte stack lens
   respectively.
3. **Given** a mixed phase routed to `implementer-ivan`, **Then** they include the stack lens of every stack the
   phase touches.
4. **Given** a review file whose `reviewer` is an implementer profile, **When** the verdict script reads it,
   **Then** it is not accepted as a review.

---

### User Story 5 - The specialists exist with their stack knowledge (Priority: P2)

`rust-randy`, `lit-lilly` and `svelte-sven` exist as agent profiles with the paths and stack knowledge #52 names.
`rust-randy` lands first; the operator may land `lit-lilly` and `svelte-sven` in the same change or later, and the
routing only sends work to a specialist whose profile exists.

**Why this priority**: Profiles are prose; their value appears only through routing (US1) and contract checks (US3).

**Independent Test**: Read each profile: tools, inputs and outputs equal Ivan's; the stack section names the paths
and the knowledge from #52; sync-check passes.

**Acceptance Scenarios**:

1. **Given** the profiles, **Then** each has the same tools as `implementer-ivan` (Read, Grep, Glob, Edit, Write,
   Bash), the same procedures (`/speckit-story-implement`, `/speckit-story-fix`) and the shared contract verbatim.
2. **Given** `rust-randy`, **Then** its stack section covers cargo, clippy and the pinned toolchain, deterministic
   async (tokio) tests, the Tauri and loopback-proxy security boundaries, and that Rust red tests go in `tests/`.
3. **Given** `lit-lilly`, **Then** its stack section covers Lit and the Ocelle elements, no I/O in screens, data in
   through properties, intents out through events, accessibility and visual baselines.
4. **Given** `svelte-sven`, **Then** its stack section covers Svelte 5 runes, svelte-check and the intent table.
5. **Given** a specialist's paths in the routing configuration but no profile file yet, **When** a phase matches
   those paths, **Then** routing fails closed (US2 scenario 3) rather than silently falling back.

---

### User Story 6 - The governance docs and the flow skills name the routing (Priority: P2)

A contributor reading `docs/development-workflow.md`, `/ocelle-run` or `/ocelle-land` learns that the implementer is
chosen by the routing script from the phase paths, which profiles exist and which paths each owns, and that Ivan is
the default.

**Why this priority**: Required by #52's acceptance; documentation only.

**Independent Test**: Read the three documents; sync-check and the hygiene scan pass.

**Acceptance Scenarios**:

1. **Given** the docs, **Then** the profile table lists the four implementer profiles and their paths, the routing
   rule (single stack → specialist; mixed or unmatched → Ivan) and the refusal of non-implementers.
2. **Given** `/ocelle-run` step 4, **Then** it still delegates only to the profile the script prints, and no longer
   says "today always implementer-ivan".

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
3. **Given** a phase whose routed profile is not recorded, **When** the script runs, **Then** that phase is counted
   under "unattributed" and never under any profile.
4. **Given** the scorecard was edited by hand, **When** the script runs in check mode, **Then** it fails because the
   file differs from what the script generates.
5. **Given** the same inputs, **When** the script runs twice, **Then** the output is byte-identical.
6. **Given** a post-merge signal cannot be attributed to a phase (or the CI history cannot be read), **When** the
   scorecard is generated, **Then** the signal is reported as unknown, never as zero.

---

### User Story 8 - A recurring finding triggers a reviewed amendment, never a relaxed gate (Priority: P3)

When the same finding category recurs for one profile in two or more phases routed to it, the measurement script
lists it as an amendment candidate, quoting the findings. The orchestrator then opens a governance change that amends
only that profile's stack section, which goes through triage, review and operator approval like any other change.

**Why this priority**: Depends on US7 data.

**Independent Test**: Fixture with one category in two `rust-randy` phases and the same category once each for two
different profiles; only the first is a candidate, with both findings quoted.

**Acceptance Scenarios**:

1. **Given** category C appears in blocking or non-blocking findings of two phases routed to `rust-randy`, **When**
   the script runs, **Then** the scorecard lists `rust-randy` / C as an amendment candidate with the finding IDs,
   phases and quotes.
2. **Given** category C appears once for `rust-randy` and once for `lit-lilly`, **Then** no candidate is listed.
3. **Given** an amendment change edits a specialist's shared contract section only, **When** sync-check runs,
   **Then** it fails (US3).
4. **Given** an amendment candidate, **Then** nothing in the scripts changes a gate, lens, bound or class
   automatically; the candidate is a report only.
5. **Given** a later amended profile, **Then** the scorecard shows phases before and after the amendment separately
   so the operator can see whether it helped.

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
- A routed specialist is later removed: routing to it fails closed until the configuration is changed.
- A review fix round goes to the same profile as the implement step (the flow already requires this); the routing
  output is recorded so the scorecard can attribute the phase.
- The scorecard script runs where the GitHub API is unavailable: local signals are reported, remote ones are
  "unknown".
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
  `packages/mission-ui/**`; `svelte-sven` → `packages/mission-shell/**`. The default is `implementer-ivan`.
- **FR-003**: Phase paths MUST be taken from the task lines of that phase in `tasks.md`: every backticked token, or
  token after "in"/"at", that is a repository-relative path (contains `/` or is a known root file, has no spaces, no
  scheme, no leading `/` or `~`). Paths under `specs/` and `ops/` MUST be ignored.
- **FR-004**: When every phase path matches the patterns of exactly one specialist, that specialist MUST be chosen
  (rule `stack:<profile>`). When paths match two or more specialists, or any path matches none, the default MUST be
  chosen (rule `mixed`). When no phase path remains, the default MUST be chosen (rule `unmatched`).
- **FR-005**: The output MUST be one JSON line with at least `phase`, `profile`, `rule` and the matched `paths`, so
  the scorecard can attribute the phase; the existing exit codes stay (0 routed, 1 refused or missing profile,
  2 usage), with a missing phase or feature reported as exit 1.
- **FR-006**: The script MUST exit non-zero and print no profile when the default or any stack entry in the routing
  configuration names a profile outside the implementer set {`implementer-ivan`, `rust-randy`, `lit-lilly`,
  `svelte-sven`}, whether or not the current phase would use it, and when the chosen profile has no
  `.claude/agents/<profile>.md`.
- **FR-007**: The routing script and its configuration MUST be developed test-first: a red commit with cases for each
  specialist, mixed paths, unmatched paths, ignored feature-record paths, and each refusal, then the implementation.

**Shared contract and profiles (US3, US5)**

- **FR-008**: Each implementer profile MUST contain one marked shared contract section (the test-first rules,
  outputs that are never theirs, escalation and the "Always" rules of `implementer-ivan` today) and, for a
  specialist, one stack section; everything outside those two sections MUST follow the existing profile structure.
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
  four implementer profiles and their paths, the refusal, and the stack lenses; the canonical sources and installed
  copies MUST stay in sync.

**Measurement and scorecard (US7)**

- **FR-016**: A measurement script MUST read, per implemented phase of every feature in `specs/` and `ops/`: the
  routed profile (from the recorded routing output), review rounds until approval (or "accepted without approval"),
  blocking and non-blocking findings by lens and by category, whether `tdd-check.json` failed in any round, the
  commit count of the phase, and post-merge signals.
- **FR-017**: Findings MUST carry a category from a fixed list kept in the governance configuration; the reviewer
  writes it in a new `Category` column of the findings table. Reviews without the column count under category
  "uncategorized".
- **FR-018**: Post-merge signals MUST be attributed only by evidence: a revert whose message names a commit of the
  phase; a follow-up fix whose commit carries a trailer naming the feature and phase; a CI rerun or flaky test on the
  phase's pull request head commits read through the GitHub API without changing GitHub state. Anything that cannot
  be attributed or read is "unknown".
- **FR-019**: The script MUST regenerate `docs/governance/profile-scorecard.md` deterministically, with a header
  saying it is generated and must not be edited; a check mode MUST fail when the file differs from the generated
  output.
- **FR-020**: The scorecard MUST show n for every aggregate, compare each specialist with Ivan's baseline, and mark a
  comparison "insufficient data" below a minimum sample size kept in the governance configuration (default 5
  phases per profile).
- **FR-021**: A phase MUST count only toward the profile it was routed to; phases without a recorded routing are
  "unattributed".

**Amendment rule and guard rails (US8)**

- **FR-022**: The script MUST list as an amendment candidate every (profile, category) seen in findings of two or
  more phases routed to that profile, quoting each finding (ID, phase, lens, text).
- **FR-023**: The orchestrator procedure (`/ocelle-run`, "After a run") MUST say that a candidate leads to a new
  governance change (an issue, then triage) that amends only that profile's stack section, is reviewed like any
  change and is never self-approved; nothing is changed automatically.
- **FR-024**: No metric, candidate or scorecard value MUST be read by any script that decides a gate, a lens, a bound,
  a class or a verdict. A test MUST check that `review-plan.mjs`, the verdict, status and gate scripts do not read the
  scorecard or the measurement output.
- **FR-025**: The scorecard MUST NOT be passed to the reviewer: the review procedure and `/ocelle-run` MUST say so,
  and the review procedure MUST not list `docs/governance/` among its inputs. This rule is procedural (constitution
  IX); the operator checks it before merge.
- **FR-026**: The scorecard MUST show phases before and after each amendment of a profile separately, identified by
  the commit that changed the profile's stack section.

### Key Entities

- **Routing configuration**: default profile, the implementer set, and per specialist its path patterns and stack
  lens.
- **Routing record**: the JSON the routing script printed for a phase, stored with the phase's review records.
- **Phase measurement**: feature, phase, profile, rounds to approval or accepted, findings (lens, category, severity),
  red-first failure, commit count, post-merge signals (value or unknown).
- **Scorecard**: generated document of per-profile aggregates with n, comparisons with Ivan, amendment candidates and
  before/after splits.
- **Finding category**: an entry in a fixed list in the governance configuration.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For every fixture case in the routing tests (at least one per specialist, two mixed, one unmatched, one
  ignored-record-path and three refusals), the routing script prints the expected profile or refuses, in 100% of
  cases.
- **SC-002**: A one-character change to the shared contract in any one implementer profile makes sync-check fail in
  100% of plant runs; identical changes in all four pass.
- **SC-003**: Pointing the routing configuration at any non-implementer profile stops the flow at the routing step
  (non-zero exit) every time, with no profile printed.
- **SC-004**: Regenerating the scorecard from the same records twice gives identical files, and a hand edit is
  detected by check mode every time.
- **SC-005**: Every aggregate on the scorecard shows its sample size, and no comparison with fewer phases than the
  minimum is presented as a trend.
- **SC-006**: Zero gate, lens, bound, class or verdict decisions read metric output (checked by test).
- **SC-007**: The first Rust phase after this change (the kitty-core flaky-test op) is routed to `rust-randy` without
  the orchestrator choosing.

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
- Reading CI history uses the read-only GitHub REST API; where unavailable, remote signals are "unknown".
- The flaky kitty-core test fix is a separate op (lane W1-B) and is out of scope here; SC-007 is observed when that
  op runs.
- No change to the constitution is needed: the specialists are implementers under principles VIII and IX.
