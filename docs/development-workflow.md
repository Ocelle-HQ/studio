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
                         ─▶ per phase: base ─▶ red commit ─▶ green ─▶ tdd-check ─▶ independent review ─▶ fix … (bounded)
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
   incomplete. The implementer commits the failing tests alone and proves them red (`red.sh`), then implements.
   `tdd-check.sh` re-checks red and green in clean worktrees. `reviewer-renata` reviews in a fresh session.
   `verdict.sh` validates the verdict against the evidence. Fixes run test-first and go back to review.
5. **Completion.** `units.sh --require-phase N` must pass before the next phase, and `units.sh --require-all` before
   the summary. Completion needs every task ticked, intact review history, and either a fresh approval with a
   passing (or justified exempt) red/green check on the same code, or an operator acceptance of the latest round.
6. **Landing.** `/ocelle-land` runs the landing pass. The operator merges. Agents never merge.

## Change classes

The class decides which steps run and how many independent agents look at the work. It is data
([`tooling/speckit/governance/classes.json`](../tooling/speckit/governance/classes.json)), read by
`review-plan.mjs`, `round.sh`, `tdd-check.sh` and the review command, not prose. Areas add specialist lenses: a lens
runs only when the class or the approved areas select it.

| Class | Route | Spec check | Squad lenses (round 1) | Analysis | Phase review lenses | Landing review | TDD | Min. agent calls, one phase |
|---|---|---|---|---|---|---|---|---|
| `docs-only` | op | – | – | – | docs-hygiene | – | exempt (docs-only, verified mechanically) | 3 |
| `bounded-op` | op | – | – | – | + areas | – | required | 4 |
| `bug-fix` | op | – | – | – | + areas | – | required (red test reproduces the defect) | 4 |
| `feature` | mission | yes | correctness, testability, architecture + areas | yes | + areas | – | required | 12 |
| `architectural` | mission | yes | correctness, testability, fresh, architecture + areas | yes | + areas | yes | required | 14 |
| `cross-runtime-contract` | mission | yes | correctness, testability, contract, rust-host, frontend, architecture | yes | contract, rust-host, frontend | yes | required | 16 |
| `governance-security` | mission | yes | correctness, security, fresh, architecture | yes | security | yes | required | 14 |

`cross-runtime-contract` requires the areas `contract`, `rust-host` and `frontend`, and `governance-security`
requires `security`. Missing required areas are an error.

The counts come from `node tooling/speckit/bin/review-plan.mjs plan <class> [--areas a,b]`. A count is the minimum
for one phase with a clean first review (triage, design agents, one lens call per lens, implementer and reviewer,
and for the mission classes Architect Andy's post-task, phase and landing receipts). Each extra phase adds 2 calls
(implementer and reviewer), each review/fix round adds 2, each squad fix/verify pass adds 2, and each later squad
round adds 2 (refuter plus the `fresh` lens). For a mission class with Andy each extra phase, each review/fix round
and each later squad round add one more call (his receipt or his lens); see "Architecture review" below. The measured counts in the fixture
validation are in [`governance-validation.md`](governance-validation.md).

**Specialist lenses** (`frontend`, `rust-host`, `contract`, `a11y`, `visual`, `security`, `ci-perf`,
`docs-hygiene`) are not always-on agents. A squad lens is one `lens-lotte` call with that lens. A phase-review lens is
a checklist that the one `reviewer-renata` call applies. `review-plan.mjs areas <base-sha>` suggests areas from the
changed paths.

## Roles

| Profile | Does | Writes | Never |
|---|---|---|---|
| `triage-tara` | decision, class, areas, scope | `triage/NNN-*.md` | code, specs, GitHub state |
| `analyst-anouk` | spec check, analysis after tasks | `reviews/spec/check-K.md`, `analysis-report.md` | fixes |
| `planner-pim` | spec fix, squad fix, op setup | spec, plan, tasks | code, tests, review files |
| `lens-lotte` | one squad lens | `reviews/plan/round-R/lens-<name>.json` | commits |
| `refuter-rik` | refutes lens findings | `refute.md` | artifacts |
| `verifier-vera` | verifies squad fixes | `verify-K.md` | artifacts |
| `implementer-ivan` | test-first implementation and fixes | code, tests, task ticks | verdicts, `tdd-check.json` |
| `reviewer-renata` | independent phase review | `reviews/phase-N/round-K.md` | code (no Edit tool) |
| `architect-andy` | architecture lens and receipts | `lens-architecture.json`, `reviews/<stage>/architecture-N.json` | code, tests, decision records |

The implementer never approves its own work. `scope-check.sh <role> <base>` checks after each delegation that a
profile touched only what its role may. Operator decisions (`decide.sh`, `accept.sh`, `record-gate.sh`) take the
operator id from `git config studio.operator` (or `STUDIO_OPERATOR`), never from git's `user.name`.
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
checkout's committed tooling. It has four suites: `node` (every `*.test.mjs` outside `scripts/contract/`),
`contract` (`scripts/contract/*.test.mjs`), `cargo` (`cargo test --workspace`) and `mission-shell` (svelte-check
and the vitest `logic` project, as CI's "Gate: mission-shell"). Exit 0 is a pass, 1 an assertion failure, and 2 a
run that gave no evidence: a compile or tool error, a missing package or module, zero tests, a test file no suite
runs, or an empty selection.

- **Selection.** The suites come from the paths the phase changed (`tooling/speckit/bin/story-suites.mjs`, the one
  place the mapping lives). A suite runs when it owns a changed path; a changed shared input (the lockfile, a root
  manifest or toolchain file, `tsconfig.base.json`, `contracts/**`, the story tooling) runs all four. `tdd-check`
  selects once from base to HEAD and uses that selection in every worktree; `red.sh` selects from base to the red
  commit, and `tdd-check` re-runs each red commit with its own selection. **The selection covers the phase's own
  tests, not regressions in suites the phase did not select: CI is the regression gate.** Cargo therefore runs only
  when a phase selects it.
- **A new dependency lands before the red commit.** Worktrees install offline from the shared pnpm store, with no
  lifecycle scripts. Red commits run with no overlay, and a red commit holds test files only, so a phase that adds a
  package commits the manifest and lockfile change before its red commit, normally in the scaffold commit. The runs
  of the final tests on base and on the scaffold install with HEAD's manifests and lockfile, then restore the run
  commit's before the tests.
- **No retry.** Every worktree runs once. The kitty-core supervisor flake (#62) can fail a phase that selects cargo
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
  a path, and the phase has a scaffold commit on which the same file is red. For the `node` and `contract` suites the
  error must be Node's ESM `ERR_MODULE_NOT_FOUND` raised in the test file's own process (not in a child it starts) for
  an import in an overlaid test file, and the file Node names must be absent at base and present at HEAD. For the
  vitest `logic` project and svelte-check's TS2307, the importer must be the overlaid test file itself, and one of the
  specifier's TypeScript candidates (as written; `.js` to `.ts` or `.tsx`, `.mjs` to `.mts`, `.cjs` to `.cts`;
  extensionless to `.ts`, `.tsx` or `/index.ts`) must exist at HEAD and none at base; any unhandled error in the
  vitest run keeps `logic` at 2, and svelte-check also counts a file that is red on the scaffold only at runtime. A bare
  package, an error raised in a source file or a child process, a module missing at HEAD too, a CommonJS
  `MODULE_NOT_FOUND`, no scaffold, or any other signal keeps the run at 2. Each unusable suite (and each mission-shell
  tool) is judged by its own rule, this one or FR-016, and the reason records every rule that accepted one. Only the
  final-tests-on-base run is judged this way.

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

**What he judges.** Six topics (boundaries, compatibility, sequencing, graph and inventory, enforcement,
integration) against Studio's units and governing sources: the Rust core in `crates/`, the `apps/` hosts
(`apps/desktop`, `apps/dashboard`) and `apps/storybook`, the Lit screens in `packages/mission-ui`, the Svelte shell in
`packages/mission-shell`, the vendored contract in `contracts/` with the types generated on both sides, and the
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
content outside the review-only paths is unchanged. Andy redacts it before its first commit and commits it alone,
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
| Implementer for a phase (the one routing point; #52 adds stack routing) | `node tooling/speckit/bin/route-implementer.mjs <N>` |
| Review plan for a class | `node tooling/speckit/bin/review-plan.mjs plan <class> [--areas a,b]` / `current` |
| Phase status | `.specify/extensions/story/scripts/units.sh [--require-phase N \| --require-all]` |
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
`tooling/speckit/test/guard-commit.test.mjs`. The gate's CI command is unchanged. The hygiene plant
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
- **The browser-mode `unit` project of mission-shell does not run** in the red/green check, as it is dormant in CI
  (#69). A changed `unit` test file is checked by svelte-check only, and the log says its runtime assertions did not
  run. The mission-ui tests and the storybook tests are covered by no suite: a phase that changes one gets an unusable
  result (exit 2) until a suite covers them.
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
