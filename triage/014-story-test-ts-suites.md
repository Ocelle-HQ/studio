---
triage: 014
issues: [63]
decision: mission
class: governance-security
areas: [security, ci-perf, docs-hygiene]
target: "story-test-ts-suites"
in_scope: [63]
out_of_scope: [62]
semver: none
followed_up: [001-dependabot-ignores/phase-1]
spec_prompt: "Make the story flow's test-first evidence work for TypeScript and Svelte per triage 014: add a mission-shell suite (vitest projects logic and unit, svelte-check typecheck) to tooling/speckit/bin/story-test.sh under the 0/1/other exit contract, decide whether mission-ui and storybook TS tests join or are out of scope, install Node dependencies offline from the shared pnpm store in setup_command with a measured cost per worktree, make the two hygiene tests of #63 pass in a temporary worktree with a test that reproduces it, so an unchanged base exits 0; state how tdd-check behaves until #62 lands."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-21T16:46:12Z
---
# Triage 014: story test suites for TypeScript and Svelte, and Node dependencies in red/green worktrees

## Issues read

- **Operator ask (2026-12-21, "Tooling op first")**: the story tooling (`tooling/speckit/bin/story-test.sh`, called
  as `test_command` by `.specify/extensions/story/scripts/red.sh` and `tdd-check.sh`) runs only `node --test` over
  tracked `*.test.mjs` and `cargo test`. Studio's TypeScript and Svelte tests are invisible to it. Add the
  mission-shell suite, keep the exit contract (0 pass, 1 assertion failure, anything else unusable), decide on
  mission-ui and storybook, check `test_pathspec`. Budget: a focused local run under 60 s.
- **#63** (open, no labels, no comments): tdd-check worktrees skip Node tests and fail two hygiene tests on an
  unchanged base. Causes: (1) `setup_command` is only `cargo fetch`, so 19 of 41 node test files are `SKIPPED`;
  (2) `scripts/hygiene/cargo-pins.test.mjs` and `scripts/hygiene/rust-toolchain.test.mjs` fail only in the
  worktree; (3) the kitty-core flake #62. Wanted: offline pnpm install from the shared store, the two hygiene tests
  passing in a worktree with a test that reproduces it, an unchanged base exiting 0. Found in
  ops/001-dependabot-ignores, phase 1, R1-01 (branch `claude/chore-deps-config`).
- **#62** (open): kitty-core supervisor race, `a_child_that_has_exited_beats_a_ready_future` fails at random on
  base and head. Owned by the Rust lane as op 004 (PR #65, branch `claude/w1-design-rust-004-flake`).

Checked against the code on this branch (`claude/tooling-story-test-suites`, at `753b212`):

- `story-test.sh` suites are `node` and `cargo` only (`STORY_TEST_SUITES`, default `node,cargo`). Its header still
  says "The UI suites need the npm install that #8 unblocks"; the vendoring in #53 has since removed that blocker.
- `story-config.yml` `setup_command` is `if [ -f Cargo.toml ]; then cargo fetch --locked --quiet; fi`.
- `test_pathspec` already counts `:(glob)**/*.test.ts` and `:(glob)**/*.spec.ts` (and `gates/**/*.selftest.ts`), so a
  red commit of `.test.ts` files already passes the test-files-only rule. The gap is in the runner, not the
  pathspec. Note that `*.test.ts` also matches `packages/mission-ui` (192 files) and
  `apps/storybook/tests/visual/stories.visual.spec.ts` (1 file); `packages/mission-shell` has 31.
- `packages/mission-shell`: `test` is `vitest run` over two projects, `logic` (Node, `test/logic/**`) and `unit`
  (browser mode, Playwright Chromium headless); `typecheck` is `svelte-check --fail-on-warnings`. `packages/mission-ui`
  runs `unit` and `perf` projects, both browser mode, `perf` serial with wall-clock ceilings.
- **Cause (2) of #63 reproduced; it is cause (1).** Both failing tests spawn `scripts/check-hygiene.mjs`, which
  dynamically imports `yaml` (`check-hygiene.mjs:137`, `:260`). Without `node_modules` the child exits with
  "hygiene: fail closed: Cannot find package 'yaml'", its stdout carries no finding, and the parent fails on the
  assertion. Reproduced in this checkout (no `node_modules`): both tests `not ok`, the third test in the files passes.
  `story-test.sh` detects "needs npm install at run time" only in the test file's own output, not in a spawned
  child's discarded stderr, so these two are counted as assertion failures (exit 1) instead of `SKIPPED`. That is a
  second defect: a missing dependency reads as red evidence.
- `tdd-check.sh` runs the whole `test_command` in each worktree (red commit, final tests on base, scaffold, HEAD).
  Any unrelated failure on base therefore masks or fakes red, and any flake at HEAD makes the phase `fail`.
- `story_run_tests_at` treats a failing `setup_command` as exit 2 (unusable), which is correct under constitution
  VIII ("a check that did not run is reported as not run").

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #63 | issue | in scope | The worktree setup and the two hygiene tests are the same runner and worktree work. |
| #62, op 004, PR #65 | issue, op, PR | out of scope, dependency | Owned by the Rust lane. This work must state tdd-check's behaviour until it lands (see Risks). |
| Mission 009 (`specs/009-mission-shell-follow-ups`, branch `claude/w1-design-c-shell`), analysis finding I1 | mission | motivating, waits on this | Its tests are `*.test.ts` under vitest and svelte-check; red.sh records nothing, tdd-check fails. I1 option (a) is this work. Its Phase 1 red evidence is type errors, which today's contract classes as exit 2. |
| Triage 009 (#28, #30) | triage | context | The mission-shell follow-ups whose red steps need this runner. |
| ops/001-dependabot-ignores, R1-01 (branch `claude/chore-deps-config`) | op review finding | origin of #63 | The operator accepted manual evidence there; this removes the need. |
| #27 | issue | adjacent, not folded | "scope pnpm -r tests": workspace test scoping for CI and `pnpm test`. This work scopes the story runner only; it must not change `pnpm test`. |
| #52, triage 001 on `claude/w1-design-52` | issue | adjacent, not folded | Stack-specialist implementers by path; no overlap with the runner, but a TS phase routed there will rely on this suite. |
| #61 | issue | context | Parallel missions and collision-free numbering; why this record's number (014) is assigned, not the next free one. |
| PR #64 | PR | possible conflict | Changes `.claude/` session permissions; this work changes synced copies under `.claude/skills`. Rebase order matters, no scope overlap. |
| #60 | issue | unrelated | The changed-files gate; not a runner question. |

## Decision and class

**Decision: `mission`, class `governance-security`.** The operator asked for "a tooling op first". The class rules
place any change to `tooling/speckit`, `.specify/` or `.claude/` in `governance-security`, which is a mission class,
and the change also decides what evidence lets a phase merge (`tdd-check.json` feeds `verdict.sh`, `units.sh` and
`/ocelle-land`). It also carries open design questions the spec must settle (suite selection, type errors as red,
mission-ui scope). So `op` / `bounded-op` would under-review it. The work can still be small and land first; the
class only sets the review depth (spec check, security, ci-perf and fresh lenses, landing review). If the operator
wants it as an op, that is the operator's call at approval, recorded as an exception.

Areas: `security` (tooling/speckit, .specify, .claude, scripts/hygiene tests, and an install that runs the
`allowBuilds` scripts in a worktree), `ci-perf` (skipped or missing suites must never count as pass; the 60 s budget
and per-worktree install cost), `docs-hygiene` (story-config.yml and story-test.sh prose, development-workflow docs).
`frontend` is not an area: no screen or package source changes are expected; if the spec needs a package script in
`packages/mission-shell`, add `frontend` then.

semver `none`: development tooling only, no product surface.

## Scope

In scope:

1. A mission-shell suite in `story-test.sh`: vitest `logic` and `unit` projects and the svelte-check typecheck,
   normalised to 0 / 1 / other. The spec must define when a svelte-check error is an assertion failure (exit 1, for
   example a type test in a `*.test.ts` file) and when it is unusable (exit 2), because mission 009's Phase 1 red
   evidence is type errors.
2. A decision in the spec: `packages/mission-ui` (browser-mode `unit` and serial `perf`) and the storybook visual spec
   either join now or are explicitly out of scope with the reason (cost against the 60 s budget, the perf ceilings,
   Chromium availability). Whatever is left out must not read as a pass for a phase that changes those tests.
3. Suite selection: how the runner picks suites (all, or by the phase's changed paths), so a TypeScript-only phase
   is not judged by unrelated cargo or node results, without letting a phase pick away a suite it affects.
4. `setup_command`: an offline `pnpm install --frozen-lockfile --offline` (or equivalent) from the shared store,
   with the cost per worktree measured and recorded; a store miss or install failure is exit 2, never a pass or skip.
5. #63: the two hygiene tests pass in a temporary worktree, with a test in `tooling/speckit/test` (or next to the
   tests) that reproduces the worktree condition; and the runtime-missing-package detection covers spawned children,
   so a missing package is `SKIPPED` or unusable, never an assertion failure.
6. Goal: on an unchanged base, `test_command` exits 0 in a fresh worktree, apart from the #62 flake.
7. Sync: `tooling/speckit` copies in `.specify/` and `.claude/skills` updated, `sync-check.mjs` green; tooling tests
   in `tooling/speckit/test`.

Out of scope: the #62 fix (op 004); changing `pnpm test`, CI jobs or the vitest configs' meaning (#27); new
mission-shell or mission-ui tests beyond what the runner needs; the review/verdict scripts' rules.

## Risks and open questions

- **#62 until op 004 lands.** The spec must state the behaviour: with the cargo suite selected, `tdd-check` can
  report `fail` at random on base or head (about 0.5 % per run per the issue). Options for the spec: suite selection
  keeps cargo out of phases that do not touch Rust; a rerun policy is not acceptable as a silent pass (VIII). The
  operator decides any interim acceptance.
- **Offline install at old commits.** The red worktree checks out the red commit's lockfile. A lockfile whose
  packages are not in the shared store fails offline; that must surface as exit 2 with a clear message.
- **Install runs build scripts** (`allowBuilds`: esbuild, rs-module-lexer) inside a worktree of an arbitrary branch
  commit; security lens to confirm this equals what a normal checkout already does.
- **Budget.** Browser-mode vitest needs Chromium from the shared Playwright cache and is slow to start; the
  mission-ui suite (192 files, serial perf project) likely breaks 60 s. tdd-check runs three or four worktrees, each
  with an install; the spec must give a budget per run and per check.
- **Exit mapping for vitest and svelte-check** (compile or config errors versus failed expectations) needs fixtures
  that prove each mapping, including that zero tests run is not a pass.
- The stale "#8 unblocks" comment in `story-test.sh` goes with this change.
