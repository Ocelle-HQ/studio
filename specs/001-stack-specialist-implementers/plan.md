# Implementation Plan: Stack-specialist implementer profiles with path-based routing

**Branch**: `claude/w1-design-52` | **Date**: 2026-12-21 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/001-stack-specialist-implementers/spec.md` (approved at the spec gate,
`approvals.md`, with SPEC-3-01 and notes SPEC-3-02/3-03 handed to the plan squad).

## Summary

Replace the fixed rule in `tooling/speckit/bin/route-implementer.mjs` with routing on the paths a phase's tasks name,
driven by a new governance file `tooling/speckit/governance/routing.json` (default `implementer-ivan`, the
implementer set, known root files, configured specialists). The script refuses any non-implementer or malformed
configuration, and in an explicit `--record` mode writes `reviews/phase-N/route.json`, which pins the profile for the
phase's fix rounds. Every implementer profile gets one marked shared contract section that `sync-check` compares
byte for byte (with a committed plant), plus a stack section (specialists) or a general notes section (Ivan).
`rust-randy` lands in this mission with its routing entry. Stack review lenses (`rust-host`, new `lit`, new
`svelte`) follow the phase paths through `review-plan.mjs phase N`. A measurement script reads only committed
records (routing records, review rounds, `tdd-check.json`, landing records written by `/ocelle-land`, a committed
remote-signal snapshot) and regenerates `docs/governance/profile-scorecard.md` with sample sizes and amendment
candidates; no gate reads it. Constitution principle VI gains the screen-by-screen rename permission (1.1.0).

## Technical Context

**Language/Version**: Node.js 22 (ES modules, built-ins only) for the `.mjs` tooling; Bash for the Spec Kit extension
scripts; Markdown for profiles, procedures and docs.

**Primary Dependencies**: none new. Node built-ins (`node:fs`, `node:path`, `node:child_process`, `node:test`); `git`;
`gh api` (REST, read-only) only in the scorecard's refresh mode. Spec Kit 1.4.8 extensions are re-rendered with
`tooling/speckit/install.sh` (needs `uvx` and github.com; see research R6).

**Storage**: committed files only: `routing.json`, `classes.json` additions, `reviews/phase-N/route.json`,
`reviews/landing.json`, `docs/governance/remote-signals.json`, `docs/governance/profile-scorecard.md`.

**Testing**: `node --test` suites under `tooling/speckit/test/`, added to `test:scripts` in `package.json` (runs in the
hygiene gate with no workspace install, class A in CI). Fixture repositories are built in temp directories by the
tests (git init, commits, squash-merged histories); no network.

**Target Platform**: developer machines and CI runners (Linux, macOS); cloud sessions.

**Project Type**: governance tooling of a monorepo (no product runtime changes).

**Performance Goals**: routing under 1 s per call; scorecard generation under 10 s on the repository's records.

**Constraints**: fail closed on every unreadable or invalid input; deterministic output (no clock time, no absolute
paths, sorted keys and rows); no network outside refresh mode; public-repo hygiene (constitution VII).

**Scale/Scope**: 4 implementer profiles, about 10 features per wave, tens of phases.

## Constitution Check

*GATE: checked before research and again after design.*

| Principle | Applies | How the plan complies |
|---|---|---|
| I Screens perform no I/O | no | No screen code changes. `lit-lilly`'s stack section restates the rule. |
| II Host and app boundaries | no | No host code. `rust-randy`'s stack section restates loopback binding and Host/Origin checks. |
| III Contracts compatible | no | No `contracts/` change. The JSON records in `contracts/` of this feature are flow records, not runtime contracts. |
| IV Accessibility, visual | no | `lit-lilly` stack section and the `lit` lens carry them. |
| V Ocelle conventions | no | `lit` lens covers elements over CSS (what `frontend` covers today). |
| VI Naming | yes | FR-031 amends VI by operator ruling (spec gate record). Phase 9 changes only VI and the version line. |
| VII Public hygiene | yes | Records hold repository-relative paths and SHAs only; the scorecard holds no clock time or host value; the refresh mode stores no tokens. `npm run hygiene` passes on every phase. |
| VIII Test-first | yes | Every behavioural phase starts with a red commit proven by `red.sh`. Already-true behaviour (verdict rejects non-reviewers, missing agent file) gets regression tests (FR-007). Prose-only phases (profiles text, docs, constitution) record `tdd-exempt.md` only where no test can fail; profile structure is still tested by sync-check. |
| IX Independent review | yes | `reviewer-renata` stays the only reviewer; routing refuses non-implementers; the scorecard is never read by a gate script (test, FR-024) nor passed to the reviewer for other work (procedural, FR-025). This mission's own phases route to `implementer-ivan` (paths are `tooling/`, `.claude/`, `docs/`). |
| X Signed-off commits | yes | All commits `-s`, conventional. |
| Quality gates | yes | New tests join `test:scripts`; `sync-check` stays green after each phase (installed copies re-rendered in the same phase). |

**Result**: pass. One governance-process conflict is recorded as fork candidate F-1 (the constitution edit is outside
the `implement` scope of `scope-check.sh`); it does not violate the constitution, it needs an operator decision on
who edits the file.

Re-check after design: pass (no new violations; see Complexity Tracking for the one structural addition).

## Project Structure

### Documentation (this feature)

```text
specs/001-stack-specialist-implementers/
├── plan.md              # this file
├── research.md          # decisions R1-R12
├── data-model.md        # records and their fields
├── quickstart.md        # validation scenarios
├── contracts/
│   ├── routing-config.md     # tooling/speckit/governance/routing.json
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
│   ├── routing.json              # NEW: default, implementers, root_files, specialists (rust-randy only)
│   ├── classes.json              # + lenses lit, svelte; area_paths lit/svelte; frontend narrowed;
│   │                             #   stack_lenses (lens -> patterns); finding_categories; scorecard.min_sample
│   └── bounds.json               # unchanged
├── bin/
│   ├── lib/phase-paths.mjs       # NEW: tasks.md phase parser + path extraction (FR-003), shared
│   ├── route-implementer.mjs     # REWRITE: routing, refusals, --record, route.json pinning
│   ├── review-plan.mjs           # + `phase <N>` subcommand (class review lenses + stack lenses by path)
│   ├── sync-check.mjs            # + check 10: implementer profiles (shared contract, frontmatter, headings);
│   │                             #   implementer names accepted in check 9
│   ├── landing-record.mjs        # NEW: write/squash modes for reviews/landing.json (FR-032)
│   └── profile-scorecard.mjs     # NEW: measure | generate | check | refresh (FR-016..FR-030)
├── extensions/
│   ├── story/commands/speckit.story.review.md     # Category column; lenses from `review-plan.mjs phase N`;
│   │                                              #   scorecard not an input (FR-025)
│   ├── story/commands/speckit.story.implement.md  # commit route.json with the phase evidence
│   ├── triage/commands/speckit.triage.assess.md   # optional followed_up field (FR-028)
│   └── triage/scripts/status.sh                   # validate followed_up format
└── test/
    ├── route-implementer.test.mjs   # REWRITE (cases of SC-001)
    ├── phase-paths.test.mjs         # NEW
    ├── sync-check.test.mjs          # + implementer-profile cases, plant
    ├── fixtures/contract-drift/     # NEW: the plant (a drifted rust-randy.md)
    ├── review-plan.test.mjs         # NEW: stack lenses by path (US4)
    ├── verdict.test.mjs             # NEW: regression, implementer reviewer rejected (FR-014)
    ├── landing-record.test.mjs      # NEW: ranges incl. next base (SPEC-3-01), squash mode
    ├── profile-scorecard.test.mjs   # NEW: squash-merged fixture history, determinism, check mode
    └── guard-rails.test.mjs         # NEW: no decision script / CI reads metrics (FR-024)

.specify/extensions/{story,triage}/      # re-rendered copies (install.sh), kept in sync by sync-check
.claude/agents/
├── implementer-ivan.md          # restructured: shared contract markers + General notes
└── rust-randy.md                # NEW
.claude/skills/ocelle-run/SKILL.md      # routing, route.json for fix rounds, scorecard steps, candidates
.claude/skills/ocelle-land/SKILL.md     # landing record write + squash SHA follow-up
docs/development-workflow.md            # profiles table, routing, lenses, records
docs/governance/profile-scorecard.md    # NEW, generated
docs/governance/remote-signals.json     # NEW, refresh output (initially every source "not read")
.specify/memory/constitution.md         # VI amendment, 1.1.0 (see fork F-1)
package.json                            # test:scripts gains the new suites
```

**Structure Decision**: everything stays inside the existing governance tooling (`tooling/speckit/`) and its installed
copies; one new library module (`bin/lib/phase-paths.mjs`) is shared by the router and `review-plan.mjs` so both read
phase paths the same way. Data that decides routing lives in `routing.json`; data that decides lenses and categories
stays in `classes.json`, so routing data never changes a lens (FR-013).

## Phasing (input for /speckit-tasks)

Every phase below touches only `tooling/`, `.claude/`, `.specify/`, `docs/`, `package.json` or the constitution, so the
router sends each one to `implementer-ivan` (`unmatched`); no phase of this mission is a specialist phase.

1. **Foundation**: `routing.json` (default, implementers, root files, no specialists yet), `phase-paths.mjs` and its
   tests (red first). No behaviour change to routing yet.
2. **US1 + US2 routing (P1, MVP)**: rewrite `route-implementer.mjs` test-first: rules, refusals, `--record`,
   disagreement refusal; regression tests for the missing-agent refusal.
3. **US3 shared contract (P1)**: restructure `implementer-ivan.md` (markers, General notes), sync-check check 10, the
   plant and its test; accept implementer names in check 9 (FR-010).
4. **US5 rust-randy (P2)**: `rust-randy.md` and its `routing.json` entry in the same phase (FR-002, US5 s7); routing
   test for the configured specialist against the real config.
5. **US4 stack lenses (P2)**: `classes.json` (`lit`, `svelte`, narrowed `frontend`, `stack_lenses`), `review-plan.mjs
   phase N`, review procedure reads it; verdict regression test (FR-014); re-render the story extension.
6. **US6 docs and flow skills (P2)**: `docs/development-workflow.md`, `/ocelle-run` (route.json for fix rounds),
   `/ocelle-land`; sync-check green. Docs-only tasks; `tdd-exempt.md` with kind `docs-only` where no test applies.
7. **US7 measurement (P3)**: `landing-record.mjs` (write/squash) and its `/ocelle-land` steps; triage `followed_up`
   field; review `Category` column; `profile-scorecard.mjs` measure/generate/check/refresh; the first generated
   scorecard and an all-"not read" snapshot.
8. **US8 candidates and guard rails (P3)**: amendment windows and candidates, before/after split,
   `guard-rails.test.mjs`, the `/ocelle-run` "After a run" text (FR-023, FR-025).
9. **US9 constitution VI (P3)**: amend VI and the version line (owner per fork F-1).

## Known inputs for the plan squad

- **SPEC-3-01 (blocking at the spec gate, operator: fix in the squad)**: the spec's "Phase commit range" must end
  phase N at and including phase N+1's base commit, with a two-phase fixture case. The plan already computes ranges
  that way (research R8, `contracts/landing-record.md`); the spec text still needs the fix (planner-pim, squad fix).
- **SPEC-3-02 (note)**: landing-stage commits (landing fix rounds, second opinion, landing fold and remap commit) fall
  into the last phase's range. Plan proposal (R8): the landing record ends the last phase at the commit recorded when
  `/ocelle-land` starts (`reviews/landing/start.sha`), and records later commits in a separate `landing` bucket that
  no phase counts.
- **SPEC-3-03 (note)**: narrowing `frontend`'s `area_paths` stops triage from suggesting `frontend` for mission-ui
  and mission-shell. Plan proposal (R5): add `lit` and `svelte` as triage areas with those package patterns, so
  triage suggests them instead, and plan squads get them as lenses through the existing area→lens mechanism.

## Fork candidates (operator decisions the squad should confirm or refute)

- **F-1: who edits the constitution.** `scope-check.sh` denies `.specify/memory/constitution.md` to the `implement`
  role, and the planner role only covers `specs/` and `ops/`. Options: (a) phase 9 is an operator round: the
  orchestrator applies the exact text approved at the plan gate in a commit of its own, reviewed by
  `reviewer-renata`; (b) widen `implement` scope for this one phase via a recorded operator exception; (c) move the
  amendment to its own docs/governance op. Recommendation: (a), because it keeps the scope rule unchanged and the
  text is fixed by FR-031.
- **F-2: whether `lit-lilly` and `svelte-sven` land in this mission.** #52's acceptance says "the profiles exist";
  the operator's answer to spec check 1 says a specialist's paths join routing when its profile lands, and the waves
  plan lands Lilly before #9-#14 and Sven when mission-shell work starts. Options: (a) only `rust-randy` here; Lilly
  and Sven each land in a later small governance change that adds the profile and its routing entry together (this
  plan); (b) land all three now (mission-ui and mission-shell work then goes to them at once); (c) land the three
  profile files now but configure only `rust-randy`, which FR-002 forbids. Recommendation: (a).

## Complexity Tracking

| Addition | Why needed | Simpler alternative rejected because |
|---|---|---|
| Separate `routing.json` instead of more keys in `classes.json` | FR-013 requires the routing entries to be kept apart from the lens patterns, and the router must refuse a malformed config without parsing unrelated class data | One file would let a routing edit change a lens and make the refusal rules depend on class parsing |
| Committed remote-signal snapshot | FR-030: generation must be deterministic and offline | Reading the GitHub API during generation makes check mode depend on the network and time |
