---
description: "Tasks for 012-port-architect-andy"
---

# Tasks: Architect Andy — independent architecture reviews in the Studio flow

**Input**: Design documents from `specs/012-port-architect-andy/`: [plan.md](plan.md) (D1–D12),
[spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/),
[quickstart.md](quickstart.md).

**Provenance**: ported files come from Ocelle-HQ/ocelle-components `53196e3f0c44a02e12defddb05e8a98fc4751522`; read
the source with `git show 53196e3f:<path>` in a read-only clone. Never write to that repository.

**Tests**: required (governance-security, constitution VIII). Every phase starts with its failing tests committed on
their own (red, `.specify/extensions/story/scripts/red.sh`), then the implementation (green). Tests use only `node:`
built-ins, `git` and `bash` in temporary repositories (research R-8). Fixtures use a synthetic operator id; the real
operator id appears in no file this feature writes outside Markdown flow records.

**Terms**: the spec's "post-task" review is the `execution` stage in the data model, the CLI and these tasks.

**Refinements of plan D1** (from the spec, found by the analysis after tasks): `review-plan.mjs current` and `lenses R` honour `architecture_legacy` (SC-003), and `round.sh` writes no `architecture_review` key and no `architecture` lens for a feature without Andy (US2 scenario 3). T006, T007, T011 and T012 follow these refinements where plan D1 says "class-only" and "`<architectureApplies>`".

**Commits**: a phase's source edits under `tooling/speckit/extensions/` or `tooling/speckit/workflows/` are committed together with their re-rendered installed copies (T018, T033, T040), never alone, so `sync-check.mjs` passes on every commit (SC-004).

**Amendment (operator, 2026-12-22, option a; plan.md "Amendment")**: `phase-status N` judges HEAD by default, and `verdict.sh` and `units.sh` pass `--head <sha>` with the head of the round they judge. Phase 1 (closed) implemented the old rule, so the change is the new phase 3 tasks T042 (tests) and T043 (implementation), numbered after T041 and listed in phase 3 out of numeric order. T020, T024, T026, T028, T033 and T035 are amended to match. Closed tasks are unchanged.

**Organization**: four phases, as the approved plan's "Proposed phases" section sets them. A phase covers one or
more user stories, because the gates of US3 to US5 share one implementation surface.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an incomplete task).
- **[Story]**: the user story the task serves (US1–US6); flow-wide tasks have none.

---

## Phase 1: User Story 1 — Receipt validator (Priority: P1) 🎯 MVP

**Goal**: a fail-closed validator for Andy's receipts and the operator's decision records, with the activation rule.

**Independent test**: `node --test tooling/speckit/test/architecture-evidence.test.mjs` passes, and every FR-007
refusal case has its own test that fails if the case is accepted (SC-001).

### Tests (red first)

- [X] T001 [US1] Write `tooling/speckit/test/architecture-evidence.test.mjs`, starting from the source's test file at `53196e3f`, adapted to Studio. Header comment: provenance commit and adapted seams (research R-1 to R-4). Build temporary git repositories with a fixture `tooling/speckit/governance/classes.json`, a triage record, `.specify/feature.json` and a feature directory, then run the CLI. Cases:
  - **Receipt fields (data-model.md `Architecture receipt.*`):** each FR-007 refusal as its own test. The cases are: missing, duplicate or unknown topic; duplicate key (noncanonical JSON); reviewer not `architect-andy`; `complete` not true; wrong stage, round or phase; stale `head`, `base` or `input_digest`; uncommitted receipt; receipt differing from its committed bytes; gap in the series; `unknown` topic without a blocking finding (data-model.md `Topic assessment.assessment`); operator route marked `note` (data-model.md `Finding.route`, `Finding.severity`); invalid or duplicate `ARCH` id (data-model.md `Finding.id`); a receipt modified or deleted by a later commit; a receipt added together with another file; a receipt whose bytes differ from `redact-sandbox-paths.sh` output; a receipt containing `human:`.
  - **Pass case:** a clean, current, committed receipt passes and prints its digest.
  - **Applicability (plan D1; data-model.md `Class configuration`):** a listed legacy feature, an unlisted feature of an Andy class, an `ops/` feature, an unknown class (exit 2), a malformed or duplicate `architecture_legacy` entry (exit 2). Deleting the round-1 `architecture_review` key changes nothing, tested with one round and with two rounds.
  - **Currency (plan D2):** review-only commits under `<feature>/reviews/` and `knowledge/speckit-flows/runs/` keep a receipt current. A code commit makes it stale.
  - **Stale partial round (plan D3):** an unbound, stale phase receipt makes `phase-input` exit 3. A bound, stale one gives J+1. A stale execution receipt after a `tasks.md` change gives N+1 with exit 0.
  - **Numbering (plan D3):** a phase receipt series stays gap-free across a `human:` operator round.
  - **Decision records (plan D11; data-model.md `Operator architecture decision.*`):**
    - an `overrule` makes the id non-blocking for receipt K only;
    - `remediate` gives exit 2;
    - an undecided operator route gives exit 4;
    - a record is refused when it is edited later, added with another file, binds another digest, names an unknown or non-blocking id, or has the wrong commit subject;
    - no stdout contains the operator id.
  - **Timing (plan Technical Context):** each status mode (`execution-status`, `phase-status 1`, `landing-status`) finishes in under 2 s on the fixture repository (a generous bound to avoid flakes; T041 measures it on this repository).
  - **Landing:** `landing-input` refuses a dirty tree and a candidate that does not include `origin/main`. `landing-status` refuses a base that is not the included `origin/main`.
- [X] T002 [US1] Run `.specify/extensions/story/scripts/red.sh 1` to commit T001 alone as the phase's red commit, and check that the new tests fail on assertions (not on load errors).

### Implementation

- [X] T003 [US1] Create `tooling/speckit/bin/architecture-evidence.mjs`, ported from the source at `53196e3f` (header: provenance and adapted seams), per plan D2, D3 and D11 and [contracts/cli.md](contracts/cli.md):
  - **Receipt checks:**
    - canonical JSON and the receipt fields (data-model.md `Architecture receipt.*`, `Topic assessment.*`, `Finding.*`);
    - the six-topic inventory;
    - the committed-bytes check, and history checks (`git log --diff-filter=A|M|D`) for receipts and decision records;
    - the redaction check (run `tooling/speckit/bin/redact-sandbox-paths.sh` over the committed bytes);
    - the `human:` refusal;
    - a gap-free series per stage, and per phase for phases.
  - **Execution stage:** bound to `evidence.mjs digest tasks` (`sha256:<hex>`).
  - **Freshness:** same content excluding review-only paths (as `story_same_code`). The landing base must be exactly equal.
  - **Applicability:** `architectureApplies(root, feature)` from the class (via the triage record, as `review-plan.mjs` resolves it) and `classes.json` `architecture_legacy` (data-model.md `Class configuration.architecture_legacy`), failing closed.
  - **Modes:** `required`, `execution-input`, `execution-status`, `phase-input N`, `phase-status N`, `landing-input`, `landing-status`, with the exit codes 0, 2, 3, 4 of contracts/cli.md. The `*-input` modes add the `decisions` paths.
  - **Decision records:** read the record (plan D11) to produce `overruled` and `remediate` lists.
  - **git:** run from a fixed system path, as `review-plan.mjs` does.
- [X] T004 [US1] Create `tooling/speckit/bin/architecture-check.sh` (ported; header: provenance). It resolves the current feature from `.specify/feature.json` (`specs/NNN-x` or `ops/NNN-x` inside the repository) and runs `node tooling/speckit/bin/architecture-evidence.mjs <mode> <feature> [phase]`. It does not call `design-evidence.mjs`.
- [X] T005 [US1] Add `tooling/speckit/test/architecture-evidence.test.mjs` to `test:scripts` in `package.json`. Run `npm run test:scripts` and `node --test tooling/speckit/test/architecture-evidence.test.mjs` (green). Then `.specify/extensions/story/scripts/tdd-check.sh 1` runs (the orchestrator runs it at flow step 4.2, not the implementer; review phase 1 round 1, R1-03).

**Checkpoint**: the validator refuses every FR-007 case. Nothing in the flow calls it yet.

---

## Phase 2: User Stories 2 and 6 — Activation, plan lens, profile and procedure (Priority: P2)

**Goal**: Andy is switched on by class with a committed legacy list, reviews the plan as the `architecture` lens,
and has a profile and procedure written for Studio's architecture.

**Independent test**: `review-plan.mjs plan` shows the Andy steps and costs for each mission class and today's bytes
for op classes; `squadStatus` refuses a round without a valid architecture lens; `sync-check.mjs` passes with the
`architect` role.

### Tests (red first)

- [X] T006 [P] [US2] Create `tooling/speckit/test/review-plan.test.mjs`.
  - **Op classes:** the output for every op class equals a frozen snapshot of today's output, with no new keys (SC-003). Capture the snapshot from `main` at `753b212` and write it into the test as a literal.
  - **Mission classes:** each one lists `architecture` in `squad_lenses_round1` and `squad_lenses_later`, lists the three `architect-andy` steps, and has the costs of the plan's "Andy's calls per class" table: 12/3/3, 14/3/3, 16/3/3, 14/3/3 with required areas only. A later squad round costs 3 calls (`agents_per_later_squad_round`).
  - **Legacy features (SC-003):** in a temporary repository, `review-plan.mjs current` for a feature listed in `architecture_legacy` prints the same class, steps and `agents_min_one_phase` as today's output for its class (no Andy lens, steps or keys), and for an unlisted feature of the same class prints the Andy values. `review-plan.mjs lenses R` for a listed feature leaves out `architecture`. A malformed or duplicate `architecture_legacy` entry makes `current` and `lenses R` exit 1.
- [X] T007 [P] [US2] Add `squadStatus` cases to `tooling/speckit/test/architecture-gates.test.mjs` (new file, temporary repositories, plan D1 and D4; data-model.md `Squad round input.architecture_review`, `Architecture lens`). It must refuse:
  - a missing `lens-architecture.json`;
  - a lens with a reviewer other than `architect-andy`;
  - an Andy feature whose latest round has no key or `false`, tested with one round and with two rounds;
  - a listed legacy feature whose latest round lists `architecture`.

  It must accept "legacy round 1, new round 2": an unlisted feature with a key-less round 1 gets key `true` and the lens from `round.sh` in round 2, and passes. A listed one gets no key and no lens, and its `input.json` has exactly today's fields.
- [X] T008 [P] [US6] Extend `tooling/speckit/test/sync-check.test.mjs`: the `architect` role is registered, and a skill naming `architect-andy` without `.claude/agents/architect-andy.md` fails.
- [X] T009 [US2] Run `.specify/extensions/story/scripts/red.sh 2` to commit T006 to T008 as the red commit.

### Implementation

- [X] T010 [US2] Edit `tooling/speckit/governance/classes.json` (plan D1; data-model.md `Class configuration.*`):
  - `architecture_review` on every class;
  - the `architecture` lens description;
  - `agent_cost.architecture_review: 1`;
  - a top-level `architecture_legacy` seeded from the D1 probe. Run `git for-each-ref refs/remotes/origin` and, for each ref and `origin/main`, look for `specs/*/approvals.md` with a `plan` `approve` row. Always list `specs/012-port-architect-andy`. Record the probe's command, date and result in a sibling top-level key `architecture_legacy_comment` (a string) in `classes.json`, not inside the list (a phase fold can drop commit messages). Do not add a feature the probe does not find.
- [X] T011 [US2] Edit `tooling/speckit/bin/review-plan.mjs` (plan D1): for classes with `architecture_review: true`, add the lens, the three `architect-andy` steps, the keys `architecture_review` and `landing_architecture_review`, and the costs. Leave op-class output byte-identical. `current` and `lenses R` resolve the feature against `architecture_legacy` (data-model.md `Class configuration.architecture_legacy`): a listed feature gets its class's plan without Andy, byte-identical to today's (SC-003); `plan <class>` without a feature stays class-only. The listed/unlisted decision uses the same rule as `architectureApplies` (import it, or share one function), so a malformed or duplicate `architecture_legacy` entry makes `current` and `lenses R` exit 1 (fail closed), as the gates do.
- [X] T012 [US2] Edit `tooling/speckit/extensions/squad/scripts/round.sh` (plan D1; data-model.md `Squad round input.architecture_review`). For a feature with Andy (`architecture-check.sh required`), write `"architecture_review": true` into `input.json`. For a feature without Andy, write no key and no `architecture` lens, so its rounds are byte-identical to today's (US2 scenario 3). Fail closed when `required` exits non-zero.
- [X] T013 [US2] Edit `tooling/speckit/extensions/squad/scripts/evidence.mjs` `squadStatus` (plan D1, D4): judge the latest round's key (data-model.md `Squad round input.architecture_review`) and lens list against `architectureApplies`, and require `"reviewer": "architect-andy"` (data-model.md `Architecture lens.reviewer`) on `lens-architecture.json` only.
- [X] T014 [P] [US6] Create `.claude/agents/architect-andy.md`, ported from the source at `53196e3f`, adapted:
  - governing sources: the constitution I-III and IX, `docs/`, `contracts/`, spec and plan, with no ADR directory (FR-012);
  - modes: `lens=architecture` plus the execution, phase and landing receipts;
  - redaction through `tooling/speckit/bin/redact-sandbox-paths.sh` before each commit;
  - decision records read as operator facts, and never copying the operator id;
  - Renata and Vera keep their roles.

  Header: provenance.
- [X] T015 [P] [US6] Create `tooling/speckit/architecture-review.md`, ported from the source's `tooling/speckit/architecture-review.md` at `53196e3f` (header: provenance and adapted seams 1–4). Content:
  - activation by class and legacy list;
  - the six topics, each with its Studio scope and governing source. Name `crates/` (core → hosts direction), the `apps/desktop` and `apps/dashboard` hosts and `apps/storybook`, `packages/mission-ui` (Lit, no I/O), `packages/mission-shell` (Svelte, client port only), `contracts/` (vendored contract, fixtures, generated types on both sides) and `vendor/ocelle` (vendored, never edited in place) (FR-012, SC-005);
  - the plan lens, plus the post-task, phase and landing procedures with the `architecture-check.sh` modes;
  - the receipt shape (contracts/architecture-receipt.schema.json);
  - redaction and decision records (plan D11).
- [X] T016 [US2] Edit `tooling/speckit/extensions/squad/commands/speckit.squad.lens.md`: `lens=architecture` is run by the `architect-andy` profile, reads `tooling/speckit/architecture-review.md`, and adds `"reviewer": "architect-andy"` (data-model.md `Architecture lens.reviewer`).
- [X] T017 [US6] Edit `tooling/speckit/bin/sync-check.mjs`: add `architect` to `PROFILE_ROLES`.
- [X] T018 [US2] Re-render the installed copies of the sources this phase changed (`.specify/extensions/squad/`, `.claude/skills/speckit-squad-lens/`) with `bash tooling/speckit/install.sh`, or with the renderer's exact transformation where `uvx` or the network is unavailable (research R-7), and commit source and copies together (`docs/development-workflow.md`). Add `review-plan.test.mjs` and `architecture-gates.test.mjs` to `test:scripts` in `package.json`. Make T006 to T008 green: `node tooling/speckit/bin/sync-check.mjs` exits 0 and `npm run test:scripts` passes. Then run `.specify/extensions/story/scripts/tdd-check.sh 2`.

**Checkpoint**: new missions of the four classes get Andy's lens in every squad round; op classes are unchanged.

---

## Phase 3: User Stories 3, 4 and 5 — Gates for post-task, phase and landing receipts (Priority: P2/P3)

**Goal**: the tasks gate, the phase verdict, phase completion and landing refuse missing, stale or blocking Andy
evidence; only `record-gate.sh` writes the operator's decision; history folds keep receipt and decision commits.

**Independent test**: `node --test tooling/speckit/test/architecture-gates.test.mjs` and `node --test tooling/speckit/test/architecture-evidence.test.mjs` pass (SC-002; the second with the T042 judged-head cases).

### Tests (red first)

- [X] T019 [US4] Add `record-gate.sh` cases to `tooling/speckit/test/architecture-gates.test.mjs` (plan D5, D11):
  - `tasks approve` and `tasks accept` refuse without a clean, current execution receipt, and `tasks reject` is recorded;
  - `architecture <stage> <K> <ARCH-id>=<choice>` writes the decision record alone with subject `docs(gate): architecture <stage> <K> by the operator`;
  - it refuses a second record, an id that is not a blocking finding of K, a duplicate id, a record leaving an operator-routed id undecided, and a note with a path the redactor would change;
  - stdout never contains the operator id.
- [X] T020 [US3] Add `verdict.sh`, `summary.sh` and `units.sh` cases to `tooling/speckit/test/architecture-gates.test.mjs` (plan D6 and its amendment; data-model.md `Phase review round.architecture_receipt`, `Phase review round.architecture_digest`). Prerequisites: none in this phase. Paths: modifies `tooling/speckit/test/architecture-gates.test.mjs`.
  - **`verdict.sh` refuses** an approval without the two fields, a digest mismatch, a receipt not current for the round's head, a blocking receipt, a round whose `architecture_receipt` is not the receipt `phase-status N --head <round head>` judges, and a `changes_requested` round that leaves out an `ARCH` blocker that is not overruled.
  - **Round 2 at HEAD (amendment):** after a `changes_requested` round 1 and a code fix, a receipt written at HEAD and bound by a `reviewer-renata` round 2 whose `head` is that HEAD gives a valid verdict, although round 1's `head` is older.
  - **Operator rounds:** an operator round between two Andy rounds is accepted. An approved operator round whose latest receipt is blocking, or stale for the operator round's `head`, is refused.
  - **Counting:** `summary.sh` counts `ARCH` blocking rows.
  - **Acceptance:** `units.sh --require-phase N` keeps an operator-accepted phase incomplete and prints `phase N: accepted by the operator but architecture receipt <file> is <state>` when the latest receipt is blocking or stale for the accepted round's `head`, and completes the phase when the receipt is clean and current for that head.
- [X] T021 [US5] Add landing cases (plan D7). `landing-status` refuses:
  - a receipt followed by a later merge of `origin/main`;
  - a receipt followed by a non-review docs commit.
- [X] T022 [P] Add `scope-check.sh` cases (plan D8):
  - role `architecture` accepts all six receipt globs;
  - `review`, `implement`, `planner` and `landing` refuse a receipt;
  - every role refuses `*/reviews/*/architecture-*-decision.md`.
- [X] T023 [P] Add `fold-history.sh` cases (plan D12, one author):
  - a phase fold over a receipt commit and its decision-record commit keeps both as single-file commits, keeps the record's subject, and gives the same `phase-status 1`, `verdict.sh 1` and `units.sh --require-phase 1` results;
  - a landing fold over an execution receipt and its record does the same for `execution-status`;
  - a `design-tasks` fold whose range adds a receipt exits 2 with HEAD unchanged.
- [X] T042 [US3] Add `phase-status` judged-head cases to `tooling/speckit/test/architecture-evidence.test.mjs` (plan D6 amendment, D10; contracts/cli.md "Judged head of `phase-status N`"). Prerequisites: none in this phase (phase 1 is complete). Paths: modifies `tooling/speckit/test/architecture-evidence.test.mjs`. Cases, in temporary repositories:
  - **Default HEAD:** a phase with a review round whose `head` is an older commit, followed by a code commit and a receipt written for HEAD: `phase-status 1` without a flag exits 0 and prints HEAD's full SHA as `head`. A receipt for the older commit, followed by a code commit, makes `phase-status 1` exit 2 with `stale`.
  - **`--head <sha>`:** with the receipt written for an earlier round's head and later code commits, `phase-status 1 --head <that head>` exits 0 and prints the full SHA of that commit, also when `<sha>` is a 7-character prefix.
  - **Stale for the judged head:** `phase-status 1 --head <sha>` exits 2 with `stale` when the receipt's `head` differs from `<sha>` outside review-only paths, and exits 0 when they differ only in `<feature>/reviews/**`.
  - **Not a commit:** `--head` with a non-hex value, an unknown SHA, a tree SHA, a blob SHA, and no value each exit 2 with nothing on stdout.
  - **Other modes:** `--head` on `execution-status`, `phase-input 1` and `landing-status` is a usage error (exit 2).
  - **Wrapper:** `tooling/speckit/bin/architecture-check.sh phase-status 1 --head <sha>` forwards the option (same result as the direct call).
- [X] T024 Run `.specify/extensions/story/scripts/red.sh 3` to commit T019 to T023 and T042 as the red commit. Prerequisites: T019, T020, T021, T022, T023, T042. Paths: none added (commits the test files of those tasks).

### Implementation

- [X] T043 [US3] Change `phase-status` to the judged head of the amendment (plan D6 amendment; contracts/cli.md). Prerequisites: T024. Paths: modifies `tooling/speckit/bin/architecture-evidence.mjs` and `tooling/speckit/bin/architecture-check.sh`.
  - `architecture-evidence.mjs`: parse an optional `--head <sha>` after the phase argument, accepted only for `phase-status` (any other mode: usage error, exit 2). The candidate is the commit `git rev-parse --verify <sha>^{commit}` resolves for a 7 to 64 lowercase hex `<sha>`, else HEAD; a value that is not such a commit exits 2 with nothing on stdout. Remove the lookup of the latest round's `head`. Update the header usage lines.
  - `architecture-check.sh`: forward `--head <sha>` to the validator unchanged, and update its usage comment.
  - Make T042 green; the phase 1 cases stay green.
- [X] T025 [US4] Edit `tooling/speckit/bin/record-gate.sh` (plan D5, D11):
  - for `tasks` with any choice except `reject`, run `architecture-check.sh execution-status` first and refuse on a non-zero exit;
  - add the `architecture <stage> <K> <ARCH-id>=<choice>[,…] [note]` mode, writing `<feature>/reviews/<stage>/architecture-K-decision.md` (data-model.md `Operator architecture decision.*`), committed alone with its subject, with the refusals of D11. Its stdout JSON names the file and ids, never the operator.
- [X] T026 [US3] Edit `tooling/speckit/extensions/story/scripts/verdict.sh` (plan D6 and its amendment). Prerequisites: T043. Paths: modifies `tooling/speckit/extensions/story/scripts/verdict.sh`.
  - for Andy features, check the `reviewer-renata` round's `architecture_receipt` and `architecture_digest` (data-model.md `Phase review round.architecture_receipt`, `Phase review round.architecture_digest`) through `architecture-check.sh phase-status N --head <the round's head>`: the printed `file` and `digest` must equal the two fields, and a blocking receipt (exit 2 with the status JSON) is accepted only when the round is not `approved`;
  - check the operator-round rule: an `approved` operator round needs `architecture-check.sh phase-status N --head <its head>` to exit 0;
  - widen the blocking-row pattern to `(R[0-9]+-[0-9]+|ARCH-[0-9]+)`.
- [X] T027 [P] [US3] Edit `tooling/speckit/extensions/story/scripts/summary.sh`: the same blocking-row pattern.
- [X] T028 [US3] Edit `tooling/speckit/extensions/story/scripts/units.sh`: the operator-accepted branch runs `architecture-check.sh phase-status N --head <head>`, with the `head` of the accepted round (`accepted_round`), for Andy features and reports the problem line of plan D6. Prerequisites: T043. Paths: modifies `tooling/speckit/extensions/story/scripts/units.sh`.
- [X] T029 [P] [US3] Edit `tooling/speckit/extensions/story/commands/speckit.story.review.md` and `speckit.story.fix.md` (plan D9):
  - the review binds `architecture_receipt` and `architecture_digest` (data-model.md `Phase review round.architecture_receipt`, `Phase review round.architecture_digest`) and copies the `ARCH` blockers that are not overruled;
  - the fix handles Andy's remediate findings test-first.
- [X] T030 [P] Edit `tooling/speckit/bin/scope-check.sh` (plan D8): the `receipts` variable with six spelled-out globs, the role `architecture`, the deny lists, and the decision-record glob in `operator` and the deny lists.
- [X] T031 Edit `tooling/speckit/bin/fold-history.sh` (plan D12):
  - keep receipt and decision-record adding commits and their parents;
  - verify the paths and subject of each one after the fold (exit 1 and restore otherwise);
  - refuse a design fold whose range adds one (exit 2);
  - update the header comment.
- [X] T032 [P] Edit `.claude/settings.json`: add `Bash(tooling/speckit/bin/architecture-check.sh:*)` to `allow`, and keep `record-gate.sh` in `ask`.
- [X] T033 Re-render the installed copies of the sources this phase changed (`.specify/extensions/story/`, `.claude/skills/speckit-story-review/`, `.claude/skills/speckit-story-fix/`) as in T018, and commit source and copies together. Make T019 to T023 and T042 green: `node tooling/speckit/bin/sync-check.mjs` exits 0 and `npm run test:scripts` passes. Then run `.specify/extensions/story/scripts/tdd-check.sh 3`.

**Checkpoint**: every gate of FR-013 to FR-016 refuses missing, stale or blocking Andy evidence (SC-002).

---

## Phase 4: Orchestration, triage rule, docs and installed copies (FR-017 to FR-019)

**Goal**: `/ocelle-run`, `/ocelle-land` and the `studio-*` workflows run Andy's steps; installed copies are in sync.

**Independent test**: `node tooling/speckit/bin/sync-check.mjs` exits 0 and `npm run test:scripts` passes; a reader
finds each Andy step in the skills and workflows (quickstart.md §1, §5).

### Tests (red first)

- [X] T034 Extend `tooling/speckit/test/sync-check.test.mjs` or `architecture-gates.test.mjs`. These tests fail until the orchestration and workflow edits are rendered:
  - each of `.specify/workflows/studio-{sdd,plan-squad,story}/workflow.yml` and `.claude/skills/ocelle-{run,land}/SKILL.md` names `architect-andy` and the `architecture-check.sh` mode its stage uses;
  - `.claude/agents/triage-tara.md` contains the FR-018 re-triage rule.

  Then run `.specify/extensions/story/scripts/red.sh 4`.

### Implementation

- [X] T035 Edit `.claude/skills/ocelle-run/SKILL.md` (plan D9):
  - an Andy row in the role table;
  - step 2.4 routes `lens=architecture` to `architect-andy`;
  - step 2.6 gets the post-task step and the operator stop;
  - step 4.2 gets the per-round phase step (`phase-input`, Andy, `phase-status` without `--head`, judged at HEAD before Renata writes the round; operator stop on exit 3 or 4);
  - the step 4 fold note (D12);
  - the independence rule (FR-004): give Andy only stage, round, feature, phase and decision-record paths.
- [X] T036 Edit `.claude/skills/ocelle-land/SKILL.md` (plan D7):
  - the §4 order (retrospective first for every PR, then the Andy landing receipt, then CI and the second `landing-status`);
  - the blocking-finding loop;
  - the step 7 fold note, the step 8 note (receipts and decision records are never redacted) and the handoff check;
  - the legacy-list re-probe for 012.
- [X] T037 [P] Edit `tooling/speckit/workflows/studio-plan-squad/workflow.yml`, `studio-sdd/workflow.yml` and `studio-story/workflow.yml` (plan D9):
  - the architecture lens goes to the architect profile;
  - the post-task step comes before `review-tasks`;
  - Andy's phase step comes before review, with the operator stop.

  Keep `max_iterations` equal to `bounds.json`.
- [X] T038 [P] Edit `.claude/agents/triage-tara.md` (FR-018): architectural impact found in an op means re-triage as a mission.
- [X] T039 [P] Edit `docs/development-workflow.md`:
  - a new "Architecture review" section (classes, stages, receipts, decision records, legacy list, provenance `53196e3f`);
  - the "History folds" line names the kept receipt and decision commits.
- [X] T040 Re-render the installed copies this phase changed (`.specify/workflows/studio-*/` and any other copy `sync-check.mjs` reports) with `bash tooling/speckit/install.sh` where `uvx` and the network are available. Otherwise copy them with the renderer's exact transformation (research R-7). Then run `node tooling/speckit/bin/sync-check.mjs` (exit 0).
- [ ] T041 Make T034 green. Run `npm run test:scripts`, `node tooling/speckit/bin/sync-check.mjs` and `git diff --stat origin/main...HEAD -- vendor packages apps crates contracts` (empty, FR-021), and time each `architecture-check.sh` status mode on this repository (under 2 s; record the times in the phase's review evidence). Then run `.specify/extensions/story/scripts/tdd-check.sh 4`.

**Checkpoint**: the flow runs Andy end to end for new missions; quickstart.md steps 1–6 hold.

---

## Dependencies & execution order

- Phase 1 → Phase 2 → Phase 3 → Phase 4, strictly (`base.sh` refuses a phase while the previous one is incomplete).
- Phase 2 needs the `architecture-check.sh required` mode from Phase 1 (`round.sh`).
- Phase 3 needs the validator (Phase 1) and the classes, lens and profile (Phase 2).
- Phase 4 needs the scripts and commands of Phases 2 and 3 for the rendered copies.
- This feature is listed in `architecture_legacy` from Phase 2, so its own Phases 3 and 4 run without Andy
  (bootstrapping; spec edge case).

## Parallel opportunities

- Phase 2: T006, T007 and T008 (separate test files); T014 and T015 (profile and procedure).
- Phase 3: T022, T023 and T042 (test cases in separate blocks or files); T027, T029, T030 and T032 (separate files). T026 and T028 wait for T043.
- Phase 4: T037, T038 and T039.

## Implementation strategy

- **MVP**: Phase 1. The validator alone proves the receipt contract (US1) without changing any flow behaviour.
- Then activation and the plan lens (Phase 2), which is the first stage new missions reach. Then the gates
  (Phase 3). Then the orchestration (Phase 4), which makes the gates part of the interactive and unattended flow.
