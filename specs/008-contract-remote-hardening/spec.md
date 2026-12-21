# Feature Specification: Contract remote hardening

**Feature Branch**: `claude/w1-design-c-contract`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "Harden the contract tooling under scripts/contract per triage 008: fetchRef cleans up its temporary directory when git fetch or rev-parse fails (#26); the scheduled drift alert makes a stable release over an rc pin visible (#51 A); verify-remote reads the producer lane weights at a recorded core commit, not core HEAD (#51 B); gate C8 checks a tag pin's name offline against the service-v release pattern (#51 C). Each item test-first."

Triage record: `triage/008-contract-remote-hardening.md` (approved). Issues: #26, #51.

## User Scenarios & Testing *(mandatory)*

The users are the maintainer who keeps the vendored Mission Status contract (`contracts/spec-kitty/`) in step with
upstream, and the CI that runs gate C8 (`scripts/contract/check.mjs`) and the scheduled drift alert
(`.github/workflows/contract-drift.yml`).

### User Story 1 - A failed fetch leaves nothing behind (Priority: P1)

A maintainer runs `pnpm contract:update`, `pnpm contract:verify-remote` or `pnpm contract:drift` while upstream is
unreachable or the ref does not exist. The command fails as it does today, with the same exit code and message, and
leaves no `contract-remote-*` directory in the system temporary directory (#26).

**Why this priority**: It is a confirmed defect in the function every other story calls. Fixing it first gives the
later stories a leak-free base and a network-free way to test failures.

**Independent Test**: Run `fetchRef` against an unreachable local URL and against a missing ref with a private
temporary directory; count the `contract-remote-*` entries before and after.

**Acceptance Scenarios**:

1. **Given** an unreachable remote URL, **When** `fetchRef` is called, **Then** it throws the git error unchanged and
   no `contract-remote-*` directory it created remains.
2. **Given** a reachable remote and a ref that does not exist, **When** `fetchRef` is called, **Then** it throws and no
   directory remains.
3. **Given** a reachable remote and a fetch that succeeds, **When** resolving the fetched commit fails, **Then** it
   throws and no directory remains.
4. **Given** a successful fetch, **When** the caller calls `cleanup()`, **Then** the directory is removed (unchanged
   behaviour).
5. **Given** `drift` fails on the fetch, **When** it exits, **Then** the exit code is still 2 and no directory remains.

---

### User Story 2 - Reproducible lane-weight verification (Priority: P2)

A maintainer runs `pnpm contract:verify-remote` on a pinned contract. The producer's lane weights are read from Spec
Kitty core at a core commit recorded with the pin, not at core's current HEAD, so the result does not change when
unrelated core commits land (#51 B).

**Why this priority**: Without it, verify-remote can go red or green with no change on our side, so its result is not
evidence.

**Independent Test**: With local stub repositories for the contract and for core (`CONTRACT_REMOTE_URL`,
`CONTRACT_CORE_URL`), record core commit X, then add a commit on core that changes the lane weights; verify-remote
still compares against X.

**Acceptance Scenarios**:

1. **Given** a pin recording core commit X, **When** core HEAD has moved past X with different lane weights,
   **Then** verify-remote compares the vendored lane weights with those at X and passes if they match X.
2. **Given** `pnpm contract:update` re-pins the contract, **When** it writes the pin, **Then** it also records the core
   commit the lane weights were checked against, as a full 40-hex sha.
3. **Given** a pin without a recorded core commit, **When** verify-remote runs, **Then** it fails with a message naming
   the missing field and the re-pin command; it never falls back to core HEAD silently.
4. **Given** core HEAD differs from the recorded core commit, **When** verify-remote runs, **Then** it reports that
   difference as information only, without failing.

---

### User Story 3 - A stable release over an rc pin is seen (Priority: P2)

The contract is pinned to a release candidate (today `service-v0.1.0-rc.5`). When upstream publishes a stable
`service-v*` release, the scheduled drift run makes that visible to the maintainer even when the contract bytes are
unchanged (#51 A).

**Why this priority**: The re-pin cue exists today, but only in the step summary of a green run that sends no
notification, so it goes unseen.

**Independent Test**: Stub upstream with an rc pin and a newer stable tag with identical contract bytes; run drift
and the workflow's exit-code mapping.

**Acceptance Scenarios**:

1. **Given** an rc tag pin and a newer stable release with identical bytes, **When** the scheduled drift runs,
   **Then** the result is [NEEDS CLARIFICATION: (a) a distinct non-zero exit, so the run goes red and GitHub notifies,
   with its own `::error` annotation and entry in the exit-code table; or (b) exit 0 with a `::warning` annotation on
   the run page and the summary line. (a) cannot be missed but stays red until someone re-pins; (b) is quieter but
   GitHub does not notify on warnings.]
2. **Given** an rc pin and only newer release candidates, **When** drift runs, **Then** no stable-release cue appears
   (unchanged).
3. **Given** a stable pin, **When** a newer stable release exists, **Then** behaviour is unchanged from today.
4. **Given** drift (exit 1), unreachable (2), error (3) or removed (4), **When** a stable release also exists,
   **Then** the existing exit code wins and the summary still carries the stable-release line.

---

### User Story 4 - Gate C8 rejects a malformed tag pin offline (Priority: P3)

A pull request changes `contracts/spec-kitty/PIN.json` to a tag pin whose `tag` is not a `service-v` release name
(for example `v1.0`, `service-v1`, or `service-v1.0.0-beta`). Gate C8 rejects it without network access (#51 C).

**Why this priority**: A tag that is not a release name would make drift compare against the wrong lineage, but
today C8 accepts any non-empty tag. It is a tightening of an existing gate with no current violation.

**Independent Test**: Run C8's provenance check on pins with valid and invalid tag names; no network module is
loaded.

**Acceptance Scenarios**:

1. **Given** a tag pin with `service-v0.1.0-rc.5` or `service-v1.2.3`, **When** C8 runs, **Then** it passes.
2. **Given** a tag pin with a tag that does not match the release pattern, **When** C8 runs, **Then** it fails with
   the pin-provenance token and a message naming the expected pattern.
3. **Given** the release pattern, **When** check.mjs and remote.mjs use it, **Then** both read it from one source,
   and check.mjs still imports no network code.
4. **Given** the contract gate's plant, **When** the gate proof runs, **Then** a planted malformed tag pin is caught.

---

### Edge Cases

- The temporary directory cannot be removed (permissions): the original git error is still the one thrown; the
  cleanup failure does not replace it.
- A test counting leftover directories runs in parallel with other contract tests: it uses its own temporary
  directory, so other tests cannot make it flaky.
- The recorded core commit is no longer reachable upstream (force-push): verify-remote fails with the fetch error
  (exit as today), not a silent fallback.
- A `main` or `branch` pin: the stable-release cue does not apply; the recorded core commit applies to every
  provenance.
- `--from-repo` re-pins (local, `provenance: branch`): they record the core commit given explicitly or fail; they never
  reach the network.
- Messages and annotations never contain absolute local paths (sandbox-path hygiene rule).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `fetchRef` MUST remove its temporary directory when any step after creating it throws, and MUST rethrow
  the original error.
- **FR-002**: The fix MUST keep the directory prefix `contract-remote-`, the returned shape (`commit`, file readers,
  `cleanup`) and the exit-code mapping of `exitCodeFor`.
- **FR-003**: The pin record (`contracts/spec-kitty/PIN.json`) MUST carry the Spec Kitty core commit used for the
  lane-weight comparison, as a full 40-hex sha.
- **FR-004**: `pnpm contract:update` MUST record that core commit on every re-pin: by default the core HEAD it read at
  update time, or the commit given with an explicit option.
- **FR-005**: `pnpm contract:verify-remote` MUST read the lane weights at the recorded core commit and MUST fail when
  the field is missing or malformed.
- **FR-006**: verify-remote MUST report a core HEAD that differs from the recorded commit as information, without
  changing its exit code.
- **FR-007**: The scheduled drift alert MUST make a stable `service-v*` release newer than an rc pin visible on the
  run page, by the behaviour chosen in User Story 3.
- **FR-008**: The exit-code table MUST stay consistent across the `drift.mjs` header, the workflow mapping and
  `docs/ci.md`.
- **FR-009**: Gate C8 MUST reject a tag pin whose `tag` does not match the release pattern
  `service-v<major>.<minor>.<patch>[-rc.<n>]`, and MUST check the recorded core sha's shape, both offline.
- **FR-010**: The release pattern MUST have one source of truth used by both C8 and the network tooling; check.mjs
  MUST NOT import network code.
- **FR-011**: The contract gate's plant MUST include a malformed tag pin that the gate catches.
- **FR-012**: Each requirement MUST be introduced test-first: a failing test committed before the change that makes
  it pass; tests use local stub repositories, never the real network.
- **FR-013**: `docs/ci.md` ("Contract drift") and the README re-pin procedure MUST describe the recorded core commit
  and the stable-release cue.

### Key Entities

- **Pin record** (`contracts/spec-kitty/PIN.json`): repo, sha, provenance (main, tag, branch), tag, file hashes;
  gains the core commit for lane weights.
- **Release tag**: a `service-v` tag of the contract repository, stable or release candidate, ordered by version.
- **Drift result**: exit code (0 in sync, 1 drift, 2 unreachable, 3 error, 4 removed or relocated, plus any code
  added by User Story 3), step summary and annotation.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: After a forced fetch failure in each of the three git steps, zero `contract-remote-*` directories
  remain.
- **SC-002**: verify-remote gives the same result on two runs before and after an unrelated core commit lands.
- **SC-003**: A stable release over an rc pin produces a visible run-page signal in 100% of scheduled runs until the
  re-pin.
- **SC-004**: C8 rejects every malformed tag in the test table and accepts the current pin; main stays green.
- **SC-005**: The contract gate, its proof leg and the hygiene gate stay green; no new network access in any gate.

## Assumptions

- `contracts/spec-kitty/PIN.json` is the only pin record (no separate pins file exists); the core commit goes there
  as a new field. Only `scripts/contract/*` and the drift workflow read PIN.json, so no Rust or frontend code is
  affected (triage 008).
- The current pin `service-v0.1.0-rc.5` matches the release pattern, so the stricter C8 does not turn main red.
- Adding the core commit to the current PIN.json is done by re-running `pnpm contract:update` for the same contract
  sha, in this mission, with the core commit at the time of implementation.
- GitHub allows fetching a reachable commit sha, so a pinned core fetch works at depth 1.
- Out of scope: renaming the `kitty` tooling, changing the contract source or pin, and the mission-shell and community
  issues (#28, #30, #3).
