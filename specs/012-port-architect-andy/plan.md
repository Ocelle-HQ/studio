# Implementation Plan: Architect Andy — independent architecture reviews in the Studio flow

**Branch**: `claude/port-architect-andy` | **Date**: 2026-12-21 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/012-port-architect-andy/spec.md`; triage
[`triage/012-port-architect-andy.md`](../../triage/012-port-architect-andy.md) (option b); spec check
[`reviews/spec/check-1.md`](reviews/spec/check-1.md) (clean, 10 notes, all answered in "Spec-check notes" below);
plan squad round 1 ([`reviews/plan/round-1/refute.md`](reviews/plan/round-1/refute.md)) with the operator's fork
decisions of 2026-12-21: PLAN-SECURITY-1-001 (b), PLAN-FRESH-1-002 (b), PLAN-FRESH-1-004 (a), PLAN-FRESH-1-005 (a).

**Provenance**: Ocelle-HQ/ocelle-components PR 161 at `53196e3f0c44a02e12defddb05e8a98fc4751522`. Ported files are
`.claude/agents/architect-andy.md`, `tooling/speckit/architecture-review.md`,
`tooling/speckit/bin/architecture-evidence.mjs`, `tooling/speckit/bin/architecture-check.sh` and
`tooling/speckit/test/architecture-evidence.test.mjs`. Each one names the commit in its header, together with the
adapted seams it contains (research R-1 to R-4).

## Summary

Add the `architect-andy` reviewer profile, his written procedure and a fail-closed receipt validator. Then wire
four review stages into Studio's flow:

1. a plan squad lens;
2. a post-task receipt checked before the tasks gate;
3. a per-phase receipt checked by the phase verdict and by phase completion;
4. a landing receipt checked before handoff.

Each stage hooks onto Studio's existing evidence (`squad/scripts/evidence.mjs`, `story/scripts/verdict.sh`,
`units.sh`, `record-gate.sh`, `/ocelle-land`) instead of 161's design-evidence layer. The operator answers Andy's
blocking findings in an operator architecture decision record that only `record-gate.sh` creates (D11).

Andy runs for the four mission classes. Missions that passed their plan gate before this feature lands are named in
a committed legacy list in `classes.json` and keep their flow; every other mission of those classes gets Andy.

## Technical Context

**Language/Version**: Node.js ≥ 20 ES modules (built-ins only: `node:crypto`, `node:child_process`, `node:fs`,
`node:path`, `node:url`, `node:test`); Bash 5 for the Spec Kit extension scripts, as today.
**Primary Dependencies**: none new. `git` (fixed system path, as `review-plan.mjs` does), Spec Kit 1.4.8 for
rendering the installed copies.
**Storage**: committed files in the feature directory (`reviews/**`), `tooling/speckit/governance/classes.json`.
**Testing**: `node --test` in `tooling/speckit/test/`, run by `npm run test:scripts` inside the hygiene gate;
temporary git repositories as fixtures (the pattern of `tdd-check.test.mjs`).
**Target Platform**: the development flow on Linux and macOS (orchestrator sessions, the `studio-*` workflows).
**Project Type**: governance tooling (no product runtime).
**Performance Goals**: each status check finishes in under 2 s on this repository.
**Constraints**: fail closed (constitution VIII); no new dependency; installed copies byte-equal to their rendering
(`sync-check.mjs`); no absolute paths in records (VII); the operator id only in Markdown flow records
(`approvals.md`, decision records), never in a receipt, test fixture or other file; `vendor/`, `packages/`,
`apps/`, `crates/` and `contracts/` are untouched (FR-021).
**Scale/Scope**: about 23 unique files, 7 of them new (5 ported from 161, 2 Studio-only tests), plus their
installed copies.

## Constitution Check

*GATE: checked before research and again after design.*

| Principle | How the plan meets it | Status |
|---|---|---|
| I-III (boundaries, contracts) | Andy's topics enforce them (FR-012). The port touches no product code or contract. | pass |
| IV, V, VI | No UI. The schema id `ocelle-architecture-review/v1` is not a package, element, event or crate name, so VI does not apply (spec-check note 08). | pass |
| VII hygiene | Andy runs each receipt through `redact-sandbox-paths.sh` before its first commit, and the validator refuses a receipt that differs from its redacted form, so the landing redaction never touches a receipt (D3, D7). Receipts hold no operator id (D3, D11). Until triage 011 is on main the only expected hygiene findings are `private-repo-ref` findings on the operator id in this feature's Markdown flow records; any other finding is a defect. Landing requires triage 011 on main and `npm run hygiene` exit 0 on the final candidate. | pass |
| VIII test-first, evidence | Each phase starts with red tests. Every gate refuses missing, stale, uncommitted, edited or blocking receipts, and activation comes from the class and a committed legacy list, never from a removable marker (D1). The tests prove it. | pass |
| IX independent review | Andy is a separate profile that never implements or approves. Renata and Vera keep their roles. Depth follows the class (`classes.json`). The scripts catch a receipt or decision record that was changed or deleted after its commit (D3), and the history fold keeps the commits that added them intact (D12). Reviewer identity stays procedural, as IX states. Only the operator records decisions (`record-gate.sh`, D11). No amendment. | pass |
| X commits | Signed off, conventional. | pass |
| Quality gates | `sync-check.mjs` stays green with the `architect` role registered. The new tests join `test:scripts`. | pass |

There are no violations, so Complexity Tracking is empty.

## Design

The receipt and CLI contracts are in [contracts/](contracts/), the entities in [data-model.md](data-model.md) and
the decisions with alternatives in [research.md](research.md).

### D1. Activation (FR-010, FR-011; adapted seam 1; forks PLAN-SECURITY-1-001 b, PLAN-FRESH-1-002 b)

- **`classes.json`:**
  - each class gets `"architecture_review": true|false`: true for `feature`, `architectural`,
    `cross-runtime-contract` and `governance-security`, false for the op classes;
  - `agent_cost` gains `"architecture_review": 1`, and the lens catalogue gains `"architecture"` with a
    description;
  - a top-level `"architecture_legacy"` list names the feature directories (`specs/NNN-x`) that passed their plan
    gate before this feature lands (FR-010). A change to the list is a governance edit in a reviewed mission or op.
- **Seeding the legacy list.** Phase 2 fills it from a probe of every `specs/*/approvals.md` with a `plan` `approve`
  row, on `origin/main` and on every open branch under `refs/remotes/origin`. `specs/012-port-architect-andy`
  itself is always listed: it passes its plan gate before it lands, and without the entry its own phases 3 and 4
  would need Andy, who does not exist yet. The landing pass of 012 repeats the probe (D7). Today's probe:
  `origin/main` has no `specs/`. `specs/001-stack-specialist-implementers` (issue #52, branch
  `claude/w1-design-52`, not on main) has only a spec approval, so it is not listed and gets Andy.
- **`architectureApplies(root, feature)`** in `architecture-evidence.mjs` answers "does this feature have Andy" for
  every gate:
  - `ops/…` is never an Andy feature;
  - `specs/…` has Andy when its class (from the approved triage record, as `review-plan.mjs` resolves it) has
    `architecture_review: true` and the directory is not in `architecture_legacy`.
  - It reads no squad round, so no edit of a round's `input.json` can switch Andy off.
  - It fails closed: an unreadable `classes.json`, an unknown class, a list entry that is not `specs/NNN-x` or a
    duplicate entry is an error, never "not applicable".
- **`review-plan.mjs plan`** for a class with Andy:
  - `architecture` joins `squad_lenses_round1` and `squad_lenses_later`, so later rounds have `fresh` and
    `architecture`;
  - steps are added: "architecture post-task review", "architecture phase review (per phase)" and "architecture
    landing review", all with agent `architect-andy`;
  - the output gains `architecture_review` and `landing_architecture_review`. These keys are emitted only for
    classes with Andy, so op classes keep today's bytes;
  - costs: `agents_min_one_phase` grows by 4 (lens, post-task, phase, landing), `agents_per_extra_phase` by 1,
    `agents_per_review_fix_round` by 1 (Andy rechecks every round), and each later squad round by 1. `squad_lens`
    calls already count the extra lens;
  - op classes are byte-identical to today (SC-003). A test compares them with a frozen snapshot.
- **Squad rounds.** `review-plan.mjs lenses R` stays class-only (round.sh:15). `round.sh` writes
  `"architecture_review": <architectureApplies>` into `reviews/plan/round-R/input.json`, and drops `architecture`
  from the lens list when the feature has no Andy (a listed legacy feature). A mission whose round 1 opened before
  this feature landed and that is not listed therefore gets the key and the lens from its next round (fork
  PLAN-FRESH-1-002 b).
- **`squadStatus`** judges the latest round:
  - for a feature with Andy, its `input.json` must carry `"architecture_review": true` and list `architecture`. A
    missing key is refused, not read as legacy;
  - for a feature without Andy, the key, if present, must be `false`, and `architecture` must not be listed;
  - earlier rounds are not judged: a key-less earlier round predates the landing. Since activation never reads a
    round, editing an earlier round changes no gate. A mission whose latest round predates the landing opens one
    more squad round before its plan gate can pass (spec edge case).

### D2. Candidate and "current" (spec-check note 01)

- A **candidate** is a commit, given by its full SHA.
- A receipt is **current** for candidate C when its `head` has the same content as C, apart from review-only paths.
- **Review-only paths** are `<feature>/reviews/**` and `knowledge/speckit-flows/runs/<feature-name>.md`. These are
  the exclusions `story_same_code` already uses, so verdict freshness and receipt freshness agree. Decision records
  (D11) live under `reviews/`, so recording a decision does not make a receipt stale.
- Landing compares `base` exactly, not by content, because the base must be the exact `origin/main` the candidate
  includes.

### D3. Receipt validator and CLI (US1, FR-005 to FR-009)

`tooling/speckit/bin/architecture-evidence.mjs` is ported from 161 with these changes:

- The `execution` stage binds `input_digest` to `evidence.mjs digest tasks`, in Studio's `sha256:<hex>` form
  (adapted seam 2).
- `required` and `applicable` come from D1, not from `execution-contract.json`.
- The status modes are `execution-input`, `execution-status`, `phase-input N`, `phase-status N`, `landing-input`
  and `landing-status`, given in [contracts/cli.md](contracts/cli.md).
- git runs from a fixed system path.

Kept as in 161:

- canonical JSON, which rejects duplicate keys;
- the six-topic inventory;
- finding ids `ARCH-NNN`;
- an operator route is always blocking, and an unknown topic needs a blocking finding;
- only committed bytes count (`git show HEAD:<file>` must equal the file);
- receipt series without gaps.

Added for Studio:

- **Numbering (fork PLAN-FRESH-1-004 a).** Receipts are numbered per stage, and per phase for phases, in their own
  series `1..n` without gaps. The number does not follow Renata's round numbers; a phase review round binds its
  receipt by file and digest (D6).
- **History (FR-009, constitution IX).** For every `reviews/{execution,phase-*,landing}/architecture-*.json` and
  every decision record (D11) of the feature, the validator refuses:
  - a commit that deletes or modifies one (`git log --diff-filter=D` and `--diff-filter=M`, as
    `story_review_integrity` does for `round-*.md`). Unlike `round-*.md` there is no `chore(landing): redact`
    exception, because the landing redaction never touches these files (D7);
  - a receipt or decision record whose adding commit (`--diff-filter=A`) changed any other file.

  These checks read the branch's history as it is, after any fold; they do not consult `history-map.txt` or a
  prefold ref. They hold after the `/ocelle-run` phase folds and the `/ocelle-land` step 7 fold because
  `fold-history.sh` keeps every adding commit of a receipt or decision record as a commit by itself (D12).
- **Redaction (constitution VII).** Andy's procedure runs the receipt through `redact-sandbox-paths.sh` (stdin to
  stdout) before the commit. The validator refuses, with exit 2, a receipt whose committed bytes differ from the
  redactor's output over them.
- **No operator id.** The validator refuses a receipt that contains `human:`, and no mode prints the operator id.
- **Decision records** are read as D11 states.

**Stale partial round (spec-check note 03).** Only the phase stage has one. `phase-input N` refuses with exit 3 and
the message "stale partial architecture round: operator recovery" when the latest receipt J of the phase is
committed, no `reviewer-renata` round of the phase binds it, and J is not current for the candidate. The
orchestrator stops and asks the operator. No receipt is ever overwritten (FR-009).

Execution and landing receipts have no partner round file, so they have no partial round. When their latest receipt
N is stale, `execution-input` and `landing-input` give N+1 with exit 0. This is the remediation loop of D5: Pim fixes
`tasks.md`, which changes `evidence.mjs digest tasks`, and Andy writes N+1.

`tooling/speckit/bin/architecture-check.sh` resolves the feature from `.specify/feature.json` and calls the
validator. It is the one entry point that the skills, workflows and `settings.json` name.

### D4. Plan lens (US2, FR-013)

- The `architecture` lens file uses the normal lens JSON with `"reviewer": "architect-andy"` added.
- `squadStatus` requires that field on `lens-architecture.json`, and only there. Other lenses are unchanged. The
  marker and lens rules of D1 apply.
- The squad lens command and `/ocelle-run` send `lens=architecture` to the `architect-andy` profile, and every other
  lens to `lens-lotte`. The scope role is `lens`; its pattern already covers the file.
- Refute, fix and verify are unchanged.

### D5. Post-task receipt (US4, FR-014)

- **Order:** after `/speckit-tasks` and the analysis, `architecture-check.sh execution-input` gives the file, and
  Andy writes `reviews/execution/architecture-N.json`, bound to the tasks digest. He commits it alone.
- **Gate:** `record-gate.sh tasks <choice>` runs `architecture-check.sh execution-status` first for every choice
  except `reject`. When the feature has Andy, it refuses unless the latest receipt is current, committed and clean.
  A mistyped `tasks accept` or `tasks approved` is therefore refused like `tasks approve`.
- **Blocking findings:**
  - routed to remediate: Pim fixes the tasks, the digest changes, `execution-input` gives N+1, and Andy writes it;
  - routed to operator: `execution-status` exits 4 and the operator records a decision for receipt N (D11). An
    overruled finding stops blocking N. A finding sent to remediation follows the remediate path.
- **Rejecting is still free:** `record-gate.sh tasks reject` is not gated.

### D6. Phase receipt (US3, FR-015; fork PLAN-FRESH-1-004 a)

- **Order:** for each review round of phase N, `/ocelle-run` runs `tdd-check.sh N`, then
  `architecture-check.sh phase-input N`. Andy writes `reviews/phase-N/architecture-J.json` (J is the next number in
  the phase's receipt series) for the phase base (`base.sha`) and the current candidate, and commits it alone. A
  current receipt is reused instead. `/ocelle-run` then runs `phase-status N` without `--head`, so it is judged at
  HEAD, before Renata writes the round (amendment below).
- **Operator route:** `phase-status N` exits 4 ("operator architecture decision required"). The orchestrator asks
  the operator, who records a decision for receipt J (D11); no fix loop runs before that. Renata's round follows.
- **Renata's round:** a `reviewer-renata` round file (`round-K.md`) of an Andy feature gains two frontmatter fields:
  `architecture_receipt: architecture-J.json` and `architecture_digest: sha256:<hex>`, the digest of J's committed
  bytes. Its finding table copies each blocking `ARCH-NNN` of J that the operator has not overruled as a blocking
  row.
- **`verdict.sh N`** for an Andy feature additionally requires:
  - for a `reviewer-renata` round: both fields present; J exists, is committed and passes D3; `architecture_digest`
    equals its digest; J is current for the round's `head`; the table has one blocking row per blocking id of J
    that is not overruled; and an `approved` verdict has a J that is clean after decisions;
  - for an operator round (`reviewer: human:<id>`, `/ocelle-land` rule 9): no binding and no receipt of its own. An
    operator round leaves no gap, because receipts number separately. If such a round says `approved`,
    `phase-status N --head <its head>` must exit 0.

  For a `reviewer-renata` round, `verdict.sh` runs `phase-status N --head <the round's head>` and requires the
  printed `file` and `digest` to equal `architecture_receipt` and `architecture_digest`; a blocking receipt (exit 2
  with the status JSON) is accepted only for a round that is not `approved`.

  Any failure makes the verdict `invalid`.
- **Blocking counts:** the row pattern in `verdict.sh` (line 40) and `summary.sh` (line 24) becomes
  `(R[0-9]+-[0-9]+|ARCH-[0-9]+)`, so copied `ARCH` rows count as blocking.
- **`phase-status N [--head <sha>]`** judges the latest receipt J of the phase against HEAD, or against the
  `--head` commit when given (contracts/cli.md); it does not read the review round files. It exits 0 when J is
  committed, valid, current for that commit and clean after decisions; 4 when an operator-routed finding has no
  decision; 2 otherwise, also when `--head` does not name a commit. Callers that judge a recorded round pass its
  head: `verdict.sh` and `units.sh`.
- **Operator acceptance (spec-check note 06).** In `units.sh`, the operator-accepted branch also runs
  `architecture-check.sh phase-status N --head <head>`, with the `head` of the accepted round. Problems are reported as
  `phase N: accepted by the operator but architecture receipt <file> is <missing|stale|blocking>`.
  - That output is the record that says the acceptance did not clear Andy.
  - The phase stays incomplete, and `--require-phase` and `--require-all` fail.
  - `accept.sh` itself is unchanged: it records a decision, not evidence.

### D7. Landing receipt (US5, FR-016)

`/ocelle-land` keeps steps 2.1 to 2.8 and §3 as they are. For a feature with Andy, the landing receipt is taken
after the last merge of `origin/main` (step 7), the redaction (step 8) and the §3 documentation commits, so it
binds the candidate that is handed off. §4 becomes:

1. **Retrospective** (moved up from 4.2, for every mission and op PR, so there is one order): the
   `knowledge/speckit-flows/log.md` entries are committed before the receipt. `log.md` stays a non-review path;
   moving the retrospective is chosen over widening the review-only paths, which `story_same_code` shares (D2).
2. **Architecture landing receipt** (features with Andy): `architecture-check.sh landing-input` requires a clean tree
   and a candidate that contains `origin/main`, and gives the base (that exact `origin/main`) and the file. Andy
   writes `reviews/landing/architecture-N.json` (scope role `architecture`), and `landing-status` must exit 0.
3. **Wait for CI** (former 4.1). Before the recommendation, `landing-status` runs again against the recorded PR head
   and the `origin/main` it contains. A non-review commit after the receipt makes it stale, so a new receipt is
   needed.
4. and 5. the former 4.3 and 4.4.

- **Blocking landing finding:** an operator-routed finding first gets a decision record (D11). A finding to
  remediate goes through an operator round in the affected phase (rule 9), the phase flow of D6 (Andy phase
  receipt, Renata round, `verdict.sh`), then `git merge --signoff origin/main` when main moved, step 8 if hygiene
  flags paths, the §3 docs when they changed, and `landing-input`, which gives N+1. The fix commits are not folded
  across the merge: `fold-history.sh` refuses history with merge commits.
- **Step 7 fold:** it keeps the execution and phase receipt commits and decision-record commits intact (D12), so
  they stay valid on the folded branch.
- **Redaction:** step 8 never touches `architecture-*.json` or decision records. Receipts are redacted before their
  first commit (D3), and `record-gate.sh` writes decision records without paths (D11). The skill text says so.
- **Legacy list (012 only):** the landing pass of this feature repeats the D1 probe. A mission that passed its plan
  gate since phase 2 is added to `architecture_legacy` through an operator round and phase fix, before the receipt.
- For `feature`, this is its only landing review. Renata's landing review still follows `landing_review` in
  `classes.json`, which stays unchanged.

### D8. Scope, permissions, registration (FR-017, FR-019)

- **`scope-check.sh`** (brace expansion does not happen in its `[[ == ]]` matching, so every glob is spelled out):
  - a new variable `receipts` holds the six globs `$F/reviews/execution/architecture-*.json`,
    `$F/reviews/phase-*/architecture-*.json`, `$F/reviews/landing/architecture-*.json`,
    `$O/reviews/execution/architecture-*.json`, `$O/reviews/phase-*/architecture-*.json` and
    `$O/reviews/landing/architecture-*.json`;
  - the new role `architecture` is allowed `$receipts` and denied the decision records;
  - `$receipts` joins the denied lists of `review`, `implement`, `planner` and `landing`, so no other role can
    write a receipt;
  - the decision-record glob `*/reviews/*/architecture-*-decision.md` joins the `operator` variable and the denied
    lists of `review`, `landing` and `architecture`. No role is allowed it, so only `record-gate.sh` creates one
    (D11).
- **`sync-check.mjs`**: `PROFILE_ROLES` gains `architect`.
- **`.claude/settings.json`** gains the allow rule `Bash(tooling/speckit/bin/architecture-check.sh:*)`. The
  validator only reads; receipts are written by the profile. `record-gate.sh` stays in the `ask` list, so each call,
  including a decision record, asks the human.
- **`record-gate.sh`** gains the `tasks` check of D5 and the `architecture` mode of D11.
- **`fold-history.sh`** gains the kept receipt and decision-record commits of D12.
- **`triage-tara.md`** gains the FR-018 rule: architectural impact found in an op means re-triage as a mission.

### D9. Orchestration and workflows (FR-017)

- **`/ocelle-run`:**
  - the role table gets an Andy row;
  - the step 2.4 lens fan-out routes `architecture` to `architect-andy`;
  - step 2.6 gets the post-task step and the operator stop;
  - step 4.2 gets the per-round phase step and the operator stop;
  - "Rules" gets the independence rule: give Andy only stage, round, feature, phase and the paths of committed
    decision records (FR-004).
  - step 4 (fold the phase) notes that the fold keeps receipt and decision-record commits (D12);
- **`/ocelle-land`:** the §4 order of D7, the step 8 note that receipts and decision records are never redacted, the
  step 7 note that the fold keeps receipt and decision-record commits (D12), and the handoff check.
- **Workflows:**
  - `studio-plan-squad`: the architecture lens goes to the architect profile;
  - `studio-sdd`: the post-task step before `review-tasks`;
  - `studio-story`: Andy's step before review, plus the operator stop.
- **Commands:**
  - `speckit.squad.lens.md`: `lens=architecture` reads the profile and the procedure;
  - `speckit.story.review.md`: bind `architecture_receipt` and `architecture_digest`, and copy the `ARCH` blockers
    that are not overruled;
  - `speckit.story.fix.md`: Andy's remediate findings are fixed test-first like Renata's.
- **Docs:** `docs/development-workflow.md` gets an "Architecture review" section, and its "History folds" line
  names the receipt and decision-record commits among the commits a fold keeps.
- **Installed copies:** re-rendered with `tooling/speckit/install.sh` where `uvx` and the network are available.
  Otherwise they are copied with the renderer's exact transformation, and `sync-check.mjs` decides.

### D10. Tests (FR-020; spec-check notes 07, 10)

Every gate is proven by a test, not by a recorded run. They all use `node:test` with temporary git repositories and
are added to `test:scripts`. Fixtures use a synthetic operator id; the real one never appears in a test.

- `tooling/speckit/test/architecture-evidence.test.mjs`:
  - every refusal case of FR-007, each as its own test (SC-001), including a receipt modified or deleted by a
    later commit, a receipt added together with another file, a receipt with an unredacted sandbox path and a
    receipt containing `human:`;
  - applicability (D1): a listed legacy feature, an unlisted feature of an Andy class, an op, an unknown class, a
    malformed or duplicate list entry; and that deleting the round-1 key, in a one-round and in a two-round feature,
    does not change applicability;
  - the stale-partial stop (D3): an unbound, stale phase receipt gives exit 3, and a bound, stale one gives J+1;
  - "blocking N, `tasks.md` fixed, `execution-input` gives N+1" with exit 0;
  - a phase receipt series that stays gap-free across an operator round;
  - decision records (D11): an overrule makes the id non-blocking for receipt K and not for K+1; a remediate
    choice gives exit 2; an undecided operator route gives exit 4; a record that is edited later, added with another
    file, binds another receipt digest, or names an unknown or non-blocking id is refused; no output contains the
    operator id;
  - review-only commits keep a receipt current (D2);
  - the judged head of `phase-status N` (amendment below): without a flag it judges HEAD, so a receipt written at
    HEAD after review round k-1 passes although round k-1's `head` is older; `--head <sha>` judges that commit and
    prints its full SHA; a receipt whose `head` differs from the judged commit outside review-only paths is stale
    (exit 2); `--head` with a value that is not a commit (not hex, unknown, a tree or blob, missing) exits 2 with
    nothing on stdout; `--head` on any other mode is a usage error (exit 2).
- `tooling/speckit/test/architecture-gates.test.mjs`:
  - `record-gate.sh tasks approve` and `tasks accept` refuse without a clean receipt, and `reject` is recorded;
  - `record-gate.sh architecture` writes the decision record alone, refuses a second record for the same receipt,
    an id that is not a blocking finding of the receipt, and a record that leaves an operator-routed finding
    undecided;
  - `verdict.sh` refuses an approval without a clean bound receipt, and a `changes_requested` round that leaves out
    an `ARCH` blocker;
  - `verdict.sh` accepts an operator round between two Andy-reviewed rounds, and refuses an approved operator round
    whose latest receipt is blocking;
  - `verdict.sh` accepts a round-2 `reviewer-renata` round that binds a receipt written at HEAD after round 1 (the
    round's `head`), and refuses a round whose bound receipt is not the one `phase-status N --head <round head>`
    judges, or is stale for the round's `head`;
  - `summary.sh` counts `ARCH` blocking rows;
  - `units.sh` keeps an operator-accepted phase incomplete when the latest receipt is blocking or stale for the
    accepted round's `head`, and completes it when the receipt is clean and current for that head;
  - `landing-status` refuses (SC-002) a base that is not the included `origin/main`, a receipt followed by a later
    merge of main, and a receipt followed by a docs commit;
  - `squadStatus`:
    - refuses a missing or foreign-reviewer architecture lens;
    - refuses a one-round Andy feature whose round-1 key was deleted, and a two-round one whose round-2 key was
      deleted;
    - "legacy round 1, new round 2": an unlisted feature with a key-less round 1 gets key `true` and the lens in
      round 2 and passes with it, and a listed one gets key `false` and no lens;
  - `scope-check.sh`:
    - role `architecture` accepts `specs/012-x/reviews/phase-1/architecture-1.json` and the other five glob forms;
    - `review`, `implement`, `planner` and `landing` refuse a receipt;
    - every role refuses a decision record.
  - `fold-history.sh` (D12), in a temporary repository with one author for every commit:
    - a phase fold over a phase receipt commit and its decision-record commit, each with commits before and after
      them, exits 0 with fewer commits; each of the two is still added by a commit that touches only it, the
      record's commit keeps the subject `docs(gate): architecture phase-1 1 by the operator`, and
      `phase-status 1`, `verdict.sh 1` and `units.sh --require-phase 1` give the same results as before the fold;
    - a landing fold over an execution receipt and its decision record does the same for `execution-status`;
    - a `design-tasks` fold whose range adds an execution receipt exits 2 and leaves HEAD unchanged.
- `tooling/speckit/test/review-plan.test.mjs` (new): op classes are unchanged against a snapshot, without the new
  keys (SC-003); the Andy steps and call counts per mission class are as given in the table below (note 05).
- `sync-check.test.mjs`: the `architect` role is registered, and a missing `architect-andy.md` fails (FR-001,
  FR-019).
- **FR-021** is checked by the phase review from the diff:
  `git diff --stat origin/main...HEAD -- vendor packages apps crates contracts` must be empty.
- **FR-018** is checked by the phase review reading the rule in `.claude/agents/triage-tara.md`.
- **FR-004** is procedural (constitution IX) and checked by review of the skill text, not by a test (note 04).

### D11. Operator architecture decision (FR-008, FR-004; fork PLAN-FRESH-1-005 a)

- **Record:** `<feature>/reviews/<stage>/architecture-K-decision.md`, where `<stage>` is `execution`, `phase-N` or
  `landing` and K is the receipt's number. There is at most one per receipt. It holds:
  - the line "Recorded by tooling/speckit/bin/record-gate.sh";
  - the receipt file and the `sha256:<hex>` digest of its committed bytes;
  - a table `| At | Finding | Choice | Operator | HEAD | Note |`, one row per decided `ARCH` id, choice
    `overrule` or `remediate`, operator `human:<id>`.
- **Only the operator creates it,** through `record-gate.sh architecture <stage> <K> <ARCH-id>=<choice>[,…] [note]`:
  - `settings.json` asks the human on every call;
  - no scope role may write the path (D8);
  - the validator requires its adding commit to touch only that file, with record-gate's subject
    `docs(gate): architecture <stage> <K> by the operator`, and refuses any later change (D3). `fold-history.sh`
    keeps that commit, subject included, as a commit by itself (D12).
- **What `record-gate.sh` refuses:**
  - receipt K that is missing, uncommitted or invalid;
  - an id that is not a blocking finding of K, or is named twice;
  - a record that leaves an operator-routed finding of K undecided;
  - an existing record;
  - a note that holds a path the redactor would change.

  The record is committed alone. Its stdout JSON names the file and the ids, never the operator.
- **Validator:** for receipt K it reads the record if present and checks its format, digest and history.
  - An overruled id counts as not blocking, for receipt K only.
  - A `remediate` id stays blocking with the remediate route (exit 2, the fix loop).
  - `operator_required` means an operator-routed id with no decision (exit 4).
  - The outputs gain `overruled` and `remediate` id lists.
- **Andy:** each `*-input` mode lists `decisions`, the paths of the stage's committed decision records. The
  orchestrator passes those paths to Andy as operator facts (FR-004). Andy may cite a record by path. He never copies
  the operator id into a receipt; the validator refuses `human:` in a receipt (D3).
- **Operator id:** it appears only in Markdown flow records (`approvals.md`, decision records). Until triage 011 is
  on main, those rows add `private-repo-ref` hygiene findings like the `approvals.md` row does.

### D12. History folds keep receipt and decision commits (FR-007, FR-008, FR-009)

`/ocelle-run` step 4 folds each approved phase, and `/ocelle-land` step 7 folds the landing range. Without a change,
`fold-history.sh` would merge a receipt or decision-record commit into the next kept commit of the same author, and
D3's added-alone check and D11's subject check would then refuse it on every later gate. `fold-history.sh` therefore
changes, keeping the check on the branch's actual history:

- **Kept commits:** every commit of `<base>..HEAD` that adds a file matching
  `<feature>/reviews/{execution,phase-*,landing}/architecture-*.json` or
  `<feature>/reviews/*/architecture-*-decision.md` joins the keep set, together with its parent, exactly as red
  commits are kept today. The parent closes the group before it, so the commit is rebuilt as a group of one:
  the same tree on a parent with the same tree as before, so it adds only that file; its own message, so the
  record's subject `docs(gate): architecture <stage> <K> by the operator` survives; its author and date.
- **Verification:** for each such commit, the new commit's changed paths (`git diff-tree --no-renames`) and subject
  must equal the old commit's; otherwise the fold reports `ok:false`, exit 1, and HEAD goes back to the old head,
  as for its other checks.
- **Design folds** (`design-triage` to `design-tasks`) rebuild their range as one commit, so a design range that adds
  a receipt or decision record is refused with exit 2 before anything is built.
- The header comment of `fold-history.sh` says so. The receipt files hold no commit SHA of their own commit, so the
  remap step and `history-map.txt` are unchanged.

### Andy's calls per class (spec-check note 05)

These are the minimum calls with one phase and no fix rounds, with the areas each class requires (only the required
ones; every extra area adds one squad lens call, as today). Today's numbers come from `review-plan.mjs plan` on
`main` at `753b212`.

| Class (areas) | Today: one phase / extra phase / fix round | Andy adds | With Andy |
|---|---|---|---|
| feature (none) | 8 / 2 / 2 | lens 1, post-task 1, phase 1, landing 1 | 12 / 3 / 3 |
| architectural (none) | 10 / 2 / 2 | 1 + 1 + 1 + 1 | 14 / 3 / 3 |
| cross-runtime-contract (contract, rust-host, frontend) | 12 / 2 / 2 | 1 + 1 + 1 + 1 | 16 / 3 / 3 |
| governance-security (security) | 10 / 2 / 2 | 1 + 1 + 1 + 1 | 14 / 3 / 3 |
| op classes | unchanged | 0 | unchanged |

Each later squad round costs 3 calls instead of 2 (fresh, architecture, refute). An operator decision record costs
no agent call. `review-plan.test.mjs` pins these numbers.

### Spec-check notes

| Note | Where answered |
|---|---|
| 01 candidate, review-only paths | D2 |
| 02 legacy marker | D1 (committed `architecture_legacy` list; the round marker cannot switch Andy off) |
| 03 stale partial round | D3 (phase only, exit 3, operator recovery); tested in D10 |
| 04 FR-004 untestable | D9 rule text, D10 (procedural, IX) |
| 05 calls per class | table above; `review-plan.test.mjs` |
| 06 which record | D6 (`units.sh` problem line) |
| 07 tests, not runs | D10 |
| 08 `ocelle-` prefix | Constitution Check (VI does not apply) |
| 09 operator id | `approvals.md`, decision records (D11) and triage `decided_by` hold the id; the spec cites them by date |
| 10 FRs without stories | D10 (each FR has a test or review check) |

## Project Structure

### Documentation (this feature)

```text
specs/012-port-architect-andy/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── contracts/
│   ├── architecture-receipt.schema.json   # receipt shape (ocelle-architecture-review/v1)
│   └── cli.md                             # architecture-check.sh / architecture-evidence.mjs modes and exits
└── tasks.md                               # /speckit-tasks
```

### Source code (repository root)

```text
.claude/agents/architect-andy.md                     new (ported)
.claude/agents/triage-tara.md                        FR-018 rule
.claude/settings.json                                allow rule
.claude/skills/ocelle-run/SKILL.md, ocelle-land/SKILL.md
.claude/skills/speckit-squad-lens|story-review|story-fix/SKILL.md   installed copies
.specify/extensions/{squad,story}/..., .specify/workflows/studio-{sdd,plan-squad,story}/   installed copies
tooling/speckit/architecture-review.md               new (ported; procedure, Studio topics, provenance)
tooling/speckit/bin/architecture-evidence.mjs        new (ported)
tooling/speckit/bin/architecture-check.sh            new (ported)
tooling/speckit/bin/review-plan.mjs, scope-check.sh, record-gate.sh, sync-check.mjs, fold-history.sh
tooling/speckit/governance/classes.json              classes, lens, cost, architecture_legacy
tooling/speckit/extensions/squad/scripts/evidence.mjs, round.sh
tooling/speckit/extensions/squad/commands/speckit.squad.lens.md
tooling/speckit/extensions/story/scripts/verdict.sh, units.sh, summary.sh
tooling/speckit/extensions/story/commands/speckit.story.review.md, speckit.story.fix.md
tooling/speckit/workflows/studio-{sdd,plan-squad,story}/workflow.yml
tooling/speckit/test/architecture-evidence.test.mjs  new (ported)
tooling/speckit/test/architecture-gates.test.mjs, review-plan.test.mjs   new (Studio-only)
tooling/speckit/test/sync-check.test.mjs
docs/development-workflow.md, package.json (test:scripts)
```

**Structure decision**: the existing `tooling/speckit` layout. The new code lives in `bin/` beside
`review-plan.mjs`, the same place 161 uses, so a re-sync diffs file to file.

### Proposed phases (for `/speckit-tasks`)

1. **Receipt validator (US1).** `architecture-evidence.mjs` (validator, D2, D3, the decision-record reading of D11),
   `architecture-check.sh` and `architecture-evidence.test.mjs`. Includes `architectureApplies` with the legacy
   list, tested against fixture `classes.json` files in temporary repositories.
2. **Activation, lens and procedure (US2, US6).** `classes.json` (with `architecture_legacy` seeded as D1 says,
   including `specs/012-port-architect-andy`), `review-plan.mjs` and its test, `round.sh`, the `squadStatus` checks,
   `architect-andy.md`, `architecture-review.md` with the Studio topics, the redaction step and the decision-record
   input, the squad lens command, `sync-check.mjs` and its test.
3. **Gates (US3, US4, US5).** The `phase-status --head` option and HEAD default in `architecture-evidence.mjs` and
   `architecture-check.sh` (amendment), `record-gate.sh` (tasks check, `architecture` mode), `verdict.sh`, `summary.sh`,
   `units.sh`, the story review and fix commands, `scope-check.sh`, `settings.json`, `fold-history.sh` (D12), the
   gate tests (with the fold tests of D10).
4. **Orchestration and docs (FR-017 to FR-019).** `/ocelle-run` (with the step 4 fold note), `/ocelle-land` (§4
   order, step 7 and step 8 notes), the three
   workflows, `triage-tara.md`, `docs/development-workflow.md`, `package.json`, the re-rendered installed copies,
   and a green `sync-check`.

## Amendment (operator, 2026-12-22, option a): judged head of `phase-status`

- **Defect.** contracts/cli.md and D6 said `phase-status N` judges the latest receipt against the `head` of the
  phase's latest review round (HEAD when none). `/ocelle-run` step 4.2 runs `phase-input N`, Andy and
  `phase-status N` before Renata writes the next round. From round 2 on, a fresh receipt at HEAD was therefore
  judged against round k-1's older `head` and looked stale.
- **Decision (a).** `phase-status N` judges HEAD by default, which is what `/ocelle-run` needs before review.
  `verdict.sh` and `units.sh` (operator-accepted branch) pass `--head <sha>` with the head of the round they judge:
  the `reviewer-renata` round that binds the receipt, an approved operator round, or the accepted round. D6,
  D10, contracts/cli.md and tasks T020, T024, T026, T028, T033, T035 and the new T042 and T043 carry it.
- **Landing unchanged.** `landing-status` already judges HEAD, and D7 runs it only in the checkout of the candidate:
  after the receipt in §4 step 2, and at the CI wait against the recorded PR head, which is the HEAD that was
  pushed. No caller judges a landing receipt for another commit, so `landing-status` gets no `--head`.
- Phase 1 (closed) implemented the old rule; T042 and T043 change it in phase 3, test-first.

## Complexity Tracking

No constitution violations.
