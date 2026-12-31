# Phase 1 review round 1: fixes

Tested candidate: `8def18adeb8732fe6aeb935d7caa2c4d59808e51`.

No red commit. Each finding is a fixture or documentation gap. Phase 1 holds no code: it is exempt, kind
`no-behaviour` (`tdd-exempt.md`), and nothing in the repository reads `contracts/studio/settings/` yet. No test can
fail for these gaps before the phase 2 and 3 harnesses exist. Those harnesses enumerate the directory and require
every name in the README minimum list, so they will run the new fixtures.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | fixed | none (non-behavioural: fixture data only) | `contracts/studio/settings/fixtures/result-echo-project-{mismatch,dropped,added}.json` (readToolInventory, an empty inventory, so only the `projectId` echo is wrong: an issued `project-example-1` answered with `project-example-2`; an issued `project-example-1` answered with no `projectId`; nothing issued, answered with `project-example-1`; all `malformed-answer`). README § SettingsResult `projectId` row now states the three cases. They are added to the Result group of the minimum list. |
| ARCH-007 | fixed | none (non-behavioural: fixture data only) | `contracts/studio/settings/fixtures/snapshot-project-missing-id.json` (`invalid-value` at `/project`), `envelope-missing-request-id.json` (`invalid-value` at `""`), `inventory-missing-tools.json` (`invalid-value` at `""`). Added to the Snapshot, Envelope and Inventory groups of the minimum list. The U2 paragraph cites both snapshot fixtures. |
| ARCH-008 (note) | fixed (README part) | none (docs) | README § Decode order and errors now states the four readings: object-level rules at the object pointer (`""` at the top level), set and reset at `/reset/<i>`, the unknown or forbidden top-level patch key at `/<key>`, and the unknown device tool at `/device/tools/<id>`. The README already says that it wins over `data-model.md`. I did not edit the phase 2 and 3 task text in `tasks.md`, because that is outside the change the finding requires. |

Checks on `8def18ad`: `npm run hygiene` (0 findings), `pnpm contract:check` (ok),
`.specify/extensions/story/scripts/tdd-check.sh 1` (exempt, no problems; its file was not committed). A scratch
check found 125 fixtures: all strict ASCII JSON, every `name` equal to its stem, and every stem in the README minimum
list.
