# Stage derivation table (normative, FR-003a)

This table is contract content of the Spec Kit read model 0.1. The examples and fixtures follow it, and the reader
of mission 019 must implement it. Changing it is a contract change under constitution III: it raises the minor
(research R2, CHANGELOG.md). Its machine form is [stage-derivation.yaml](stage-derivation.yaml), which
`scripts/spec-kit-contract/derivation.mjs` applies to every example and fixture (US1 scenario 6); the two files change
together. The design record is `specs/018-spec-kit-read-model/contracts/stage-derivation.md`.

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

Invariants 1 to 5 recompute the stage from the evidence list, so on their own they cannot see evidence that a fixture
left out. A fixture that drops its tasks evidence would derive `planned` and pass. The following invariants tie the
evidence list to the rest of the feature's own `FeatureDetail`, so the list is complete:

6. **Documents.** For each `document-present` item there is a `documents` entry with the same `path` and the same
   `kind` (`spec`, `plan` or `tasks`). For each `documents` entry of kind `spec`, `plan` or `tasks` that is the
   feature directory's `spec.md`, `plan.md` or `tasks.md`, there is a `document-present` item.
7. **Task count.** A `task-count` item is present exactly when a `tasks` document is present, and its `total` and
   `checked` equal the feature's `taskCount`.
8. **Checklists.** Each `checklists` entry has one `checklist-state` item with the same `path`, `total` and `checked`,
   and there is no other `checklist-state` item.

Invariant 7 compares against `taskCount`. Agreement of `taskCount` with the `getTasks` recount and with the
`listFeatures` summary is cross-operation coherence: `specs/018-spec-kit-read-model/data-model.md` § Coherence.

The check applies invariants 1 to 8 to every example and fixture, the change script's replacement documents included,
and to every `getFeature` document of the view after each step of the change script (`specs/018-spec-kit-read-model/data-model.md` § Coherence).

A failure names the file, the feature id, the invariant, and for invariant 1 the expected stage and the stage found.

## Red cases

`scripts/spec-kit-contract/derivation.test.mjs` holds one failing case for each of these, written as a mutation of a
valid feature:

- each row 1 to 8: the stage changed to a wrong value;
- each row 2 to 8: one required evidence item removed;
- a known stage with an empty evidence list;
- an unknown entry with no `unknown-content` item;
- invariant 6: a `document-present` item with no `documents` entry, and a `plan.md` entry with no `document-present`
  item;
- invariant 7: the `task-count` item removed while `tasks.md` is present (the case above that would otherwise derive
  `planned`), and a `task-count` whose `checked` differs from `taskCount`;
- invariant 8: a checklist with no `checklist-state` item, and one with different counts.

A stage-flip gate-proof plant (R10) proves the check runs in the gate.
