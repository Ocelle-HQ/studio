---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: cc3a83c6cbe03f70722cc025d6c97f807383c6ad
head: 286fa17e4d8075c7c9c892e7058bc51ecc1f98e6
tdd_check: exempt
lenses: [contract]
architecture_receipt: architecture-1.json
architecture_digest: sha256:8b1f3c60ef8df599cf0df11a2b270e7e31e615556275310db96390bcde342d33
---

# Phase 1 review, round 1

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | blocking | contract-fidelity | contract | contracts/studio/settings/README.md:230; contracts/studio/settings/fixtures/result-*.json | The result validator rule that `SettingsResult.projectId` must equal the issued binding (README line 230, plan D7, spec FR-025 "MUST echo both unchanged" and FR-029) has no fixture. In every one of the 23 `result:*` fixtures the answer's `projectId` equals `issued.projectId` (both present or both absent); `result-echo-mismatch` changes only `requestId` (`r1` issued, `r2` answered). A Rust or TypeScript validator that compares `requestId` alone, or that ignores an added or dropped `projectId`, passes every fixture, so the two runtimes can disagree on this rule with every parity test green. This is the same class of gap as the earlier blocking ARCH-002 and the current ARCH-007. | In phase 1 paths, add `result:*` fixtures, each with outcome `malformed-answer`, for the project-identity echo: at least one where the answer's `projectId` differs from the issued one, one where the issued envelope has a `projectId` and the answer omits it, and one where the issued envelope has none and the answer carries one. Add them to the README minimum list (Result group) so both harnesses require them. |
| ARCH-007 | blocking | contract-fidelity | architecture | contracts/studio/settings/README.md:309-310, 146; reviews/phase-1/evidence.md (Operator-stated rule U2, "Not added") | (Andy) The README decode rule that a missing required key outside a patch is invalid-value at the object pointer (Decode order and errors, step 4; restated for project.projectId at README line 146) is pinned by no fixture, so the Rust and TypeScript decoders can report a missing requestId, tools, availability or projectId at different pointers (for example /project versus /project/projectId) with every parity test green. The phase evidence declined snapshot-project-missing-id on the ground that the general rule covers it, but that general rule itself has no fixture. | (Andy) In phase 1 paths, add fixtures that omit a required key in non-patch documents, at least snapshot-project-missing-id (project without projectId: invalid-value at /project) and one top-level case such as envelope-missing-request-id (invalid-value at the empty pointer), and add them to the README minimum list so both harnesses require them. |
| ARCH-008 | note | docs-hygiene | architecture | contracts/studio/settings/README.md:3-8, 291-319; tasks.md T012-T016 | (Andy) The README declares itself the authority, but four readings are fixed only by fixtures and not stated in its prose (a field both set and reset reported at its reset entry; an unknown device tool reported at /device/tools/<id>; the unknown or forbidden top-level patch key at /<key>; object-level rules at the empty pointer), and the phase 2 and 3 tasks still cite data-model.md, which lacks those readings and the U2 rule. | (Andy) State the four readings in README Decode order and errors (phase 1 paths), and have phase 2 and 3 implementers treat contracts/studio/settings/README.md, not data-model.md, as the source where they differ. |

Independent confirmation of ARCH-007 on `286fa17e`: a scan of every `ok: false` fixture found object-pointer paths only
in `observation-unavailable-no-reason` (`""`, a conditional rule), `patch-empty` and `patch-project-id-missing` (patch
rules) and `intent-open-diagnostics-extra-key` (`/project` is an unknown key there, not an object). No non-patch
fixture omits a required key.

## Contract fidelity

- **Scope of the change.** `git diff --name-only cc3a83c6..286fa17e` lists `contracts/studio/settings/README.md`,
  119 files under `contracts/studio/settings/fixtures/`, `specs/030-tool-vocabulary/tasks.md` (the seven Phase 1
  boxes ticked, nothing else) and the phase records under `reviews/phase-1/`. No code, crate, package or host file
  changes. Nothing outside phase 1 was changed.
- **T001 (README).** The README stands on its own. It holds the tool table (lines 99-106), the capability names and
  named sets (52-80), the field ownership table with the header cells `Scope`, `Field path`, `Type`, `Default` in
  that order (161), and the entity tables for the envelope, host requests, result and intents (203-289). The
  suffixes are said once above the table (158-159). It says that it is the authority (3-6). Its relative links
  resolve to `specs/030-tool-vocabulary/contracts/settings-vocabulary.md` and `data-model.md`, which both exist. All
  paths are repository-relative. Rule U2 is stated at 145-149 and pinned by `snapshot-project-empty-id`
  (`invalid-value` at `/project/projectId`).
- **T002 to T006 (fixtures).** I checked them independently with a scratch checker outside the tree, run with
  `python3 -I` and not committed:
  - All 119 files are strict ASCII JSON with no duplicate keys and no non-finite numbers.
  - Envelope keys are only those of § Fixture format, at the top level, in `expect`, in `derived` and in a
    `result:*` `input`.
  - Each `name` equals its stem, every stem is kebab case, and `tags` is only `["dashboard"]`.
  - `canonical` is present when `ok` is true, and `code` plus `path` when it is false. Every canonical object has
    its keys sorted by code point.
  - The README minimum list holds 119 distinct names (120 entries, because `result-test-ok` is named twice in the
    Result cell). No name is missing and no fixture is extra.
  - The valid inventories hold all five availabilities.
  - Every `offer` key and `input.capabilities` names a valid capability fixture.
  - The `dashboard`-tagged fixtures have no `location` or `customLocation` and no probing or mutating action
    (FR-020).
  - There are no home, user or temporary paths.
- **Derived values.** I recomputed `totals`, `impact` and `offer` for every valid inventory and observation fixture
  from the README rules (lines 113-134), using the capability fixtures as the sets. All of them match. Every valid
  observation row is consistent with the tool table, the rule that `reason` is present iff the availability is
  unavailable or incompatible, the rule that `contract-mismatch` goes with `incompatible`, the rule that `untested`
  has no `lastCheckedAt`, and the time shape.
- **Spot checks by hand.** All of these match README § Decode order and errors:
  - `first-error-unknown-astral`: U+FF21 is reported before U+1F600, which is code-point order; UTF-16 order would
    give the other key.
  - `patch-unknown-keys-astral`: U+E000 is reported before U+1F600.
  - `first-error-duplicate-then-bad`: reported at `/tools/1/tool`, before the bad `purpose`.
  - `first-error-two-bad-fields`: `/requestId` comes before `/projectId`, in table order.
  - `first-error-unknown-and-bad-field`: the unknown key comes before the known field.
  - `first-error-two-bad-elements`: the lower index is reported.
  - `degraded`: this is US3 scenario 1.
  - The result fixtures for the value rules (`result-apply-with-value`, `result-snapshot-without-value`,
    `result-browse-relative-location`), the location rule under `dashboard` (inventory, snapshot `device`, test
    observation), the pass-through of `not-permitted` and `cancelled`, the shell code sent by a host, and the tool
    mismatch.
- **Gap.** One rule that the validator applies on both runtimes has no fixture: the project-identity echo (R1-01).
  ARCH-007 is a second, independent gap.

## Test quality

The phase adds no test. `tdd-check.json` gives the status `exempt`, kind `no-behaviour`. I re-ran
`.specify/extensions/story/scripts/tdd-check.sh 1` because the committed file recorded head `d4e9c9fc`, not the
review head. At `286fa17e` it returns `exempt` with no problems, and the refreshed file is committed with this round.
The exemption is justified. The change is only a Markdown document and JSON data, and no code in the repository
reads `contracts/studio/settings/` yet. The decoders, validators and parity harnesses arrive red-first in phases 2
and 3. So no test can fail for this phase. The fixtures themselves are the test inputs of those phases, so a fixture
gap (R1-01, ARCH-007) is a test-quality weakness that it is cheapest to close now.

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` | `286fa17e` | exempt (kind no-behaviour), no problems |
| `npm run hygiene` | `286fa17e` | pass: sync-check in sync, `hygiene: 0 finding(s)`, exit 0 |
| `pnpm contract:check` | `286fa17e` | pass: `contract gate: ok`, exit 0. Its counts equal the base, because the gate does not scan `contracts/studio/` (plan D1). |
| `tooling/speckit/bin/architecture-check.sh phase-status 1` | `286fa17e` | exit 2: receipt `architecture-1.json` valid, 1 blocking (ARCH-007), none overruled, operator_required 0 |
| Independent fixture-format, minimum-list and derived-value checker (scratch script, not committed) | `286fa17e` | 0 problems |
| `cargo fmt --check`, `cargo clippy -- -D warnings`, `cargo test` | — | not run: no Rust source or crate input changed in this phase |
| vitest / `node --test` suites | — | not run: no TypeScript, script or test file changed in this phase, and nothing reads the new fixtures yet |

## Earlier findings

None. This is round 1.
