# Implementation Plan: Stack-specialist implementer profiles with path-based routing

**Branch**: `claude/w1-design-52` | **Date**: 2026-12-21 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/001-stack-specialist-implementers/spec.md` (approved at the spec gate,
`approvals.md`, with SPEC-3-01 and notes SPEC-3-02/3-03 handed to the plan squad; applied in squad round 1, see
`reviews/plan/round-1/fixes-1.md` and `fixes-2.md`; squad round 2 in `reviews/plan/round-2/fixes-1.md`).

## Summary

Replace the fixed rule in `tooling/speckit/bin/route-implementer.mjs` with routing on the paths a phase's tasks name,
driven by a new governance file `tooling/speckit/governance/routing.json` (default `implementer-ivan`, the
implementer set, configured specialists). The known root files live in a separate `root-files.json` that the router
and `review-plan.mjs` both read through one shared module. The script refuses any non-implementer, malformed
configuration or unsafe path token, and in an explicit `--record` mode writes `reviews/phase-N/route.json` (with
the hash of the routed profile's stack section, for amendment windows), which a new story script `route.sh` commits
alone before the phase is implemented, in `/ocelle-run` and in a new `route` step of the engine's `studio-story`
workflow alike, and which pins the profile for the phase's fix rounds and landing fixes; `scope-check.sh` makes it an
anchor no implementer or reviewer may write. Every implementer profile gets one
marked shared contract section that `sync-check` compares byte for byte (with a committed plant), plus a stack
section (specialists) or a general notes section (Ivan). Only `rust-randy` lands in this mission, with its routing
entry (F-2). Stack review lenses (`rust-host`, new `lit`, new `svelte`) and approved area lenses follow the phase
paths and the phase's changed files through `review-plan.mjs phase N`, which the review procedure always applies;
`lit` and `svelte` are also triage areas. A measurement script
reads only committed records (routing records, review rounds, landing records written by `/ocelle-land`, history
maps, a committed remote-signal snapshot) and regenerates `docs/governance/profile-scorecard.md` with sample sizes
and amendment candidates; no gate runs it against the repository's records or decides on its values. This mission's
branch does not create the scorecard or the snapshot: both first appear on the first scorecard gate's own branch
(FR-030, analysis I1, operator option a). Constitution
principle VI gains the screen-by-screen rename permission (1.1.0), applied by the orchestrator in an operator round
(F-1).

## Technical Context

**Language/Version**: Node.js 22 (ES modules, built-ins only) for the `.mjs` tooling; Bash for the Spec Kit extension
scripts, `scope-check.sh` and `fold-history.sh`; Markdown for profiles, procedures and docs.

**Primary Dependencies**: none new. Node built-ins (`node:fs`, `node:path`, `node:child_process`, `node:test`); `git`;
`gh api` (REST, `--method GET` only) only in the scorecard's refresh mode. Spec Kit 1.4.8 extensions are re-rendered
with `tooling/speckit/install.sh` (needs `uvx` and github.com; see research R6).

**Storage**: committed files only: `routing.json`, `root-files.json`, `classes.json` additions,
`reviews/phase-N/route.json`, `reviews/landing/start.sha`, `reviews/landing.json`, and (from the first scorecard
gate's own branch, after this mission) `docs/governance/remote-signals.json`, `docs/governance/profile-scorecard.md`
and `docs/governance/scorecard-approvals.md`.

**Testing**: `node --test` suites under `tooling/speckit/test/`, added to `test:scripts` in `package.json` (runs in the
hygiene gate with no workspace install, class A in CI). Fixture repositories are built in temporary directories by
the tests (git init, commits, folded and squash-merged histories); no network (refresh is tested with a stub `gh`).
The scorecard's tests run the script only with a temporary fixture repository as its working directory, never on the
repository's records (FR-024, FR-030).

**Target Platform**: developer machines and CI runners (Linux, macOS); cloud sessions.

**Project Type**: governance tooling of a monorepo (no product runtime changes).

**Performance Goals**: routing under 1 s per call; scorecard generation under 10 s on the repository's records.

**Constraints**: fail closed on every unreadable or invalid input; deterministic output (no clock time, no absolute
paths, sorted keys and rows); no network outside refresh mode; public-repo hygiene (constitution VII).

**Scale/Scope**: 2 implementer profiles after this mission (4 once `lit-lilly` and `svelte-sven` land), tens of
features and phases.

## Known dependency: operator id in flow records (triage 011)

`npm run hygiene` reports `private-repo-ref` on the operator id that `record-gate.sh` writes into flow records
(today `approvals.md` line 7, `triage/001-stack-specialist-implementers.md` line 13 and `reviews/spec/check-2.md`
line 22; every later gate row adds one). The operator decided not to change these records in this mission
(PLAN-DOCS-HYGIENE-1-001, decision c): a separate governance change, triage 011, allows the operator id in flow
records under `specs/`, `ops/` and `triage/` and in `docs/governance/*-approvals.md` (the last by operator decision
on Q-R2-1, option a, so that the scorecard gate record `docs/governance/scorecard-approvals.md` is covered).
Consequences:

- Until triage 011 is on `main` and `main` is merged into this branch, `npm run hygiene` is red on these flow-record
  lines only. A phase's hygiene check passes when the only findings are `private-repo-ref` on operator-id lines of
  flow records under `specs/`, `ops/` or `triage/`; any other finding fails the phase.
- The scorecard gate record `docs/governance/scorecard-approvals.md` is treated the same way: its operator-id lines
  are a known dependency on triage 011 being on `main`. No phase of this mission writes the file; it is created on a
  scorecard branch cut from `origin/main` after landing, and landing already waits for a full hygiene pass, so a
  scorecard branch's `npm run hygiene` must pass in full. A `private-repo-ref` finding on that file's operator-id
  lines means triage 011 is not on `main`; the scorecard gate then waits for it (no other finding is tolerated).
- After the merge of `main` that brings triage 011, `npm run hygiene` must pass in full; landing waits for it
  (`/ocelle-land` rule 8 requires a passing hygiene run on the final candidate).
- No artifact of this feature writes the operator id as free text.

## Constitution Check

*GATE: checked before research and again after design.*

| Principle | Applies | How the plan complies |
|---|---|---|
| I Screens perform no I/O | no | No screen code changes. `lit-lilly` lands later (F-2); the `lit` lens restates the rule. |
| II Host and app boundaries | no | No host code. `rust-randy`'s stack section restates loopback binding and Host/Origin checks. |
| III Contracts compatible | no | No `contracts/` change. The JSON records in `contracts/` of this feature are flow records, not runtime contracts. |
| IV Accessibility, visual | no | The `lit` lens carries them (it contains `frontend`'s full text). |
| V Ocelle conventions | no | `lit` and `svelte` lenses contain `frontend`'s text (elements over CSS, tokens, no hand-rolled primitives, `studio-*` events). |
| VI Naming | yes | FR-031 amends VI by operator ruling (spec gate record). Phase 9 changes only VI and the version line; the orchestrator applies it in an operator round and `reviewer-renata` reviews it (F-1, decided). |
| VII Public hygiene | yes | Records hold repository-relative paths and SHAs only; the scorecard holds no clock time or host value; the refresh mode stores no tokens; the hygiene scan keeps covering the scorecard and snapshot (test). `npm run hygiene` passes on every phase except for the known operator-id findings in flow records until triage 011 is on `main` and merged (see Known dependency); it must pass in full before landing. The scorecard gate record `docs/governance/scorecard-approvals.md` holds the operator id; triage 011 also allows it in `docs/governance/*-approvals.md` (Q-R2-1, decided: option a), so that file is the same known dependency (no phase of this mission writes it). |
| VIII Test-first | yes | Every behavioural phase starts with a red commit proven by `red.sh`. Already-true behaviour (verdict rejects non-reviewers, missing agent file) gets regression tests (FR-007). Prose-only phases (phase 6 docs and skills, phase 9 constitution) record `tdd-exempt.md` with kind `docs-only`; profile structure is still tested by sync-check. No Rust code, so no `tests/` crate tests and no `rust-inline` exemption. |
| IX Independent review | yes | `reviewer-renata` stays the only reviewer; routing refuses non-implementers, including in a routing record; both flows (`/ocelle-run`, engine `studio-story`) route and record through `route.sh`; phase review lenses come from `review-plan.mjs phase N`, never from the orchestrator; `route.json` is an anchor that the implement and review roles cannot write; the scorecard is never run on the repository's records by a gate script nor decided on (test, FR-024) nor passed to the reviewer for other work (procedural, FR-025). This mission's own phases route to `implementer-ivan` (paths are `tooling/`, `.claude/`, `.specify/`, `docs/`, `package.json`); phase 9 has no implementer. |
| X Signed-off commits | yes | All commits `-s`, conventional, including the orchestrator's `route.json`, constitution, squash-record and scorecard commits. |
| Quality gates | yes | New tests join `test:scripts`; `sync-check` stays green after each phase (installed copies re-rendered in the same phase). |

**Result**: pass. F-1 is decided (operator round; `scope-check.sh` unchanged for it), so the constitution edit does
not go through the `implement` scope.

Re-check after design: pass (no new violations; see Complexity Tracking for the structural additions).

## Project Structure

### Documentation (this feature)

```text
specs/001-stack-specialist-implementers/
├── plan.md              # this file
├── research.md          # decisions R1-R13
├── data-model.md        # records and their fields
├── quickstart.md        # validation scenarios
├── contracts/
│   ├── routing-config.md     # tooling/speckit/governance/routing.json and root-files.json
│   ├── route-cli.md          # route-implementer.mjs CLI and route.json
│   ├── landing-record.md     # reviews/landing.json and landing-record.mjs
│   └── scorecard-cli.md      # profile-scorecard.mjs modes, snapshot and scorecard layout
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
tooling/speckit/
├── governance/
│   ├── routing.json              # NEW: default, implementers, specialists (rust-randy only)
│   ├── root-files.json           # NEW: root_files, read by router and review-plan (via phase-paths.mjs)
│   ├── classes.json              # + lenses lit, svelte (frontend's text + additions); area_paths lit/svelte;
│   │                             #   frontend = packages/** minus the two packages (exclusions); stack_lenses
│   │                             #   (lens names); required any-of group; finding_categories; scorecard settings
│   └── bounds.json               # unchanged
├── bin/
│   ├── lib/phase-paths.mjs       # NEW: tasks.md phase parser, path extraction and normalisation (FR-003),
│   │                             #   glob matcher with `!` exclusions, root-files loader; shared
│   ├── lib/profile-section.mjs   # NEW: stack / general notes section of an agent file and its sha256 (R11, R13);
│   │                             #   shared by the router and the scorecard
│   ├── route-implementer.mjs     # REWRITE: routing, refusals, --record, route.json pinning, profile_section
│   ├── review-plan.mjs           # + `phase <N>` subcommand (area lenses filtered by phase paths); shared matcher;
│   │                             #   any-of required areas
│   ├── record-gate.sh            # + `--approvals docs/governance/<name>-approvals.md` (scorecard gate record)
│   ├── sync-check.mjs            # + check 10: implementer profiles; implementer names accepted in check 9
│   ├── scope-check.sh            # route.json anchor; landing.json denied to implement; roles squash, scorecard
│   │                             #   (scorecard: the two docs/governance/ files + scorecard-approvals.md)
│   ├── fold-history.sh           # keeps and remaps reviews/landing/start.sha
│   ├── landing-record.mjs        # NEW: start/write/squash modes for reviews/landing.json (FR-032); squash
│   │                             #   records the squash SHA and the PR's merged head
│   └── profile-scorecard.mjs     # NEW: measure | generate | check | refresh (FR-016..FR-030)
├── workflows/studio-story/workflow.yml            # + `route` step (route.sh) between base and implement;
│                                                  #   implement and fix get its profile; version 1.1.0
├── extensions/
│   ├── story/scripts/route.sh                     # NEW: route-implementer --record, commits route.json alone
│   ├── story/commands/speckit.story.implement.md  # + optional profile= (must equal route.json)
│   ├── story/commands/speckit.story.fix.md        # + optional profile= (must equal route.json)
│   ├── story/commands/speckit.story.review.md     # always applies `review-plan.mjs phase N` lenses (lenses= only
│   │                                              #   adds); Category and Lens columns; scorecard not an input
│   ├── squad/commands/speckit.squad.lens.md       # lens/area list names lit and svelte
│   ├── triage/commands/speckit.triage.assess.md   # optional followed_up field (FR-028)
│   ├── triage/scripts/status.sh                   # validate followed_up format
│   └── {story,squad,triage}/extension.yml         # version bump in each phase that edits the extension
└── test/
    ├── phase-paths.test.mjs         # NEW
    ├── route-implementer.test.mjs   # REWRITE (cases of SC-001; profile_section; route.sh commits alone)
    ├── studio-story-workflow.test.mjs # NEW: route step between base and implement; implement/fix get its profile
    ├── record-gate.test.mjs         # NEW: --approvals accepts only docs/governance/<name>-approvals.md
    ├── scope-check.test.mjs         # NEW: route.json anchor, landing.json, squash and scorecard roles
    ├── sync-check.test.mjs          # + implementer-profile cases, plant, file/routing-entry consistency
    ├── fixtures/contract-drift/     # NEW: the plant (a drifted rust-randy.md)
    ├── review-plan.test.mjs         # NEW: stack lenses by path and diff (US4), lens texts, any-of areas, area
    │                                #   lenses dropped when no phase path matches (areas [frontend, lit]);
    │                                #   feature records not in the diff half (areas [docs-hygiene])
    ├── verdict.test.mjs             # NEW: regression, implementer reviewer rejected (FR-014)
    ├── fold-history.test.mjs        # NEW: start.sha kept and remapped
    ├── triage-status.test.mjs       # NEW: triage status.sh followed_up format check (FR-028)
    ├── landing-record.test.mjs      # NEW: ranges incl. next base (SPEC-3-01), landing bucket, squash checks
    │                                #   (merge-tree head check; main advanced before the squash); followed_up copy
    ├── profile-scorecard.test.mjs   # NEW: squash-merged fixture history, determinism, check, refresh (stub gh)
    └── guard-rails.test.mjs         # NEW: no gate runs the scorecard on the repository or reads its values;
                                     #   scope-check's scorecard role entry is the one allowed mention

.specify/extensions/{story,squad,triage}/   # re-rendered copies (install.sh), kept in sync by sync-check
.specify/workflows/studio-story/workflow.yml, .specify/workflows/workflow-registry.json   # re-rendered (install.sh)
.claude/skills/speckit-*/SKILL.md           # re-rendered skill copies of the edited commands
.claude/agents/
├── implementer-ivan.md          # restructured: shared contract markers + General notes
├── rust-randy.md                # NEW
└── triage-tara.md               # area list names lit and svelte
.claude/skills/ocelle-run/SKILL.md      # routing via route.sh, fix rounds from route.json, no lenses= to the
                                        #   reviewer, scorecard steps
.claude/skills/ocelle-land/SKILL.md     # landing fixes from route.json, no lenses= to phase reviews; landing
                                        #   record start/write/squash (with merged head) steps
docs/development-workflow.md            # profiles table, routing (both flows), lenses and areas, records
docs/governance/profile-scorecard.md    # written by generate on the first scorecard gate's branch (not in this mission)
docs/governance/remote-signals.json     # written by refresh on the first scorecard gate's branch (not in this mission)
.specify/memory/constitution.md         # VI amendment, 1.1.0 (operator round, F-1)
docs/governance/scorecard-approvals.md  # created by record-gate.sh at the first scorecard gate (not in this mission)
package.json                            # test:scripts gains the new suites
```

**Structure Decision**: everything stays inside the existing governance tooling (`tooling/speckit/`) and its installed
copies; one new library module (`bin/lib/phase-paths.mjs`) is shared by the router and `review-plan.mjs` so both read
phase paths, root files and patterns the same way. Data that decides routing lives in `routing.json`; data that
decides lenses and categories stays in `classes.json`; the root files, which both need, live in `root-files.json`
(PLAN-CORRECTNESS-1-006, option a), so routing data never changes a lens (FR-013) and `review-plan.mjs` never reads
`routing.json`.

## Phasing (input for /speckit-tasks)

Every phase below touches only `tooling/`, `.claude/`, `.specify/`, `docs/` or `package.json` (phase 9 the
constitution), so the router sends phases 1-8 to `implementer-ivan` (`unmatched`); no phase of this mission is a
specialist phase. Each phase lists its prerequisite phase and the paths it adds (A), modifies (M) or deletes (D).
A phase that edits an extension command bumps that extension's `extension.yml` version and re-renders with
`tooling/speckit/install.sh`, which rewrites the copies under `.specify/extensions/<ext>/` and
`.claude/skills/speckit-<ext>-*/SKILL.md`.

1. **Foundation** (prerequisite: none). Red first: `phase-paths.test.mjs` (phase parsing, extraction rules of FR-003,
   normalisation and `..` refusal, `!` exclusion patterns, `root-files.json` validity). A
   `tooling/speckit/governance/routing.json` (default, implementers, no specialists yet), A
   `tooling/speckit/governance/root-files.json`, A `tooling/speckit/bin/lib/phase-paths.mjs`, A
   `tooling/speckit/test/phase-paths.test.mjs`, M `package.json`. No behaviour change to routing yet.
2. **US1 + US2 routing (P1, MVP)** (prerequisite: 1). Red first: rules, refusals (including each validity rule of
   `contracts/routing-config.md` and of `root-files.json`, unsafe tokens, a `route.json` naming `reviewer-renata`),
   `--record`, disagreement refusal, `profile_section` in the line and record (hash of a fixture profile's stack
   section; `null` without one; `--record` refuses when the agent file differs from HEAD; US1 s13), `route.sh` (commits
   `route.json` alone and signed off, commits nothing when the record exists or the router refuses), the
   `studio-story` workflow (`studio-story-workflow.test.mjs`: a `route` step running `route.sh` after `base` and
   before `implement`; `implement` and `fix` pass `profile={{ steps.route.output.data.profile }}`; US1 s12);
   regression tests for the missing-agent refusal; scope-check tests that the implement and review roles cannot
   write `reviews/phase-N/route.json`. M `tooling/speckit/bin/route-implementer.mjs`, A
   `tooling/speckit/bin/lib/profile-section.mjs`, M `tooling/speckit/test/route-implementer.test.mjs`, M
   `tooling/speckit/bin/scope-check.sh`, A `tooling/speckit/test/scope-check.test.mjs`, A
   `tooling/speckit/extensions/story/scripts/route.sh`, M
   `tooling/speckit/extensions/story/commands/speckit.story.implement.md` and
   `tooling/speckit/extensions/story/commands/speckit.story.fix.md` (optional `profile=`, refused unless equal to
   `route.json`'s profile; then follow `.claude/agents/<p>.md`), M `tooling/speckit/extensions/story/extension.yml`,
   M `tooling/speckit/workflows/studio-story/workflow.yml` (`route` step; version 1.1.0), A
   `tooling/speckit/test/studio-story-workflow.test.mjs`, M re-rendered `.specify/extensions/story/**`,
   `.specify/workflows/studio-story/workflow.yml`, `.specify/workflows/workflow-registry.json`,
   `.claude/skills/speckit-story-implement/SKILL.md`, `.claude/skills/speckit-story-fix/SKILL.md`, M `package.json`
   (PLAN-FRESH-2-004, PLAN-FRESH-2-005 option a).
3. **US3 shared contract (P1)** (prerequisite: 1). Red first: sync-check cases (drift, missing section, frontmatter,
   headings, a specialist file without its routing entries and an entry without its file, implementer names in
   check 9). M `.claude/agents/implementer-ivan.md` (markers, General notes), M `tooling/speckit/bin/sync-check.mjs`
   (check 10, check 9), M `tooling/speckit/test/sync-check.test.mjs`, A
   `tooling/speckit/test/fixtures/contract-drift/rust-randy.md`.
4. **US5 rust-randy (P2)** (prerequisites: 2, 3). Red first: routing test against the real config (a Rust-only phase
   routes to `rust-randy`). A `.claude/agents/rust-randy.md`, M `tooling/speckit/governance/routing.json` (entry in
   the same phase, FR-002, US5 s7), M `tooling/speckit/test/route-implementer.test.mjs`.
5. **US4 stack lenses and areas (P2)** (prerequisites: 1, 4). Red first: `review-plan.test.mjs` (US4 s1-s3, s5-s9,
   s11:
   stack lenses by tasks paths and by `git diff --name-only <base.sha>..HEAD`, cross-runtime-contract mission-ui
   phase, a feature with areas `[frontend, lit]` whose mission-ui-only phase gets `lit` and not `frontend`, an
   approved area lens without `area_paths` kept, an approved area lens whose paths match a changed file kept, areas
   `[docs-hygiene]` with a phase whose tasks and diff touch only `crates/**` plus its own `tasks.md` tick and a
   review record gets no `docs-hygiene` (feature-record paths dropped from the diff half, PLAN-FRESH-3-002 option a),
   `packages/new-pkg/x.ts` suggests `frontend`, each new lens text contains `frontend`'s clauses, `stack_lenses`
   names exist in `area_paths`) and `verdict.test.mjs` (regression, FR-014). M
   `tooling/speckit/governance/classes.json`, M `tooling/speckit/bin/review-plan.mjs` (`phase N` drops an approved
   area lens whose `area_paths` match no phase path, PLAN-FRESH-2-007 option b; drops `specs/**` and `ops/**` from
   the diff half of P, PLAN-FRESH-3-002 option a), A
   `tooling/speckit/test/review-plan.test.mjs`, A `tooling/speckit/test/verdict.test.mjs`, M
   `tooling/speckit/extensions/story/commands/speckit.story.review.md` (always applies the lenses of
   `review-plan.mjs phase N`; a passed `lenses=` only adds to them, PLAN-FRESH-2-003), M
   `tooling/speckit/extensions/story/extension.yml`, M
   `tooling/speckit/extensions/squad/commands/speckit.squad.lens.md`,
   M `tooling/speckit/extensions/squad/extension.yml`, M `.claude/agents/triage-tara.md`, M re-rendered
   `.specify/extensions/story/**`, `.specify/extensions/squad/**`, `.claude/skills/speckit-story-review/SKILL.md`,
   `.claude/skills/speckit-squad-lens/SKILL.md`, M `package.json`. The hand-off text (the procedure always computes
   the lenses) is verified by review (FR-015).
6. **US6 docs and flow skills (P2)** (prerequisites: 2, 4, 5). Docs-only; `tdd-exempt.md` kind `docs-only`. M
   `docs/development-workflow.md` (profile table, routing, `route.json`, lenses and areas incl. the class table and
   the lens list, removes "#52 adds stack routing"; the workflow engine routes and records through its `route` step
   like `/ocelle-run`), M `.claude/skills/ocelle-run/SKILL.md` (§ 4.1: `$S/route.sh N` after `base.sh`, which runs
   `--record` and commits `route.json` alone before delegating; fix rounds from `route.json`; § 4.2: "review phase
   N" passes no `lenses=`, the review procedure computes them, PLAN-FRESH-2-003; names only landed profiles), M
   `.claude/skills/ocelle-land/SKILL.md` (rule 4 and step 5: landing fixes of a recorded phase from `route.json`,
   never re-routed, and their `reviewer-renata` rounds pass no `lenses=`; removes "today `implementer-ivan`").
   sync-check green.
7. **US7 measurement (P3)** (prerequisites: 2, 5, 6; phase 7 edits the skills phase 6 rewrites). Red first:
   `landing-record.test.mjs` (two-phase fixture of
   SPEC-3-01, landing bucket, merge excluded, squash refuses a SHA not on `main` or with two parents, and a `<head>`
   that is malformed, not a commit, or unrelated to the squash content (`git merge-tree --write-tree <sha>^ <head>`
   conflicts or writes another tree; neither SHA recorded); a fixture where `main` advances between the branch's
   last merge of `main` and the squash records both `squash` and `head`, PLAN-FRESH-3-001 option a; `head`
   recorded; `write` copies `followed_up` from the triage record into `landing.json`, US7 s11, FR-028),
   `fold-history.test.mjs` (start.sha kept and remapped), `triage-status.test.mjs` (the triage `status.sh` accepts a
   record without `followed_up` and one with a valid `<feature-dir>/phase-<N>` list, and rejects a malformed value,
   FR-028), `record-gate.test.mjs` (`--approvals
   docs/governance/scorecard-approvals.md` writes the header and the row there and commits only that file; any other
   path, a `..` or a feature's `approvals.md` passed as `--approvals` is refused; without the option the row goes to
   the current feature as today), scope-check cases (implement cannot write `reviews/landing.json`; role `squash`
   allows the current feature's `reviews/landing.json` and `approvals.md` and refuses another feature's; role
   `scorecard` allows exactly `docs/governance/profile-scorecard.md`, `docs/governance/remote-signals.json` and
   `docs/governance/scorecard-approvals.md` and refuses any feature's `approvals.md`), `profile-scorecard.test.mjs`
   (US7 s1-s18, refresh argv with a stub `gh`, including a rerun on a landing record's `head` counted in the
   unattributed row). A `tooling/speckit/bin/landing-record.mjs`, A `tooling/speckit/test/landing-record.test.mjs`,
   M `tooling/speckit/bin/fold-history.sh`, A `tooling/speckit/test/fold-history.test.mjs`, A
   `tooling/speckit/test/triage-status.test.mjs`, M
   `tooling/speckit/bin/record-gate.sh` (`--approvals`, PLAN-FRESH-2-002 option a), A
   `tooling/speckit/test/record-gate.test.mjs`, M
   `tooling/speckit/bin/scope-check.sh`, M `tooling/speckit/test/scope-check.test.mjs`, M
   `tooling/speckit/extensions/triage/commands/speckit.triage.assess.md`, M
   `tooling/speckit/extensions/triage/scripts/status.sh`, M `tooling/speckit/extensions/triage/extension.yml`, M
   `tooling/speckit/extensions/story/commands/speckit.story.review.md` (`Category` and `Lens` columns), M
   `tooling/speckit/extensions/story/extension.yml`, M re-rendered `.specify/extensions/triage/**`,
   `.specify/extensions/story/**`, `.claude/skills/speckit-triage-assess/SKILL.md`,
   `.claude/skills/speckit-story-review/SKILL.md`, M `tooling/speckit/governance/classes.json`
   (`finding_categories`, `scorecard`), A `tooling/speckit/bin/profile-scorecard.mjs`, A
   `tooling/speckit/test/profile-scorecard.test.mjs`, M `.claude/skills/ocelle-land/SKILL.md` (start, write, squash
   steps; squash on a short branch from `origin/main`, gate row first, `squash <dir> <sha> <head>` with the PR's
   merged head, `squash` role; § 5 verifies the squash with `git merge-tree --write-tree <sha>^ <head>` instead of
   "the squash holds the PR's final tree", PLAN-FRESH-3-001 option a), M `.claude/skills/ocelle-run/SKILL.md` (scorecard: operator gate, then a short branch
   from `origin/main` whose first commit is `record-gate.sh --approvals docs/governance/scorecard-approvals.md
   scorecard approve`, then refresh and generate, `scorecard` role; no row on the running feature's branch; a short
   description of the landing record and its `squash` step), M `docs/development-workflow.md` (the landing record
   and `followed_up`, the `Category` and `Lens` columns, the `squash` and `scorecard` roles and the scorecard gate,
   FR-015), M `package.json`. The scorecard is tested on fixtures only; the phase runs no `generate`, `check` or `refresh`
   against the repository and adds neither `docs/governance/` file.
8. **US8 candidates and guard rails (P3)** (prerequisite: 7). Red first: candidate and window cases (US8 s1, s2,
   s5-s8; windows by `route.json` `profile_section` through `bin/lib/profile-section.mjs`, with a fixture whose
   amendment lands on `main` between a feature's fork and its squash, and a hash that matches no window) and
   `guard-rails.test.mjs` (R12, with plants: a workflow mention, `profile-scorecard.mjs check` appended to
   `hygiene`, a `cat docs/governance/remote-signals.json` line in a copy of `scope-check.sh`; and the positive case
   that `scope-check.sh` with its `scorecard` role entry passes, PLAN-FRESH-2-001). M
   `tooling/speckit/bin/profile-scorecard.mjs`, M
   `tooling/speckit/test/profile-scorecard.test.mjs`, A `tooling/speckit/test/guard-rails.test.mjs`, M
   `.claude/skills/ocelle-run/SKILL.md` ("After a run", FR-023, FR-025), M
   `tooling/speckit/extensions/story/commands/speckit.story.review.md` (FR-025), M
   `tooling/speckit/extensions/story/extension.yml`, M re-rendered `.specify/extensions/story/**`,
   `.claude/skills/speckit-story-review/SKILL.md`, M `docs/development-workflow.md` (the amendment-candidate rule
   and its windows in the scorecard section, FR-015, FR-023), M `package.json`. Fixtures only, as in phase 7: no
   `generate`, `check` or `refresh` against the repository.
9. **US9 constitution VI (P3)** (prerequisite: none; runs last). Operator round (F-1, decided): the orchestrator does
   not run the router and delegates to no implementer, so the phase has no `route.json` and the scorecard lists it as
   unattributed. No principle VI wording is fixed before phase 9 (A1, option a). In the phase 9 operator round the
   orchestrator drafts wording that meets FR-031, shows it to the operator, records the operator round with the
   wording the operator approves then, applies that wording in a commit of its own (M
   `.specify/memory/constitution.md`: principle VI and the version line only), records `tdd-exempt.md` kind
   `docs-only`, and `reviewer-renata` checks the applied text against FR-031 and US9.
   `scope-check.sh` is not changed for this.

## Known inputs for the plan squad (applied in round 1)

- **SPEC-3-01 (blocking at the spec gate, operator: fix in the squad)**: applied. spec.md § Words "Phase commit
  range" now ends phase N at and including phase N+1's base commit; US7 s15 is the two-phase fixture case. Research
  R8 and `contracts/landing-record.md` compute ranges that way.
- **SPEC-3-02 (note)**: applied. The last phase ends at `reviews/landing/start.sha`; later commits go to a landing
  bucket no phase counts (spec § Words "Landing bucket", FR-032, research R8); `fold-history.sh` keeps and remaps
  start.sha so the boundary survives the landing fold (PLAN-CORRECTNESS-1-001).
- **SPEC-3-03 (note)**: applied. FR-012 now states that the narrowing applies to triage area suggestion, that `lit`
  and `svelte` become triage areas and plan-squad lenses, and how `cross-runtime-contract`'s required frontend area
  is met (research R5).

## Fork decisions

- **F-1: who edits the constitution.** Decided (operator, 2026-12-21): option (a). Phase 9 is an operator round: the
  orchestrator drafts principle VI wording that meets FR-031, the operator approves it in that round, the
  orchestrator applies the approved wording in a commit of its own, and `reviewer-renata` checks it against FR-031
  and US9. `scope-check.sh` is not changed for this.
- **A1: when the principle VI wording is fixed.** Decided (operator answer relayed by the orchestrator session,
  2026-12-21, analysis finding A1): option (a). No wording is fixed before phase 9; in the phase 9 operator round the
  orchestrator drafts wording that meets FR-031, shows it to the operator, and records and applies the wording the
  operator approves then; `reviewer-renata` then checks the applied text against FR-031 and US9.
- **F-2: whether `lit-lilly` and `svelte-sven` land in this mission.** Decided (operator, 2026-12-21): option (a).
  Only `rust-randy` lands in this mission; each of the others lands later in its own change, together with its
  routing entry (FR-002). The sequencing is the operator's decision on this fork; it rests on no other plan.
- **I1: the scorecard files on the feature branch.** Decided (operator answer relayed by the orchestrator session,
  2026-12-21, analysis finding I1): option (a), FR-030 stays strict. This mission's branch does not create
  `docs/governance/profile-scorecard.md` or `docs/governance/remote-signals.json`; both first appear on the first
  scorecard gate's own branch, written by `refresh` and `generate` after the operator gate under the `scorecard`
  role. Phases 7 and 8 test the scorecard on fixtures only.
- Squad round 1 forks (PLAN-CORRECTNESS-1-004, -005, -006, -007, -009, PLAN-FRESH-1-005, -009, PLAN-SECURITY-1-001,
  -002, -005, PLAN-DOCS-HYGIENE-1-001) are applied as decided in `reviews/plan/round-1/refute.md`; see
  `reviews/plan/round-1/fixes-1.md`.
- **Operator-accepted refinements of round-1 fork decisions** (operator answer relayed by the orchestrator session,
  2026-12-21). The operator explicitly accepted these as refinements of the options chosen in
  `reviews/plan/round-1/refute.md`; they are not drift from those decisions:
  - Round-1 fork 3, PLAN-CORRECTNESS-1-006 option (a), named `classes.json` as the home of the root files; the plan
    puts them in `tooling/speckit/governance/root-files.json`, read by the router and `review-plan.mjs` through
    `bin/lib/phase-paths.mjs` (research R1, Complexity Tracking).
  - Round-1 fork 4, PLAN-CORRECTNESS-1-007 option (b): the class's required `frontend` area is satisfied by any one of
    `frontend`, `lit` or `svelte` (a nested any-of group in `required_areas`), and only the members the feature holds
    become lenses (FR-012, research R5).
  - Round-1 fork 11, PLAN-SECURITY-1-005 option (b): the squash-record and scorecard updates reach `main` through
    explicit operator gates and pull requests whose commits pass narrow `scope-check.sh` roles (`squash`,
    `scorecard`) (FR-030, FR-032, research R8, R9). Round 2 moved the scorecard gate's row into the scorecard branch
    (PLAN-FRESH-2-002, below); the roles stay narrow.
- **Operator-accepted refinements of round-2 fork decisions** (operator answer relayed by the orchestrator session,
  2026-12-21). The operator confirmed these as written; they are not drift from the options chosen in
  `reviews/plan/round-2/refute.md`:
  - D1, PLAN-FRESH-2-005 option (a): `speckit.story.implement` and `speckit.story.fix` take an optional `profile=`,
    and when given it must equal `route.json`'s `profile` (the command refuses otherwise); the `studio-story` engine
    steps pass it from the `route` step (FR-001, FR-027, research R13, phase 2).
  - D2, PLAN-FRESH-2-007 option (b): `review-plan.mjs phase N` also drops a class-required area (including a member
    of an any-of group) whose `area_paths` match no phase path; the class's own `review_lenses` always stay
    (FR-013, research R5, phase 5).
- **Squad round 2 forks** (decisions in `reviews/plan/round-2/refute.md`):
  - PLAN-FRESH-2-002, option (a): the scorecard branch carries its own gate row in
    `docs/governance/scorecard-approvals.md`, written by `record-gate.sh --approvals` as its first commit; no
    feature's `approvals.md` holds it (spec § Words gate rows rule, FR-030, research R9, phase 7).
  - PLAN-FRESH-2-005, option (a): the engine's `studio-story` workflow gains a `route` step (`route.sh`, record mode
    and the alone-commit) whose profile its `implement` and `fix` steps use (FR-001, FR-027, research R13, phase 2).
  - PLAN-FRESH-2-007, option (b): `review-plan.mjs phase N` drops an approved area lens whose `area_paths` match none
    of the phase's paths; US4 s2 stays unconditional (FR-013, US4 s9, research R5, phase 5).
- **Squad round 3 forks** (decisions in `reviews/plan/round-3/refute.md`):
  - PLAN-FRESH-3-001, option (a): `landing-record.mjs squash` and `/ocelle-land` § 5 accept the merged head when
    `git merge-tree --write-tree <sha>^ <head>` succeeds without conflicts and writes the squash commit's tree, so
    a head is recorded when `main` moved after the branch's last merge of `main`; no up-to-date-branch rule is added
    (FR-032, research R8, data-model, contracts/landing-record.md, phase 7).
  - PLAN-FRESH-3-002, option (a): `review-plan.mjs phase N` drops `specs/**` and `ops/**` from the diff half of P,
    for stack lenses and approved-area matching (FR-013, US4 s11, research R5, quickstart § 5, phase 5).

## Open questions for the operator

None open.

- **Q-R2-1: the operator id in the scorecard gate record.** Decided (operator answer relayed by the orchestrator
  session, 2026-12-21): option (a). Triage 011, a separate governance change, also allows the operator id in
  `docs/governance/*-approvals.md`. The scorecard gate record stays at `docs/governance/scorecard-approvals.md`; the
  accepted `--approvals` pattern (research R9) and the `scorecard` role (phase 7) are unchanged. Its hygiene result
  is the same known dependency on triage 011 being on `main` as the other operator-id lines (Known dependency).

## Complexity Tracking

| Addition | Why needed | Simpler alternative rejected because |
|---|---|---|
| Separate `routing.json` instead of more keys in `classes.json` | FR-013 requires the routing entries to be kept apart from the lens patterns, and the router must refuse a malformed config without parsing unrelated class data | One file would let a routing edit change a lens and make the refusal rules depend on class parsing |
| Separate `root-files.json` | Router and `review-plan.mjs` must see the same phase paths (FR-003), and `review-plan.mjs` must not read routing entries | Root files in `routing.json` make `review-plan.mjs` read the routing file; in `classes.json` they make the router parse class data |
| Committed remote-signal snapshot | FR-030: generation must be deterministic and offline | Reading the GitHub API during generation makes check mode depend on the network and time |
| Two new `scope-check.sh` roles (`squash`, `scorecard`) | PLAN-SECURITY-1-005 (b): the post-merge landing-record and scorecard commits reach `main` without a triage record, so their file set must be enforced | A triage record per refresh adds a full flow for a generated file |
| `record-gate.sh --approvals` and `docs/governance/scorecard-approvals.md` | PLAN-FRESH-2-002 (a): a scorecard gate row in a running feature's `approvals.md` stales that feature's last approval and ties the scorecard to an unrelated feature | Excluding `approvals.md` from review freshness (option b) changes the story extension's freshness rule for every feature |
| Story script `route.sh` | PLAN-FRESH-2-005 (a): the engine's shell step and `/ocelle-run` must record and commit the routing record the same way | Committing by hand in `/ocelle-run` and inline shell in the workflow would give two copies of the custody rule |
