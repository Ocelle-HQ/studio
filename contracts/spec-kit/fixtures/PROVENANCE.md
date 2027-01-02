# Spec Kit fixture corpus: provenance

<!-- no-copy gate-proof anchor: keep this line unchanged -->

This file records how the six raw Spec Kit trees under `raw/` were produced, and which of them each hand-authored
model document under `model/` stands for (research R11, FR-015, FR-015a). Nothing in Studio reads the raw trees
(FR-019); they are kept so that a person can compare a model document with the files it describes. Paths below are
relative to `contracts/spec-kit/fixtures/` unless they start with a feature directory (`specs/...`), which is
relative to one raw tree.

## Version and source

- Spec Kit 1.4.8, built from commit `4ffb98d96e958f51492544e31a6edeee2f029cfd` of `github/spec-kit` (the commit in
  `tooling/speckit/COMMIT`, with the Python dependencies pinned by `tooling/speckit/constraints.txt`).
- Each tree's version file, `.specify/init-options.json`, records `"speckit_version": "1.4.8"`.
- The CLI ran through `uvx --from "git+https://github.com/github/spec-kit@<commit>" specify`, the same way
  `tooling/speckit/bin/install.sh` runs it.

## Integration and agent

- Integration: `generic`, with the stock prompts written to `.agent-commands/` (`.specify/integration.json`:
  `"integration": "generic"`, `"commands_dir": ".agent-commands"`). No agent-discovery directory (`.claude/`,
  `.github/`, ...) was written.
- Agent: the slash commands were carried out by Claude Code 2.1.358 with the model Claude Opus 5.5
  (`claude-opus-5-5`), reading each stock prompt from `.agent-commands/` and following it, helper scripts included.

## Commands

Every tree was made in its own empty scratch directory outside this repository, named after its situation, and
opens with this command (exit status 0 for all six):

```sh
specify init <name> --integration generic --integration-options="--commands-dir .agent-commands" --script sh --non-interactive --ignore-agent-tools
```

The commands that followed, per situation and in order, with their exact arguments and exit statuses. A slash
command is the stock prompt of the same name in `.agent-commands/`; its exit status is that of the helper scripts
the prompt runs (`create-new-feature.sh`, `setup-plan.sh`, `check-prerequisites.sh`).

`empty-project`: no further command, and no feature directory.

`spec-only`, producing `specs/001-watering-rota`:

1. `/speckit.specify Let members of a community garden book a weekly watering slot and see who waters on which day`
   (exit 0)

`tasks-in-progress`, producing `specs/001-log-rotation` (commands 1 to 3) and `specs/002-backup-report` (4 to 6):

1. `/speckit.specify Compress and rotate the log files of one application server every night, keeping fourteen days`
   (exit 0)
2. `/speckit.plan Bash with gzip, run nightly by cron on one Debian server; no other dependencies` (exit 0)
3. `/speckit.tasks` (exit 0)
4. `/speckit.specify Email the operator a weekly summary of the backup jobs that failed` (exit 0)
5. `/speckit.plan Python 3.12 standard library only; reads the backup tool's JSON log; sends mail through the local SMTP relay`
   (exit 0)
6. `/speckit.tasks` (exit 0)

`with-checklists`, producing `specs/001-loan-renewals`:

1. `/speckit.specify Let library members renew the books they have on loan from the library website` (exit 0)
2. `/speckit.plan An addition to the library's existing Django 5 site, with server-rendered pages and PostgreSQL`
   (exit 0)
3. `/speckit.checklist accessibility` (exit 0)

`with-workflow-run`, producing no feature directory:

1. `specify workflow run speckit --input "spec=Keep a shared rota of household chores"` (exit 1; see Workflow run)

`unknown-content`, producing `specs/001-starter-log`:

1. `/speckit.specify Track the sourdough starters a small bakery keeps and when each was last fed` (exit 0)
2. `/speckit.plan A single-page web app that keeps its data in the browser's IndexedDB; no server` (exit 0)
3. `/speckit.tasks` (exit 0)

Each `/speckit.specify` also wrote the stock quality checklist, `checklists/requirements.md`, with every item
ticked and the agent's one-line validation result after it. These per-item results are the agent's output, not a
hand edit, and they stay in the corpus. no-copy reads a ticked `- [x]` as the stock `- [ ]`, so the ticked stock
items are stock text. The header line the agent fills in, `**Feature**: [spec.md](../spec.md)`, is not stock (the
stock prompt holds `**Feature**: [Link to spec.md]`), and every Studio `specs/*/checklists/requirements.md` carries
it too. So a replay whose checklist carries the items without a result after them shares a run of about 234
characters with a Studio checklist that does the same (that line, then the stock items), and no-copy reports it. A
replay keeps a result after each item, as here.

## Hand edits

Only these five, each where no stock command gives the situation:

- **E1** (`tasks-in-progress`): `specs/001-log-rotation/tasks.md`, the task lines `T001`, `T002` and `T003` (lines
  23 to 25) turned from `- [ ]` into `- [x]`.
- **E2** (`tasks-in-progress`): `specs/002-backup-report/research.md`, as `/speckit.plan` wrote it (972 bytes), was
  removed. Its text is the replacement document
  `model/tasks-in-progress/steps/03-documents-content-research.yaml`, so step 3 of the change script puts it back.
- **E3** (`unknown-content`): `specs/001-starter-log/tasks.md`, line 44 (task `T006`), the box `- [ ]` became
  `- [~]`.
- **E4** (`unknown-content`): a new file, `specs/001-starter-log/handover.txt`, holding one line (56 bytes).
- **E5** (`unknown-content`): `specs/001-starter-log/research.md` grew from 788 to 300854 bytes with the two
  commands of research R11, run from the tree's root. The first appends a heading and a table header:

  ```sh
  printf '\n## Appendix: feeding log\n\n| Row | Entry | Status |\n|---|---|---|\n' >> specs/001-starter-log/research.md
  ```

  The second appends 6000 table rows:

  ```sh
  for i in $(seq 1 6000); do printf '| F%04d | feeding log row %04d | pending review |\n' "$i" "$i"; done >> specs/001-starter-log/research.md
  ```

  The truncated fixture, `model/unknown-content/content.001-starter-log.research.md.yaml`, holds the first 262144
  bytes of that file as `text`, `truncated: true` and `size: 300854`.

The change script's feature `specs/003-pantry-stock` (step 4) has no raw tree of its own: it is what the next
`/speckit.specify` in `tasks-in-progress` has written at the point where its `spec.md` still holds the stock
`.specify/templates/spec-template.md` (4556 bytes) and nothing else.

## Workflow run

`specify workflow run speckit --input "spec=Keep a shared rota of household chores"` ran the stock `speckit`
workflow (version 1.0.2) in the `with-workflow-run` tree and exited 1. It recorded run `714c501f` under
`.specify/workflows/runs/714c501f/` (`inputs.json`, `log.jsonl`, `state.json`, `workflow.yml`): the first step,
`specify`, could not dispatch `speckit.specify` because the `generic` integration has no CLI, so the run and that
step ended `failed`. No hand edit touched the run; the redaction step rewrote the scratch path in `state.json`
(`workflow_dir`). The model's run (`model/with-workflow-run/workflow-runs.yaml`) takes its id, workflow, state,
step and the `created_at` and `updated_at` times from `state.json`.

## Model-to-raw mapping

Every file under `model/`, with the raw files it was written from. The contract check fails on a model file without
a row, and on a row without a model file.

| Model file | Raw source |
|---|---|
| `model/empty-project/features.yaml` | `raw/empty-project/` (no `specs/` directory) |
| `model/empty-project/project.yaml` | `raw/empty-project/.specify/init-options.json`, `raw/empty-project/.specify/integration.json`, `raw/empty-project/.specify/memory/constitution.md`, `raw/empty-project/` (no `specs/`) |
| `model/empty-project/workflow-runs.yaml` | `raw/empty-project/.specify/workflows/runs/` (absent: no run recorded) |
| `model/spec-only/content.001-watering-rota.checklists-requirements.md.yaml` | `raw/spec-only/specs/001-watering-rota/checklists/requirements.md` |
| `model/spec-only/content.001-watering-rota.spec.md.yaml` | `raw/spec-only/specs/001-watering-rota/spec.md` |
| `model/spec-only/documents.001-watering-rota.yaml` | `raw/spec-only/specs/001-watering-rota/` (every file, with its size) |
| `model/spec-only/feature.001-watering-rota.yaml` | `raw/spec-only/specs/001-watering-rota/` (spec heading, document list, task lines, checklist items) |
| `model/spec-only/features.yaml` | `raw/spec-only/specs/` (each feature directory, its spec heading, documents, task and checklist lines) |
| `model/spec-only/project.yaml` | `raw/spec-only/.specify/init-options.json`, `raw/spec-only/.specify/integration.json`, `raw/spec-only/.specify/memory/constitution.md`, `raw/spec-only/specs/` |
| `model/spec-only/tasks.001-watering-rota.yaml` | `raw/spec-only/specs/001-watering-rota/` (no `tasks.md`) |
| `model/spec-only/workflow-runs.yaml` | `raw/spec-only/.specify/workflows/runs/` (absent: no run recorded) |
| `model/tasks-in-progress/content.001-log-rotation.checklists-requirements.md.yaml` | `raw/tasks-in-progress/specs/001-log-rotation/checklists/requirements.md` |
| `model/tasks-in-progress/content.001-log-rotation.data-model.md.yaml` | `raw/tasks-in-progress/specs/001-log-rotation/data-model.md` |
| `model/tasks-in-progress/content.001-log-rotation.plan.md.yaml` | `raw/tasks-in-progress/specs/001-log-rotation/plan.md` |
| `model/tasks-in-progress/content.001-log-rotation.quickstart.md.yaml` | `raw/tasks-in-progress/specs/001-log-rotation/quickstart.md` |
| `model/tasks-in-progress/content.001-log-rotation.research.md.yaml` | `raw/tasks-in-progress/specs/001-log-rotation/research.md` |
| `model/tasks-in-progress/content.001-log-rotation.spec.md.yaml` | `raw/tasks-in-progress/specs/001-log-rotation/spec.md` |
| `model/tasks-in-progress/content.001-log-rotation.tasks.md.yaml` | `raw/tasks-in-progress/specs/001-log-rotation/tasks.md` |
| `model/tasks-in-progress/content.002-backup-report.checklists-requirements.md.yaml` | `raw/tasks-in-progress/specs/002-backup-report/checklists/requirements.md` |
| `model/tasks-in-progress/content.002-backup-report.data-model.md.yaml` | `raw/tasks-in-progress/specs/002-backup-report/data-model.md` |
| `model/tasks-in-progress/content.002-backup-report.plan.md.yaml` | `raw/tasks-in-progress/specs/002-backup-report/plan.md` |
| `model/tasks-in-progress/content.002-backup-report.quickstart.md.yaml` | `raw/tasks-in-progress/specs/002-backup-report/quickstart.md` |
| `model/tasks-in-progress/content.002-backup-report.spec.md.yaml` | `raw/tasks-in-progress/specs/002-backup-report/spec.md` |
| `model/tasks-in-progress/content.002-backup-report.tasks.md.yaml` | `raw/tasks-in-progress/specs/002-backup-report/tasks.md` |
| `model/tasks-in-progress/documents.001-log-rotation.yaml` | `raw/tasks-in-progress/specs/001-log-rotation/` (every file, with its size) |
| `model/tasks-in-progress/documents.002-backup-report.yaml` | `raw/tasks-in-progress/specs/002-backup-report/` (every file, with its size) |
| `model/tasks-in-progress/feature.001-log-rotation.yaml` | `raw/tasks-in-progress/specs/001-log-rotation/` (spec heading, document list, task lines, checklist items) |
| `model/tasks-in-progress/feature.002-backup-report.yaml` | `raw/tasks-in-progress/specs/002-backup-report/` (spec heading, document list, task lines, checklist items) |
| `model/tasks-in-progress/features.yaml` | `raw/tasks-in-progress/specs/` (each feature directory, its spec heading, documents, task and checklist lines) |
| `model/tasks-in-progress/project.yaml` | `raw/tasks-in-progress/.specify/init-options.json`, `raw/tasks-in-progress/.specify/integration.json`, `raw/tasks-in-progress/.specify/memory/constitution.md`, `raw/tasks-in-progress/specs/` |
| `model/tasks-in-progress/tasks.001-log-rotation.yaml` | `raw/tasks-in-progress/specs/001-log-rotation/tasks.md` |
| `model/tasks-in-progress/tasks.002-backup-report.yaml` | `raw/tasks-in-progress/specs/002-backup-report/tasks.md` |
| `model/tasks-in-progress/workflow-runs.yaml` | `raw/tasks-in-progress/.specify/workflows/runs/` (absent: no run recorded) |
| `model/tasks-in-progress/steps/02-tasks-getFeature.yaml` | `raw/tasks-in-progress/specs/002-backup-report/` with T001 checked (step 2) |
| `model/tasks-in-progress/steps/02-tasks-getTasks.yaml` | `raw/tasks-in-progress/specs/002-backup-report/tasks.md` with T001 checked (step 2) |
| `model/tasks-in-progress/steps/02-tasks-listFeatures.yaml` | `raw/tasks-in-progress/specs/` with T001 of `002-backup-report` checked (step 2) |
| `model/tasks-in-progress/steps/03-documents-content-research.yaml` | the text of `specs/002-backup-report/research.md` that `/speckit.plan` wrote and hand edit E2 removed (step 3) |
| `model/tasks-in-progress/steps/03-documents-getFeature.yaml` | as step 2, plus the `research.md` hand edit E2 removed (step 3) |
| `model/tasks-in-progress/steps/03-documents-listDocuments.yaml` | `raw/tasks-in-progress/specs/002-backup-report/` plus the `research.md` hand edit E2 removed (step 3) |
| `model/tasks-in-progress/steps/03-documents-listFeatures.yaml` | as step 2, plus the `research.md` hand edit E2 removed (step 3) |
| `model/tasks-in-progress/steps/04-feature-list-content-spec.yaml` | `raw/tasks-in-progress/.specify/templates/spec-template.md`, as the spec of `003-pantry-stock` (step 4) |
| `model/tasks-in-progress/steps/04-feature-list-getFeature.yaml` | `003-pantry-stock`: one `spec.md` holding `raw/tasks-in-progress/.specify/templates/spec-template.md` (step 4) |
| `model/tasks-in-progress/steps/04-feature-list-getProject.yaml` | `raw/tasks-in-progress/` with three features (step 4) |
| `model/tasks-in-progress/steps/04-feature-list-getTasks.yaml` | `003-pantry-stock`: no `tasks.md` (step 4) |
| `model/tasks-in-progress/steps/04-feature-list-listDocuments.yaml` | `003-pantry-stock`: its one `spec.md` (step 4) |
| `model/tasks-in-progress/steps/04-feature-list-listFeatures.yaml` | as step 3, plus the feature `003-pantry-stock` (step 4; no raw tree, see Hand edits) |
| `model/tasks-in-progress/steps/06-workflow-runs-list.yaml` | `raw/with-workflow-run/.specify/workflows/runs/714c501f/state.json` (step 6) |
| `model/unknown-content/content.001-starter-log.checklists-requirements.md.yaml` | `raw/unknown-content/specs/001-starter-log/checklists/requirements.md` |
| `model/unknown-content/content.001-starter-log.data-model.md.yaml` | `raw/unknown-content/specs/001-starter-log/data-model.md` |
| `model/unknown-content/content.001-starter-log.handover.txt.yaml` | `raw/unknown-content/specs/001-starter-log/handover.txt` |
| `model/unknown-content/content.001-starter-log.plan.md.yaml` | `raw/unknown-content/specs/001-starter-log/plan.md` |
| `model/unknown-content/content.001-starter-log.quickstart.md.yaml` | `raw/unknown-content/specs/001-starter-log/quickstart.md` |
| `model/unknown-content/content.001-starter-log.research.md.yaml` | `raw/unknown-content/specs/001-starter-log/research.md` (first 262144 bytes; hand edit E5) |
| `model/unknown-content/content.001-starter-log.spec.md.yaml` | `raw/unknown-content/specs/001-starter-log/spec.md` |
| `model/unknown-content/content.001-starter-log.tasks.md.yaml` | `raw/unknown-content/specs/001-starter-log/tasks.md` |
| `model/unknown-content/documents.001-starter-log.yaml` | `raw/unknown-content/specs/001-starter-log/` (every file, with its size) |
| `model/unknown-content/feature.001-starter-log.yaml` | `raw/unknown-content/specs/001-starter-log/` (spec heading, document list, task lines, checklist items) |
| `model/unknown-content/features.yaml` | `raw/unknown-content/specs/` (each feature directory, its spec heading, documents, task and checklist lines) |
| `model/unknown-content/project.yaml` | `raw/unknown-content/.specify/init-options.json`, `raw/unknown-content/.specify/integration.json`, `raw/unknown-content/.specify/memory/constitution.md`, `raw/unknown-content/specs/` |
| `model/unknown-content/tasks.001-starter-log.yaml` | `raw/unknown-content/specs/001-starter-log/tasks.md` |
| `model/unknown-content/workflow-runs.yaml` | `raw/unknown-content/.specify/workflows/runs/` (absent: no run recorded) |
| `model/with-checklists/content.001-loan-renewals.checklists-accessibility.md.yaml` | `raw/with-checklists/specs/001-loan-renewals/checklists/accessibility.md` |
| `model/with-checklists/content.001-loan-renewals.checklists-requirements.md.yaml` | `raw/with-checklists/specs/001-loan-renewals/checklists/requirements.md` |
| `model/with-checklists/content.001-loan-renewals.contracts-my-loans-page.md.yaml` | `raw/with-checklists/specs/001-loan-renewals/contracts/my-loans-page.md` |
| `model/with-checklists/content.001-loan-renewals.data-model.md.yaml` | `raw/with-checklists/specs/001-loan-renewals/data-model.md` |
| `model/with-checklists/content.001-loan-renewals.plan.md.yaml` | `raw/with-checklists/specs/001-loan-renewals/plan.md` |
| `model/with-checklists/content.001-loan-renewals.quickstart.md.yaml` | `raw/with-checklists/specs/001-loan-renewals/quickstart.md` |
| `model/with-checklists/content.001-loan-renewals.research.md.yaml` | `raw/with-checklists/specs/001-loan-renewals/research.md` |
| `model/with-checklists/content.001-loan-renewals.spec.md.yaml` | `raw/with-checklists/specs/001-loan-renewals/spec.md` |
| `model/with-checklists/documents.001-loan-renewals.yaml` | `raw/with-checklists/specs/001-loan-renewals/` (every file, with its size) |
| `model/with-checklists/feature.001-loan-renewals.yaml` | `raw/with-checklists/specs/001-loan-renewals/` (spec heading, document list, task lines, checklist items) |
| `model/with-checklists/features.yaml` | `raw/with-checklists/specs/` (each feature directory, its spec heading, documents, task and checklist lines) |
| `model/with-checklists/project.yaml` | `raw/with-checklists/.specify/init-options.json`, `raw/with-checklists/.specify/integration.json`, `raw/with-checklists/.specify/memory/constitution.md`, `raw/with-checklists/specs/` |
| `model/with-checklists/tasks.001-loan-renewals.yaml` | `raw/with-checklists/specs/001-loan-renewals/` (no `tasks.md`) |
| `model/with-checklists/workflow-runs.yaml` | `raw/with-checklists/.specify/workflows/runs/` (absent: no run recorded) |
| `model/with-workflow-run/features.yaml` | `raw/with-workflow-run/` (no `specs/` directory) |
| `model/with-workflow-run/project.yaml` | `raw/with-workflow-run/.specify/init-options.json`, `raw/with-workflow-run/.specify/integration.json`, `raw/with-workflow-run/.specify/memory/constitution.md`, `raw/with-workflow-run/` (no `specs/`) |
| `model/with-workflow-run/workflow-runs.yaml` | `raw/with-workflow-run/.specify/workflows/runs/` (run `714c501f`: `state.json`) |

## Raw tree entries

Every raw tree has the top-level entries `.agent-commands/` and `.specify/`, and `specs/` when it has a feature
(all but `empty-project` and `with-workflow-run`). Directly under `.specify/` each tree has exactly `.gitignore`,
`init-options.json`, `integration.json`, `integrations/`, `memory/`, `scripts/`, `templates/` and `workflows/`.
`scripts/spec-kit-contract/no-parse.mjs` holds the same two lists and fails on any other entry.

The nested `.specify/.gitignore` is committed as generated. Of the generated files, its rules leave one untracked per
tree that has a feature: `.specify/feature.json` in `spec-only`, `tasks-in-progress`, `with-checklists` and
`unknown-content`. It is the only difference between a committed tree and the tree as generated.

## Sizes

Tracked files and bytes per raw tree, measured on the committed trees:

| Raw tree | Files | Bytes |
|---|---|---|
| `raw/empty-project` | 30 | 247893 |
| `raw/spec-only` | 32 | 253434 |
| `raw/tasks-in-progress` | 43 | 273491 |
| `raw/with-checklists` | 38 | 260313 |
| `raw/with-workflow-run` | 34 | 255317 |
| `raw/unknown-content` | 38 | 559309 |
| total | 215 | 1849757 |

The 78 model files under `model/` hold 398252 bytes.

## Date and scrub step

- Generated on 2027-01-01 (UTC).
- Scrub step, before the trees were copied in: every file that was neither stock output, a slash command's output
  nor a listed hand edit would have been removed; none was found (no `.claude/`, no lock file, no `.env*`).
  `.specify/feature.json` stays out through the nested `.gitignore`. `tooling/speckit/bin/redact-sandbox-paths.sh
  --in-place` then ran over every file, and changed only `state.json` of run `714c501f`.
- `pnpm hygiene` reported 0 findings on the result.

## Third-party notice

The `.specify/` and `.agent-commands/` files of each raw tree are Spec Kit's, under its MIT licence. The Spec Kit
section of `NOTICE` at the repository root names the upstream, version, commit and paths, and holds the licence text.
