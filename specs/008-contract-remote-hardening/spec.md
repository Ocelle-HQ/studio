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
2. **Given** `pnpm contract:update` re-pins the contract and the lane weights in core at the core commit it is about to
   record (core HEAD by default, or the commit given with the explicit option) equal `PRODUCER_LANE_WEIGHTS`, **When**
   it writes the pin, **Then** it records that core commit as a full 40-hex sha.
3. **Given** a pin of any provenance (`main`, `tag` or `branch`) without a recorded core commit, or with one that is
   not 40 lowercase hex characters, **When** verify-remote runs, **Then** it fails (exit 1) with a message naming the
   field and the re-pin command, before anything else, including the `branch` pin's "not verifiable upstream" exit;
   it never falls back to core HEAD silently.
4. **Given** core HEAD differs from the recorded core commit, **When** verify-remote runs, **Then** it reports that
   difference as information only, without failing.
5. **Given** the lane weights in core at the core commit `pnpm contract:update` would record differ from
   `PRODUCER_LANE_WEIGHTS`, **When** update runs, **Then** it refuses to pin: it exits 2 (its existing fail-closed
   exit) with a `contract:update: fail closed:` message naming that core commit and each lane whose weight differs,
   and it writes nothing: PIN.json, the vendored files, the types and the fixtures stay as they were.
6. **Given** a `--from-repo` re-pin with `--core-from-repo <dir> --core-sha <sha>`, **When** update runs, **Then** it
   reads the lane weights in that local core checkout at that sha, compares them with `PRODUCER_LANE_WEIGHTS` and, on a
   match, records that sha as the core commit; on a mismatch it refuses as in scenario 5. It makes no network access.
7. **Given** a `--from-repo` re-pin without `--core-from-repo` or without `--core-sha`, **When** update runs, **Then**
   it refuses to pin: it exits 2 with a `contract:update: fail closed:` message naming the missing option, and writes
   nothing. It makes no network access.
8. **Given** a network re-pin whose core commit (core HEAD, or the one given with the explicit option) is not an
   ancestor of Spec Kitty core `main`, **When** update runs, **Then** it refuses to pin: it exits 2 with a
   `contract:update: fail closed:` message naming that core commit, and writes nothing.
9. **Given** a `main` or `tag` pin whose recorded core commit is not an ancestor of Spec Kitty core `main` (for example
   a commit that exists in core only outside `main`), **When** verify-remote runs, **Then** it fails (exit 1) with a
   message naming the recorded core commit, even when the lane weights at that commit match.
10. **Given** a `main` or `tag` pin with a valid recorded core commit, **When** verify-remote runs and Spec Kitty core
    `main` cannot be fetched, **Then** it fails closed as today for a failed fetch: exit 2 with a
    `contract:verify-remote: fail closed:` message, and not the exit-1 "not an ancestor" message.
11. **Given** a network re-pin, **When** Spec Kitty core `main` cannot be fetched for the ancestry check, **Then**
    update fails with exit 2 and a `contract:update: fail closed:` message that does not say "not an ancestor", and it
    writes nothing.

---

### User Story 3 - A stable release over an rc pin is seen (Priority: P2)

The contract is pinned to a release candidate (today `service-v0.1.0-rc.5`). When upstream publishes a stable
`service-v*` release, the scheduled drift run makes that visible to the maintainer even when the contract bytes are
unchanged (#51 A). The cue fires when any stable `service-v*` release newer than the rc pin exists, whether or not it
is the newest release tag.

**Why this priority**: The re-pin cue exists today, but only in the step summary of a green run that sends no
notification, so it goes unseen.

**Independent Test**: Stub upstream with an rc pin and a newer stable tag with identical contract bytes; run drift
and the workflow's exit-code mapping.

**Acceptance Scenarios**:

1. **Given** an rc tag pin and a stable release newer than it, with identical bytes, **When** the scheduled drift runs,
   **Then** drift exits 5 (stable release over an rc pin), a new code distinct from 0 to 4; the summary carries the
   stable-release line naming the stable tag and the pinned rc tag; the workflow emits its own
   `::error title=Contract drift (exit 5)::` annotation saying that a stable release is newer than the release-candidate
   pin, that the contract bytes are unchanged, and that the run stays red until the contract is re-pinned to the stable
   release with `pnpm contract:update` (docs/ci.md, "Contract drift"); the job fails red, so GitHub notifies.
2. **Given** an rc pin and only newer release candidates, **When** drift runs, **Then** no stable-release cue appears
   (unchanged).
3. **Given** a stable pin, **When** a newer stable release exists, **Then** behaviour is unchanged from today.
4. **Given** a run in which the release tags were listed (the pin is an rc tag pin and a stable release newer than it
   exists) and that ends in drift (exit 1), a failed fetch after the tag list (2), an error after the tag list (3) or
   removed (4), **When** drift exits, **Then** the existing exit code wins over 5 and the summary still carries the
   stable-release line. Runs that end before the release tags were listed (for example `ls-remote` itself failed)
   have no stable release to report and are unchanged.
5. **Given** an rc pin that stays in place over several scheduled runs while the stable release exists, **When** each
   run ends in sync, **Then** each one exits 5, until the re-pin.
6. **Given** the pin `service-v0.1.0-rc.5`, a stable release `service-v0.1.0`, and a newest release tag
   `service-v0.2.0-rc.1` (a release candidate), with identical contract bytes, **When** the scheduled drift runs,
   **Then** it exits 5 as in scenario 1, with the stable-release line naming `service-v0.1.0` and the pinned rc tag.

---

### User Story 4 - Gate C8 rejects a malformed pin offline (Priority: P3)

A pull request changes `contracts/spec-kitty/PIN.json` to a tag pin whose `tag` is not a `service-v` release name
(for example `v1.0`, `service-v1`, or `service-v1.0.0-beta`), or to a pin of any provenance whose recorded Spec Kitty
core commit is missing or malformed. Gate C8 rejects it without network access (#51 C, #51 B).

**Why this priority**: A tag that is not a release name would make drift compare against the wrong lineage, but
today C8 accepts any non-empty tag; a pin without a valid core commit would make verify-remote fail later instead of
at the gate. It is a tightening of an existing gate; the current pin gains the core commit in this mission (see
Assumptions).

**Independent Test**: Run C8's provenance check on pins with valid and invalid tag names and with present, missing
and malformed core commits, for each provenance; no network module is loaded.

**Acceptance Scenarios**:

1. **Given** a tag pin with `service-v0.1.0-rc.5` or `service-v1.2.3`, **When** C8 runs, **Then** it passes.
2. **Given** a tag pin with a tag that does not match the release pattern, **When** C8 runs, **Then** it fails with
   the `pin provenance` token and a message naming the expected pattern.
3. **Given** the release pattern, **When** check.mjs and remote.mjs use it, **Then** both read it from one source,
   and check.mjs still imports no network code.
4. **Given** the contract gate's plant, **When** the gate proof runs, **Then** a planted malformed tag pin and a
   planted pin with a malformed core commit are both caught.
5. **Given** a pin of any provenance (`main`, `tag` or `branch`) with no recorded core commit, **When** C8 runs, with
   or without `--require-main`, **Then** it fails with the `pin provenance` token and a message naming the missing
   field and the re-pin command.
6. **Given** a pin of any provenance whose recorded core commit is not 40 lowercase hex characters, **When** C8 runs,
   with or without `--require-main`, **Then** it fails with the `pin provenance` token and a message naming the field
   and the expected shape.
7. **Given** the current pin after this mission's re-pin, **When** C8 runs, **Then** it passes.

---

### Edge Cases

- The temporary directory cannot be removed: the original git error is still the one thrown; the cleanup failure
  does not replace it. Permission bits do not stop removal for root in CI, so the test injects a failing removal
  (the plan adds that seam) instead of relying on permissions.
- A test counting leftover directories runs in parallel with other contract tests: it uses its own temporary
  directory, so other tests cannot make it flaky.
- The recorded core commit is no longer on core `main` (force-push): verify-remote fails because the commit is not an
  ancestor of core `main` (exit 1, User Story 2 scenario 9). That answer needs core `main` to have been fetched.
- Core `main` cannot be fetched at all (core unreachable, or no `main` branch): this is an infrastructure error, not a
  "not an ancestor" answer. verify-remote fails as today for a failed fetch: exit 2 with a
  `contract:verify-remote: fail closed:` message (User Story 2 scenario 10). update fails with its existing
  fail-closed exit 2 and a `contract:update: fail closed:` message, and writes nothing (scenario 11). Neither falls
  back silently, and neither reports the core commit as off `main`.
- A `main` or `branch` pin: the stable-release cue does not apply; the recorded core commit is still required on every
  provenance, and C8 checks it for every provenance.
- `--from-repo` re-pins (local, `provenance: branch`): a `--from-repo` re-pin also takes `--core-from-repo <dir>
  --core-sha <sha>`, records that core sha and compares the lane weights in that local core checkout at that sha.
  Without them it refuses (exit 2, its existing fail-closed exit) and writes nothing. It never reaches the network
  (User Story 2, scenarios 6 and 7), so it cannot check that the core sha is on core `main`; like the contract sha of
  a `branch` pin, that is checked only by a later network re-pin (`--require-main` already refuses a `branch` pin).
- Messages and annotations never contain absolute local paths (sandbox-path hygiene rule).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `fetchRef` MUST remove its temporary directory when any step after creating it throws, and MUST rethrow
  the original error.
- **FR-002**: The fix MUST keep the directory prefix `contract-remote-`, the returned shape (`commit`, file readers,
  `cleanup`) and the exit-code mapping of `exitCodeFor`.
- **FR-003**: Every pin record (`contracts/spec-kitty/PIN.json`), of every provenance (`main`, `tag`, `branch`), MUST
  carry the Spec Kitty core commit used for the lane-weight comparison, as a full 40-hex lowercase sha. The current
  PIN.json gains the field in this mission.
- **FR-004**: `pnpm contract:update` MUST record that core commit on every re-pin: by default the core HEAD it read at
  update time, or the commit given with an explicit option. Before writing anything it MUST, on the network path,
  check that the core commit is an ancestor of Spec Kitty core `main` (otherwise refuse: exit 2, a `fail closed`
  message naming the core commit, no file written; when core `main` cannot be fetched, fail with exit 2 and a
  `fail closed` message that does not report the commit as off `main`, no file written), and it MUST read the lane weights in core at that commit and
  compare them with `PRODUCER_LANE_WEIGHTS`; on a mismatch it MUST refuse to pin (exit 2, a `fail closed` message
  naming the core commit and each differing lane, no file written). A `--from-repo` re-pin
  MUST take `--core-from-repo <dir> --core-sha <sha>`, record that sha and compare the lane weights in that local core
  checkout at that sha; without them it MUST refuse (exit 2, no file written). A `--from-repo` re-pin MUST NOT reach
  the network.
- **FR-005**: `pnpm contract:verify-remote` MUST fail (exit 1) when the recorded core commit is missing or malformed,
  on a pin of every provenance, before any other check (including the `branch` pin's "not verifiable upstream" exit).
  For a `main` or `tag` pin it MUST fail (exit 1) when core `main` was fetched and the recorded core commit is not an
  ancestor of it; when core `main` cannot be fetched it MUST fail closed as today for a failed fetch (exit 2, a
  `fail closed` message). It MUST read the lane weights at the recorded core commit.
- **FR-006**: verify-remote MUST report a core HEAD that differs from the recorded commit as information, without
  changing its exit code.
- **FR-007**: When any stable `service-v*` release newer than an rc tag pin exists (whether or not it is the newest
  release tag) and no other outcome applies, the scheduled drift alert MUST exit 5, a code distinct from 0 to 4, and
  the workflow MUST map it to its own `::error title=Contract drift (exit 5)::` annotation and fail the job red, so
  GitHub notifies; the run stays red on every scheduled run until the re-pin. Exits 1 to 4 take precedence over 5
  (User Story 3, scenario 4). Today's cue, which fires only when the newest release tag is stable, changes to match
  (User Story 3, scenario 6).
- **FR-008**: The exit-code table (0 in sync, 1 drift, 2 unreachable, 3 error, 4 removed or relocated, 5 stable release
  over an rc pin) MUST stay consistent across the `drift.mjs` header, the workflow mapping and `docs/ci.md`.
- **FR-009**: Gate C8 MUST, offline, reject a tag pin whose `tag` does not match the release pattern
  `service-v<major>.<minor>.<patch>[-rc.<n>]`, and reject a pin of any provenance whose recorded core commit is
  missing or not 40 lowercase hex characters, with the `pin provenance` token (`TOKENS.pinProvenance` in check.mjs),
  with or without `--require-main`.
- **FR-010**: The release pattern MUST have one source of truth used by both C8 and the network tooling; check.mjs
  MUST NOT import network code.
- **FR-011**: The contract gate's plant MUST include a malformed tag pin and a pin with a malformed core commit, and
  the gate MUST catch both.
- **FR-012**: Each behaviour change (FR-001, FR-003 to FR-011) MUST be introduced test-first: a failing test committed
  before the change that makes it pass; tests use local stub repositories, never the real network. FR-002 (kept
  behaviour) is covered by the existing tests, and FR-013 (docs only) is exempt.
- **FR-013**: `docs/ci.md` ("Contract drift") and the README re-pin procedure MUST describe the recorded core commit
  and the stable-release cue (exit 5, red until re-pinned), and the update's lane-weight comparison and refusal.

### Key Entities

- **Pin record** (`contracts/spec-kitty/PIN.json`): repo, sha, provenance (main, tag, branch), tag, file hashes;
  gains the core commit for lane weights, required on every provenance.
- **Release tag**: a `service-v` tag of the contract repository, stable or release candidate, ordered by version.
- **Drift result**: exit code (0 in sync, 1 drift, 2 unreachable, 3 error, 4 removed or relocated, 5 stable release
  over an rc pin), step summary and annotation.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: After a forced failure in each of the four git steps after the directory is created (`init`, `fetch`,
  `rev-parse`, `show`), zero `contract-remote-*` directories remain.
- **SC-002**: verify-remote gives the same exit code and the same problem list before and after any core commit after
  the recorded one lands, including one that changes the lane weights (only the information line about core HEAD may
  differ).
- **SC-003**: Any stable `service-v*` release newer than an rc pin, newest release tag or not, makes 100% of
  scheduled runs that would otherwise be in sync exit 5 and fail red with the exit-5 `::error` annotation, until the
  re-pin.
- **SC-004**: C8 rejects every malformed tag and every missing or malformed core commit in the test table, for every
  provenance, and accepts the current pin; main stays green.
- **SC-005**: The contract gate, its proof leg and the hygiene gate stay green; no new network access in any gate.

## Assumptions

- `contracts/spec-kitty/PIN.json` is the only pin record (no separate pins file exists); the core commit goes there
  as a new field. Only `scripts/contract/*` and the drift workflow read PIN.json, so no Rust or frontend code is
  affected (triage 008).
- The current pin `service-v0.1.0-rc.5` matches the release pattern, so the stricter C8 does not turn main red.
- Adding the core commit to the current PIN.json is done by re-running `pnpm contract:update` for the same contract
  sha, in this mission, with the core commit at the time of implementation; that re-pin passes the update's
  lane-weight comparison only while core's lane weights at that commit equal `PRODUCER_LANE_WEIGHTS`.
- GitHub allows fetching a reachable commit sha, so a pinned core fetch works at depth 1.
- Spec Kitty core's main line is its `main` branch. Checking that a core commit is an ancestor of it costs one fetch
  of core `main` history without file contents, in `pnpm contract:update` (network path) and
  `pnpm contract:verify-remote`; neither is a CI gate.
- Out of scope: renaming the `kitty` tooling, changing the contract source or the pinned contract sha, and the
  mission-shell and community issues (#28, #30, #3).
