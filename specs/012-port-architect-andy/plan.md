# Implementation Plan: Architect Andy — independent architecture reviews in the Studio flow

**Branch**: `claude/port-architect-andy` | **Date**: 2026-12-21 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/012-port-architect-andy/spec.md`; triage
[`triage/012-port-architect-andy.md`](../../triage/012-port-architect-andy.md) (option b); spec check
[`reviews/spec/check-1.md`](reviews/spec/check-1.md) (clean, 10 notes, all answered in "Spec-check notes" below).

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
`units.sh`, `record-gate.sh`, `/ocelle-land`) instead of 161's design-evidence layer.

Andy runs for the four mission classes. A feature carries the marker in its first squad round, so missions and ops
that started earlier keep their flow.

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
(`sync-check.mjs`); no absolute paths in records (VII); `vendor/`, `packages/`, `apps/`, `crates/` and `contracts/`
are untouched (FR-021).
**Scale/Scope**: about 20 unique files (5 new), plus their installed copies.

## Constitution Check

*GATE: checked before research and again after design.*

| Principle | How the plan meets it | Status |
|---|---|---|
| I-III (boundaries, contracts) | Andy's topics enforce them (FR-012). The port touches no product code or contract. | pass |
| IV, V, VI | No UI. The schema id `ocelle-architecture-review/v1` is not a package, element, event or crate name, so VI does not apply (spec-check note 08). | pass |
| VII hygiene | Receipts hold only repository-relative paths and SHAs. Evidence goes through `redact-sandbox-paths.sh`. | pass |
| VIII test-first, evidence | Each phase starts with red tests. Every gate refuses missing, stale, uncommitted or blocking receipts, and the tests prove it. | pass |
| IX independent review | Andy is a separate profile that never implements or approves. Renata and Vera keep their roles. Depth follows the class (`classes.json`). Reviewer identity stays procedural, as IX states. No amendment. | pass |
| X commits | Signed off, conventional. | pass |
| Quality gates | `sync-check.mjs` stays green with the `architect` role registered. The new tests join `test:scripts`. | pass |

There are no violations, so Complexity Tracking is empty.

## Design

The receipt and CLI contracts are in [contracts/](contracts/), the entities in [data-model.md](data-model.md) and
the decisions with alternatives in [research.md](research.md).

### D1. Activation (FR-010, FR-011; adapted seam 1)

- `classes.json`: each class gets `"architecture_review": true|false`. It is true for `feature`, `architectural`,
  `cross-runtime-contract` and `governance-security`, and false for the op classes. `agent_cost` gains
  `"architecture_review": 1`. The lens catalogue gains `"architecture"` with a description.
- `review-plan.mjs plan`:
  - For a class with Andy, `architecture` joins `squad_lenses_round1` and `squad_lenses_later`, so later rounds
    have `fresh` and `architecture`.
  - Steps are added: "architecture post-task review", "architecture phase review (per phase)" and "architecture
    landing review", all with agent `architect-andy`.
  - The output gains `architecture_review` and `landing_architecture_review`.
  - Cost changes for a class with Andy: `agents_min_one_phase` and `agents_per_extra_phase` each grow by 1, and
    `agents_per_review_fix_round` by 1 (Andy rechecks every round).
  - `squad_lens` calls already count the extra lens.
  - Op classes are byte-identical to today (SC-003). A test compares them with a frozen snapshot.
- **Per-feature marker (spec-check note 02).** `round.sh` writes `"architecture_review": <bool>` into
  `reviews/plan/round-R/input.json`, taken from the class.
  - A feature **has Andy** when its `round-1/input.json` carries `"architecture_review": true`.
  - It is **legacy** when round 1 has no such key: its plan round opened before this feature landed. Ops (no squad)
    are never Andy features.
  - `squadStatus` refuses a round whose `architecture_review` key differs from the class value. It also refuses a
    round whose lens list leaves out `architecture` while the key is true. Removing the marker from a new feature
    is therefore detected; old features are left alone.
- One function, `architectureApplies(root, feature)` in `architecture-evidence.mjs`, answers "does this feature have
  Andy" for every gate. It fails closed: an unreadable `input.json` or a key that is not boolean is an error, never
  "not applicable".

### D2. Candidate and "current" (spec-check note 01)

- A **candidate** is a commit, given by its full SHA.
- A receipt is **current** for candidate C when its `head` has the same content as C, apart from review-only paths.
- **Review-only paths** are `<feature>/reviews/**` and `knowledge/speckit-flows/runs/<feature-name>.md`. These are
  the exclusions `story_same_code` already uses, so verdict freshness and receipt freshness agree.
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
- round series without gaps.

**Stale partial round (spec-check note 03).** An `*-input` mode refuses with exit 3 and the message "stale partial
architecture round: operator recovery" in two cases:

- **Phase:** `architecture-K.json` is committed, the phase has no `round-K.md`, and the receipt is not current for
  the candidate.
- **Execution:** the latest receipt is stale while the tasks gate has not yet been recorded.

The orchestrator stops and asks the operator. No receipt is ever overwritten (FR-009).

`tooling/speckit/bin/architecture-check.sh` resolves the feature from `.specify/feature.json` and calls the
validator. It is the one entry point that the skills, workflows and `settings.json` name.

### D4. Plan lens (US2, FR-013)

- The `architecture` lens file uses the normal lens JSON with `"reviewer": "architect-andy"` added.
- `squadStatus` requires that field on `lens-architecture.json`, and only there. Other lenses are unchanged.
- The squad lens command and `/ocelle-run` send `lens=architecture` to the `architect-andy` profile, and every other
  lens to `lens-lotte`. The scope role is `lens`; its pattern already covers the file.
- Refute, fix and verify are unchanged.

### D5. Post-task receipt (US4, FR-014)

- **Order:** after `/speckit-tasks` and the analysis, Andy writes `reviews/execution/architecture-N.json`, bound to
  the tasks digest. He commits it alone.
- **Gate:** `record-gate.sh tasks approve` runs `architecture-check.sh execution-status` first. When the feature has
  Andy, it refuses unless the latest receipt is current, committed and clean.
- **Blocking findings:** when routed to remediate, Pim fixes the tasks; when routed to operator, the operator
  decides. A new receipt follows, at N+1.
- **Rejecting is still free:** `record-gate.sh tasks reject` is not gated.

### D6. Phase receipt (US3, FR-015)

- **Order:** for round K of phase N, `/ocelle-run` runs `tdd-check.sh N`, then `architecture-check.sh phase-input N`.
  Andy writes `reviews/phase-N/architecture-K.json` for the phase base (`base.sha`) and the current candidate, and
  commits it alone. Renata's review then runs.
- **Renata's round:** the round file (`round-K.md`) gains the frontmatter field
  `architecture_digest: sha256:<hex>`, the digest of the receipt's committed bytes. Its finding table copies each
  blocking `ARCH-NNN` as a blocking row.
- **`verdict.sh N`** for an Andy feature additionally requires that:
  - `architecture-K.json` exists, is committed and is current for the round's `head`;
  - `architecture_digest` equals its digest;
  - an `approved` verdict has a receipt with zero blocking findings.

  Any failure makes the verdict `invalid`.
- **Operator route:** an operator-routed finding makes `phase-status` exit 4 ("operator architecture decision
  required"). The orchestrator asks the operator, and no fix loop runs.
- **Operator acceptance (spec-check note 06).** In `units.sh`, the operator-accepted branch also runs
  `architecture-check.sh phase-status N` for the accepted round. Problems are reported as
  `phase N: accepted by the operator but architecture receipt <file> is <missing|stale|blocking>`.
  - That output is the record that says the acceptance did not clear Andy.
  - The phase stays incomplete, and `--require-phase` and `--require-all` fail.
  - `accept.sh` itself is unchanged: it records a decision, not evidence.

### D7. Landing receipt (US5, FR-016)

- In `/ocelle-land`, step 6 gains an Andy step for features with Andy. It runs after merging main, redaction and
  hygiene. `architecture-check.sh landing-input` requires a clean tree and a candidate that contains
  `origin/main`. Andy writes `reviews/landing/architecture-N.json` (scope role `architecture`).
- Before handoff, `architecture-check.sh landing-status` must exit 0. Blocking findings go through the existing
  landing fold flow, and Andy then writes a fresh receipt.
- For `feature`, this is its only landing review. Renata's landing review still follows `landing_review` in
  `classes.json`, which stays unchanged.

### D8. Scope, permissions, registration (FR-017, FR-019)

- **`scope-check.sh`** gets a new role `architecture`, allowed
  `{specs,ops}/*/reviews/{execution,phase-*,landing}/architecture-*.json`. The receipts are also added to the
  denied lists of `review`, `implement`, `planner` and `landing`, so no other role can write one.
- **`sync-check.mjs`**: `PROFILE_ROLES` gains `architect`.
- **`.claude/settings.json`** gains the allow rule `Bash(tooling/speckit/bin/architecture-check.sh:*)`. The
  validator only reads; receipts are written by the profile.
- **`triage-tara.md`** gains the FR-018 rule: architectural impact found in an op means re-triage as a mission.

### D9. Orchestration and workflows (FR-017)

- **`/ocelle-run`:**
  - the role table gets an Andy row;
  - the step 2.4 lens fan-out routes `architecture` to `architect-andy`;
  - step 2.6 gets the post-task step;
  - step 4.2 gets the per-round phase step and the operator stop;
  - "Rules" gets the independence rule: give Andy only stage, round, feature and phase (FR-004).
- **`/ocelle-land`:** the step 6 Andy step and the handoff check.
- **Workflows:**
  - `studio-plan-squad`: the architecture lens goes to the architect profile;
  - `studio-sdd`: the post-task step before `review-tasks`;
  - `studio-story`: Andy's step before review, plus the operator stop.
- **Commands:**
  - `speckit.squad.lens.md`: `lens=architecture` reads the profile and the procedure;
  - `speckit.story.review.md`: bind the digest and copy the `ARCH` blockers;
  - `speckit.story.fix.md`: Andy's remediate findings are fixed test-first like Renata's.
- **Docs:** `docs/development-workflow.md` gets an "Architecture review" section.
- **Installed copies:** re-rendered with `tooling/speckit/install.sh` where `uvx` and the network are available.
  Otherwise they are copied with the renderer's exact transformation, and `sync-check.mjs` decides.

### D10. Tests (FR-020; spec-check notes 07, 10)

Every gate is proven by a test, not by a recorded run. They all use `node:test` with temporary git repositories and
are added to `test:scripts`.

- `tooling/speckit/test/architecture-evidence.test.mjs`:
  - every refusal case of FR-007, each as its own test (SC-001);
  - applicability (D1), including the legacy case and the tampered marker;
  - the stale-partial stop (D3);
  - review-only commits keep a receipt current (D2).
- `tooling/speckit/test/architecture-gates.test.mjs`:
  - `record-gate.sh tasks approve` refuses without a clean receipt, and allows `reject`;
  - `verdict.sh` refuses an approval without a clean bound receipt;
  - `units.sh` keeps an operator-accepted phase incomplete;
  - `landing-status` refuses (SC-002);
  - `squadStatus` refuses a missing or foreign-reviewer architecture lens and a marker mismatch.
- `tooling/speckit/test/review-plan.test.mjs` (new): op classes are unchanged against a snapshot (SC-003); the Andy
  steps and call counts per mission class are as given in the table below (note 05).
- `sync-check.test.mjs`: the `architect` role is registered, and a missing `architect-andy.md` fails (FR-001,
  FR-019).
- **FR-018 and FR-021** are checked by the phase review from the diff: `git diff --stat main...HEAD -- vendor packages
  apps crates contracts` must be empty. FR-004 is procedural (constitution IX) and checked by review of the skill
  text, not by a test (note 04).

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

Each later squad round costs 3 calls instead of 2 (fresh, architecture, refute). `review-plan.test.mjs` pins these
numbers.

### Spec-check notes

| Note | Where answered |
|---|---|
| 01 candidate, review-only paths | D2 |
| 02 legacy marker | D1 (round-1 `input.json` key) |
| 03 stale partial round | D3 (exit 3, operator recovery); tested in D10 |
| 04 FR-004 untestable | D9 rule text, D10 (procedural, IX) |
| 05 calls per class | table above; `review-plan.test.mjs` |
| 06 which record | D6 (`units.sh` problem line) |
| 07 tests, not runs | D10 |
| 08 `ocelle-` prefix | Constitution Check (VI does not apply) |
| 09 operator id | `approvals.md` and triage `decided_by` hold the id; the spec cites them by date |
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
.claude/agents/architect-andy.md                     new
.claude/agents/triage-tara.md                        FR-018 rule
.claude/settings.json                                allow rule
.claude/skills/ocelle-run/SKILL.md, ocelle-land/SKILL.md
.claude/skills/speckit-squad-lens|story-review|story-fix/SKILL.md   installed copies
.specify/extensions/{squad,story}/..., .specify/workflows/studio-{sdd,plan-squad,story}/   installed copies
tooling/speckit/architecture-review.md               new (procedure, Studio topics, provenance)
tooling/speckit/bin/architecture-evidence.mjs        new
tooling/speckit/bin/architecture-check.sh            new
tooling/speckit/bin/review-plan.mjs, scope-check.sh, record-gate.sh, sync-check.mjs
tooling/speckit/governance/classes.json
tooling/speckit/extensions/squad/scripts/evidence.mjs, round.sh
tooling/speckit/extensions/squad/commands/speckit.squad.lens.md
tooling/speckit/extensions/story/scripts/verdict.sh, units.sh
tooling/speckit/extensions/story/commands/speckit.story.review.md, speckit.story.fix.md
tooling/speckit/workflows/studio-{sdd,plan-squad,story}/workflow.yml
tooling/speckit/test/architecture-evidence.test.mjs, architecture-gates.test.mjs, review-plan.test.mjs   new
tooling/speckit/test/sync-check.test.mjs
docs/development-workflow.md, package.json (test:scripts)
```

**Structure decision**: the existing `tooling/speckit` layout. The new code lives in `bin/` beside
`review-plan.mjs`, the same place 161 uses, so a re-sync diffs file to file.

### Proposed phases (for `/speckit-tasks`)

1. **Receipt validator (US1).** `architecture-evidence.mjs` (validator, D2, D3), `architecture-check.sh` and its
   tests. Includes `architectureApplies` with the legacy marker.
2. **Activation, lens and procedure (US2, US6).** `classes.json`, `review-plan.mjs` and its test, `round.sh`, the
   `squadStatus` checks, `architect-andy.md`, `architecture-review.md` with the Studio topics, the squad lens
   command, `sync-check.mjs` and its test.
3. **Gates (US3, US4, US5).** `record-gate.sh` for tasks, `verdict.sh`, `units.sh`, the story review and fix
   commands, `scope-check.sh`, `settings.json`, the gate tests.
4. **Orchestration and docs (FR-017 to FR-019).** `/ocelle-run`, `/ocelle-land`, the three workflows,
   `triage-tara.md`, `docs/development-workflow.md`, `package.json`, the re-rendered installed copies, and a green
   `sync-check`.

## Complexity Tracking

No constitution violations.
