# Research: Architect Andy port

Source: ocelle-components PR 161 at `53196e3f0c44a02e12defddb05e8a98fc4751522` (PR base `b843a430`). Studio
baseline: `main` at `753b212`.

## R-1 Activation (adapted seam 1)

- **Decision:** classes get Andy through `classes.json` (`architecture_review`). A feature carries the marker in
  `reviews/plan/round-1/input.json` (`architecture_review: true`). Round 1 without the key marks a legacy feature.
- **Rationale:** 161 activates Andy through `"architectureReview": "required"` in `execution-contract.json`, a file
  of the design-evidence layer that option (b) leaves out. Studio already derives review depth from the class
  (constitution IX). `round.sh` already writes a committed, digest-bound `input.json` when the plan squad opens. So
  the marker comes into being at the first point Andy acts, and features that passed that point earlier have none.
  `squadStatus` checks that the marker matches the class, so leaving it out of a new feature is detected.
- **Alternatives:**
  - A marker in the triage record: it would also need records that are already approved to be edited.
  - A cut-off date or commit: it can't be checked across forks and rebases.
  - Activation purely by class: it would apply retroactively to a feature that is already planned, such as W1-A's
    `001`, against the spec's edge case.

## R-2 Post-task binding (adapted seam 2)

- **Decision:** the post-task receipt binds `input_digest` to `evidence.mjs digest tasks`, stored as `sha256:<hex>`.
  The receipt path is `reviews/execution/architecture-N.json`, as in 161.
- **Rationale:** the digest the analysis report already binds to covers spec, plan, design artifacts and tasks. A
  receipt is stale exactly when the analysis would be. In 161, `design-evidence.mjs architecture-input` computes an
  input digest over Ocelle's design-input schema, which Studio does not have.
- **Alternatives:** a HEAD-based binding. Any commit, even a review-only one, would make it stale, and it would not
  match how the tasks gate reasons.

## R-3 Lens and phase binding (adapted seam 3)

- **Decision:** the plan lens is a normal Studio lens file (`lens-architecture.json`, JSON as in
  `speckit.squad.lens.md`) plus `"reviewer": "architect-andy"`, checked by `squadStatus`. The phase receipt is
  checked by `verdict.sh` and `units.sh`. Renata binds it through `architecture_digest` in her round's frontmatter.
- **Rationale:** in 161 these checks live in `design-evidence-core.mjs` (the lens set) and `phase-evidence.mjs`
  (`inspectPhase`). Studio's counterparts are `evidence.mjs` and `verdict.sh`/`units.sh`, which already fail closed
  on missing, stale or edited records.
- **Alternatives:** a separate architecture gate that runs beside `verdict.sh`. Then `units.sh` could call a phase
  complete without it, so the operator-acceptance rule (FR-015) would need a second place to enforce it.

## R-4 Names and governing sources (adapted seam 4)

- **Decision:**
  - workflows are `studio-*`;
  - governing sources are the constitution (I-III, IX), `docs/`, `contracts/`, the spec and the plan, since Studio
    has no ADR directory;
  - the schema id stays `ocelle-architecture-review/v1` (operator, 2026-12-21);
  - the reviewer id stays `architect-andy`.
- **Rationale:** keeping the ids makes a re-sync diff file to file. The `ocelle-` prefix rule (constitution VI)
  covers packages, elements, events and crates, not record schemas.

## R-5 Candidate and review-only paths

- **Decision:** a receipt is current when `git diff --quiet <head> <candidate> -- . ':(exclude)<feature>/reviews'
  ':(exclude)knowledge/speckit-flows/runs'` succeeds. The landing base must be equal, not just the same content.
- **Rationale:** this is identical to `story_same_code` (story `common.sh`) and to 161's `sameArchitectureContent`.
  Verdict freshness, TDD freshness and receipt freshness then agree.
- **Alternatives:** exact-SHA equality. Every review commit (Renata's round, `tdd-check.json`) would make Andy's
  receipt stale, and the rounds would loop.

## R-6 Stale partial round

- **Decision:** a phase input refuses with exit 3 when receipt K is committed, `round-K.md` does not exist, and the
  receipt is not current. The orchestrator then stops for the operator.
- **Rationale:** 161 stops for "operator recovery" here and never overwrites. Studio receipts are append-only, so
  the only safe moves are the operator's: accept a new round number, or reset the unpushed work.

## R-7 Installed copies

- **Decision:** re-render with `tooling/speckit/install.sh` (uvx plus network). Where that isn't available, copy with
  the renderer's transformation; `sync-check.mjs` is the judge.
- **Rationale:** `sync-check` already compares every installed copy with its source, so a hand copy that drifts
  fails CI.

## R-8 Tests without packages (#63)

- **Decision:** the new tests import only `node:` built-ins and run `git` and `bash`.
- **Rationale:** `tdd-check` worktrees can skip Node tests that need installed packages (#63). Built-ins-only tests
  run in those worktrees, so red and green evidence is real. If a phase cannot run them, it records the gap.
