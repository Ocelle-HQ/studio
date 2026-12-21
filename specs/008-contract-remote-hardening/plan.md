# Implementation Plan: Contract remote hardening

**Branch**: `claude/w1-design-c-contract` | **Date**: 2026-12-21 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/008-contract-remote-hardening/spec.md` (spec gate approved, `approvals.md`).
Triage: `triage/008-contract-remote-hardening.md` (class `governance-security`; areas contract, security, ci-perf,
docs-hygiene). Issues #26, #51.

## Summary

Fix the temporary-directory leak in `fetchRef` (#26). Give the release-tag pattern one network-free home and make gate
C8 reject a tag pin whose tag is not a `service-v` release, offline (#51 C). Record the Spec Kitty core commit in
`PIN.json` as `coreSha` on every pin; `contract:update` reads and compares the producer lane weights at that commit and
refuses on a mismatch, C8 requires its shape, and `contract:verify-remote` reads the lane weights there instead of at
core HEAD (#51 B). Make the scheduled drift alert exit 5 when any stable release is newer than an rc pin, with its own
workflow annotation (#51 A). Each step test-first against local stub repositories. Decisions: [research.md](research.md).

## Technical Context

**Language/Version**: Node 22.22.2 ESM scripts (`scripts/contract/*.mjs`), Bash in one workflow step

**Primary Dependencies**: git CLI (through `execFileSync`); `yaml` only in check.mjs (already). No new dependency.

**Storage**: `contracts/spec-kitty/PIN.json` (one new field `coreSha`)

**Testing**: `node --test scripts/contract/*.test.mjs` (`pnpm test:contract`) and `pnpm contract:check`; both run in the
active CI gate `contract` (`.github/workflows/ci.yml` job `contract`: `pnpm contract:check && pnpm test:contract`) and
its proof leg (`gates/plants/contract/plant.json`). Network paths are tested with local repositories through
`CONTRACT_REMOTE_URL` / `CONTRACT_CORE_URL` and a private `TMPDIR` (helpers in `drift.test.mjs:22-110`,
`cli.test.mjs:26-142`).

**Target Platform**: CI (ubuntu, GitHub Actions) and maintainer machines.

**Project Type**: repository tooling (CLI scripts), one gate, one scheduled workflow.

**Performance Goals**: no change to the contract gate's run time; drift and verify-remote add at most one
`git ls-remote` each.

**Constraints**: check.mjs and everything it imports stay network-free (FR-010); no test reaches the real network;
existing exit codes 0–4 keep their meaning; messages carry no absolute paths (hygiene `sandbox-path`).

**Scale/Scope**: 6 scripts, 1 workflow, PIN.json, 1 plant file, docs/ci.md and README sections; ~6 test files.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Note |
|---|---|---|
| I. Screens perform no I/O | Pass | No screen change. |
| II. Explicit boundaries | Pass | The pin record gains one documented field. |
| III. Rust and frontend contracts compatible | Pass | PIN.json has no Rust or frontend reader (triage 008); the vendored contract bytes and generated types do not change. |
| IV. Accessibility, visual | Pass | N/A. |
| V. Ocelle | Pass | N/A. |
| VI. Naming | Pass | New names `coreSha`, `--core-sha`, `--core-from-repo` carry no legacy prefix. |
| VII. Public-repository hygiene | Pass | Hygiene gate on every commit; messages withhold paths. |
| VIII. Test-first | Pass | Every phase starts with a red commit; docs-only edits ride along in the phase that changes the behaviour. |
| IX. Independent review | Pass | Class governance-security: phase reviews with the security, contract, ci-perf, docs-hygiene lenses, and a landing review. |
| X. Signed-off commits | Pass | |

Post-design re-check: unchanged.

## Project Structure

### Documentation (this feature)

```text
specs/008-contract-remote-hardening/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── contracts/
│   ├── pin-record.md          # PIN.json fields after this mission, C8 rules
│   └── drift-exit-codes.md    # 0–5, precedence, workflow mapping
└── tasks.md
```

### Source Code (repository root)

```text
scripts/contract/
├── common.mjs            # + RELEASE_TAG pattern, releaseOrder, isReleaseCandidate, isReleaseTag (moved from remote.mjs); buildPin(coreSha)
├── remote.mjs            # fetchRef cleanup (try/catch, injectable rm); re-uses common's release functions; + remoteHead()
├── lane-weights.mjs      # NEW, network-free: PROGRESS_PY path, extractLaneWeights, compareLaneWeights (moved from verify-remote.mjs)
├── check.mjs             # C8: tag pattern, coreSha shape (provenanceProblems)
├── update.mjs            # --core-sha, --core-from-repo; compare weights before any write; coreSha into PIN.json
├── verify-remote.mjs     # weights at pin.coreSha; core HEAD difference as information
├── drift.mjs             # exit 5; header table
├── *.test.mjs            # red tests per phase (remote, check, update, verify-remote, drift, workflow table)
contracts/spec-kitty/PIN.json          # + "coreSha"
gates/plants/contract/plant.json       # + 2 C8 plants
.github/workflows/contract-drift.yml   # case 5)
docs/ci.md ("Contract drift", L251-295), README.md (L432-447, L577-591, L641-642)
```

**Structure Decision**: all code stays under `scripts/contract/`; one new network-free module for lane weights so that
`update.mjs` and `verify-remote.mjs` share the extraction without `update.mjs` importing a CLI entry point.

## Phases

| Phase | Requirements | Red test first | Touches |
|---|---|---|---|
| 1. fetchRef leaves nothing behind (#26) | FR-001, FR-002 | `remote.test.mjs` (new): failing `init` (bad TMPDIR subdir perms not used; a git binary stub is not needed: use an unreachable URL, a missing ref, a fetch that succeeds then a commit-less ref for `rev-parse`, and an injected failure for `show`), each asserts the original error and zero `contract-remote-*` entries in a private TMPDIR; removal failure via the injected `rm` keeps the original error | remote.mjs |
| 2. C8 checks the tag name offline (#51 C) | FR-009 (tag part), FR-010, FR-011 (tag plant), FR-013 (part) | `check.test.mjs`: table of valid and invalid tags; import-graph test that check.mjs never reaches remote.mjs | common.mjs, remote.mjs, check.mjs, plant.json, README L588-591 |
| 3. Core commit recorded and compared at update (#51 B) | FR-003, FR-004, FR-009 (coreSha part), FR-011 (coreSha plant), FR-013 (part) | `update.test.mjs`: records core HEAD by default; `--core-sha`; mismatch refuses with exit 2 and an unchanged tree; `--from-repo` with and without `--core-from-repo`/`--core-sha`, no network (CONTRACT_CORE_URL unreachable); invalid sha and stray `--core-*` options refused. `check.test.mjs`: missing/malformed coreSha on main, tag and branch pins | lane-weights.mjs, update.mjs, common.mjs (buildPin), check.mjs, PIN.json, plant.json, README L583-585 |
| 4. verify-remote reads weights at the recorded commit (#51 B) | FR-005, FR-006, FR-013 (part) | `cli.test.mjs` (verify-remote cases): stub core with commit X (matching weights) and a later HEAD with different weights → exit 0 and an information line; missing coreSha → exit 1 naming the field and the re-pin command | verify-remote.mjs, remote.mjs (remoteHead), README L641-642 |
| 5. Stable release over an rc pin: exit 5 (#51 A) | FR-007, FR-008, FR-013 (part) | `drift.test.mjs`: rc pin + identical bytes + newer stable (newest tag stable, and newest tag a newer rc) → 5; only newer rcs → 0; stable pin → unchanged; 1–4 win over 5. `contract-drift-workflow.test.mjs` (new): the workflow's `case` maps 1, 2, 4, 5 with distinct messages and the exit-code tables of drift.mjs header, docs/ci.md and README list exactly 0–5 | drift.mjs, contract-drift.yml, docs/ci.md, README L432-447 |

Phase 3 must land PIN.json's `coreSha` in the same phase as C8's new requirement, or main goes red. Producing it needs
network access to both upstream repositories (`pnpm contract:update --tag service-v0.1.0-rc.5 --sha
c4ae9879fb032518153be8c32b33fa591d7a1772`); if the implementing session cannot reach them, it stops and reports
(the bytes, hashes and generated files must come out unchanged: only `coreSha` and `retrievedAt` may differ).

## Risks

- **Network for Phase 3's re-pin**: see above; the result is reviewable as a two-field PIN.json diff.
- **Red until re-pinned**: once Phase 5 lands, the scheduled run goes red as soon as `service-v0.1.0` (or any newer
  stable) exists: that is the operator's chosen behaviour (C1 (a)).
- **Exit-code drift between docs**: guarded by the Phase 5 table test.
- **PR 55 / triage 011 also edit hygiene**: no overlap with these paths.

## Complexity Tracking

No constitution violations.
