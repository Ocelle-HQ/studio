# Implementation Plan: Stack-specialist implementer profiles with path-based routing

**Branch**: `claude/w1-design-52` | **Date**: 2026-12-21 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/001-stack-specialist-implementers/spec.md` (approved at the spec gate,
`approvals.md`, with SPEC-3-01 and notes SPEC-3-02/3-03 handed to the plan squad; applied in squad round 1, see
`reviews/plan/round-1/fixes-1.md` and `fixes-2.md`).

## Summary

Replace the fixed rule in `tooling/speckit/bin/route-implementer.mjs` with routing on the paths a phase's tasks name,
driven by a new governance file `tooling/speckit/governance/routing.json` (default `implementer-ivan`, the
implementer set, configured specialists). The known root files live in a separate `root-files.json` that the router
and `review-plan.mjs` both read through one shared module. The script refuses any non-implementer, malformed
configuration or unsafe path token, and in an explicit `--record` mode writes `reviews/phase-N/route.json`, which
`/ocelle-run` commits alone before delegating and which pins the profile for the phase's fix rounds and landing
fixes; `scope-check.sh` makes it an anchor no implementer or reviewer may write. Every implementer profile gets one
marked shared contract section that `sync-check` compares byte for byte (with a committed plant), plus a stack
section (specialists) or a general notes section (Ivan). Only `rust-randy` lands in this mission, with its routing
entry (F-2). Stack review lenses (`rust-host`, new `lit`, new `svelte`) follow the phase paths and the phase's
changed files through `review-plan.mjs phase N`; `lit` and `svelte` are also triage areas. A measurement script
reads only committed records (routing records, review rounds, landing records written by `/ocelle-land`, history
maps, a committed remote-signal snapshot) and regenerates `docs/governance/profile-scorecard.md` with sample sizes
and amendment candidates; no gate runs it against the repository's records or decides on its values. Constitution
principle VI gains the screen-by-screen rename permission (1.1.0), applied by the orchestrator in an operator round
(F-1).

## Technical Context

**Language/Version**: Node.js 22 (ES modules, built-ins only) for the `.mjs` tooling; Bash for the Spec Kit extension
scripts, `scope-check.sh` and `fold-history.sh`; Markdown for profiles, procedures and docs.

**Primary Dependencies**: none new. Node built-ins (`node:fs`, `node:path`, `node:child_process`, `node:test`); `git`;
`gh api` (REST, `--method GET` only) only in the scorecard's refresh mode. Spec Kit 1.4.8 extensions are re-rendered
with `tooling/speckit/install.sh` (needs `uvx` and github.com; see research R6).

**Storage**: committed files only: `routing.json`, `root-files.json`, `classes.json` additions,
`reviews/phase-N/route.json`, `reviews/landing/start.sha`, `reviews/landing.json`,
`docs/governance/remote-signals.json`, `docs/governance/profile-scorecard.md`.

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
records under `specs/`, `ops/` and `triage/`. Consequences:

- Until triage 011 is on `main` and `main` is merged into this branch, `npm run hygiene` is red on these flow-record
  lines only. A phase's hygiene check passes when the only findings are `private-repo-ref` on operator-id lines of
  flow records under `specs/`, `ops/` or `triage/`; any other finding fails the phase.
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
| VII Public hygiene | yes | Records hold repository-relative paths and SHAs only; the scorecard holds no clock time or host value; the refresh mode stores no tokens; the hygiene scan keeps covering the scorecard and snapshot (test). `npm run hygiene` passes on every phase except for the known operator-id findings in flow records until triage 011 is on `main` and merged (see Known dependency); it must pass in full before landing. |
| VIII Test-first | yes | Every behavioural phase starts with a red commit proven by `red.sh`. Already-true behaviour (verdict rejects non-reviewers, missing agent file) gets regression tests (FR-007). Prose-only phases (phase 6 docs and skills, phase 9 constitution) record `tdd-exempt.md` with kind `docs-only`; profile structure is still tested by sync-check. No Rust code, so no `tests/` crate tests and no `rust-inline` exemption. |
| IX Independent review | yes | `reviewer-renata` stays the only reviewer; routing refuses non-implementers, including in a routing record; `route.json` is an anchor that the implement and review roles cannot write; the scorecard is never run on the repository's records by a gate script nor decided on (test, FR-024) nor passed to the reviewer for other work (procedural, FR-025). This mission's own phases route to `implementer-ivan` (paths are `tooling/`, `.claude/`, `.specify/`, `docs/`, `package.json`); phase 9 has no implementer. |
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
│   ├── route-implementer.mjs     # REWRITE: routing, refusals, --record, route.json pinning
│   ├── review-plan.mjs           # + `phase <N>` subcommand; shared matcher; any-of required areas
│   ├── sync-check.mjs            # + check 10: implementer profiles; implementer names accepted in check 9
│   ├── scope-check.sh            # route.json anchor; landing.json denied to implement; roles squash, scorecard
│   ├── fold-history.sh           # keeps and remaps reviews/landing/start.sha
│   ├── landing-record.mjs        # NEW: start/write/squash modes for reviews/landing.json (FR-032)
│   └── profile-scorecard.mjs     # NEW: measure | generate | check | refresh (FR-016..FR-030)
├── extensions/
│   ├── story/commands/speckit.story.review.md     # lenses from `review-plan.mjs phase N`; Category and Lens
│   │                                              #   columns; scorecard not an input (FR-025)
│   ├── squad/commands/speckit.squad.lens.md       # lens/area list names lit and svelte
│   ├── triage/commands/speckit.triage.assess.md   # optional followed_up field (FR-028)
│   ├── triage/scripts/status.sh                   # validate followed_up format
│   └── {story,squad,triage}/extension.yml         # version bump in each phase that edits the extension
└── test/
    ├── phase-paths.test.mjs         # NEW
    ├── route-implementer.test.mjs   # REWRITE (cases of SC-001)
    ├── scope-check.test.mjs         # NEW: route.json anchor, landing.json, squash and scorecard roles
    ├── sync-check.test.mjs          # + implementer-profile cases, plant, file/routing-entry consistency
    ├── fixtures/contract-drift/     # NEW: the plant (a drifted rust-randy.md)
    ├── review-plan.test.mjs         # NEW: stack lenses by path and diff (US4), lens texts, any-of areas
    ├── verdict.test.mjs             # NEW: regression, implementer reviewer rejected (FR-014)
    ├── fold-history.test.mjs        # NEW: start.sha kept and remapped
    ├── landing-record.test.mjs      # NEW: ranges incl. next base (SPEC-3-01), landing bucket, squash checks
    ├── profile-scorecard.test.mjs   # NEW: squash-merged fixture history, determinism, check, refresh (stub gh)
    └── guard-rails.test.mjs         # NEW: no gate runs the scorecard on the repository or reads its values

.specify/extensions/{story,squad,triage}/   # re-rendered copies (install.sh), kept in sync by sync-check
.claude/skills/speckit-*/SKILL.md           # re-rendered skill copies of the edited commands
.claude/agents/
├── implementer-ivan.md          # restructured: shared contract markers + General notes
├── rust-randy.md                # NEW
└── triage-tara.md               # area list names lit and svelte
.claude/skills/ocelle-run/SKILL.md      # routing, route.json commit, fix rounds from route.json, scorecard steps
.claude/skills/ocelle-land/SKILL.md     # landing fixes from route.json; landing record start/write/squash steps
docs/development-workflow.md            # profiles table, routing, lenses and areas, records
docs/governance/profile-scorecard.md    # NEW, generated
docs/governance/remote-signals.json     # NEW, refresh output (initially every source "not read")
.specify/memory/constitution.md         # VI amendment, 1.1.0 (operator round, F-1)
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
   `--record`, disagreement refusal; regression tests for the missing-agent refusal; scope-check tests that the
   implement and review roles cannot write `reviews/phase-N/route.json`. M `tooling/speckit/bin/route-implementer.mjs`,
   M `tooling/speckit/test/route-implementer.test.mjs`, M `tooling/speckit/bin/scope-check.sh`, A
   `tooling/speckit/test/scope-check.test.mjs`, M `package.json`.
3. **US3 shared contract (P1)** (prerequisite: 1). Red first: sync-check cases (drift, missing section, frontmatter,
   headings, a specialist file without its routing entries and an entry without its file, implementer names in
   check 9). M `.claude/agents/implementer-ivan.md` (markers, General notes), M `tooling/speckit/bin/sync-check.mjs`
   (check 10, check 9), M `tooling/speckit/test/sync-check.test.mjs`, A
   `tooling/speckit/test/fixtures/contract-drift/rust-randy.md`.
4. **US5 rust-randy (P2)** (prerequisites: 2, 3). Red first: routing test against the real config (a Rust-only phase
   routes to `rust-randy`). A `.claude/agents/rust-randy.md`, M `tooling/speckit/governance/routing.json` (entry in
   the same phase, FR-002, US5 s7), M `tooling/speckit/test/route-implementer.test.mjs`.
5. **US4 stack lenses and areas (P2)** (prerequisites: 1, 4). Red first: `review-plan.test.mjs` (US4 s1-s3, s5-s8:
   stack lenses by tasks paths and by `git diff --name-only <base.sha>..HEAD`, cross-runtime-contract mission-ui
   phase, `packages/new-pkg/x.ts` suggests `frontend`, each new lens text contains `frontend`'s clauses,
   `stack_lenses` names exist in `area_paths`) and `verdict.test.mjs` (regression, FR-014). M
   `tooling/speckit/governance/classes.json`, M `tooling/speckit/bin/review-plan.mjs`, A
   `tooling/speckit/test/review-plan.test.mjs`, A `tooling/speckit/test/verdict.test.mjs`, M
   `tooling/speckit/extensions/story/commands/speckit.story.review.md` (lenses from `phase N`), M
   `tooling/speckit/extensions/story/extension.yml`, M
   `tooling/speckit/extensions/squad/commands/speckit.squad.lens.md`,
   M `tooling/speckit/extensions/squad/extension.yml`, M `.claude/agents/triage-tara.md`, M re-rendered
   `.specify/extensions/story/**`, `.specify/extensions/squad/**`, `.claude/skills/speckit-story-review/SKILL.md`,
   `.claude/skills/speckit-squad-lens/SKILL.md`, M `package.json`.
6. **US6 docs and flow skills (P2)** (prerequisites: 2, 4, 5). Docs-only; `tdd-exempt.md` kind `docs-only`. M
   `docs/development-workflow.md` (profile table, routing, `route.json`, lenses and areas incl. the class table and
   the lens list, removes "#52 adds stack routing"), M `.claude/skills/ocelle-run/SKILL.md` (`--record` at implement,
   commit `route.json` alone before delegating, fix rounds from `route.json`, names only landed profiles), M
   `.claude/skills/ocelle-land/SKILL.md` (rule 4: landing fixes of a recorded phase from `route.json`, never
   re-routed; removes "today `implementer-ivan`"). sync-check green.
7. **US7 measurement (P3)** (prerequisites: 2, 5). Red first: `landing-record.test.mjs` (two-phase fixture of
   SPEC-3-01, landing bucket, merge excluded, squash refuses a SHA not on `main` or with two parents),
   `fold-history.test.mjs` (start.sha kept and remapped), scope-check cases (implement cannot write
   `reviews/landing.json`; role `squash` allows the current feature's `reviews/landing.json` and `approvals.md` and
   refuses another feature's; role `scorecard` allows only the two `docs/governance/` files and refuses any
   `approvals.md`), `profile-scorecard.test.mjs` (US7 s1-s17, refresh argv
   with a stub `gh`). A `tooling/speckit/bin/landing-record.mjs`, A `tooling/speckit/test/landing-record.test.mjs`,
   M `tooling/speckit/bin/fold-history.sh`, A `tooling/speckit/test/fold-history.test.mjs`, M
   `tooling/speckit/bin/scope-check.sh`, M `tooling/speckit/test/scope-check.test.mjs`, M
   `tooling/speckit/extensions/triage/commands/speckit.triage.assess.md`, M
   `tooling/speckit/extensions/triage/scripts/status.sh`, M `tooling/speckit/extensions/triage/extension.yml`, M
   `tooling/speckit/extensions/story/commands/speckit.story.review.md` (`Category` and `Lens` columns), M
   `tooling/speckit/extensions/story/extension.yml`, M re-rendered `.specify/extensions/triage/**`,
   `.specify/extensions/story/**`, `.claude/skills/speckit-triage-assess/SKILL.md`,
   `.claude/skills/speckit-story-review/SKILL.md`, M `tooling/speckit/governance/classes.json`
   (`finding_categories`, `scorecard`), A `tooling/speckit/bin/profile-scorecard.mjs`, A
   `tooling/speckit/test/profile-scorecard.test.mjs`, M `.claude/skills/ocelle-land/SKILL.md` (start, write, squash
   steps; squash on a short branch from `origin/main`, gate row first, `squash` role), M
   `.claude/skills/ocelle-run/SKILL.md` (gate row on the running feature's branch, then refresh and generate on a
   short branch from `origin/main` with the `scorecard` role), A `docs/governance/profile-scorecard.md`, A
   `docs/governance/remote-signals.json` (every source "not read"), M `package.json`.
8. **US8 candidates and guard rails (P3)** (prerequisite: 7). Red first: candidate and window cases (US8 s1, s2, s5-s7)
   and `guard-rails.test.mjs` (R12, with plants). M `tooling/speckit/bin/profile-scorecard.mjs`, M
   `tooling/speckit/test/profile-scorecard.test.mjs`, A `tooling/speckit/test/guard-rails.test.mjs`, M
   `.claude/skills/ocelle-run/SKILL.md` ("After a run", FR-023, FR-025), M
   `tooling/speckit/extensions/story/commands/speckit.story.review.md` (FR-025), M
   `tooling/speckit/extensions/story/extension.yml`, M re-rendered `.specify/extensions/story/**`,
   `.claude/skills/speckit-story-review/SKILL.md`, M `docs/governance/profile-scorecard.md` (regenerated), M
   `package.json`.
9. **US9 constitution VI (P3)** (prerequisite: none; runs last). Operator round (F-1, decided): the orchestrator does
   not run the router and delegates to no implementer, so the phase has no `route.json` and the scorecard lists it as
   unattributed. The orchestrator records the operator round with the exact FR-031 text approved at the plan gate,
   applies it in a commit of its own (M `.specify/memory/constitution.md`: principle VI and the version line only),
   records `tdd-exempt.md` kind `docs-only`, and `reviewer-renata` reviews the text against FR-031 and US9.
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
  orchestrator applies the exact FR-031 text in a commit of its own, and `reviewer-renata` reviews it.
  `scope-check.sh` is not changed for this.
- **F-2: whether `lit-lilly` and `svelte-sven` land in this mission.** Decided (operator, 2026-12-21): option (a).
  Only `rust-randy` lands in this mission; each of the others lands later in its own change, together with its
  routing entry (FR-002). The sequencing is the operator's decision on this fork; it rests on no other plan.
- Squad round 1 forks (PLAN-CORRECTNESS-1-004, -005, -006, -007, -009, PLAN-FRESH-1-005, -009, PLAN-SECURITY-1-001,
  -002, -005, PLAN-DOCS-HYGIENE-1-001) are applied as decided in `reviews/plan/round-1/refute.md`; see
  `reviews/plan/round-1/fixes-1.md`.

## Complexity Tracking

| Addition | Why needed | Simpler alternative rejected because |
|---|---|---|
| Separate `routing.json` instead of more keys in `classes.json` | FR-013 requires the routing entries to be kept apart from the lens patterns, and the router must refuse a malformed config without parsing unrelated class data | One file would let a routing edit change a lens and make the refusal rules depend on class parsing |
| Separate `root-files.json` | Router and `review-plan.mjs` must see the same phase paths (FR-003), and `review-plan.mjs` must not read routing entries | Root files in `routing.json` make `review-plan.mjs` read the routing file; in `classes.json` they make the router parse class data |
| Committed remote-signal snapshot | FR-030: generation must be deterministic and offline | Reading the GitHub API during generation makes check mode depend on the network and time |
| Two new `scope-check.sh` roles (`squash`, `scorecard`) | PLAN-SECURITY-1-005 (b): the post-merge landing-record and scorecard commits reach `main` without a triage record, so their file set must be enforced | A triage record per refresh adds a full flow for a generated file |
