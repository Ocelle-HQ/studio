---
phase: 1
round: 2
reviewer: reviewer-renata
verdict: approved
base: cc3a83c6cbe03f70722cc025d6c97f807383c6ad
head: 59e4317b5e2ae9e70c318ab1b88717fb086c4768
tdd_check: exempt
lenses: [contract]
architecture_receipt: architecture-2.json
architecture_digest: sha256:d6ed373b689946e4d9b73ee812b8f01ff10592bd3314aa7cf62f62ccab89536b
---

# Phase 1 review, round 2

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| ARCH-009 | note | docs-hygiene | architecture | specs/030-tool-vocabulary/tasks.md:35, T012-T016; contracts/studio/settings/README.md:3-6 | (Andy) Residual of ARCH-008: the README now states the four pointer readings, but tasks.md still names data-model.md as the canonical source for constrained fields and the phase 2 and 3 tasks cite data-model.md, while the README says it wins where they differ. | (Andy) Phase 2 and 3 implementers treat contracts/studio/settings/README.md as the source where it and data-model.md differ; if tasks.md is touched again, align line 35 with the README authority statement. |

No blocking finding. Receipt `architecture-2.json` has 0 blocking findings and none overruled
(`architecture-check.sh phase-status 1`: exit 0, ready).

## Contract fidelity

- **Scope of the round 2 delta.** `git diff --stat 286fa17e..59e4317b` lists `contracts/studio/settings/README.md`,
  six new fixtures under `contracts/studio/settings/fixtures/` and the phase records under `reviews/phase-1/`. No
  code, crate, package, host or task file changes. All seven Phase 1 tasks (T001 to T007) remain ticked.
- **R1-01 (project-identity echo).** `result-echo-project-mismatch` (issued `project-example-1`, answered
  `project-example-2`), `result-echo-project-dropped` (issued `project-example-1`, answer without `projectId`) and
  `result-echo-project-added` (none issued, answer carries `project-example-1`) all use `result:readToolInventory`
  with a matching `requestId`, a valid empty inventory (`scan: never`, `tools: []`) and the default `desktop`
  capabilities, so `malformed-answer` can only come from the `projectId` echo rule. The README `SettingsResult`
  `projectId` row (line 231) now states the three cases. A validator that compares `requestId` alone now fails all
  three.
- **ARCH-007 (missing required key outside a patch).** `snapshot-project-missing-id` (`project` with only a valid
  `provider`, README line 169: `invalid-value` at `/project`), `envelope-missing-request-id` (only a valid
  `projectId`: `invalid-value` at `""`) and `inventory-missing-tools` (valid `schemaVersion` and `scan`, no `tools`:
  `invalid-value` at `""`). Each has no unknown key and no other defect, so under § Decode order and errors step 4
  the first error is the missing key, at the object pointer. The U2 paragraph (README 145-148) cites both snapshot
  fixtures.
- **ARCH-008 README part.** README 318-327 states the four pointer readings; they agree with the fixtures that pin
  them (`observation-unavailable-no-reason`, `patch-empty`, `patch-project-id-missing` at `""`;
  `patch-set-and-reset` at `/reset/1`; `malformed-patch`, `intent-patch-with-project-id` at `/<key>`;
  `snapshot-device-unknown-tool` at `/device/tools/<id>`) and follow from steps 1 to 6 without contradicting them.
- **Minimum list.** All six names are added to their groups (Inventory, Snapshot, Envelope and requests, Result).
  An independent scratch checker (outside the tree, `python3 -I`, not committed) on `59e4317b` found 125 fixtures,
  125 listed names, none missing, none extra; all strict ASCII JSON with no duplicate keys or non-finite numbers,
  `name` equal to stem, kebab-case stems, only fixture-envelope keys, `canonical` for `ok: true`, `code` plus `path`
  for `ok: false`, `result:*` fixtures with only `outcome` in `expect` and only `issued`/`request`/`capabilities`/
  `result` in `input`, and no home, user or temporary path. Mutation control on a scratch copy (one listed fixture
  deleted, one `name` changed) was reported by the checker (2 of 2).
- Derived values of valid inventory and observation fixtures are unchanged by this delta (no such fixture changed);
  round 1 recomputed them all.

## Test quality

The phase adds no test. `tdd-check.json` recorded head `d2a5dd05`, not the review head, so I re-ran
`.specify/extensions/story/scripts/tdd-check.sh 1` on `59e4317b`: `exempt`, kind `no-behaviour`, no problems. The
refreshed file is committed with this round. The exemption remains justified: the delta is Markdown and JSON data
only, nothing in the repository reads `contracts/studio/settings/` yet, and the decoders, validators and parity
harnesses arrive red-first in phases 2 and 3, which enumerate the directory and require the minimum list. No test
could fail for this phase. The round 1 fixes are non-behavioural (fixture data), so no `fix-1` red commit is
expected.

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` | `59e4317b` | exempt (kind no-behaviour), no problems |
| `npm run hygiene` | `59e4317b` | pass: sync-check in sync, `hygiene: 0 finding(s)`, exit 0 |
| `pnpm contract:check` | `59e4317b` | pass: `contract gate: ok`, exit 0 (counts equal the base; the gate does not scan `contracts/studio/`, plan D1). pnpm warns that the engine pin wants node 22.22.2 (running v22.24.0). |
| `tooling/speckit/bin/architecture-check.sh phase-status 1` | `59e4317b` | exit 0: receipt `architecture-2.json`, ready, 0 blocking, 0 operator_required, none overruled |
| Independent fixture-format and minimum-list checker, with mutation control (scratch, not committed) | `59e4317b` | 0 problems; mutations detected 2 of 2 |
| `cargo fmt --check`, `cargo clippy -- -D warnings`, `cargo test` | — | not run: no Rust source or crate input changed in this phase |
| vitest / `node --test` suites | — | not run: no TypeScript, script or test file changed in this phase, and nothing reads the new fixtures yet |

## Earlier findings

- **R1-01** (blocking): resolved. Three `result:*` fixtures pin the added, dropped and different `projectId` echo,
  each `malformed-answer` with no other defect; README line 231 states the rule; all three are in the minimum list.
- **ARCH-007** (blocking): resolved. `snapshot-project-missing-id`, `envelope-missing-request-id` and
  `inventory-missing-tools` pin `invalid-value` at the object pointer for a missing required key outside a patch;
  all three are in the minimum list. Andy's receipt 2 also records it closed.
- **ARCH-008** (note): README part resolved (README 318-327); the tasks.md residual is carried as Andy's note
  ARCH-009.
