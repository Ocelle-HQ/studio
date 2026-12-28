---
description: "Tasks for 003 security age exceptions"
---

# Tasks: Verified, time-boxed security exceptions to the 14-day release age

**Input**: Design documents from `specs/003-security-age-exceptions/` ([plan.md](plan.md), [spec.md](spec.md),
[research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)).

**Tests**: required. The constitution (Principle VIII) and the class (governance-security, `tdd: required`) make
every behaviour start with a failing test committed on its own (red), then the implementation (green). Every test
task below comes before the implementation task it covers. All tests are `node --test` files; no Rust code changes.

**Organization**: two phases, as [plan.md](plan.md) § Phases states; each phase is one implement-and-review unit.
Tasks carry the user story they serve.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: US1 land a young fix, US2 reject unjustified entries, US3 Cargo, US4 docs (spec.md)

## Conventions

- Library: `scripts/supply-chain/` (Node built-ins only; nothing there imports `yaml`), per
  [contracts/cli.md](contracts/cli.md) § Library.
- Fixtures: `scripts/supply-chain/fixtures/` (small lockfiles, OSV records, packuments, crates index files; synthetic
  or copied public data, no absolute paths).
- Every clock, fetch, timeout and output stream is injected in tests; no test waits in real time or opens a socket
  other than to localhost (research R-10, contracts/cli.md § Network).
- Defect codes and their messages are the ones in [data-model.md](data-model.md) § Defects; a finding names
  `ecosystem:package@version` and the code.

---

## Phase 1: Offline policy

**Goal**: the exceptions file exists and is empty; one offline library validates it; the hygiene gate fails on every
offline defect and on pnpm age settings outside the file; the locked fetch honours exactly the valid npm entries.

**Independent test**: `node --test scripts/supply-chain scripts/gate-proof/locked-fetch.test.mjs scripts/hygiene`
passes; `pnpm hygiene` passes on the empty file except the known operator-id findings that depend on triage 011
(plan.md § Constitution Check VII); the two new hygiene plants fail their gate with their own patterns.

### Tests first (red)

- [X] T001 [P] [US2] Write red tests for semver precedence and the range matcher in `scripts/supply-chain/semver.test.mjs`: SemVer 2.0 ordering with pre-releases and build metadata, `semver.valid`-equivalent exactness (no range, tag, `||` or `v` prefix) per data-model.md `Entry.version`, OSV event sorting (research R-02), and the npm/Cargo requirement forms of research R-12 including an unsupported requirement
- [X] T002 [P] [US2] Write red tests for the patched-version rule in `scripts/supply-chain/patched.test.mjs` (spec Context "Patched version", research R-02, R-03): multi-block and multi-event ranges, unsorted events, `introduced: "0"`, `fixed` and `last_affected`, listed `versions`, a `GIT` range and a `limit` event (`unsupported range`), and the `fixes` interval check per data-model.md `Advisory entry.fixes`
- [X] T003 [P] [US2] Write red tests for `validateEntries` in `scripts/supply-chain/exceptions.test.mjs`, one test per offline defect code of data-model.md § Defects marked V (`malformed` including a bad `evidence.osv_id` per data-model.md `Advisory entry.evidence.osv_id`, `advisory` with GHSA/CVE/RUSTSEC shapes per data-model.md `Entry.advisory`, `version`, `duplicate`, `not affected`, `advisory mismatch` with an alias, `withdrawn`, `unsupported range`, `not a fix`, `fixes mismatch`, `expiry` per data-model.md `Entry.expires`, `added date` with the R-11 boundary cases per data-model.md `Entry.added`, `expired` at the boundary instant, `no parent`, `not in closure` for npm and cargo lockfiles, `unused entry`), the field rules of data-model.md `Entry.package`, `Entry.reason`, `Entry.published` and `Linked entry.parent`, the effective expiry of research R-14 (child published after parent), an empty list (valid) and a missing file (`malformed`)
- [X] T004 [P] [US2] Write red tests for `checkWorkspaceAgreement` and `checkAgeOverrides` in `scripts/supply-chain/workspace.test.mjs`: the derived items of data-model.md § Derived (`name@a||b`, semver order, scoped names split on the first `@` after the scope), every `exclusion` case, `minimumReleaseAge` ≠ 20160, and the `age override` cases of research R-13 (workflow env, composite-action flag, `package.json` script flag, `.npmrc` key, and a comment that passes), and `editExclusions` per research R-08 and contracts/cli.md § check.mjs: insert the block when absent, replace its items, remove it when no npm entries remain, leave the rest of the file byte-identical, and refuse (exit 1) any other shape
- [X] T005 [P] [US1] Write red tests in `scripts/gate-proof/locked-fetch.test.mjs`: a young version with a valid unexpired npm entry is accepted and named in the success line; the same version with an expired or invalid entry, a different young version of the package, and a young transitive dependency of the excepted version without its own entry are refused with the age message; a valid linked entry admits exactly its version; the file is read from `<--root>/.github/security-age-exceptions.json`; peer-suffixed snapshot versions match on the bare version (research R-01, R-07)
- [X] T006 [P] [US2] Write red tests for the hygiene wiring in `scripts/hygiene/security-age-exception.test.mjs`: `scripts/check-hygiene.mjs` reports rule `security-age-exception` findings for a fixture repository with a defective entry, a disagreeing `minimumReleaseAgeExclude` and an age override, and none for the empty file
- [X] T007 [P] [US2] Write red tests for the plant generator `scripts/supply-chain/plant-entry.mjs` in `scripts/supply-chain/plant-entry.test.mjs` (deviation Q8, plan.md): with `--now` at the real date, 15 days and 400 days ahead, the generated `semver@7.8.5` entry passes `validateEntries` (no `expired`, in `pnpm-lock.yaml`, consistent evidence, patched), and `--advisory GHSA-bad` yields an `advisory` finding (research R-06 § Plants)
- [X] T008 Commit T001–T007 alone as the red commit and prove it with the phase's red check

### Implementation (green)

- [X] T009 [US2] Implement semver precedence, event sorting and the requirement matcher in `scripts/supply-chain/exceptions.mjs` (research R-02, R-09, R-12)
- [X] T010 [US2] Implement the patched-version rule and the `fixes` check in `scripts/supply-chain/exceptions.mjs` (spec Context, research R-02, R-03), for data-model.md `Advisory entry.fixes` and `Advisory entry.evidence.affected`
- [X] T011 [US2] Implement `validateEntries(file, lockfiles, now)` in `scripts/supply-chain/exceptions.mjs`: every V defect of data-model.md § Defects, the shape of [contracts/security-age-exceptions.schema.json](contracts/security-age-exceptions.schema.json) checked with built-ins, lockfile closure for `pnpm-lock.yaml` and `Cargo.lock`, effective expiry (research R-14), derived pnpm items. Fields: data-model.md `Entry.kind`, `Entry.ecosystem`, `Entry.package`, `Entry.version`, `Entry.advisory`, `Entry.reason`, `Entry.added`, `Entry.published`, `Entry.expires`; `Advisory entry.evidence.osv_id`, `Advisory entry.evidence.aliases`, `Advisory entry.evidence.modified`, `Advisory entry.evidence.withdrawn`, `Advisory entry.evidence.affected`; `Linked entry.parent`
- [X] T012 [US2] Implement `checkWorkspaceAgreement`, `checkAgeOverrides` and `editExclusions` in `scripts/supply-chain/workspace.mjs` (contracts/cli.md § Library, research R-08, R-13); no `yaml` import
- [X] T013 [US1] Create `.github/security-age-exceptions.json` as `{"version": 1, "entries": []}` (FR-001)
- [X] T014 [US2] Call the rule from `scripts/check-hygiene.mjs`: `validateEntries` with the clock read once, then `checkWorkspaceAgreement` on `pnpm-workspace.yaml` parsed with `yaml`, then `checkAgeOverrides` (contracts/cli.md § check-hygiene)
- [X] T015 [US1] Change `.github/scripts/locked-fetch.mjs`: read `<--root>/.github/security-age-exceptions.json`, build the excepted `name@version` set from entries that pass `validateEntries` at `--now` (lockfiles passed: `<--root>/pnpm-lock.yaml`, and `<--root>/Cargo.lock` when present; a file-level defect such as `malformed` grants nothing, and an entry-level defect removes only that entry), pass it to `checkPackument`, name used exceptions in the success line; integrity, other refusals and exit codes unchanged (contracts/cli.md § locked-fetch, research R-07); update its header comment (lines 11-12)
- [X] T016 [US2] Add `scripts/supply-chain/plant-entry.mjs` and `scripts/supply-chain/fixtures/semver-evidence.json` (the recorded OSV evidence of GHSA-c2qf-rxjj-qqgw for `semver`), per research R-06 § Plants; nothing is added under `gates/plants/supply-chain/` in this phase (deviation Q8, plan.md)
- [X] T017 [US2] Add the two hygiene plants to `gates/plants/hygiene/plant.json`: the entry generated by `node scripts/supply-chain/plant-entry.mjs --advisory GHSA-bad` (literal pattern `[security-age-exception] .github/security-age-exceptions.json: npm:semver@7.8.5: advisory`) and the `package.json` age-override edit (literal pattern `[security-age-exception] package.json: age override`); `expectFailPattern` is a literal substring, not a regex (research R-06, deviation Q8)
- [X] T018 Register the new tests: `scripts/supply-chain/index.js` (including `scripts/supply-chain/plant-entry.test.mjs`) and `scripts/hygiene/index.js`, and add `scripts/supply-chain` to `test:scripts` in `package.json`, which did not run it before this phase (deviation Q8)
- [x] T019 Run the phase checks: the T001–T007 tests pass, and the added test time stays under 3 s (research R-10). Evidence: on `d93a837`, `node --test` on `scripts/supply-chain`, locked-fetch and hygiene passes 260/260 and `pnpm test:scripts` passes 397/397; the reviewer measured the added test time at about 2.8 s. The two checks that depend on triage 011 are moved to § Landing condition (review R1-03, R1-04)

---

## Phase 2: Online gate and docs

**Goal**: the `supply-chain` gate re-checks every entry online (advisory, publish time, necessity), checks the age of
every locked crate, lists each entry as a warning, runs on every pull request and push within its time limits, and is
proven by its plants; the helpers add and prune entries; every document states the rule.

**Independent test**: `node --test scripts/supply-chain` passes (online cases against a controlled source);
`node scripts/supply-chain/check.mjs --online` on the empty file prints `0 entries (no advisory lookup)` and the
Cargo result; the `supply-chain` proof leg fails each plant with its pattern; CI on the pull request is green except
the triage 011 dependency, with the measured times recorded.

### Tests first (red)

- [X] T020 [P] [US2] Write red tests for the clients in `scripts/supply-chain/osv.test.mjs`: OSV, npm packument and crates index reads with injected `fetch`; 404, withdrawn, live id ≠ `evidence.osv_id`, malformed or non-OSV JSON, (the first three exit 1, data-model.md § Online check results), HTTP 5xx, network errors and the deadline (exit 2), `encodeURIComponent` on the id, at most 8 concurrent requests, a stalled fetch hitting the 90 s deadline with every pending request aborted (contracts/cli.md § Network)
- [X] T021 [P] [US2] Write red tests for `check.mjs --online` in `scripts/supply-chain/check-online.test.mjs`: zero entries (no OSV or npm call, `0 entries (no advisory lookup)`, summary says `0 entries`); per-entry listing to the summary file and one `::warning` line each before any check (research R-15); differences printed but passing when the live record still supports the entry (spec gate Q6); `publish time mismatch`; `fix available` and `not required` at the entry's `added` date with the R-11 and R-12 cases (same line, other major, pre-release, yanked crate, direct vs not direct, unsupported requirement); the live record no longer lists the package, no longer shows the version as patched, or has neither the entry's advisory as its id nor as an alias (each exit 1; spec US2 scenario 11, FR-009, SC-003); every check runs with no short-circuit; exit codes 0/1/2; and the offline form `check.mjs` without `--online` (runs `validateEntries` only, no network, no workspace checks)
- [X] T022 [P] [US3] Write red tests for the Cargo age check in `scripts/supply-chain/cargo-age.test.mjs`: every registry crate in a fixture `Cargo.lock` at least 14 days old passes; a young crate without an entry fails; with a valid cargo entry it passes; a missing `pubtime` or a version not in the index fails closed (`not in index`); sparse-index paths for 1-, 2-, 3- and 4+-letter names (research R-05)
- [X] T023 [P] [US1] Write red tests for `add`, `add-linked` and `prune` in `scripts/supply-chain/check-helpers.test.mjs`: `add` builds an advisory entry from a controlled OSV record and packument (alias resolution for a CVE or RUSTSEC id), sets `added` to the clock's UTC date, refuses `not a fix`, an already 14-day-old version and `fix available`, and writes the exclusion item with `editExclusions`; `add-linked` refuses `not in closure` and `not required`; `prune` removes only entries past their effective expiry and their items; `editExclusions` refuses an unexpected `pnpm-workspace.yaml` shape (research R-08, R-14)
- [X] T024 [P] [US2] Write red tests for the gate structure in `scripts/hygiene/supply-chain-gate.test.mjs`: the real `.github/workflows/ci.yml` has job `supply-chain` named `Gate: supply-chain` with `timeout-minutes: 3`, no install, step `node scripts/supply-chain/check.mjs --online`, a proof-leg matrix entry with `timeout: 8`, and `supply-chain` in `all.needs`; the proof record schema enum lists `supply-chain`; `gates/plants/supply-chain/plant.json` has the three plants of research R-06 with their patterns
- [X] T025 Commit T020–T024 alone as the red commit and prove it with the phase's red check

### Implementation (green)

- [X] T026 [US2] Implement `scripts/supply-chain/osv.mjs`: OSV, npm registry and crates index clients with injected fetch, per-request timeout, pool of 8 and the 90 s deadline (contracts/cli.md § Network)
- [X] T027 [US2] Implement `scripts/supply-chain/check.mjs` offline and `--online` modes: listing to `$GITHUB_STEP_SUMMARY` and `::warning` (research R-15), `validateEntries`, the per-entry online checks with necessity at `added` (research R-04, R-06, R-11, R-12), printed differences (Q6), exit codes per contracts/cli.md
- [X] T028 [US3] Implement the Cargo age check in `scripts/supply-chain/check.mjs` over every registry crate in `Cargo.lock`, honouring valid cargo entries (research R-05, FR-011)
- [X] T029 [US1] Implement `add`, `add-linked` and `prune` in `scripts/supply-chain/check.mjs` (research R-08, R-14), writing `pnpm-workspace.yaml` only through `editExclusions`
- [X] T030 [US2] Add the `supply-chain` job to `.github/workflows/ci.yml` (`name: 'Gate: supply-chain'`, `timeout-minutes: 3`, `permissions: contents: read`, checkout with `persist-credentials: false`, `./.github/actions/node` with no pnpm, step `node scripts/supply-chain/check.mjs --online`), its proof-leg matrix entry (`timeout: 8`, no pnpm, no fetch, no install), and `supply-chain` in `all.needs`; update the header comment (line 24)
- [X] T031 [US2] Add `gates/plants/supply-chain/plant.json`, the only file in that new directory, created together with the job of T030 (deviation Q8), with the three plants of research R-06 (`fix available` and `publish time mismatch` generated by `node scripts/supply-chain/plant-entry.mjs`, `not in index`; literal patterns) and add `supply-chain` to the gate enum of `kitty-specs/storybook-scaffold-01M3SYDA/contracts/gate-proof-record.schema.json`
- [X] T032 [P] [US3] Add the Cargo comment above the `[workspace.dependencies]` header in `Cargo.toml` (line 10; the pin comment on line 11 stays): a crate younger than 14 days needs an entry in `.github/security-age-exceptions.json` and is checked by the supply-chain gate (FR-011)
- [X] T033 [P] [US4] Update the comments in `pnpm-workspace.yaml` (replace "No exclusions": exclusions only as exact items mirroring the exceptions file), `.github/dependabot.yml` (a young security fix needs an entry; the PR stays red until a maintainer adds it), `.github/actions/node/action.yml` (line 48) (FR-012)
- [X] T034 [US4] Update `docs/ci.md`: § Supply chain (npm and Cargo bullets, the rule in one sentence, advisory and linked entries, how to add with the helper and by hand, necessity, expiry and `prune`, the Dependabot flow, the summary and `::warning` to check before merging, that only the operator merges a PR that adds or changes an entry and agents never do, the repository settings Dependabot alerts and security updates), § Locked fetch (lines 70-73), § Lean gate set table row, § Run budget per change (jobs per run) (FR-012, SC-006)
- [X] T035 [US4] Update `README.md`: the install note (line 24) and § Gates (active list and table row) (FR-012, SC-006)
- [X] T036 Run the phase checks: all tests pass; `node scripts/supply-chain/check.mjs --online` on the empty file; the `supply-chain` proof leg passes; `pnpm hygiene` shows only the known operator-id findings; no place still says "no exclusions" unqualified, none says Cargo relies on "review only", and every gate list and job count in `docs/ci.md` and `README.md` includes `supply-chain` (SC-006); with the empty file the locked fetch installs the same packages and versions as on `main` (SC-005). The hygiene proof leg check depends on triage 011 and is moved to § Landing condition (operator decision (a)). Evidence: on `507338e`, `node --test scripts/supply-chain scripts/gate-proof scripts/hygiene` passes 398/398 and `pnpm test:scripts` 495/495; `check.mjs --online` exits 0 ("0 entries (no advisory lookup)", 63 crates at least 14 days old); `gate-proof.mjs leg --gate supply-chain` is proven locally and `Gate: proof (supply-chain)` passed in run 50908245962 (PR #92 at `92ed207`); `pnpm hygiene` reports 6 `private-repo-ref` findings, all the recorded operator id in flow records under `specs/003-security-age-exceptions/` and `triage/`; no "no exclusions" outside `specs/`, the only "review only" hits are unrelated contract text; `docs/ci.md` and `README.md` list `supply-chain` and give 24 jobs (11 gates), which run 50908245962 had; `locked-fetch.mjs yaml ajv` on this head and on the `main` merge base installs the same 6 packages, byte for byte, and `pnpm-lock.yaml` is unchanged
- [X] T037 Record the measured times of the pull request's CI run (re-measure after the landing merge) (hygiene job, supply-chain job, both proof legs, `all` wall clock, first feedback) with the run id in `docs/ci.md` § Performance budgets (SC-005, FR-014). Recorded from run 50908245962 (PR #92 at `92ed207`): supply-chain job 12 s, its proof leg 12 s, first feedback 12 s. The hygiene job did not run to completion: it crashed with exit 2 on `parseYaml is not defined` (the `main` `configFindings` API conflict on the merge ref, § Landing condition), so its 21 s are not a hygiene time (review R2-06). Re-measured after the landing merge in run 51049836905 (PR #92 at `a754fc4`, all 24 jobs green; times from the checks API): hygiene job 30 s, hygiene proof leg 105 s (23 plants), `all` wall clock 342 s (5 min 42 s, run start 11:49:02Z to `Gate: all` done 11:54:44Z), 1686 s over the 24 jobs, about 28.1 job-minutes (`docs/ci.md` § Performance budgets; review round 4, L-03)

---

## Dependencies & execution order

- Phase 1 before Phase 2: the online gate, the helpers and the plants reuse `exceptions.mjs`, `workspace.mjs` and
  the generator from Phase 1.
- Within a phase: the red tests (T001–T007, T020–T024) come first and are committed alone (T008, T025); then the
  implementation tasks in order; the phase checks last.
- Stories: US1 and US2 are both P1 and share the library; US3 (Cargo) completes in Phase 2 with the age check; US4
  (docs) is the last part of Phase 2.

## Landing condition (not a phase task)

The hygiene gate stays red on the operator-id lines until triage 011 (the operator-id relaxation) is on `main`
(plan.md § Constitution Check VII). The run never merges `main`; `/ocelle-land` merges `main` into the branch (never
a rebase) after triage 011 lands, and the pull request is ready for the operator only when `Gate: hygiene` and
`Gate: all` pass on that merged head.

Phase 1 checks moved here from T019 (review findings R1-03 and R1-04; operator's phase-1 accept, `ac37134`). They
run at landing, after `main` is merged with triage 011:

- [X] `pnpm hygiene` shows only the known operator-id findings. Met at landing (review round 4, L-02): on `808abfc` (the merge with `main` at `a5862e2` plus the L-01 fix) `pnpm hygiene` reports 0 findings, the operator-id findings now covered by triage 011's exception; `Gate: hygiene` passed in run 51049836905 (PR #92 at `a754fc4`)
- [X] the hygiene proof leg (`node scripts/gate-proof.mjs leg --gate hygiene`) passes with the two new plants. Met at landing (review round 4, L-02): on `808abfc` `node scripts/gate-proof.mjs leg --gate hygiene` is proven with all 23 plants matched, including the two of this feature and `main`'s three operator-id plants; `Gate: proof (hygiene)` passed in run 51049836905 (PR #92 at `a754fc4`)

Phase 2 check moved here from T036 (operator decision (a), relayed by the orchestrator). It depends on triage 011 like
the two above and runs at landing, after `main` is merged with triage 011:

- [X] the `hygiene` proof leg passes (T036: "the `supply-chain` and `hygiene` proof legs pass"; the `supply-chain` leg
  stays in T036). Met at landing (review round 4, L-02): on `808abfc` `node scripts/gate-proof.mjs leg --gate hygiene` is proven with all 23 plants matched, including the two of this feature and `main`'s three operator-id plants; `Gate: proof (hygiene)` passed in run 51049836905 (PR #92 at `a754fc4`)

Main API conflict, a semantic conflict the merge does not flag (operator decision, relayed by the orchestrator):

- `main`'s #55 (`52d32c0`) changed `configFindings(root, files, yaml)` in `scripts/check-hygiene.mjs` so that it
  receives the whole `yaml` module.
- This branch calls `securityAgeExceptionFindings(root, files, parseYaml)` inside `configFindings`. After `main` is
  merged, `parseYaml` is undefined there: eslint reports `no-undef`, and `pnpm hygiene` fails closed with exit 2
  ("parseYaml is not defined"). PR #92's first CI run, 50908245962, showed both.
- `/ocelle-land` fixes it test-first after merging `main`: first a failing test showing that hygiene runs the
  security-age-exception rule on the merged code, then the call passes `yaml.parse` (or an equivalent).
- Why here: the operator chose to merge `main` at landing, not mid-run.
- [X] Fixed at landing (review round 4, L-01): red commit `d12e6e7` (`scripts/hygiene/security-age-exception.test.mjs`,
  red-fix-4.log and red-fix-4-checkout.log), fix `808abfc`. The rule takes `main`'s `yaml` module and parses
  `pnpm-workspace.yaml` as `checkLockfile` parses the lockfile: `parseDocument` with `<<` merge keys resolved, a
  document with errors reported as not YAML. `pnpm lint` passes, and `Gate: eslint` and `Gate: hygiene` passed in run
  51049836905 (PR #92 at `a754fc4`).

## Parallel opportunities

- Phase 1: T001–T007 are separate test files and can be written in parallel.
- Phase 2: T020–T024 in parallel; T032 and T033 in parallel with T026–T031.

## Implementation strategy

MVP: Phase 1 alone already makes a young security fix possible (pnpm exclusion verified, locked fetch honours it)
and rejects unjustified entries offline. Phase 2 adds the live verification, necessity, the Cargo age check, the
helpers and the docs; the feature lands only with both phases, as one pull request.
