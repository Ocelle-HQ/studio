# Research: Architect Andy port

Source: ocelle-components PR 161 at `53196e3f0c44a02e12defddb05e8a98fc4751522` (PR base `b843a430`). Studio
baseline: `main` at `753b212`.

## R-1 Activation (adapted seam 1; operator forks PLAN-SECURITY-1-001 b and PLAN-FRESH-1-002 b, 2026-12-21)

- **Decision:** classes get Andy through `classes.json` (`architecture_review`). A committed list,
  `architecture_legacy` in `classes.json`, names the feature directories that passed their plan gate before this
  feature lands. Every other `specs/` feature of an Andy class has Andy; `ops/` features never do. The squad round
  marker (`architecture_review` in `round-R/input.json`) records what `round.sh` asked of a round; it does not decide
  activation. Later squad rounds take the lens set from the class (and the list), not from round 1, so a mission
  whose round 1 opened before the landing gets Andy from its next round on.
- **Rationale:** 161 activates Andy through `"architectureReview": "required"` in `execution-contract.json`, a file
  of the design-evidence layer that option (b) leaves out. Studio already derives review depth from the class
  (constitution IX). A marker whose absence means "legacy" fails open: a commit that drops it from round 1 switched
  every gate off, and `squadStatus` reads only the latest round, so the earlier claim that removal is detected was
  false (squad round 1, PLAN-SECURITY-1-001). With a committed list, a feature leaves Andy only through a reviewed
  edit of a governance file, and removing a round's key makes the squad status refuse instead.
- **Today's in-flight work:** `specs/001-stack-specialist-implementers` (issue #52, branch `claude/w1-design-52`,
  not on main) has no `reviews/plan` and only a spec approval. It has not passed its plan gate, so FR-010 already
  wants Andy for it, and it is not listed. `specs/012-port-architect-andy` is listed: it passes its plan gate
  before it lands.
- **Alternatives:**
  - A marker in round 1 whose absence means legacy: fails open, as above.
  - Legacy decided from history (the commit that added round 1 has no validator in its tree): not chosen by the
    operator; it ties activation to rebases and folds of each branch.
  - A marker in the triage record: it would also need records that are already approved to be edited.
  - A cut-off date or commit: it can't be checked across forks and rebases.
  - Taking later rounds' lens set from round 1: not chosen by the operator; it would keep Andy out of a mission
    whose plan is still under review when Andy lands.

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
  checked by `verdict.sh` and `units.sh`. Renata binds it through `architecture_receipt` and `architecture_digest` in
  her round's frontmatter (R-9).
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

- **Decision:** only a phase input refuses with exit 3: the latest phase receipt is committed, no `reviewer-renata`
  round binds it, and it is not current. The orchestrator then stops for the operator. A stale execution or landing
  receipt is followed by the next number with exit 0.
- **Rationale:** 161 stops for "operator recovery" here and never overwrites. An execution or landing receipt has no
  partner round file, so "partial" has no meaning there, and stopping would block the normal remediation loop
  (Pim's tasks fix always makes the post-task receipt stale). For a phase the operator's moves are an operator
  decision record (R-10) or resetting the unpushed work.

## R-7 Installed copies

- **Decision:** re-render with `tooling/speckit/install.sh` (uvx plus network). Where that isn't available, copy with
  the renderer's transformation; `sync-check.mjs` is the judge.
- **Rationale:** `sync-check` already compares every installed copy with its source, so a hand copy that drifts
  fails CI.

## R-8 Tests without packages (#63)

- **Decision:** the new tests import only `node:` built-ins and run `git` and `bash`.
- **Rationale:** `tdd-check` worktrees can skip Node tests that need installed packages (#63). Built-ins-only tests
  run in those worktrees, so red and green evidence is real. If a phase cannot run them, it records the gap.

## R-9 Receipt numbering (operator fork PLAN-FRESH-1-004 a, 2026-12-21)

- **Decision:** receipts have their own gap-free series per stage, and per phase for phases. A `reviewer-renata`
  round binds its receipt by file (`architecture_receipt`) and digest (`architecture_digest`); an operator round
  binds none.
- **Rationale:** operator rounds (`/ocelle-land` rule 9, `reviewer: human:<id>`) have no Andy step. If the receipt
  number had to equal the round number, an operator round would have no receipt and leave a gap that FR-007
  refuses.
- **Alternatives:** keep the receipt number equal to the round number and exempt operator rounds from the series
  check. Not chosen by the operator.

## R-10 Operator architecture decision (operator fork PLAN-FRESH-1-005 a, 2026-12-21)

- **Decision:** the operator answers the blocking findings of receipt K in `architecture-K-decision.md` beside it.
  Only `record-gate.sh` writes it, committed alone. Each decided id is `overrule` (not blocking for K) or
  `remediate`. Andy receives the record's path as an operator fact. The operator id appears only in such Markdown
  flow records.
- **Rationale:** without a record, an operator-routed finding had no way out. Phase reuse repeated exit 4, a tree
  change gave exit 3, and acceptance cannot clear it (FR-015). `record-gate.sh` is already the operator's
  gate-recording tool, and `settings.json` asks the human on every call.
- **Alternatives:** no overrule, only fix or reject. Or let Renata's round run and record the blocker before the
  operator stop. Neither was chosen by the operator.

## R-11 Landing position

- **Decision:** the landing receipt is taken in `/ocelle-land` §4, after step 7's merge of `origin/main`, step 8's
  redaction, the §3 docs commits and the retrospective. The retrospective moves up from 4.2 for every mission and op
  PR.
- **Rationale:** at step 6 a mission PR does not contain `origin/main` yet (step 2 only runs `merge-tree`). Every
  later non-review commit would make the receipt stale before handoff.
- **Alternatives:** count `knowledge/speckit-flows/log.md` as review-only. That would make receipt freshness differ
  from `story_same_code`, which shares the review-only paths (R-5).

## R-12 History folds

- **Decision:** `fold-history.sh` keeps every commit that adds a receipt or decision record, and its parent, as it
  keeps red commits, so each stays a commit by itself with its own message through the `/ocelle-run` phase folds
  and the `/ocelle-land` step 7 fold. It verifies the rebuilt commit's paths and subject and refuses a design fold
  over such a commit (plan D12).
- **Rationale:** the fold merges consecutive commits of one author into the next kept commit. Andy's receipt
  commits and the operator's `record-gate.sh` commits usually share the session's git author with the rounds and
  fixes around them, so without the change a receipt or record would fold into a Renata round or fix commit, and the added-alone and subject checks (D3, D11)
  would refuse it on every later gate.
- **Alternatives:** check the pre-fold history through `history-map.txt` and the prefold refs. Not chosen: the refs
  are local and the archive branches are optional to fetch, so a clone could not check it. Or drop the check for
  folded ranges. Not chosen: a fold could then hide a receipt added together with code.

