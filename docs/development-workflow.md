# Development workflow

How changes to Ocelle Studio are triaged, specified, implemented and reviewed. The rules come from the constitution
([`.specify/memory/constitution.md`](../.specify/memory/constitution.md)). The tooling is
[Spec Kit](https://github.com/github/spec-kit) **1.4.8**, extended with three Studio extensions and six workflows
whose canonical sources live in [`tooling/speckit/`](../tooling/speckit). This flow replaces the Spec Kitty flow
(`.kittify/`, `kitty-specs/`). Existing `kitty-specs/` missions are history and are not migrated.

## Lifecycle

```
issue ─▶ triage (class + areas) ─▶ operator gate ─┬─▶ mission: specify ─▶ spec check ─▶ plan ─▶ plan squad ─▶ tasks ─▶ analysis
                                                  │                    (gates: spec, plan, tasks)
                                                  └─▶ op: scaffold (docs-only) or op setup ─▶ gate: op
                         ─▶ per phase: base ─▶ route ─▶ red commit ─▶ green ─▶ tdd-check ─▶ independent review ─▶ fix … (bounded)
                         ─▶ units.sh --require-all ─▶ summary ─▶ gate: feature ─▶ pull request ─▶ /ocelle-land ─▶ operator merges
```

1. **Triage.** `triage-tara` writes `triage/NNN-slug.md` with a decision (`mission`, `op`, `fold`, `none`,
   `decision-needed`), a **change class** and the affected **areas**. `status.sh` fails closed on a missing or
   malformed record, an unknown class, or a class that does not fit the decision. The operator approves or rejects
   (`decide.sh`).
2. **Design** (missions). `/speckit-specify`, then `link.sh` (also an `after_specify` hook) ties the feature to its
   approved record. Code commits stay blocked until that link exists (`guard-commit.sh`). Then the spec check, the
   plan, the adversarial plan squad, tasks and the analysis, as the class requires. Each operator gate is recorded in
   `<feature>/approvals.md` by `record-gate.sh`.
3. **Ops.** A `docs-only` op is scaffolded by a script (`op-new.sh --scaffold`, no agent). Other ops are set up by
   `planner-pim`.
4. **Implementation**, one `tasks.md` phase at a time. `base.sh N` refuses to start a phase while the previous one is
   incomplete. `route.sh N` then routes the phase to its implementer from the phase paths and commits the routing
   record `reviews/phase-N/route.json` alone (see [Implementer routing](#implementer-routing)). The routed
   implementer commits the failing tests alone and proves them red (`red.sh`), then implements. `tdd-check.sh`
   re-checks red and green in clean worktrees. `reviewer-renata` reviews in a fresh session, with the lenses
   `review-plan.mjs phase N` computes. `verdict.sh` validates the verdict against the evidence. Fixes run test-first,
   by the profile in `route.json`, and go back to review.
5. **Completion.** `units.sh --require-phase N` must pass before the next phase, and `units.sh --require-all` before
   the summary. Completion needs every task ticked, intact review history, and either a fresh approval with a
   passing (or justified exempt) red/green check on the same code, or an operator acceptance of the latest round.
6. **Landing.** `/ocelle-land` runs the landing pass and commits the feature's landing record. The operator merges.
   Agents never merge. After the squash merge, the squash SHA and the merged head reach the landing record through
   a gated pull request (see [Landing record and scorecard](#landing-record-and-scorecard)).

## Change classes

The class decides which steps run and how many independent agents look at the work. It is data
([`tooling/speckit/governance/classes.json`](../tooling/speckit/governance/classes.json)), read by
`review-plan.mjs`, `round.sh`, `tdd-check.sh` and the review command, not prose. Areas add specialist lenses: a lens
runs only when the class, the approved areas or, in a phase review, the phase's paths select it.

| Class | Route | Spec check | Squad lenses (round 1) | Analysis | Phase review lenses | Landing review | TDD | Min. agent calls, one phase |
|---|---|---|---|---|---|---|---|---|
| `docs-only` | op | – | – | – | docs-hygiene | – | exempt (docs-only, verified mechanically) | 3 |
| `bounded-op` | op | – | – | – | + areas | – | required | 4 |
| `bug-fix` | op | – | – | – | + areas | – | required (red test reproduces the defect) | 4 |
| `feature` | mission | yes | correctness, testability, architecture + areas | yes | + areas | – | required | 12 |
| `architectural` | mission | yes | correctness, testability, fresh, architecture + areas | yes | + areas | yes | required | 14 |
| `cross-runtime-contract` | mission | yes | correctness, testability, contract, rust-host, one of frontend / lit / svelte, architecture | yes | contract, rust-host, one of frontend / lit / svelte | yes | required | 16 |
| `governance-security` | mission | yes | correctness, security, fresh, architecture | yes | security | yes | required | 14 |

`cross-runtime-contract` requires the areas `contract`, `rust-host` and one of `frontend`, `lit` or `svelte` (an
any-of group in `required_areas`), and `governance-security` requires `security`. Missing required areas are an
error. The "Phase review lenses" column is the class's part; each phase adds the lenses its paths select (see
[Lenses and areas](#lenses-and-areas)).

The counts come from `node tooling/speckit/bin/review-plan.mjs plan <class> [--areas a,b]`. A count is the minimum
for one phase with a clean first review (triage, design agents, one lens call per lens, implementer and reviewer,
and for the mission classes Architect Andy's post-task, phase and landing receipts). Each extra phase adds 2 calls
(implementer and reviewer), each review/fix round adds 2, each squad fix/verify pass adds 2, and each later squad
round adds 2 (refuter plus the `fresh` lens). For a mission class with Andy each extra phase, each review/fix round
and each later squad round add one more call (his receipt or his lens); see "Architecture review" below. The measured counts in the fixture
validation are in [`governance-validation.md`](governance-validation.md).

### Lenses and areas

**Specialist lenses** (`frontend`, `lit`, `svelte`, `rust-host`, `contract`, `a11y`, `visual`, `security`,
`ci-perf`, `docs-hygiene`) are not always-on agents. A squad lens is one `lens-lotte` call with that lens. A
phase-review lens is a checklist that the one `reviewer-renata` call applies. Each specialist lens is also a triage
**area**, with path patterns in `area_paths` of `classes.json`; `review-plan.mjs areas <base-sha>` suggests areas
from the changed paths, and the approved areas become squad lenses.

The **stack lenses** are `rust-host` (Rust crates and hosts), `lit` (`packages/mission-ui/**` and
`packages/studio-rules/**`) and `svelte` (`packages/mission-shell/**`), listed in `stack_lenses`. The `lit` and `svelte`
texts contain the whole `frontend` text plus their stack's additions. `frontend` covers the other frontend paths (other
packages, including packages added later, Storybook, the lint configuration); its patterns exclude these three packages,
so a change there gets `lit` or `svelte` instead, in triage suggestions, squad lenses and phase reviews alike. A class
that requires `frontend` counts any one of `frontend`, `lit` or `svelte` among the areas.

The lenses of one phase review come from `node tooling/speckit/bin/review-plan.mjs phase <N>`, never from the
orchestrator:

- the class's review lenses;
- the stack lens of every stack that the phase's `tasks.md` paths or the files the phase changed
  (`git diff --name-only <base.sha>..HEAD`, without the feature records under `specs/` and `ops/`) touch;
- each approved area lens that has no path patterns or whose patterns match one of those paths. An approved area
  lens whose patterns match none of them is not applied to that phase (`dropped_areas` in the output), so a
  mission-ui-only phase of a feature with the areas `frontend` and `lit` gets `lit` and not `frontend`.

The review procedure always applies these lenses; a `lenses=` input only adds to them, and `/ocelle-run` and
`/ocelle-land` pass none. Stack lenses follow the paths, not the routed profile: a mission-ui or studio-rules phase that
`implementer-ivan` implements still gets the `lit` lens. Lenses never depend on `routing.json`, and routing never
depends on lenses.

## Roles

| Profile | Does | Writes | Never |
|---|---|---|---|
| `triage-tara` | decision, class, areas, scope | `triage/NNN-*.md` | code, specs, GitHub state |
| `analyst-anouk` | spec check, analysis after tasks | `reviews/spec/check-K.md`, `analysis-report.md` | fixes |
| `planner-pim` | spec fix, squad fix, op setup | spec, plan, tasks | code, tests, review files |
| `lens-lotte` | one squad lens | `reviews/plan/round-R/lens-<name>.json` | commits |
| `refuter-rik` | refutes lens findings | `refute.md` | artifacts |
| `verifier-vera` | verifies squad fixes | `verify-K.md` | artifacts |
| `implementer-ivan` | test-first implementation and fixes; the default implementer | code, tests, task ticks | verdicts, `tdd-check.json`, `route.json` |
| `rust-randy` | the same, for phases whose paths are all Rust (see [Implementer routing](#implementer-routing)) | code, tests, task ticks | verdicts, `tdd-check.json`, `route.json` |
| `reviewer-renata` | independent phase review | `reviews/phase-N/round-K.md` | code (no Edit tool) |
| `architect-andy` | architecture lens and receipts | `lens-architecture.json`, `reviews/<stage>/architecture-N.json` | code, tests, decision records |

The implementer never approves its own work. `scope-check.sh <role> <base>` checks after each delegation that a
profile touched only what its role may. Two roles check the orchestrator's own gated branches: `squash` (the landed
feature's landing record and `approvals.md`) and `scorecard` (the scorecard, its snapshot and its gate record). A
feature's `approvals.md` is otherwise an operator record no role may write: only `record-gate.sh`, run by the
orchestrator between delegations, appends its gate rows.
Operator decisions (`decide.sh`, `accept.sh`, `record-gate.sh`) take the operator id from `git config studio.operator`
(or `STUDIO_OPERATOR`), never from git's `user.name`.
`.claude/settings.json` makes each of those calls ask the human, and denies setting `studio.operator` from a session.
Routine flow steps run without prompts: the flow's other scripts, each allowed by its exact path (`story-test.sh`
itself runs the cargo and Node test suites), and a short list of read-only commands (`ls`, `cat`, `head`, `tail`,
`wc`, `grep`, `diff`, `git ls-tree`, ...). This change adds no commands whose options can run another program or
write a file (`rg`, `sed`, `sort`, `uniq`, `git grep`, cargo and npm flags) and no git commands that discard work.
A direct `git push`, a direct `gh api` call and a direct call to an operator script through `bash`/`sh` ask, and so
do `pnpm exec` calls of git, gh, shells and repository scripts. These rules do not form a sandbox: generic runners
that were allowed before (`pnpm exec`, `pnpm run`, `node --test`, `cargo test`), combined with `Edit`, can still
reach any command, so the rules reduce routine prompts and guard against mistakes rather than against a determined
agent. Deny rules add a backstop for common dangerous spellings (pushes to `main`, `HEAD`, `@`, `--all`, `--mirror`,
deletes, force pushes, `--receive-pack`; `gh api` method and field flags; `.env` files), and the `guard-commit.sh`
hook blocks pushes to `main` too. Neither is exhaustive: git accepts abbreviated options and many refspec spellings.
A `--force-with-lease` push (the history fold) asks.

### Implementer routing

The implementer of phase N is chosen in one place: `node tooling/speckit/bin/route-implementer.mjs N`, from the
phase paths and the routing configuration
[`tooling/speckit/governance/routing.json`](../tooling/speckit/governance/routing.json). No orchestrator, workflow
or profile picks one itself.

| Profile | Landed | Phase paths it is routed |
|---|---|---|
| `implementer-ivan` | yes (the default) | every phase no configured specialist owns: tooling, documentation, configuration, mixed or unmatched paths |
| `rust-randy` | yes | `crates/**`, `apps/desktop/src-tauri/**`, `apps/dashboard/server/**`, `Cargo.toml`, `Cargo.lock`, `rust-toolchain.toml` |
| `lit-lilly` | no (planned) | `packages/mission-ui/**` once it lands; until then those phases go to `implementer-ivan` |
| `svelte-sven` | no (planned) | `packages/mission-shell/**` once it lands; until then those phases go to `implementer-ivan` |

A specialist is routed to only once its profile has landed: its agent file `.claude/agents/<profile>.md`, its
`implementers` entry and its `specialists` entry (with its patterns) in `routing.json` land in one change, and
`sync-check.mjs` fails when one of them is there without the others. Every implementer profile carries the same
shared contract (the test-first rules between the `shared-contract` markers, byte-identical to `implementer-ivan`'s,
checked by `sync-check.mjs`) plus one stack section (`implementer-ivan`: its general notes). The flow's skills name
only landed profiles; this table is where the planned ones are described.

- **Phase paths** are the repository paths named in the phase's task lines of `tasks.md`: backticked tokens, and
  tokens after "in" or "at" that start with a top-level directory or are a root file listed in
  [`root-files.json`](../tooling/speckit/governance/root-files.json). Paths under `specs/` and `ops/` are ignored.
- **Rule**, on those paths: `stack:<profile>` when at least one path remains and every path matches the patterns of
  the same configured specialist; `unmatched` when no path matches a configured specialist (including a phase with no
  path left); `mixed` otherwise (two specialists, or a specialist's paths plus paths no specialist owns).
  `unmatched` and `mixed` go to the default, `implementer-ivan`.
- **Refusal** (exit 1, no profile printed, the reason on stderr): an invalid `routing.json` or `root-files.json`; a
  default or entry naming a profile outside the implementer set (`implementer-ivan`, `rust-randy`, `lit-lilly`,
  `svelte-sven`), so `reviewer-renata` or any other non-implementer is never routed; a specialist named twice; a path
  matched by two specialists; a path token with a `..` segment or changed by normalisation; a chosen profile without
  an agent file; a missing feature or phase; an existing `route.json` that is unreadable, names a non-implementer or
  names a different profile than the routing would choose. A refusal stops the flow.
- **Routing record.** At "implement phase N", right after `base.sh N`,
  `.specify/extensions/story/scripts/route.sh N` runs the router with `--record`: it writes
  `reviews/phase-N/route.json` (the router's one JSON line: `phase`, `profile`, `rule`, `paths` and
  `profile_section`, the hash of the routed profile's stack section at HEAD) and commits it alone,
  `chore(phase-N): routing record`, before the phase is implemented. HEAD decides, not the working tree: the record
  is committed whenever HEAD does not hold it, also when an earlier run wrote it and that commit was refused, and
  nothing is committed only when HEAD already holds it. The script never exits 0 unless HEAD holds the record.
  `--record` also refuses while the routed profile's agent file has uncommitted changes.
  `scope-check.sh` treats `route.json` as an anchor: the implement and review roles may not write it.
- **Both flows route the same way.** `/ocelle-run` runs `route.sh N` in its implement step. The workflow engine's
  `studio-story` workflow runs it in its `route` step, after `base` and before `implement`, and passes
  `profile=<the recorded profile>` to its `implement` and `fix` steps; `/speckit-story-implement` and
  `/speckit-story-fix` refuse a `profile=` that differs from `route.json`.
- **Fix rounds** go to the profile in `route.json`; the router is not re-run for them. `/ocelle-land` takes a
  landing fix's profile for a recorded phase from `route.json` too, and runs the router without `--record` only for
  a phase that has no record (for example a contributor PR). Without `--record` the router writes nothing.
- **Operator rounds.** A phase the plan marks as an operator round is applied by the orchestrator and reviewed by
  `reviewer-renata`. It is not routed and not run through the `studio-story` engine, so it has no `route.json`.

### Landing record and scorecard

The operator squash-merges, so phase commits and `base.sha` commits never reach `main`. The per-phase facts that the
scorecard needs are recorded on the branch, in the feature's landing record `reviews/landing.json`, by
`tooling/speckit/bin/landing-record.mjs` (contract:
[landing-record.md](../specs/001-stack-specialist-implementers/contracts/landing-record.md)):

- **`start <feature-dir>`** writes `reviews/landing/start.sha` (HEAD) once, when `/ocelle-land` starts on a mission
  or op pull request. `fold-history.sh` keeps that commit and remaps the file like `base.sha`.
- **`write <feature-dir> --pr <n>`** runs after the landing fold and the last merge of `main`. Phase N holds the
  first-parent non-merge commits after its `base.sha` up to and including phase N+1's base (the last commit of phase
  N). The last phase ends at `start.sha`. Later commits form the landing bucket, which no phase counts. Merge commits
  and the commits they bring in are in no bucket. `write` copies `followed_up` from the feature's triage record.
- **`squash <feature-dir> <sha> <head>`** runs after the operator merged. It records the squash-merge SHA (a
  single-parent commit on the fetched `origin/main`) and the pull request's merged head. It accepts the head only
  when `git merge-tree --write-tree <sha>^ <head>` succeeds without conflicts and writes the squash commit's tree. It
  records neither SHA otherwise. The update needs an operator gate and its own pull request: a short branch cut from
  the fetched `origin/main` (its `<base>`), whose first commit is the gate row
  (`SPECIFY_FEATURE_DIRECTORY=<feature> record-gate.sh squash-record approve`, in the landed feature's
  `approvals.md`), then the updated landing record. Its commits must pass `scope-check.sh squash <base>`, which
  allows exactly that feature's `reviews/landing.json` and `approvals.md`.

The implement role may not write `reviews/landing.json` (`scope-check.sh`).

**Followed-up phases.** When triage traces the work to a defect of an earlier phase, the triage record names it in
the optional `followed_up: [<feature-dir>/phase-<N>, ...]`, where `<feature-dir>` is the directory name under
`specs/` or `ops/`. The triage `status.sh` rejects a malformed value. `/ocelle-land` copies the list into the landing
record of the change that follows the phase up.

**Finding categories and lenses.** A review round's findings table is
`| ID | Severity | Category | Lens | Where | Finding | Required change |`. `Category` is one of
`finding_categories` in `classes.json`, and `Lens` is the round lens that raised the finding. Rounds written before
these columns existed count as category `uncategorized` and lens `unattributed`. An unknown category also counts as
`uncategorized`, and the scorecard lists it. No gate or verdict script checks either column.

**Scorecard.** `node tooling/speckit/bin/profile-scorecard.mjs measure | generate | check | refresh` measures each
implemented phase. It reads the routed profile, the rounds until approval (or "accepted without approval"), the
findings by lens and category, red-first failures (a round with `tdd_check: fail` or `unavailable`), the commit
count from the landing record (fold-dependent), reverts, follow-ups, and CI reruns and flaky checks. A revert of a
feature's squash-merge commit counts once against every phase of that pull request and is shown as feature-level
(`feature-level=k` in the Reverts cell). It writes `docs/governance/profile-scorecard.md`, with n next to every
aggregate and each specialist compared with `implementer-ivan` on every aggregate ("insufficient data" when either
side has fewer than `scorecard.min_sample` known values). `generate` and `check` read only
committed records and the history of the checked-out commit. They use no other ref, no network and no clock. A signal
whose source could not be read is `unknown`, never 0. An event that cannot be tied to a phase goes in an
"Unattributed" row. `check` is not a gate: no gate, CI job or `package.json` script runs the scorecard on the
repository's records, and no gate reads its values. A stale scorecard only means "regenerate". `refresh` is the only
mode that uses the network. It makes read-only `gh api --method GET` calls for the check runs of every recorded head
commit and writes `docs/governance/remote-signals.json`. It runs the first `gh` of `/usr/bin/gh`,
`/usr/local/bin/gh` and `/opt/homebrew/bin/gh` that exists, never one found on `PATH`; without one it reads no
source, so every SHA is recorded as unread.

**Amendment windows.** The scorecard shows each profile's phases before and after each amendment separately. An
amendment is a commit, on the first-parent history of the checked-out commit, that changes the profile's stack
section (`## Stack: ...`). For `implementer-ivan` it is a commit that changes the general notes section. The section
is hashed by `tooling/speckit/bin/lib/profile-section.mjs`, the module the router uses for `profile_section` in
`route.json`. Each amendment opens a window that is named by its commit and section hash. `before-first` is the window
before the section existed (hash `null`). A phase belongs to the window whose hash equals the `profile_section` in its
routing record. If several windows share that hash, because a section went back to earlier text, the phase belongs to
the latest of them. So a phase stays in the window of the profile version it was implemented with, even when an
amendment lands on `main` between its feature's fork and its squash-merge. A recorded hash that matches no window is
listed as "window unknown", and such a phase counts toward no candidate.

**Amendment candidates.** The scorecard lists as a candidate every (profile, category) seen in findings of two or more
phases routed to that profile. It quotes each finding: feature, phase, ID, lens, severity and text. Only phases in
the window of the profile's latest amendment count, so a category the latest amendment addressed is listed again only
if it recurs after that amendment. `uncategorized` findings make no candidate. `implementer-ivan` has candidates like
any specialist. A candidate is a report only. It leads to a new governance change (an issue, then triage) that amends
only that profile's stack section, or only `implementer-ivan`'s general notes section. The change never amends the
shared contract, and sync-check fails when one profile's copy of the contract differs. The change is reviewed like any
other change and approved by the operator, never by the orchestrator. Nothing changes a gate, a lens, a bound or a
class automatically. `tooling/speckit/test/guard-rails.test.mjs` checks that no gate script, hygiene module,
extension script (canonical or installed), CI workflow or workflow-run `package.json` script runs or imports the
scorecard script, or reads the scorecard or the snapshot. The only exception is the pattern list of
`scope-check.sh`'s `scorecard` role, which names the files that role may change. That element must be one
single-quoted literal, and only its exact scorecard and snapshot path tokens are excepted; the rest of it is checked
like any other line.

The orchestrator runs it on demand, after an operator gate, on a short branch cut from the fetched `origin/main` (its
`<base>`). The branch's first commit is the gate row,
`record-gate.sh --approvals docs/governance/scorecard-approvals.md scorecard approve`. Then come `refresh` and
`generate`, committed together. The branch's commits must pass `scope-check.sh scorecard <base>`, which allows exactly
the scorecard, the snapshot and `docs/governance/scorecard-approvals.md`. No row goes to a running feature's
`approvals.md`, because a row there would make that feature's last approval stale. The operator merges the branch's
pull request. Neither file exists before the first scorecard gate. The scorecard, the snapshot and the measurement
output are never passed to a reviewer as context for other work.

### Loop bounds

[`tooling/speckit/governance/bounds.json`](../tooling/speckit/governance/bounds.json) holds the bounds: spec checks 3,
squad rounds 3, fork prompts 5, fix/verify passes 3, squad batches 5, review rounds per batch 3, review batches 5,
landing rounds 1. The workflow YAML repeats them as `max_iterations` literals because the engine needs literals.
`sync-check.mjs` fails when the two disagree. When a batch ends without approval, the operator chooses: more rounds,
accept (recorded), or stop.

### Rust: red tests and inline test modules

An inline `#[cfg(test)]` module lives in the source file it tests, so a commit that adds it is not a tests-only red
commit. **Red tests go in the crate's `tests/` directory, or the phase records `reviews/phase-N/tdd-exempt.md` with
`kind: rust-inline` and the reason.** `red.sh` prints this hint when a red commit touches Rust source. `tdd-check.sh`
accepts the `rust-inline` exemption for `bug-fix` and the mission classes, and the reviewer judges the reason.

### The red/green check: suites, selection and dependencies

`red.sh` and `tdd-check.sh` run `story-test.sh` in clean worktrees, with the runner and setup of the main
checkout's committed tooling. It has six suites (specs 014, 030 and 032):

- `node`: every `*.test.mjs` outside `scripts/contract/` and `packages/studio-rules/`, and, when the phase changes a path under `gates/`, the
  `gates` tool, which runs the gate self-tests `gates/vitest.config.ts` includes (`gates/*.selftest.ts`) with vitest
  from the repository root;
- `contract`: `scripts/contract/*.test.mjs`;
- `cargo`: `cargo test --workspace`;
- `mission-shell`: svelte-check and the vitest `logic` project, as CI's "Gate: mission-shell", and a third tool, the
  browser-mode vitest `unit` project, when it is selected;
- `mission-ui`: the vitest `unit` project, then the `perf` project (one file at a time, never together with `unit`),
  in headless Chromium;
- `studio-rules`: every `packages/studio-rules/**/*.test.mjs`, run as in `node`; its tests start a Chromium from the same
  browser cache.

The browser tools (mission-ui `unit` and `perf`, mission-shell `unit`) start Chromium offline from the shared browser
cache: `STORY_BROWSER_CACHE`, or `PLAYWRIGHT_BROWSERS_PATH` when it is unset. No cache, an incomplete build or a
failed launch check is 2 with a browser cause. Each browser tool run is bounded by `STORY_BROWSER_TOOL_TIMEOUT` (whole
seconds from 1 to 3600, default 300; any other value is 2 before any suite): a run that reaches the bound is ended
with its whole process tree and is 2 with the tool cause `timeout`, its report not read. Exit 0 is a pass, 1 an
assertion failure, and 2 a run that gave no evidence: a compile or tool error, a missing package or module, zero
tests, a browser that did not start or went away, a tool that timed out, a test file no suite runs, or an empty
selection.

- **Selection.** The suites come from the paths the phase changed (`tooling/speckit/bin/story-suites.mjs`, the one
  place the mapping lives). A suite runs when it owns a changed path; a changed shared input (the lockfile, a root
  manifest or toolchain file, `tsconfig.base.json`, `contracts/**`, the story tooling) runs every non-browser suite; some of them
  `studio-rules` too (below).
  A browser project runs only for its own package's tests: mission-ui `unit` and `perf` when the phase changes a file
  under `packages/mission-ui/test/**`, mission-shell `unit` when it changes a mission-shell test file or helper
  outside `test/logic/`. A source-only change or a shared input alone selects no browser project, and the runner logs
  `browser projects not selected: <package> (source-only)` or `(shared input only)`. Any mission-ui or `vendor/ocelle`
  path also selects mission-shell's svelte-check and `logic`. The node suite runs the gate self-tests only when a path
  under `gates/` changed, and logs `gate self-tests not selected (no change under gates/)` otherwise. `tdd-check`
  selects once from base to HEAD and uses that selection in every worktree; `red.sh` selects from base to the red
  commit, and `tdd-check` re-runs each red commit with its own selection. **The selection covers the phase's own
  tests, not regressions in suites the phase did not select: CI is the regression gate.** Cargo therefore runs only
  when a phase selects it.
- **The transition flag.** `BROWSER_SELECTS_SOURCE` in `story-suites.mjs` is `false` until 031's phase 1 flips it,
  after #203 (the svelte alignment) has landed. Once it is `true`, any change under `packages/mission-ui/**` or
  `vendor/ocelle/**` selects mission-ui and mission-shell `unit`, and any change under `packages/mission-shell/**`
  selects mission-shell `unit`; a shared input alone still selects no browser project. The flag is read from the main
  checkout's committed tooling, so it applies to runs made after the commit that flips it.
- **Hand runs.** A hand run of `story-test.sh` runs mission-shell `unit` only when `STORY_TEST_ONLY` or
  `STORY_TEST_SUITES` names `mission-shell`; otherwise the log says `unit` did not run.
- **Node-suite flow runs need the browser cache.** The node suite runs the tooling's real-browser fixture tests
  (`story-browser-real.test.mjs`), so every flow run whose selection includes `node` needs `STORY_BROWSER_CACHE` or
  `PLAYWRIGHT_BROWSERS_PATH` in the caller's environment; without one those tests fail and the node suite is not
  green.
- **The suite `studio-rules` needs a Chromium.** So it runs only for a change of `packages/studio-rules/**`,
  `vendor/ocelle/**`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `tsconfig.base.json` or `.nvmrc`. The root
  `package.json`, `.npmrc`, `contracts/**`, the story tooling and the Cargo files do not select it. Without a browser
  its browser tests fail and say why; they are not skipped. A hand run in a checkout without the package leaves the
  suite out and names it.
- **One exception for optional helpers, in `studio-rules` only.** A missing package in a failing file normally makes
  the run unusable (2). Playwright and Vite try `bufferutil` and `fsevents` and do without them, so a failing browser
  test would never be usable red. In this suite a miss of these two packages is not counted when the importing file, by
  its real path, is in `node_modules/playwright-core/lib/` or `node_modules/vite/dist/node/`. Every other package,
  importer and suite keeps the rule. The runner tells the hook the suite in `STORY_HOOK_SUITE` and clears a value set
  by the caller.
- **A new dependency lands before the red commit.** Worktrees install offline from the shared pnpm store, with no
  lifecycle scripts. Red commits run with no overlay, and a red commit holds test files only, so a phase that adds a
  package commits the manifest and lockfile change before its red commit, normally in the scaffold commit. The runs
  of the final tests on base and on the scaffold install with HEAD's manifests and lockfile, then restore the run
  commit's before the tests.
- **No retry.** Every worktree runs once. The studio-core supervisor flake (#62) can fail a phase that selects cargo
  at random: `tdd-check` then reports `fail`, with the failing test named in the log. Until op 004 lands, the
  operator's phase accept gate is the only way to accept such a phase; nothing reruns the suite.
- **Rust final tests that do not build on base** (FR-016). Final tests in `tests/` that use API the phase adds fail
  to build on base, and the cargo suite gives 2 there. `tdd-check` counts that base run as red (1) only when every
  build error is an unresolved item (E0425, E0412, E0433, E0599 or E0432) or rustc's `CARGO_BIN_EXE_<name>` error
  for a binary the phase adds, every error sits in an overlaid test file under a crate's `tests/`, the phase has a
  scaffold commit, and on the scaffold the test binary of every test target that reported an error fails on an
  assertion; the final tests of a crate the phase adds (no workspace member on base, so they did not run there)
  count under the same scaffold condition. A syntax error, a type mismatch, an error in `src/`, no scaffold, or a
  scaffold on which only another binary fails (#62) keeps the run at 2. Any other unusable suite in the same run
  keeps it at 2 as well, unless its own rule accepts it. `tdd-check.json` keeps the raw exit as
  `final_tests_on_base_exit` and records `final_tests_on_base_counted` and `final_tests_on_base_reason`. Red
  commits, the scaffold and HEAD are judged by their raw exit.
- **Node or TypeScript final tests that import a module the phase adds** (FR-018). An overlaid test that imports a
  relative module the scaffold adds cannot load it on base: the file gives 2 there. `tdd-check` counts that base run
  as red (1) only when every file that gave 2 failed on that import alone, the specifier is relative (`./`, `../`) or
  a path, and the phase has a scaffold commit on which the same file is red. For the `node`, `contract` and
  `studio-rules` suites the error must be Node's ESM `ERR_MODULE_NOT_FOUND` raised in the test file's own process (not in a child it starts) for
  an import in an overlaid test file, and the file Node names must be absent at base and present at HEAD. For the
  vitest `logic` project and svelte-check's TS2307, the importer must be the overlaid test file itself, and one of the
  specifier's TypeScript candidates (as written; `.js` to `.ts` or `.tsx`, `.mjs` to `.mts`, `.cjs` to `.cts`;
  extensionless to `.ts`, `.tsx` or `/index.ts`) must exist at HEAD and none at base; any unhandled error in the
  vitest run keeps `logic` at 2, and svelte-check also counts a file that is red on the scaffold only at runtime. The
  same rule covers the browser tools (mission-ui `unit` and `perf`, mission-shell `unit`) and the node suite's
  `gates` tool (spec 032 FR-018): the file must be an overlaid test file of that tool, the importer vite names, joined
  to the tool's working directory (the package directory, or the repository root for `gates`), must be that file, and
  for a browser tool the browser must have started with no cause and the tool must not have timed out; a tool record
  whose `unhandled` is missing or not an array is refused. svelte-check's TS2307 for a mission-shell `unit` test file
  counts when that file fails an assertion in `unit` on the scaffold. A bare package, an error raised in a source file
  or a child process, a module missing at HEAD too, a CommonJS `MODULE_NOT_FOUND`, no scaffold, or any other signal
  keeps the run at 2. Each unusable suite (and each mission-shell, mission-ui or gates tool) is judged by its own rule,
  this one or FR-016, and the reason records every rule that accepted one. Only the final-tests-on-base run is judged
  this way.

## Architecture review

Architect Andy (`.claude/agents/architect-andy.md`) is an independent architecture reviewer. His procedure is
[`tooling/speckit/architecture-review.md`](../tooling/speckit/architecture-review.md), and his receipts are checked by
`tooling/speckit/bin/architecture-check.sh` (which runs `architecture-evidence.mjs`). The profile, the procedure, the
validator and its tests are ported from Ocelle-HQ/ocelle-components PR 161 at
`53196e3f0c44a02e12defddb05e8a98fc4751522`; each ported file names that commit and the Studio seams it adapts. 161's
design-evidence layer, phase-evidence layer and execution contract are not ported.

**Classes.** Andy reviews the four mission classes (`feature`, `architectural`, `cross-runtime-contract`,
`governance-security`: `"architecture_review": true` in `classes.json`), never an op. `architecture-check.sh required`
answers whether the current feature has Andy, and fails closed when that cannot be decided. An op found to have
architectural impact is re-triaged as a mission (`triage-tara`, FR-018).

**What he judges.** Six topics (boundaries, compatibility, sequencing, graph and inventory, enforcement, integration)
against Studio's units and governing sources: the Rust core in `crates/`, the `apps/` hosts (`apps/desktop`,
`apps/dashboard`) and `apps/storybook`, the Lit screens in `packages/mission-ui` and `packages/studio-rules`, the Svelte
shell in `packages/mission-shell`, the vendored contract in `contracts/` with the types generated on both sides, and the
vendored elements in `vendor/ocelle`. The governing sources are the constitution, `docs/`, `contracts/` and the
feature's spec and plan; Studio has no ADR directory.

**Stages.**

| Stage | When | Andy writes | Checked by |
|---|---|---|---|
| plan lens | each plan squad round (`lens=architecture`) | `reviews/plan/round-R/lens-architecture.json` | the squad `status.sh` |
| post-task | after tasks and the analysis, before the tasks gate | `reviews/execution/architecture-N.json` | `execution-status`; `record-gate.sh tasks` |
| phase | each review round, after `tdd-check.sh N`, before the review | `reviews/phase-N/architecture-J.json` | `phase-status N`; `verdict.sh N`, `units.sh` |
| landing | `/ocelle-land` §4, after the last merge of `main`, the docs and the retrospective | `reviews/landing/architecture-N.json` | `landing-status`, again at the CI wait |

`/ocelle-run` and the `studio-plan-squad`, `studio-sdd` and `studio-story` workflows run the steps. The orchestrator
gives Andy only the stage, the round, the feature, the phase and the paths of the committed decision records
(FR-004). `phase-status N` judges the receipt at HEAD before the review; `verdict.sh` and `units.sh` judge it at the
`head` of the round they read (`--head`).

**Receipts.** A receipt (`ocelle-architecture-review/v1`) binds its input: the tasks digest after tasks, the phase
base and candidate for a phase, the base `origin/main` and candidate at landing. It is current while the candidate's
content outside the review-only paths is unchanged. The review-only paths are the feature's `reviews/` directory, the
knowledge run directory and gate rows appended to the feature's `approvals.md` in `record-gate.sh`'s format (any other
change to that file is a content change); `story_same_code` in the story `common.sh` and `sameArchitectureContent` in
`architecture-evidence.mjs` apply this one rule, comparing the reference commit to the judged one. Andy redacts it before its first commit and commits it alone,
under scope role `architecture`, the only role that may write one. The validator refuses a receipt that is missing,
stale, uncommitted, changed or deleted by a later commit, added together with another file, unredacted, holding
`human:`, or blocking. A phase review round binds its receipt (`architecture_receipt`, `architecture_digest`) and
copies every blocking `ARCH` finding the operator has not overruled; an operator acceptance does not clear missing,
stale or blocking architecture evidence.

**Decision records.** A blocking finding routed to the operator stops the flow (exit 4) until the operator records a
decision: `tooling/speckit/bin/record-gate.sh architecture <stage> <K> <ARCH-id>=<overrule|remediate>[,…] [note]`
writes `reviews/<stage>/architecture-K-decision.md` and commits it alone as
`docs(gate): architecture <stage> <K> by the operator`. No profile may write that path. An `overrule` stops the
finding blocking for receipt K only; a `remediate` goes through the fix loop (Planner Pim's tasks fix after tasks, the
implementer's fix in a phase, an operator round and a phase fix at landing), and the next receipt follows.

**Legacy list.** `architecture_legacy` in `tooling/speckit/governance/classes.json` names the features
(`specs/NNN-x`) that passed their plan gate before Andy landed; they keep their flow without him. It was seeded by a
probe of every `specs/*/approvals.md` with a `plan` `approve` row on `origin/main` and every open branch, and always
lists `specs/012-port-architect-andy`, which bootstraps Andy. The landing pass of 012 repeats the probe. A change to
the list is a governance edit in a reviewed mission or op.

## Commands

| Purpose | Command |
|---|---|
| Interactive flow (subagents, gates as questions; the same skill as the other Ocelle repositories) | `/ocelle-run #<issue>`, `/ocelle-run resume` |
| Landing pass | `/ocelle-land <PR>` |
| Draft agent-ready issues | `/studio-issue-writing <request>` |
| Workflow engine (same flow, unattended between gates) | `specify workflow run studio-triage -i issues="#N"`, `specify workflow resume <run-id>` |
| Implementer for a phase (the one routing point; a preview, writes nothing) | `node tooling/speckit/bin/route-implementer.mjs <N>` |
| Route phase N and commit its routing record (the implement step of both flows) | `.specify/extensions/story/scripts/route.sh <N>` |
| Review plan for a class | `node tooling/speckit/bin/review-plan.mjs plan <class> [--areas a,b]` / `current` |
| Review lenses of phase N | `node tooling/speckit/bin/review-plan.mjs phase <N>` |
| Phase status | `.specify/extensions/story/scripts/units.sh [--require-phase N \| --require-all]` |
| Landing record (in `/ocelle-land`) | `node tooling/speckit/bin/landing-record.mjs start\|write\|squash <feature-dir> …` |
| Profile scorecard (on demand, after the operator gate; never a gate) | `node tooling/speckit/bin/profile-scorecard.mjs measure\|generate\|check\|refresh` |
| Install or upgrade Spec Kit | `bash tooling/speckit/install.sh` (needs `uv`; version in `tooling/speckit/VERSION`, source commit in `COMMIT`, Python dependencies in `constraints.txt`) |
| Drift check | `node tooling/speckit/bin/sync-check.mjs` |
| Governance tests | `node --test tooling/speckit/test/*.test.mjs` |

`specify` is not needed to use the flow: the generated copies under `.specify/` and `.claude/skills/` are committed.
To run the workflow engine, use `uvx --from git+https://github.com/github/spec-kit@v1.4.8 specify …`.

### Changing the flow

Edit the canonical source under `tooling/speckit/` (extensions, workflows, governance), run
`bash tooling/speckit/install.sh`, and commit both. Never edit `.specify/extensions/`, `.specify/workflows/` or
`.claude/skills/speckit-*` by hand: `sync-check.mjs` reports any drift. It checks byte-identical copies, executable
bits, renders and symlinks, the registry (timestamps ignored), the core files against their manifest hashes, and the
loop bounds. Spec Kit rewrites bare `scripts/`, `templates/` and `memory/` paths in command bodies while rendering.
Write repository paths in commands so they are not rewritten (for example `npm run hygiene`), and the sync check
catches any that are.

### Hygiene gate integration

The hygiene gate runs the sync check. `pnpm hygiene` is
`node tooling/speckit/bin/sync-check.mjs && node scripts/check-hygiene.mjs`, so drift fails the gate before the
content rules run. `pnpm test:scripts` includes `tooling/speckit/test/sync-check.test.mjs` and
`tooling/speckit/test/guard-commit.test.mjs`. The gate's CI command now calls the two detectors with node before
`pnpm test:scripts` and `pnpm test:terminology`
(`node tooling/speckit/bin/sync-check.mjs && node scripts/check-hygiene.mjs && pnpm test:scripts && pnpm test:terminology`),
so a refused pnpmfile hook is reported before pnpm runs (specs/022-pnpmfile-age-override, FR-013). The hygiene plant
`extension story: scripts/verdict.sh differs` hand-edits an installed copy to prove that drift fails the gate.

## Recovery

- **Interrupted agent step:** the records say where the flow stands. `/ocelle-run resume` reads them in order.
  `base.sh` is idempotent, a red commit that was not proven red is not recorded, and a phase whose latest review is
  stale shows up in `units.sh` again.
- **Failed workflow run:** fix the cause, then `specify workflow resume <run-id>`. It re-runs the failed step. Run
  state lives in `.specify/workflows/runs/` (ignored by git).
- **A gate waits for the operator:** gates declare no `verdict_input`, so a non-interactive `resume` leaves them
  paused. The operator answers in a terminal, or through `/ocelle-run`.
- **Scope violation:** the step is redone once with the files named, then escalated.
- **Stale evidence:** any change to the inputs a report was bound to (`input_digest`) or to code after a review makes
  the status scripts report stale. With `--final`, they fail. The fix is a new check or review, never an edit of the
  old one.
- **History folds:** `fold-history.sh` keeps every commit the evidence names, and keeps each architecture receipt
  commit and decision-record commit by itself with its message, so the receipt and decision-record checks hold on
  the folded branch; a design fold over one is refused. Freshness is checked by tree, so it survives folds. The old
  head is kept as `refs/studio/prefold/<label>/<branch>`.

## Known limitations

- **No local-model harness was exercised.** The profiles are written to be small enough for local inference, but no
  Qwen or other local harness was run against them. Only hosted Claude subagents were tested.
- **The workflow engine was exercised only on its shell steps, gates and resume.** A full unattended engine run with
  agent command steps (which start the `claude` CLI) was not run. The interactive path was tested: subagents with
  scripts and gates.
- **The browser suites give usable evidence only in part** (spec 032). Browser projects are selected only by their
  own package's tests until the transition flag is flipped. On a tree without #203's fix (the svelte alignment),
  mission-shell `unit` gives 2 wherever it is selected. Mission-ui gives 2 until 031 removes its `@spec-kitty/*`
  imports. Each browser tool run is bounded by `STORY_BROWSER_TOOL_TIMEOUT` (whole seconds from 1 to 3600, default
  300 s); on the real tree at 032's base, a flow run that selects mission-ui gives `mission-ui.unit` 2 `timeout` in
  its vite-cold worktree (every fresh flow worktree), and whether removing the `@spec-kitty/*` imports clears it is
  unproven; warming vite's cache is follow-up issue #216. Every node-suite flow run, in any lane, needs
  `STORY_BROWSER_CACHE` or `PLAYWRIGHT_BROWSERS_PATH`: without one the real-browser fixture tests fail and the node
  suite is not green, and with one those tests add the per-worktree time 032's `measurements.md` records. So another
  lane's phase that changes a mission-shell test helper outside `test/logic/` or a mission-ui test now selects a
  browser project and gets 2 for those causes. The storybook tests are covered by no suite: a phase that changes one
  gets an unusable result (exit 2). The CI `unit-tests` gate is still dormant, and #69 stays open for it (its
  bullet 1).
- **The hygiene rule `changed-files-gate`** applies to the shell scripts gates run: those under `scripts/`, `gates/`
  and `.github/`, and any `.sh` a package.json script or workflow names. The 12 governance evidence scripts
  (canonical and installed) are excluded by an explicit file list, `GOVERNANCE_EVIDENCE_SCRIPTS` in
  `scripts/hygiene/rules.mjs`, approved by the operator. A new evidence script that runs `git diff` must be added there
  deliberately.
- **The commit guard is a guard, not a sandbox.** It reads command text and stops mistakes and shortcuts, not a
  determined adversary. The triage-link rule applies once the constitution is on `origin/main`, which bootstraps
  the PR that introduces this flow.
- **Reinstalling rewrites timestamps.** `install.sh` restores the committed registry and manifests when only
  timestamps changed. `summary.sh --commit` records a new summary commit whenever it runs.

## Deferred

- **Execution contract and independent execution review** (ocelle-components PR #161). Deferred because:
  - the mechanism has not been validated natively on Spec Kit 1.4.8;
  - it adds two agent calls per pass to every mission;
  - it overloads the squad fix and verify roles with modes.

  Revisit after a few missions have run on this flow, with evidence that task-level design gaps escape the
  analysis and the phase reviews.
- **Parallel `[P]` tasks in worktrees**, and the related worktree return check, were not ported.
- **Component-library tooling**, which does not apply to Studio and was omitted: component preflight, pixel text,
  visual runtime recording, evidence reuse, mutation tooling and the story-evidence runner.
