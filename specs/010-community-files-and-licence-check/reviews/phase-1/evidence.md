# Phase 1 evidence: Licence rule

Supplementary record (tasks.md "Red evidence note"). Paths are repository-relative; command output is quoted after
`tooling/speckit/bin/redact-sandbox-paths.sh`.

## Context: mission 014 is not merged (studio#63)

T001 is done by the merge commit `6fc4e81` (origin/main `8b6969c`). Mission 014 (`claude/tooling-story-test-suites`,
studio#63) is **not** on main, so the story worktrees have no npm packages. Implementation went ahead without it by
operator decision (2026-12-27). Consequences, as tasks.md predicted:

- `story-test.sh` SKIPS every test file that imports `yaml` statically, here `scripts/hygiene/hygiene.test.mjs`, so
  `red.sh` and `tdd-check.sh` do not see the T005 red cases.
- `cargo-pins.test.mjs`, `rust-toolchain.test.mjs` and `operator-id.test.mjs` fail on the unchanged base, because the
  `check-hygiene.mjs` child they spawn cannot load `yaml`. So `red.sh` exits 1 (red) at every commit, whatever the
  phase's tests do. These failures are unrelated and never counted as red.

## T001 / T002: the merged base

`story-test.sh` run as `red.sh` runs it (`story_run_tests_at 6fc4e81`, fresh detached worktree, `setup_command`), exit
code **1**, not 0:

```
story-test: SKIPPED scripts/gate-proof/gate-proof.test.mjs (needs npm install: yaml)
story-test: SKIPPED scripts/hygiene/dependabot-ignores.test.mjs (needs npm install: yaml)
story-test: SKIPPED scripts/hygiene/hygiene.test.mjs (needs npm install: yaml)
story-test: node: scripts/hygiene/cargo-pins.test.mjs has assertion failures
story-test: node: scripts/hygiene/operator-id.test.mjs has assertion failures
story-test: node: scripts/hygiene/rust-toolchain.test.mjs has assertion failures
story-test: SKIPPED scripts/hygiene/security-age-exception.test.mjs (needs npm install at run time: Cannot find package 'yaml' )
story-test: node: ran 39 of 59 files
story-test: cargo: pass
```

(The remaining SKIPPED lines are the contract, bundle-budget, stylelint, manifest-screen and typings suites, for
missing npm packages.) The three failing files fail because their spawned `check-hygiene.mjs` misses `yaml`
(studio#63); `hygiene.test.mjs` is SKIPPED. So T001's condition (hygiene.test.mjs run, base passes) does **not** hold;
the operator decided to proceed regardless.

`base.sh 1` recorded `6fc4e81` in `base.sha`.

`node scripts/check-hygiene.mjs` at `6fc4e81`, run with `yaml` available (a scratch worktree outside the repository
whose packages came from `pnpm install --frozen-lockfile --offline` after `pnpm fetch --frozen-lockfile`):
`hygiene: 0 finding(s)`, exit 0. No finding to classify by the Hygiene rule.

Anchors that moved on the merged tree (checked at `6fc4e81`):

| Anchor in tasks.md | On the merged tree |
|---|---|
| `scripts/check-hygiene.mjs:44-47` (`listFiles`) | `:47-50` |
| `scripts/check-hygiene.mjs:181-222` (`configFindings`), `:209` | `:184-234`; `checkVendor` call at `:215` |
| `scripts/hygiene/cargo-pins.mjs:14`, `:27`, `:68`, `:82`, `:109` | unchanged |
| `scripts/vendor/integrity.mjs:11` | unchanged |
| `scripts/gate-proof/lib.mjs:192-219` (`applyPlant`/`restorePlant`), `:235` (pattern check) | `applyPlant` at `:193`, `restorePlant` at `:224`; the clean-output pattern check at `:258` |
| `scripts/hygiene/hygiene.test.mjs:715` (fixture helper) | `:716` |
| `scripts/hygiene/hygiene.test.mjs:841-863` (ordered pattern list) | `:831-853`; positional assertions run on to `plants[22]` |
| `gates/plants/hygiene/plant.json` (18 entries) | **23 entries** (operator-id, security-age plants added on main); the licence plant is appended as entry 24, index 23 |
| `scripts/hygiene/index.js` | **already imports `gitattributes.test.mjs`**, and `entry-points.test.mjs` (op 015, #97) already guards that every test file is imported |
| `README.md` L487 (`Gate: hygiene` row), L665 (`## Licence`) | L491, L667 (the sentence at L671) |
| `README.md` L44, L221 | text moved; not used by phase 1 |
| `scripts/hygiene/rules.mjs:168` | unchanged (the operator-id pattern) |

So T005's import test fails on `licence.test.mjs` only (not on `gitattributes.test.mjs`), and T010 adds only the
`licence.test.mjs` import. `gitattributes.test.mjs` at `6fc4e81`: `node --test scripts/hygiene/gitattributes.test.mjs`
2 tests, 2 pass. It already runs in CI through `index.js`, so this is not its first run (analysis T1 is moot).

## T003: scaffold

`9b6f0c3` `chore(010-community-files-and-licence-check): phase 1 scaffold`; `scaffold.sh 1` reported
`"tests_touched":false,"recorded":true`.

## T006: red

Red commit `cb0d3df` `test(010-community-files-and-licence-check): phase 1 red — Licence rule` (tests only).

`.specify/extensions/story/scripts/red.sh 1 phase`:

```
{"phase":"1","label":"phase","sha":"cb0d3df817b6cfc9bc527925e2a0346c109def19","tests_only":true,"red":true,"recorded":true,"exit_code":1,"log":"specs/010-community-files-and-licence-check/reviews/phase-1/red-phase.log","non_test":" ","hint":""}
```

`red-phase.log`, file by file:

| File | Ran? | Result | Counted as red? |
|---|---|---|---|
| `scripts/hygiene/licence.test.mjs` | ran | 32 of 32 fail, each on an assertion (`deepEqual` against the scaffold's `[]`); no module or syntax error | **yes**: the missing licence rule |
| `scripts/hygiene/entry-points.test.mjs` | ran | 1 fails: `missing: scripts/hygiene/licence.test.mjs` (not imported by `index.js`) | yes: caused by the red commit, fixed by T010 |
| `scripts/hygiene/hygiene.test.mjs` | **SKIPPED** (`yaml`) | not run | **not seen by red.sh or tdd-check.sh** (studio#63); manual run below |
| `scripts/hygiene/cargo-pins.test.mjs` | ran | 1 fails (`the hygiene script runs the exact-pin rule only when a root Cargo.toml exists`) | no: unrelated, fails on the base too (child misses `yaml`) |
| `scripts/hygiene/rust-toolchain.test.mjs` | ran | 1 fails (`the hygiene script reports a floating toolchain channel`) | no: unrelated, same cause |
| `scripts/hygiene/operator-id.test.mjs` | ran | 1 fails (end-to-end case; the child printed nothing) | no: unrelated, same cause |
| cargo | ran | pass | n/a |

So `red.sh`'s red is backed by `licence.test.mjs` (and `entry-points.test.mjs`), not only by the unrelated files.

### Manual red run of `hygiene.test.mjs` (T005)

SKIPPED by story-test.sh; not seen by red.sh or tdd-check.sh (studio#63). Run on the red commit `cb0d3df`, in a
detached scratch worktree outside the repository whose `node_modules` linked the main checkout's packages (installed
by `pnpm install --frozen-lockfile`), command:

```
node --test --test-reporter=tap scripts/hygiene/hygiene.test.mjs
```

Exit 1; `# tests 87`, `# pass 85`, `# fail 2`:

- `not ok 68 - the plant descriptor names the unique label and commits no token literal`: `deepEqual` fails, the
  descriptor has no licence plant at the end of the ordered pattern list (the missing plant).
- `not ok 69 - index.js imports every test file of scripts/hygiene, so node --test scripts/hygiene/ runs them all`:
  actual `[ 'licence.test.mjs' ]`, expected `[]` (the missing import).

Both fail on the missing behaviour, on an assertion.

## T013: verification on `f0e3bcf`

All runs on the implementation commit `f0e3bcf` (`feat(010-community-files-and-licence-check): phase 1 — Licence
rule`), in a detached scratch worktree outside the repository, packages from `pnpm install --frozen-lockfile --offline`
(store warmed by `pnpm fetch --frozen-lockfile`). Not run by `red.sh` or `tdd-check.sh`.

- `pnpm hygiene && pnpm test:scripts && pnpm test:terminology`: exit 0. `hygiene: 0 finding(s)` (no finding at all, so
  none to allow under the Hygiene rule); `test:scripts` 736 tests, 736 pass; `test:terminology` 13 tests, 13 pass.
- `node --test scripts/hygiene/`: 237 tests, 237 pass; the output holds the `licence.test.mjs` cases and the two
  `gitattributes:` cases.
- None of the 24 hygiene expectFailPatterns occurs in that clean output (checked string by string against
  `gates/plants/hygiene/plant.json`).
- Quickstart, Phase 1: `"license": "MIT"` set in `packages/mission-shell/package.json`, then
  `node scripts/check-hygiene.mjs`, exit 1:

  ```
  FINDING [licence-field] packages/mission-shell/package.json:5: license is "MIT", not Apache-2.0
  hygiene: 1 finding(s)
  ```

  Undone with `git checkout`; the tree was clean afterwards.
- `node scripts/gate-proof.mjs local --only hygiene`: exit 0, `gate-proof: hygiene ok (planted exit 1, 239962 ms)`. By
  `scripts/gate-proof/lib.mjs:250-282` that means: the clean run exited 0 and held no expectFailPattern, every one of
  the 24 plants (the licence plant, entry 24, included) exited non-zero with its pattern in the output, and the
  worktree was clean after each restore.
- `gates/dormant.json` does not list `hygiene` (US1 scenario 7).

`red.sh` and `tdd-check.sh` cannot show the T005 cases green either, because `hygiene.test.mjs` stays SKIPPED without
mission 014 (studio#63); the runs above are the record for them.

## Review round 1 fixes (`8f964f7`)

R1-02 is fixed with tests only. Twelve cases in `scripts/hygiene/licence.test.mjs` check each named error path by its
exact message. They test behaviour that already exists, `licence.mjs` is unchanged, and so there is no `fix-1` red
commit (fix skill step 3: a weak test is made stronger in the fix commit). To show that each new case can fail, a
throwaway copy outside the repository (`licence.mjs`, `cargo-pins.mjs`, `scripts/vendor/integrity.mjs` and both test
files) had one mutation applied at a time. Each mutation ran against the new test file and against the round-1 test
file (`1a6dbb5`). The full log is `mutation-fix-1.log`.

| Mutation in `licence.mjs` | Round-1 tests failing | New tests failing |
|---|---|---|
| `:161` a manifest with no licence table returns `[]` | 0/32 | 2/44 |
| `:174` dotted `license.workspace` other than `true` inherits | 0/32 | 1/44 |
| `:177` another inline table inherits | 1/32 | 2/44 |
| `:182` inherited-licence message text changed | 0/32 | 1/44 |
| `:98` unparsed header skipped | 0/32 | 1/44 |
| `:100` escaped header key allowed | 0/32 | 1/44 |
| `:102` `[[package]]` / `[[workspace.package]]` allowed | 0/32 | 2/44 |
| `:119` unparsed line skipped | 0/32 | 2/44 |
| `:122` escaped key allowed | 0/32 | 1/44 |
| `:217` unreadable file skipped | 0/32 | 1/44 |
| none | 0/32 | 0/44 |

Every one of the twelve new cases fails under at least one mutation. Each passing case holds an otherwise valid
manifest, so a removed branch makes the manifest pass and does not land in some other finding. The unreadable file is
a tracked manifest that was replaced by a directory in the working tree. Git still lists it, so it exists but cannot
be read.

Checks on `8f964f7`:

- `tooling/speckit/bin/story-test.sh` in the story worktree: exit 1. On the node side only
  `cargo-pins.test.mjs`, `rust-toolchain.test.mjs` and `operator-id.test.mjs` fail. That is the studio#63 gap (R1-01),
  and the same three fail at base. `licence.test.mjs` passes 44/44. `hygiene.test.mjs` is SKIPPED. On the cargo side
  the `kitty-stub` `openapi` tests fail because the generated routes file is missing outside a `setup_command`
  worktree. That is the environment issue the round-1 review noted, and this fix changes no Rust.
- In a scratch worktree with `pnpm install --frozen-lockfile --offline`: `pnpm hygiene` passes (`hygiene: 0
  finding(s)`, sync-check in sync), `node --test scripts/hygiene/` gives 249/249, the three studio#63 files plus
  `hygiene.test.mjs` give 128/128, `pnpm test:scripts` gives 748/748 (736 + 12), `pnpm test:terminology` gives 13/13,
  and `eslint --max-warnings 0 scripts/hygiene/licence.test.mjs` gives exit 0.
- `hygiene.test.mjs` is not changed by this fix.

## Review round 2 fixes (`9f1641b`)

R2-02 and R2-03 are fixed with tests only. Four cases were added to `scripts/hygiene/licence.test.mjs` (44 to 48 tests).
They test behaviour that already exists and `licence.mjs` is unchanged, so there is no `fix-2` red commit (fix skill
step 3). The method is the same as round 1. A throwaway copy outside the repository had one mutation applied at a
time, and each mutation ran against the new test file and against the round-2 test file (`1c7b9df`). The full log is
`mutation-fix-2.log`.

| Mutation in `licence.mjs` | Round-2 tests failing | New tests failing |
|---|---|---|
| `:91` multi-line string guard removed | 0/44 | 2/48 |
| `:131` second `[workspace.package]` licence key allowed | 0/44 | 1/48 |
| `:81` `path[2] !== 'metadata'` clause removed | 0/44 | 1/48 |
| none | 0/44 | 0/48 |

The multi-line-string bypass case, where the description hides the only `license` line, fails under `:91` by itself.
So removing the guard lets a manifest with no licence pass, and the case catches that.

Checks on `9f1641b`:

- `tooling/speckit/bin/story-test.sh` in the story worktree: exit 1, the same failures as round 1. On the node side
  only `cargo-pins.test.mjs`, `rust-toolchain.test.mjs` and `operator-id.test.mjs` fail, one test each (studio#63,
  R2-01). `hygiene.test.mjs` is SKIPPED. On the cargo side, three `kitty-stub` `openapi` tests fail because the
  generated routes file is missing outside a `setup_command` worktree. This fix changes no Rust.
- In a scratch worktree with `pnpm install --frozen-lockfile --offline`: `node --test scripts/hygiene/licence.test.mjs`
  gives 48/48 and `node --test scripts/hygiene/` gives 253/253. `pnpm test:scripts` gives 752/752 and
  `pnpm test:terminology` gives 13/13. `pnpm hygiene` passes (`hygiene: 0 finding(s)`, sync-check in sync).
  `eslint --max-warnings 0 scripts/hygiene/licence.test.mjs scripts/hygiene/licence.mjs` exits 0.
