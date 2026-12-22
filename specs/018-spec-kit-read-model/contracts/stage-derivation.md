# Contract: stage derivation table (normative, FR-003a)

This table is contract content. Mission 018's fixtures and examples follow it, and mission 019's reader must
implement it. Changing it is a contract change under constitution III (R2 versioning). The implementation copies it
into `contracts/spec-kit/read-model/stage-derivation.md` and a machine-readable
`contracts/spec-kit/read-model/stage-derivation.yaml`, which the derivation check (US1 scenario 6) applies to every
example and fixture.

## Inputs: evidence kinds

| Kind | Fields | Meaning |
|---|---|---|
| `document-present` | `document`: `spec`, `plan` or `tasks`; `path` | The file exists in the feature directory. |
| `section-present` | `document`: `spec`; `section`: `clarifications`; `path`; `line` | The spec has a level-2 heading whose text is `Clarifications` (stock `/speckit.clarify` output). |
| `task-count` | `total`, `checked`, `unknownLines` (each an integer from 0 to 1000000); `path` | Counts over the tasks document. `unknownLines` counts lines the model reports as unknown task lines. |
| `checklist-state` | `path`, `total`, `checked` | One checklist file. Informational. |
| `workflow-run` | `runId`, `state` | One recorded run that names this feature. Informational. |
| `unknown-content` | `path`, `line` (optional), `rawKind` | Content the model does not recognize (FR-004), listed so a consumer sees the uncertainty. |

`spec`, `plan` and `tasks` mean `spec.md`, `plan.md` and `tasks.md` in the feature directory.

## Rules: the first row that matches wins

| # | Stage | Condition, over the evidence list | Required evidence in the output |
|---|---|---|---|
| 1 | `unknown` | No `document-present` for `spec` | None, so the list may be empty. Every `unknown-content` item is still listed. |
| 2 | `done` | `document-present` for `tasks`, and `task-count` with `total` ≥ 1, `checked` = `total` and `unknownLines` = 0 | `document-present` for `tasks`, and the `task-count` |
| 3 | `implementing` | `document-present` for `tasks`, and `task-count` with `checked` ≥ 1 (this includes "all checked but `unknownLines` > 0") | `document-present` for `tasks`, and the `task-count` |
| 4 | `tasked` | `document-present` for `tasks`, and `task-count` with `total` ≥ 1 and `checked` = 0 | `document-present` for `tasks`, and the `task-count` |
| 5 | `unknown` | `document-present` for `tasks`, and `task-count` with `total` = 0 | The `task-count`; at least one `unknown-content` if `unknownLines` > 0 |
| 6 | `planned` | `document-present` for `plan` | `document-present` for `plan` |
| 7 | `clarified` | `section-present` for `clarifications` in `spec` | `section-present` |
| 8 | `specified` | Always matches at this point, because `spec` is present | `document-present` for `spec` |

## Invariants the check enforces

1. **Stage.** The stage equals the first matching row, computed from the feature's own evidence list.
2. **Required evidence.** Every item the row requires appears in the list.
3. **Known stages.** A known stage (not `unknown`) has at least one evidence item (FR-003).
4. **Unknown content.** Every unknown entry a fixture reports for the feature (an unknown task line, section or
   file) appears as an `unknown-content` item. Unknown content never moves the stage forward: row 2 requires
   `unknownLines` = 0.
5. **Informational kinds.** `checklist-state` and `workflow-run` items may appear with any stage and change none.

A failure names the file, the feature id, the expected stage and the stage found.
