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
mission as a later (P3) story. On 2026-12-21 the operator ruled that one constitution change, for principle VI
only (FR-031), belongs in this mission's pull request; the operator's approval at the spec gate is the record of that
ruling, and the triage record is not amended (operator answer to spec check 2, question 1).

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
- **Phase commit range**: on the feature branch, the non-merge commits on the first-parent line after the phase's
  recorded base commit (`reviews/phase-N/base.sha`) up to and including the next phase's base commit. Phase N+1's
  base commit is the last commit of phase N, because `base.sh` records HEAD when phase N+1 starts, after phase N is
  complete. For the last phase, the range runs up to and including the commit recorded in
  `reviews/landing/start.sha` when `/ocelle-land` starts on the pull request. It is computed only by `/ocelle-land`,
  on the branch, and recorded in the landing record; the scorecard never computes it.
- **Landing bucket**: the non-merge first-parent commits after `reviews/landing/start.sha` (landing fix rounds, the
  second-opinion round, the landing fold and its remap commit). The landing record lists them feature-level; no
  phase counts them. Merge commits, and commits reached only through a merge (for example `main`'s commits merged
  into the branch), belong to no phase and to no bucket.
- **Landing record**: the committed per-feature record, `FEATURE_DIR/reviews/landing.json`, in which `/ocelle-land`
  records the facts the scorecard needs because the operator squash-merges: per phase, its commit count and commit
  SHAs; the landing bucket; for the feature, the squash-merge SHA on `main`, the pull request's merged head commit
  and the followed-up phases (FR-028, FR-032).
- **Gate rows rule**: the row of an operator gate (`record-gate.sh`) goes to the `approvals.md` of the feature the
  gate concerns, committed on that feature's own branch while that branch is not yet merged, otherwise as the first
  commit of the short branch that carries the gated change. For the squash-record gate (FR-032) the feature is the
  landed feature, whose branch is merged: the row is the first commit of the squash pull request's branch. The
  scorecard gate (FR-030) concerns no feature: its row goes to a dedicated file,
  `docs/governance/scorecard-approvals.md`, written by `record-gate.sh` with an explicit approvals file, as the first
  commit of the scorecard branch; no feature's `approvals.md` holds it (operator decision on PLAN-FRESH-2-002,
  option a).
- **Screen by screen**: one change renames the elements and events of one screen together, and updates every
  consumer of those names (the shell's intent table, the hosts, tests and fixtures) in the same change.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A phase is routed to the right implementer by script (Priority: P1)

The orchestrator runs `/ocelle-run` on a mission. For each phase it asks the routing script which profile implements
it. A phase whose tasks touch only Rust paths goes to `rust-randy`, only mission-ui paths to `lit-lilly`, only
mission-shell paths to `svelte-sven` (each once its profile has landed); every other phase goes to
`implementer-ivan`. The orchestrator never picks the profile itself.

**Why this priority**: The routing is the core of #52 and the single point every later story builds on. Without it
the specialists cannot be used, and the next Rust work (the kitty-core flaky-test op, SC-007) is to go to Randy.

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
8. **Given** phase N has no routing record, **When** `/ocelle-run`'s implement step runs the routing script in record
   mode, **Then** it writes its JSON output as the phase's routing record (FR-027), which the orchestrator commits
   alone before delegating; **When** the script runs for phase N without record mode (a preview, `/ocelle-land`, a
   test), **Then** it writes nothing.
9. **Given** phase N has a routing record, **When** the routing script runs for phase N in either mode and would
   choose a different profile, **Then** it exits non-zero, prints no profile and names both profiles.
10. **Given** a task line whose prose has an unbackticked slash-containing word that does not start with a top-level
    directory of the repository or a known root file (for example "in Lit/Svelte"), **When** the phase is routed,
    **Then** that word is not a phase path.
11. **Given** a phase path token with a `..` segment (for example `specs/../tooling/x` or `crates/../docs/x.md`), or
    one that path normalisation would change, **When** the phase is routed, **Then** the script exits non-zero,
    prints no profile and names the token.
12. **Given** the workflow engine runs `studio-story` for phase N, **When** the phase is implemented, **Then** a
    `route` step runs the routing script in record mode after `base` and before `implement`, commits the routing
    record alone, and the `implement` and `fix` steps are given that profile; a non-zero exit of the `route` step
    stops the run (operator decision on PLAN-FRESH-2-005, option a).
13. **Given** the routing script runs in record mode, **When** it writes the routing record, **Then** the record holds
    the hash of the routed profile's stack section (for `implementer-ivan`, its general notes section) as committed
    at that commit, so the scorecard knows which version of the profile implemented the phase (FR-026).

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
4. **Given** a routing configuration that cannot be read, is not valid, has no default or names one specialist
   twice, **When** any phase is routed, **Then** the script exits non-zero, prints no profile and names the problem.
5. **Given** a phase path that matches the patterns of two configured specialists, **When** the phase is routed,
   **Then** the script exits non-zero, prints no profile and names the path and both specialists.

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
and mixed, and for a mission-ui-only phase while `lit-lilly` is not configured; check the lenses it lists.

**Acceptance Scenarios**:

1. **Given** a phase whose paths are Rust paths only, **When** the review lenses for that phase are computed, **Then**
   they include the Rust stack lens plus the class's review lenses.
2. **Given** a phase whose paths are only under `packages/mission-ui/` or only under `packages/mission-shell/`,
   **When** the review lenses for that phase are computed, **Then** they include the Lit or the Svelte stack lens
   respectively, and not the `frontend` lens.
3. **Given** a mixed phase routed to `implementer-ivan`, **When** the review lenses for that phase are computed,
   **Then** they include the stack lens of every stack the phase touches.
4. **Given** a review file whose `reviewer` is an implementer profile, **When** the verdict script reads it,
   **Then** it is not accepted as a review.
5. **Given** `lit-lilly` is not a configured specialist and a phase whose paths are only under
   `packages/mission-ui/` (routed to `implementer-ivan`, rule `unmatched`), **When** the review lenses for that phase
   are computed, **Then** they include the Lit stack lens: stack lenses follow the phase paths, not the routed
   profile.
6. **Given** a phase whose tasks name only `docs/` paths but whose diff since its base commit changes a file under
   `crates/`, **When** the review lenses for that phase are computed, **Then** they include the Rust stack lens
   (stack lenses follow the tasks' paths and the changed files; routing follows the tasks' paths only).
7. **Given** a feature of class `cross-runtime-contract` whose triage areas include `lit` (not `frontend`) and a phase
   whose paths are only under `packages/mission-ui/`, **When** the review lenses for that phase are computed,
   **Then** they include `lit` and not `frontend`, and the class's required frontend area counts as satisfied.
8. **Given** a change under a package other than `packages/mission-ui/` and `packages/mission-shell/` (for example
   `packages/new-pkg/x.ts`), **When** triage areas are suggested, **Then** `frontend` is suggested.
9. **Given** a feature whose approved areas are `frontend` and `lit` and a phase whose paths (tasks paths and changed
   files) are only under `packages/mission-ui/`, **When** the review lenses for that phase are computed, **Then** they
   include `lit` and not `frontend`: an approved area lens whose area path patterns match none of the phase's paths
   is not applied to that phase; one whose patterns match a phase path, or that has no area path patterns, is
   (operator decision on PLAN-FRESH-2-007, option b).
10. **Given** `/ocelle-run` or `/ocelle-land` delegates a phase review, **When** the reviewer runs the review
    procedure, **Then** the lenses applied are those `review-plan.mjs phase N` computes; the orchestrator passes no
    lenses, and a lens passed to the procedure is only added to them, never replaces them.
11. **Given** a feature whose approved areas include `docs-hygiene` and a phase whose tasks paths and changed files
    are only under `crates/` apart from its own `specs/<feature>/tasks.md` tick and review records, **When** the
    review lenses for that phase are computed, **Then** they do not include `docs-hygiene`: feature-record paths
    (`specs/**`, `ops/**`) count neither for stack lenses nor for approved-area matching (operator decision on
    PLAN-FRESH-3-002, option a).

---

### User Story 5 - The specialists exist with their stack knowledge (Priority: P2)

`rust-randy`, `lit-lilly` and `svelte-sven` exist as agent profiles with the paths and stack knowledge #52 names.
Only `rust-randy` lands in this mission; `lit-lilly` and `svelte-sven` each land later in a change of its own,
together with its routing entry (operator decision on plan fork F-2, 2026-12-21). A specialist's path patterns join
the routing configuration only in the change that lands its profile; until then its paths belong to no configured
specialist, so mission-ui and mission-shell phases go to `implementer-ivan`. Scenarios 3 and 4 are checked in the
change that lands that profile.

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
2. **Given** `/ocelle-run` step 4, `/ocelle-land` rule 4 and `docs/development-workflow.md`, **When** they are read,
   **Then** they still delegate only to the profile the script prints (or, for a recorded phase, the profile in its
   routing record), and no longer say "today always implementer-ivan" (`/ocelle-run`), "today `implementer-ivan`"
   (`/ocelle-land`) or "#52 adds stack routing" (`docs/development-workflow.md`).
3. **Given** `/ocelle-run` and `/ocelle-land`, **When** they are read, **Then** they name only implementer profiles
   whose agent files exist and point to `docs/development-workflow.md` for specialists that have not landed.

---

### User Story 7 - The orchestrator sees how each profile performs (Priority: P3)

After phases are implemented and reviewed, the orchestrator runs a measurement script. It reads the flow's records
per phase (the routed profile, review rounds with their findings and recorded `tdd_check` results, the landing
record, the remote-signal snapshot and the history of the checked-out commit) and regenerates
`docs/governance/profile-scorecard.md`, which compares each specialist with Ivan's baseline and shows sample sizes.

**Why this priority**: The operator kept it in this mission, but it has no specialist data until specialists have run
phases; routing and contract come first.

**Independent Test**: Run the script on a squash-merged fixture history (each feature is one single-parent commit on
`main`) whose fixture features have known review rounds, findings, tdd-check results and landing records; compare the
generated scorecard with an expected file. Run it twice: the output is identical.

**Acceptance Scenarios**:

1. **Given** a fixture with two phases by `implementer-ivan` and one by `rust-randy`, **When** the script runs,
   **Then** the scorecard shows per profile: phases (n), review rounds until approval, blocking and non-blocking
   findings by lens and by category, red-first failures, commits per phase (labelled as depending on whether the
   phases were folded), and post-merge signals, with n next to each aggregate.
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
7. **Given** a source that was read in full and holds no event for a phase (no revert names one of the phase's
   recorded commits or the squash-merge SHA of its feature, no landed change's landing record names the phase as
   followed up, no CI rerun or flaky test on a head commit that is one of its recorded commits), **When** the
   scorecard is generated, **Then** that signal is 0 for the phase.
8. **Given** an event found in a source that cannot be tied to a phase (for example a CI rerun on a head commit that
   is not a recorded commit of any phase and that the feature's history map does not map to one), **When** the
   scorecard is generated, **Then** it is counted in an "unattributed" row for that signal, never under a profile.
9. **Given** a mission pull request whose head commits are recorded commits of phases 1 and 2 (directly, or through
   the feature's committed history map for a head commit from before a fold), **When** a CI rerun on one head commit
   is attributed, **Then** it counts for the phase whose recorded commits contain that head commit.
10. **Given** a landed change whose landing record names `<feature-dir>/phase-<N>` as a followed-up phase, **When**
    the script runs, **Then** it counts as one follow-up fix of that phase; a followed-up phase that names no known
    phase is counted as unattributed.
11. **Given** a triage record that names the phase a change follows up (FR-028), **When** `/ocelle-land` lands that
    change, **Then** its landing record names that phase as followed up.
12. **Given** the hygiene gate, sync-check, CI (including the `package.json` scripts it runs) and every status or
    gate script, **When** they run, **Then** none of them runs the scorecard script in any mode against the
    repository's records, and none decides anything on a scorecard value, the remote-signal snapshot or the
    measurement output (FR-024). The scorecard's own tests, which run the script only on temporary fixture
    repositories, may run in CI, and the hygiene content scan keeps covering the scorecard and the snapshot like
    every other file.
13. **Given** a squash-merged fixture history in which no phase commit and no `base.sha` commit is reachable from
    the checked-out commit, and committed landing records, **When** the script runs, **Then** each phase's commit
    count equals its landing record, and a revert whose message names a feature's squash-merge SHA counts once
    against every phase of that feature's pull request, shown as feature-level.
14. **Given** a feature with no landing record (not landed), or whose landing record has no squash-merge SHA yet,
    **When** the scorecard is generated, **Then** its phases' commit counts (no landing record) and revert signals
    are "unknown", never 0.
15. **Given** a two-phase fixture branch with base commits B1 and B2, where B2 is the last commit of phase 1, a
    landing start commit S after phase 2's commits, and landing commits and a merge of `main` after S, **When**
    `/ocelle-land` writes the landing record, **Then** phase 1's count is the number of first-parent non-merge
    commits after B1 up to and including B2, phase 2's count runs from after B2 up to and including S, the commits
    after S are in the landing bucket, and the merge commit and `main`'s commits are in no bucket.
16. **Given** a phase whose round 1 records `tdd_check: fail` and whose round 2 records `tdd_check: pass`, **When**
    the script runs, **Then** the phase counts as a red-first failure.
17. **Given** a review round written before the `Lens` column existed, **When** the script runs, **Then** its
    findings count under lens "unattributed".
18. **Given** a landing record whose squash update also recorded the pull request's merged head commit, and a CI
    rerun or flaky test on that head commit (the final candidate, which is not a recorded commit of any phase),
    **When** the snapshot is refreshed and the scorecard generated, **Then** the event is counted in the
    "unattributed" row of its signal for that feature, never dropped and never under a profile.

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
7. **Given** category C appears in two phases routed to `rust-randy` that both come before the latest amendment of
   `rust-randy`'s stack section, and in no phase after it, **When** the script runs, **Then** no candidate is listed
   for `rust-randy` / C; phases from before and after the amendment never combine into one candidate.
8. **Given** an amendment of `rust-randy`'s stack section that lands on `main` after a feature branched off and
   before that feature is squash-merged, and that feature's `rust-randy` phases whose routing records hold the
   pre-amendment stack section, **When** the script runs, **Then** those phases are in the window before the
   amendment (shown there in the before/after split, and not counted toward a candidate after it), because a phase's
   window follows the profile version recorded at routing time, not the date its feature landed.

---

### User Story 9 - Principle VI allows screen-by-screen renames during the Ocelle migration (Priority: P3)

The operator ruled that, during the Ocelle migration (#9 to #14), the elements and events that issue #6 renames may be
renamed screen by screen instead of in one rename pull request. The constitution says so, and "not piecemeal" keeps
applying to every other rename.

**Why this priority**: Its consumers are #9 to #14, which are outside this mission; it only has to be in place before
they start.

**Independent Test**: Read the amended principle VI and the constitution's version lines; the reviewer checks the text
against FR-031.

**Acceptance Scenarios**:

1. **Given** the amended constitution, **When** principle VI is read, **Then** it allows the elements and events
   issue #6 renames to be renamed screen by screen during #9 to #14, and keeps "existing names change in the rename
   PR, not piecemeal" for every other rename.
2. **Given** the amended constitution, **When** its other principles and sections are compared with the version
   before this change, **Then** only principle VI and the version line differ.
3. **Given** the amended constitution, **When** its version line is read, **Then** the version is 1.1.0 and Last
   Amended is the date of the amending change.

---

### Edge Cases

- A phase's tasks name a glob or a directory rather than a file (`crates/kitty-core/**`): it matches by the same
  path patterns; a path that is neither a file nor a directory in the repository still counts as named.
- A task names a path in backticks inside prose with other backticked words that are not paths: only tokens that
  look like repository paths count (see FR-003).
- Prose with a slash outside backticks ("in Lit/Svelte"): not a phase path, because it does not start with a
  top-level directory of the repository or a known root file (FR-003).
- A phase's tasks include `specs/<feature>/tasks.md` itself or the feature's own records: feature-record paths
  (`specs/**`, `ops/**`) are ignored for routing, because every phase ticks its tasks. They are also ignored among
  the files the phase changed when its review lenses are computed, so an approved area such as `docs-hygiene`
  (`**/*.md`) is not applied to a phase only because it ticked `tasks.md` or committed its review records
  (FR-013, PLAN-FRESH-3-002).
- Test files of a stack (`crates/kitty-core/tests/`, `packages/mission-ui/**/*.test.ts`) belong to that stack.
- Root files shared by a stack (`Cargo.toml`, `Cargo.lock`, `rust-toolchain.toml`) belong to Rust; `pnpm-lock.yaml`
  and root `package.json` belong to no specialist, so a phase that adds a dependency to mission-ui goes to Ivan.
- An op (`ops/NNN-slug`) is routed the same way as a mission phase.
- A configured specialist's profile is later removed: routing to it fails closed until the configuration is changed.
- The routing configuration is unreadable or invalid, has no default, names a specialist twice, or two specialists'
  patterns both match one phase path: routing fails closed with the problem named (FR-006).
- `lit-lilly` or `svelte-sven` has not landed yet: its paths belong to no configured specialist, so a mission-ui-only
  phase is `unmatched` and a phase mixing Rust and mission-ui paths is `mixed`; both go to `implementer-ivan`.
- A review fix round goes to the same profile as the implement step (the flow already requires this): `/ocelle-run`
  reads the routing record written at the implement step (FR-027) and does not re-run the script; the record also
  lets the scorecard attribute the phase. A routing run that disagrees with the record fails closed.
- A routing run outside the implement step (a preview, `/ocelle-land`, a test) runs without record mode and writes
  nothing, so it cannot pin a profile before the implement step.
- The operator squash-merges, so phase commits and `base.sha` commits are not in `main`'s history: the scorecard
  reads per-phase facts only from landing records (FR-032), and a revert on `main` that names a squash commit counts
  feature-level against every phase of that pull request.
- `/ocelle-land` adds commits after it starts (landing fix rounds for any phase, the second-opinion round, the
  landing fold and its remap commit, the merge of `main`): they go to the landing bucket or, for merges, to no
  bucket, never to the last phase (FR-032).
- The remote-signal snapshot is refreshed where the GitHub API is unavailable: the snapshot records each remote
  source as not read, so those signals are "unknown"; local signals are still reported. Regenerating the scorecard
  never needs the network.
- New phases are merged after the scorecard was generated: check mode then fails, which means "regenerate", not a
  defect; check mode is not a gate (FR-030).
- A phase accepted by the operator without approval (`accept.sh`) is counted, with "accepted without approval" shown
  instead of rounds until approval.
- A finding's `Category` value is not in the fixed list: it is counted as "uncategorized" and listed with its finding
  ID and value (FR-017).

## Requirements *(mandatory)*

### Functional Requirements

**Routing (US1, US2)**

- **FR-001**: The implementer for phase N of the current feature (mission or op) MUST be chosen only by
  `tooling/speckit/bin/route-implementer.mjs N`, from the phase paths, using one versioned routing configuration that
  lists each specialist and its path patterns, and the default profile. This holds for both flows that implement
  phases: `/ocelle-run` and the workflow engine's `studio-story` workflow, which routes in a `route` step of its own
  (operator decision on PLAN-FRESH-2-005, option a).
- **FR-002**: The path patterns MUST be: `rust-randy` → `crates/**`, `apps/desktop/src-tauri/**`,
  `apps/dashboard/server/**`, `Cargo.toml`, `Cargo.lock`, `rust-toolchain.toml`; `lit-lilly` →
  `packages/mission-ui/**`; `svelte-sven` → `packages/mission-shell/**`. The default is `implementer-ivan`. A
  specialist's entry (its path patterns) MUST join the routing configuration only in the change that lands its
  profile; until then its paths belong to no configured specialist and its phases go to `implementer-ivan`
  (operator answer to spec check 1, question 1).
- **FR-003**: Phase paths MUST be taken from the task lines of that phase in `tasks.md`: every backticked token, or
  token after "in"/"at", that is a repository-relative path (contains `/` or is a known root file, has no spaces, no
  scheme, no leading `/` or `~`). A token that is not backticked MUST also start with a top-level directory of the
  repository or be a known root file. The known root files (at least `Cargo.toml`, `Cargo.lock`,
  `rust-toolchain.toml`, `package.json`, `pnpm-lock.yaml`) MUST be listed in one governance file that both the
  routing script and `review-plan.mjs` read, so routing and stack lenses see the same phase paths; it holds no
  specialist entry. Each token MUST be normalised before matching; a token with a `..` segment, or one that
  normalisation changes, MUST make the script exit non-zero, print no profile and name the token. Paths under
  `specs/` and `ops/` MUST be ignored.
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
  `.claude/agents/<profile>.md`. It MUST likewise exit non-zero, print no profile and name the problem when the
  routing configuration cannot be read or is not valid, has no default, or names one specialist twice, and when one
  phase path matches the patterns of two configured specialists.
- **FR-007**: The routing script and its configuration MUST be developed test-first: a red commit with cases for each
  specialist, mixed paths, unmatched paths (including a phase with only `docs/` or `tooling/` paths and a phase
  whose specialist is not configured), ignored feature-record paths, slash-containing prose that is not a path, the
  routing record (record mode writes it, a run without record mode writes nothing) and its disagreement refusal,
  and each refusal of FR-006, then the implementation. Behaviour that already exists (the refusal of a profile with
  no agent file, FR-006; the verdict script's rejection of a non-reviewer, FR-014) MUST be covered by regression
  tests, not by a manufactured red commit.
- **FR-027**: The routing script MUST have an explicit record mode, used only by the implement step (`/ocelle-run`'s
  implement step, or the `route` step of the `studio-story` workflow): in record mode,
  when phase N has no routing record, the script itself (not the orchestrator by hand) writes its JSON output line
  as the phase's routing record, `FEATURE_DIR/reviews/phase-N/route.json`, next to `base.sha`; the flow commits it
  alone, right after record mode and before the phase is implemented (`/ocelle-run` before delegating; the
  `studio-story` `route` step before its `implement` step, whose `implement` and `fix` steps are given the recorded
  profile). The output line, and so the record, MUST also hold the hash of the routed profile's stack section (for
  `implementer-ivan`, its general notes section) as committed at HEAD, which the amendment windows use (FR-026).
  The implement and review roles MUST NOT
  write it (`scope-check.sh` treats it as an anchor). Without record mode the script MUST write nothing. In either
  mode, when the record exists and the routing of phase N would choose a different profile, or the record names a
  profile outside the implementer set, the script MUST exit non-zero, print no profile and name both profiles (or
  the invalid one). `/ocelle-run` MUST take a fix round's profile, and `/ocelle-land` a landing fix's profile for a
  recorded phase, from the routing record, and MUST NOT re-run the script for it.

**Shared contract and profiles (US3, US5)**

- **FR-008**: Each implementer profile MUST contain one marked shared contract section (the test-first rules,
  outputs that are never theirs, escalation and the "Always" rules of `implementer-ivan` today) and, for a
  specialist, one stack section, or, for `implementer-ivan`, one general notes section outside the shared contract.
  Every implementer profile MUST have the same frontmatter keys as `implementer-ivan`'s and, apart from the stack or
  general notes section, the same top-level headings in the same order; sync-check MUST fail, naming the profile,
  when it does not.
- **FR-009**: `sync-check` MUST fail when the shared contract section of any implementer profile is missing or
  differs byte for byte from `implementer-ivan`'s, naming the profile. A committed plant (a drifted fixture) and a
  test MUST prove it fails.
- **FR-010**: `sync-check` MUST recognize the specialist names as implementer profiles when checking the profiles
  that `/ocelle-run` and `/ocelle-land` name, without renaming them to `<role>-<name>`.
- **FR-011**: The specialists MUST have exactly `implementer-ivan`'s tools and procedures; no implementer profile may
  be given the reviewer's procedure.

**Review (US4)**

- **FR-012**: Each stack MUST have a review lens in `tooling/speckit/governance/classes.json`: the existing
  `rust-host` lens for Rust, and new `lit` and `svelte` lenses for `packages/mission-ui/**` and
  `packages/mission-shell/**`. Each new lens MUST cover at least what the `frontend` lens covers today for its
  package (its text contains `frontend`'s text plus its stack additions). The `frontend` lens stays for frontend
  paths outside those two packages, including packages added later: its area path patterns MUST no longer match
  `packages/mission-ui/**` or `packages/mission-shell/**`, so a phase in those packages gets `lit` or `svelte`
  instead of `frontend`. The narrowing applies to the area path patterns, so it also applies to triage area
  suggestion: `lit` and `svelte` become triage areas with those package patterns, triage suggests them for changes
  in those packages instead of `frontend`, and plan squads get them as lenses through the existing area-to-lens
  mechanism. A class that requires the `frontend` area (today `cross-runtime-contract`) MUST count it as satisfied
  by any one of `frontend`, `lit` or `svelte` among the feature's areas, and MUST NOT add `frontend` to a phase's
  lenses when the feature's areas hold only `lit` or `svelte` (operator decision on plan squad finding
  PLAN-CORRECTNESS-1-007, option b).
- **FR-013**: The review lenses for a phase MUST be the class's review lenses plus the stack lens of every stack that
  the phase paths or the files the phase changed (`git diff --name-only <base.sha>..HEAD`, without feature-record
  paths `specs/**` and `ops/**`, which every phase changes by ticking its tasks; operator decision on
  PLAN-FRESH-3-002, option a) touch, plus each of the
  feature's approved area lenses (including the class's required areas) that has no area path patterns or whose
  area path patterns match one of those paths; an approved area lens whose patterns match none of them is not
  applied to that phase (operator decision on PLAN-FRESH-2-007, option b). They are computed by
  `review-plan.mjs phase N`, not by the orchestrator: the review procedure always applies them, and a lens passed to
  it only adds to them; `/ocelle-run` and `/ocelle-land` pass none (PLAN-FRESH-2-003). Routing stays on the phase
  paths only (operator decision on PLAN-SECURITY-1-002, option a). The stack lenses MUST follow these paths through the lens path patterns in the
  governance configuration, which are kept apart from the specialist
  entries of the routing configuration: they do not depend on the routed profile or on whether the stack's
  specialist is configured, so a mission-ui phase implemented by `implementer-ivan` still gets the `lit` lens
  (operator answer to spec check 2, SPEC-2-05).
- **FR-014**: `reviewer-renata` MUST remain the only reviewer profile; the verdict script MUST reject a review file
  whose `reviewer` is an implementer profile.

**Docs (US6)**

- **FR-015**: `docs/development-workflow.md`, `/ocelle-run` and `/ocelle-land` MUST describe the routing rule, the
  implementer profiles and their paths (including that a specialist is routed to only once its profile has landed),
  the refusal, the routing record, the landing record and the stack lenses; the canonical sources and installed
  copies MUST stay in sync. `/ocelle-run` and `/ocelle-land` MUST name only implementer profiles whose agent files
  exist and point to `docs/development-workflow.md` for specialists that have not landed, so sync-check does not
  report a missing agent file (operator decision on PLAN-CORRECTNESS-1-005, option a). The lists of lenses and
  areas in `.claude/agents/triage-tara.md`, `docs/development-workflow.md` and the squad lens procedure
  (`speckit.squad.lens.md` and its installed copies) MUST name `lit` and `svelte`. The review procedure
  (`speckit.story.review.md`) MUST say that it always applies the lenses of `review-plan.mjs phase N` and treats a
  passed `lenses=` only as additions; `/ocelle-run` (review step) and `/ocelle-land` (review rounds of phase fixes)
  MUST pass no `lenses=` (PLAN-FRESH-2-003). `docs/development-workflow.md` MUST say that the workflow engine's
  `studio-story` workflow routes and records like `/ocelle-run` (FR-001, FR-027). The described text is verified
  by review; the sync of the installed copies is checked by sync-check. The same holds for the procedure text that
  FR-023 and FR-025 require.

**Measurement and scorecard (US7)**

- **FR-016**: A measurement script MUST read, per implemented phase of every feature in `specs/` and `ops/`: the
  routed profile (from the routing record, FR-027), review rounds until approval (or "accepted without approval"),
  blocking and non-blocking findings by lens and by category, whether the TDD check failed in any round (a committed
  review round of the phase records `tdd_check: fail` or `tdd_check: unavailable`; the committed `tdd-check.json`
  holds only the last run), the commit count of the phase (from the landing record, FR-032), and post-merge
  signals. The commit count depends on whether the operator folded the phase's history, so the scorecard MUST label
  that aggregate as fold-dependent (operator decision on PLAN-FRESH-1-005, option a).
- **FR-017**: Findings MUST carry a category from a fixed list kept in the governance configuration and the lens that
  raised them; the reviewer writes them in new `Category` and `Lens` columns of the findings table (the lens is one
  of the round's `lenses`; operator decision on PLAN-CORRECTNESS-1-004, option a). Reviews without the `Category`
  column count under category "uncategorized"; reviews without the `Lens` column count under lens "unattributed".
  A category value that is not in the list MUST be counted as "uncategorized" and listed on the scorecard with its
  finding ID and value; no gate or verdict script checks either value.
- **FR-018**: Post-merge signals MUST be attributed only by evidence, using the phase commit SHAs and squash-merge
  SHA recorded in landing records (FR-032), never by computing phase commit ranges:
  - a revert: a commit in the history of the checked-out commit whose message names a commit it reverts. When it
    names a recorded commit of a phase, it counts for that phase; when it names a feature's recorded squash-merge
    SHA, it counts once against every phase of that feature's pull request and is shown as feature-level.
  - a follow-up fix: a landed change whose landing record names the phase as followed up (FR-028).
  - a CI rerun (a check that ran more than once on the same pull request head commit) and a flaky test (a check that
    failed and then passed on the same head commit with no new commit), attributed to the phase whose recorded
    commits contain that head commit, directly or through the feature's committed history map
    (`reviews/history-map.txt`) for a head commit from before a fold. The pull request's merged head commit (the
    final candidate, recorded in the landing record with the squash-merge SHA, FR-032) is also read; its events,
    and those of any other head commit that maps to no phase, count in the "unattributed" row (FR-029).

  CI history is read through the read-only GitHub API without changing GitHub state, and only into the
  remote-signal snapshot (FR-030), which records per head commit what these definitions need.
- **FR-028**: The triage procedure MUST record the followed-up phase in the triage record (one field, in the form
  `<feature-dir>/phase-<N>`, for example `001-stack-specialist-implementers/phase-2`; `<feature-dir>` is the
  directory name under `specs/` or `ops/`) when it traces the work to a defect of an earlier phase. `/ocelle-land`
  MUST copy every followed-up phase named by the triage record of the change it lands into that change's landing
  record (FR-032). The scorecard reads follow-ups only from landing records, so it does not depend on commit trailers,
  which a squash merge does not keep.
- **FR-029**: Each post-merge signal of a phase MUST take exactly one of these values: a count (including 0) when its
  source was read in full; "unknown" when its source could not be read (as recorded in the snapshot for remote
  sources), or when the phase's feature has no landing record or, for reverts, no recorded squash-merge SHA. The
  commit count of a phase whose feature has no landing record is likewise "unknown". An event found in a source
  that cannot be tied to a phase (no recorded phase commit or squash-merge SHA matches it, or a landing record names
  a followed-up phase that does not exist) MUST be counted in an "unattributed" row of that signal, never under a
  profile and never dropped.
- **FR-019**: The script MUST regenerate `docs/governance/profile-scorecard.md` deterministically, with a header
  saying it is generated and must not be edited; a check mode MUST fail when the file differs from the output
  generated from the committed inputs (FR-030).
- **FR-030**: Generating and checking the scorecard MUST read only committed inputs: the repository content at the
  checked-out commit (including the routing records, landing records and history maps), the git history of the
  checked-out commit (only for revert commits, FR-018, and for the history of `.claude/agents/*.md` to find
  amendment windows, FR-026; operator decision on PLAN-CORRECTNESS-1-009, option a) and a committed remote-signal
  snapshot. They MUST NOT read any other ref or branch, and the result MUST NOT depend on which other refs exist
  locally; they MUST NOT use the network, and the output MUST hold no clock time, host-dependent value or absolute
  path. Remote signals MUST be fetched only by a separate refresh mode of the script that writes the snapshot (each
  source with its values, or marked as not read); the orchestrator runs refresh and regeneration and commits the
  snapshot and the scorecard together, after an explicit operator gate, on a branch whose commits touch only those
  two files and the scorecard gate record (operator decision on PLAN-SECURITY-1-005, option b). The gate row of that
  gate is recorded by `record-gate.sh` in `docs/governance/scorecard-approvals.md` (an explicit approvals file) as
  the first commit of the scorecard branch, so it reaches `main` with the scorecard and touches no feature's records
  (gate rows rule, see Words; operator decision on PLAN-FRESH-2-002, option a). Check mode is not a gate: no gate (the hygiene
  gate, sync-check, CI including the `package.json` scripts it runs, or any status or gate script) MAY run the
  scorecard script in any mode against the repository's records or decide anything on its values; the
  orchestrator or the operator runs it on demand. The script's own tests, which run it only on temporary fixture
  repositories, are allowed in CI. The hygiene content scan keeps covering the scorecard and the snapshot like
  every other file. A stale result after new phases means "regenerate".
- **FR-032**: Because the operator squash-merges, `/ocelle-land` MUST commit a landing record for the feature it
  lands, `FEATURE_DIR/reviews/landing.json` (operator answer to spec check 2, SPEC-2-01): after the last history fold
  and the last merge of `main` into the branch, so that the SHAs are final, it records per phase the commit count and
  the commit SHAs of the phase commit range, the landing bucket (see Words) and the followed-up phases (FR-028).
  Landing-stage commits never count toward a phase. The commit recorded in `reviews/landing/start.sha` MUST survive
  the landing fold (the fold keeps and remaps it). After the operator squash-merges, `/ocelle-land` MUST record the
  squash-merge SHA on `main` in the same landing record, refusing a SHA that is not on `main` or has more than one
  parent, together with the pull request's merged head commit (the final candidate on which CI ran), accepting a
  head only when `git merge-tree --write-tree <squash>^ <head>` succeeds without conflicts and its tree equals the
  squash commit's tree, so the head is recorded when `main` moved after the branch's last merge of `main`, and an
  unrelated head is refused
  (PLAN-FRESH-2-006; operator decision on PLAN-FRESH-3-001, option a); agents never push to `main`, so that update
  reaches `main`, after an explicit operator gate, through a
  pull request whose commits touch only that landing record and the landed feature's `approvals.md`, and that the
  operator merges (operator decision on PLAN-SECURITY-1-005, option b). The gate row of that gate is recorded in the
  landed feature's `approvals.md` and committed as the first commit of that pull request's branch, because the
  landed feature's own branch is already merged (gate rows rule, see Words). The scorecard reads these committed facts only. A revert of a squash commit counts
  feature-level, against every phase of that pull request (FR-018).
- **FR-020**: The scorecard MUST show n for every aggregate and compare each specialist with Ivan's baseline by showing,
  side by side for each aggregate, the specialist's value with its n and Ivan's value with its n. When either n is
  below a minimum sample size kept in the governance configuration (default 5 phases per profile), the text
  "insufficient data" MUST replace the specialist's comparison cell.
- **FR-021**: A phase MUST count only toward the profile it was routed to; phases without a recorded routing are
  "unattributed".

**Amendment rule and guard rails (US8)**

- **FR-022**: The script MUST list as an amendment candidate every (profile, category) seen in findings of two or
  more phases routed to that profile, quoting each finding (ID, phase, lens, text). This includes
  `implementer-ivan` (operator answer to spec check 1, question 2). Candidates MUST be computed per amendment window:
  only phases in the window of the profile's latest amendment (FR-026) count, so an addressed candidate is not listed again
  unless the category recurs after the amendment.
- **FR-023**: The orchestrator procedure (`/ocelle-run`, "After a run") MUST say that a candidate leads to a new
  governance change (an issue, then triage) that amends only that profile's stack section, or for
  `implementer-ivan` only its general notes section, never the shared contract; the change is reviewed like any
  change and is never self-approved; nothing is changed automatically.
- **FR-024**: No script that decides a gate, a lens, a bound, a class or a verdict MAY read any metric, candidate,
  scorecard value or remote-signal snapshot, or run the scorecard script in any mode against the repository's
  records. A test MUST check that `review-plan.mjs`, the verdict, status and gate scripts, sync-check, the hygiene
  gate, `guard-commit.sh`, the installed extension copies, the CI workflows and the `package.json` scripts they run
  do neither: none of them invokes or imports the scorecard script, and none reads or parses the scorecard or the
  snapshot. The scorecard's own tests on temporary fixture repositories, the hygiene content scan of every
  file (including the scorecard and the snapshot) and the path patterns of `scope-check.sh`'s `scorecard` role, which
  name the files a scorecard branch may change, are not such reads (PLAN-FRESH-2-001).
- **FR-025**: The scorecard, the remote-signal snapshot and the measurement output MUST NOT be passed to the reviewer
  as context for reviewing other work: the review procedure and `/ocelle-run` MUST say so, and the review procedure
  MUST NOT list them among its inputs. When the change under review is the scorecard, its generator or its snapshot
  (as in this mission), the reviewer reads them as the subject of the review. This rule is procedural
  (constitution IX); the operator checks it before merge.
- **FR-026**: The scorecard MUST show phases before and after each amendment of a profile separately, identified by
  the commit that changed the profile's stack section (for `implementer-ivan`, its general notes section). A phase
  belongs to the window of the profile version it was implemented with: the version whose stack (or general notes)
  section hash equals the one in the phase's routing record (FR-027), not the window in force when its feature
  landed (PLAN-FRESH-2-004).

**Constitution (US9, operator ruling)**

- **FR-031**: Constitution principle VI MUST be amended so that renaming the custom elements and events that issue #6
  (ADR-0089) renames is explicitly allowed screen by screen (see Words) during the Ocelle migration (#9 to #14);
  "existing names change in the rename PR, not piecemeal" MUST keep applying to every other rename. The constitution's
  Version line MUST change from 1.0.0 to 1.1.0 (a principle gains a permission, no principle is removed) and its
  Last Amended line MUST be the date of the amending change; nothing else in the constitution changes. This is the
  only constitution change in scope; every other constitution change stays out of scope. The amendment goes
  through this governance-security pull request with operator approval, as the constitution's Governance section
  requires, and is verified by review of the amended text (US9). Provenance: operator ruling of 2026-12-21
  (operator answers relayed by the orchestrator session, answer "Rule now: screen by screen is allowed (Recommended)"), confirmed by the operator's answer to
  spec check 2, question 1: the amendment belongs in this mission's pull request, the operator's approval at the
  spec gate records it, and triage 001 is not amended.

### Key Entities

- **Routing configuration**: default profile, the implementer set, and per configured specialist its path patterns.
  It holds no lens: stack lenses and their path patterns are in the governance configuration (FR-013). The known
  root files are in a separate governance file read by both the routing script and `review-plan.mjs` (FR-003).
- **Routing record**: the JSON line the routing script printed for a phase, including the hash of the routed
  profile's stack or general notes section, written by the script in record mode at `reviews/phase-N/route.json` in
  the implement step (FR-027).
- **Followed-up phase**: `<feature-dir>/phase-<N>`, recorded in a triage record and copied into the landing record of
  the change that follows it up (FR-028).
- **Landing record**: see Words; written by `/ocelle-land` (FR-032).
- **Remote-signal snapshot**: a committed file holding the remote post-merge signals per source, or the mark that a
  source was not read; written only by the refresh mode (FR-030).
- **Phase measurement**: feature, phase, profile, rounds to approval or accepted, findings (lens, category, severity),
  red-first failure, commit count (or "unknown"), post-merge signals (count, or "unknown"); events that fit no phase
  are counted as unattributed; reverts of a squash commit are counted feature-level against each phase.
- **Scorecard**: generated document of per-profile aggregates with n, comparisons with Ivan, amendment candidates and
  before/after splits.
- **Finding category**: an entry in a fixed list in the governance configuration.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For every fixture case in the routing tests (at least one per specialist, two mixed, two unmatched
  (only `docs/` or `tooling/` paths; no path), one specialist not yet configured, one ignored-record-path, one
  slash-containing prose word, one routing-record disagreement, one run without record mode that writes nothing,
  three profile refusals and one refusal each for an invalid configuration, a missing default, a duplicate
  specialist, a path matching two specialists, a routing record naming a non-implementer, and each kind of path
  token with a `..` segment or changed by normalisation), the routing script prints the expected profile and rule
  or refuses, in 100% of cases.
- **SC-002**: A one-character change to the shared contract in any one implementer profile makes sync-check fail in
  100% of plant runs; identical changes in all existing implementer profiles pass.
- **SC-003**: Pointing the routing configuration at any non-implementer profile stops the flow at the routing step
  (non-zero exit) every time, with no profile printed.
- **SC-004**: Regenerating the scorecard twice from the same committed inputs (FR-030) gives identical files, on any
  machine, without network access and whatever other refs exist locally, including on a squash-merged history; a
  hand edit is detected by check mode every time.
- **SC-005**: Every aggregate on the scorecard shows its sample size, and every comparison where either side has fewer
  phases than the minimum shows "insufficient data" in place of the specialist's comparison cell.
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
- The flaky kitty-core test fix is a separate op, out of scope here; SC-007 is observed when that op runs.
- Only `rust-randy` lands in this mission; `lit-lilly` and `svelte-sven` each land later in a change of its own with
  its routing entry (operator decision on plan fork F-2, 2026-12-21). #52's "the profiles exist" is met for them by
  those later changes.
- The constitution amendment (FR-031) is applied by the orchestrator in an operator round, in a commit of its own,
  and reviewed by `reviewer-renata`; the scope rules of `scope-check.sh` do not change for it (operator decision on
  plan fork F-1, 2026-12-21).
- The specialists need no constitution change: they are implementers under principles VIII and IX. The only
  constitution change in scope is FR-031 (principle VI, by operator ruling); triage 001 listed every constitution
  change as out of scope, and the ruling extends it by that one change only. The operator's approval at the spec
  gate is the record of the ruling; the triage record is not amended.
- The operator squash-merges pull requests; the folded branches stay on the remote, but the scorecard does not read
  them (FR-030, FR-032).
