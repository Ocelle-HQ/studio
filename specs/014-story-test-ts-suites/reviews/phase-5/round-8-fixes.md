# Phase 5 review round 8: fixes

Review: `round-8.md` (changes_requested, operator round at landing; CI run 52294845164 on a1dd3c7 failed
`Gate: eslint`, `Gate: proof (eslint)` and the SonarCloud Quality Gate). OP-03 is a behaviour defect in
`tooling/speckit/bin/story-suites.mjs` (super-linear time on some `--feature` values), so it is fixed test-first.
OP-01 and OP-02 are lint findings in test code (`no-useless-assignment`) that do not change behaviour, so they get no
red commit (fix procedure step 3, non-behavioural). The S4036 note at story-suites.mjs:422 is not blocking and is
left as it is.

## OP-03: red

Red commit: `fa960b3` (`test(014-story-test-ts-suites): phase 5 review round 8 red`), tests only. It adds three CLI
cases to `tooling/speckit/test/story-suites.test.mjs`:

- `a --feature value ending in several slashes drops the feature directory`: `specs/001-x///` and `specs/001-x/`
  select the same as `specs/001-x`. This is the regression case the review asks for. It passed on the old code
  as well, because `/\/+$/` trims a run that is at the end in linear time.
- `the --feature exclusion drops only the feature directory, not a sibling sharing its prefix`: with
  `specs/001-x//`, a deletion inside `specs/001-x` is dropped (empty selection) and `specs/001-xy/check.test.mjs`
  still selects node. With `specs/001-xy//`, `specs/001-x/check.test.mjs` still selects node. This case also passed
  on the old code.
- `a --feature value with a long run of slashes inside it is trimmed in linear time`: `specs` + 120000 slashes +
  `001-x`, run with a 3 s timeout. The value matches no path, so the selection must equal the one without
  `--feature`. This case shows the defect. A slash run that is not at the end makes `/\/+$/` retry from every
  position in the run, which is quadratic. Measured here with `node -e` on `'a' + '/'.repeat(n) + 'z'`:
  n=10000 took 40 ms, 50000 took 1239 ms, 100000 took 5690 ms and 130000 took 7343 ms. The index trim takes
  milliseconds. The value is kept under Linux's 128 KiB limit for one argument.

`red.sh 5 fix-8` recorded it: `"tests_only":true`, `"red":true`, `"recorded":true`, `"exit_code":1`,
`"tooling_tree":"19217f38e11e8c8321a41159c9398da97ce5a507"`. Log: `red-fix-8.log`. The failure is an assertion,
not a module or usage error. The only failing file is
`tooling/speckit/test/story-suites.test.mjs exit 1 (assertion failures)`, and in it only the linear-time case
fails (`not ok 55`, `story-suites.mjs did not finish within 3 s on a 120010-character --feature value`). The two
regression cases pass, and so do the other node files and the mission-shell suite.

## Fix commits

- `3ee6676` (`fix(speckit): trim --feature trailing slashes without a backtracking regex`). `main` now walks an
  index back over trailing `/` and slices once. The result is the same as before for every value: `'///'` still
  trims to `''`, which excludes nothing, as before.
- `d84acff` (`test(speckit): drop dead initial values flagged by no-useless-assignment`). `let result = null` in
  `msRun` and `let cargo = null` in `cargoRun` become `let result;` and `let cargo;`. Both the `try` and the `catch`
  paths assign before any read (the `catch` path still assigns `null`), so behaviour is unchanged.

Tested candidate: `d84acff`. On it:
- `pnpm lint` is clean, exit 0, with `@eslint/js` 10.0.1 installed per the lockfile (see the environment steps).
- `npm run -s test:scripts` passes, exit 0 (1378 tests, 1378 pass, 0 fail, 0 skipped, 0 todo).
- `node tooling/speckit/bin/sync-check.mjs` reports in sync. `story-suites.mjs` and the test files have no
  installed copies.
- `npm run -s hygiene` reports 0 findings (run after this note was written).

## Why lint did not catch OP-01 and OP-02 before CI

The lane never ran `pnpm lint`. Its checks are `test_command` (story-test.sh), `test:scripts`, `hygiene` and
`sync-check`, and none of them runs eslint. The local `node_modules` was also stale. The rule arrived with a
dependency bump on main, and the branch picked it up in a main merge:

- Main's `5ad9ae0` (`build(deps-dev): bump @eslint/js from 9.39.5 to 10.0.1`, 2026-12-21 23:53) moved
  `@eslint/js` to 10.0.1. Its `recommended` config adds `no-useless-assignment`. In 9.39.5 the rule is not in
  `recommended`: `node -e "...configs.recommended.rules['no-useless-assignment']"` printed `undefined`.
  `eslint.config.mjs` and `eslint` (10.16.0) did not change in a way that matters: between 6025f4f and d27bc76 the
  config only gained three globals.
- The phase heads pinned 9.39.5. `git show <c>:package.json` gives `"@eslint/js": "9.39.5"` at 6025f4f and at
  30b2ad9 (lockfile blob `89801ab67b`), and `"10.0.1"` at d27bc76 and at a1dd3c7 (lockfile blob `7fd2b9e597`).
  The branch first contains `5ad9ae0` at merge `1c365c7` (2026-12-28 01:49). b4bbdba, the earlier merge, does not
  contain it (`git merge-base --is-ancestor`).
- Each version was run on the file as committed at each head, with
  `git show <c>:tooling/speckit/test/story-test-exit.test.mjs | eslint --max-warnings 0 --stdin --stdin-filename ...`:
  - With 9.39.5, the install this checkout had from 2026-12-21: 6025f4f, 30b2ad9 and d27bc76 all exit 0.
  - With 10.0.1, the lockfile's version: 6025f4f exits 1 (`result`, line 388 there), and 30b2ad9, d27bc76 and
    a1dd3c7 exit 1 (`result` and `cargo`; lines 393 and 1011 at d27bc76 and a1dd3c7).
- CI did catch it, and earlier than the merge. CI runs on `pull_request`, which lints the PR merged with main, and
  main already had 10.0.1. So the first PR run, 52189664861 on ac6beb7 (2026-12-27 23:41, before the branch merged
  main), already failed `Gate: eslint` and `Gate: proof (eslint)` with these two errors. So did 52193558339 on
  5f76586, 52200722187 on 29335b6, 52204959127 on 1c365c7, 52210466847 on 013500f, 52292810511 on 48b3700 and
  52294845164 on a1dd3c7 (`gh run view <id> --log-failed`). No run on the branch succeeded. The lane did not read
  the CI results until this landing round.

In short, d27bc76 already failed `pnpm lint` against its own lockfile. The phase heads passed against theirs.
Nothing changed in the rules except the `@eslint/js` bump from main. The gap is that the lane never ran lint, and
the local install was stale, so a local `pnpm lint` would have passed even at d27bc76.

## Environment steps (R5-03)

- `pnpm install --frozen-lockfile --offline` (pnpm 11.18.0) at HEAD `fa960b3`, after the red run had finished.
  The lockfile was last changed at `a27d6ae`, and at HEAD it is blob `7fd2b9e5976001c68b6f3566d1af151dd1e0469b`.
  The local `node_modules` had been installed on 2026-12-21 against the older lockfile (`@eslint/js` 9.39.5,
  `typescript-eslint` 8.71.0, `svelte-eslint-parser` 1.8.1, `svelte-check` 4.7.6). The install brought it to the
  lockfile's versions (`@eslint/js` 10.0.1, `typescript-eslint` 8.75.0, `svelte-eslint-parser` 1.13.0,
  `svelte-check` 4.7.9). It ran offline from the existing pnpm store, with no network fetch, and changed no
  tracked file. The repository has no pnpmfile.
- The red run's per-suite setup (`story-setup.sh`) ran as it was, before that install. I set no environment variable
  and changed no toolchain. The red run took about 13 minutes.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| OP-01 | fixed: `let result;` replaces `let result = null`; both the try and catch paths assign before any read; lint only, no red (non-behavioural) | none (non-behavioural) | `tooling/speckit/test/story-test-exit.test.mjs` `msRun` (`d84acff`) |
| OP-02 | fixed: `let cargo;` replaces `let cargo = null`, same pattern; lint only, no red (non-behavioural) | none (non-behavioural) | `tooling/speckit/test/story-test-exit.test.mjs` `cargoRun` (`d84acff`) |
| OP-03 | fixed: `--feature` trailing slashes are trimmed by an index walk and one slice, with no regex; same result for every value | `fa960b3`: `a --feature value with a long run of slashes inside it is trimmed in linear time` (red), with the regression cases `a --feature value ending in several slashes drops the feature directory` and `the --feature exclusion drops only the feature directory, not a sibling sharing its prefix` (green before and after) (`red-fix-8.log`) | `tooling/speckit/bin/story-suites.mjs` `main` (`3ee6676`), `tooling/speckit/test/story-suites.test.mjs` (`fa960b3`) |
