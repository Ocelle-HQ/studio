# Test evidence: op 016, phase 1

- Base: `51b012afb4ef3bedf89d4fa1bb60864fb6bbf5af`
- Red commit (tests only): `36d37fb42054526125516a5b86b7d98ce5d38c2e` (`test(op-016): check @types/node as an exact 22.y.z pin`)
- Green commit (tested candidate): `cfa754f0f9c9302b00b4cbe866e6486fa30448ac` (`test(op-016): allow any exact @types/node 22.y.z in the op-001 guard`)

All output is redacted with `tooling/speckit/bin/redact-sandbox-paths.sh`.

## Red: `node --test scripts/hygiene/dependabot-ignores.test.mjs` on 36d37fb

Exactly the three new `@types/node` tests fail, each with the "module or export is missing" message; the other 14
tests of the file pass.

```text
ok 1 - an unrestricted @playwright/test ignore in the npm entry gives no finding (positive control)
ok 2 - an npm entry without an ignore list is a finding
ok 3 - an ignore list without @playwright/test is a finding
ok 4 - a @playwright/test ignore narrowed by versions is a finding
ok 5 - a @playwright/test ignore narrowed by update-types is a finding
ok 6 - a Dependabot file without an npm entry is a finding
ok 7 - a missing Dependabot file (null) is a finding
ok 8 - the gate reports dependabot-playwright-ignore only when the Playwright ignore is missing
ok 9 - the npm entry ignores exactly lit, @types/node majors, postcss-lit 1.4.2 and @playwright/test
ok 10 - the repository Dependabot file passes the dependabot-playwright-ignore rule
ok 11 - the npm entry keeps the 14-day cooldown and versioning-strategy increase
ok 12 - every Dependabot entry keeps the 14-day cooldown
ok 13 - pnpm-workspace.yaml keeps minimumReleaseAge 20160
ok 14 - the pinned versions and the Playwright image are unchanged
not ok 15 - @types/node pin check accepts exact 22.y.z versions
    types-node-pin.mjs module or export typesNodePinAllowed is missing: Cannot find module '<repo>/scripts/hygiene/types-node-pin.mjs' imported from <repo>/scripts/hygiene/dependabot-ignores.test.mjs
not ok 16 - @types/node pin check refuses other majors, ranges, tags and inexact versions
    types-node-pin.mjs module or export typesNodePinAllowed is missing: Cannot find module '<repo>/scripts/hygiene/types-node-pin.mjs' imported from <repo>/scripts/hygiene/dependabot-ignores.test.mjs
not ok 17 - root package.json pins @types/node to an exact 22.y.z
    types-node-pin.mjs module or export typesNodePinAllowed is missing: Cannot find module '<repo>/scripts/hygiene/types-node-pin.mjs' imported from <repo>/scripts/hygiene/dependabot-ignores.test.mjs
# tests 17
# pass 14
# fail 3
```

### Note on `red.sh 1 phase`

`red.sh` reported `tests_only: true`, `red: true`, `recorded: true` (exit code 1). Its log
(`reviews/phase-1/red-phase.log`) does **not** show the three new tests: the detached worktree has no npm install,
so `tooling/speckit/bin/story-test.sh` reported `SKIPPED scripts/hygiene/dependabot-ignores.test.mjs (needs npm
install: yaml)`. The exit code 1 comes from unrelated failures in that worktree (`cargo-pins.test.mjs` test 9,
`operator-id.test.mjs` test 6, `rust-toolchain.test.mjs` test 5), which pass in the main checkout (see
`pnpm test:scripts` below). The red evidence for this phase is therefore the direct run above, not the `red.sh`
log. A test change cannot fix this (the file needs `yaml` for its group 3 and 4 tests before and after the op).

## Green: `node --test scripts/hygiene/dependabot-ignores.test.mjs` on cfa754f (exit 0)

```text
ok 1 - an unrestricted @playwright/test ignore in the npm entry gives no finding (positive control)
ok 2 - an npm entry without an ignore list is a finding
ok 3 - an ignore list without @playwright/test is a finding
ok 4 - a @playwright/test ignore narrowed by versions is a finding
ok 5 - a @playwright/test ignore narrowed by update-types is a finding
ok 6 - a Dependabot file without an npm entry is a finding
ok 7 - a missing Dependabot file (null) is a finding
ok 8 - the gate reports dependabot-playwright-ignore only when the Playwright ignore is missing
ok 9 - the npm entry ignores exactly lit, @types/node majors, postcss-lit 1.4.2 and @playwright/test
ok 10 - the repository Dependabot file passes the dependabot-playwright-ignore rule
ok 11 - the npm entry keeps the 14-day cooldown and versioning-strategy increase
ok 12 - every Dependabot entry keeps the 14-day cooldown
ok 13 - pnpm-workspace.yaml keeps minimumReleaseAge 20160
ok 14 - the pinned versions and the Playwright image are unchanged
ok 15 - @types/node pin check accepts exact 22.y.z versions
ok 16 - @types/node pin check refuses other majors, ranges, tags and inexact versions
ok 17 - root package.json pins @types/node to an exact 22.y.z
# tests 17
# pass 17
# fail 0
```

## Green: `pnpm test:scripts` on cfa754f (exit 0)

```text
# tests 706
# suites 0
# pass 706
# fail 0
# cancelled 0
# skipped 0
# todo 0
```

## Green: `pnpm hygiene` on cfa754f (exit 0)

```text
sync-check: tooling/speckit and the installed .specify/ and .claude/skills copies are in sync
hygiene: 0 finding(s)
```

## Green: `git diff --stat 51b012a..cfa754f`

Only the test file, the new module and the op directory changed. `package.json`, `pnpm-lock.yaml`, `.github/`,
`docs/`, `scripts/check-hygiene.mjs`, `scripts/hygiene/rules.mjs` and `scripts/hygiene/index.js` are unchanged.

```text
 .../reviews/phase-1/base.sha                       |    1 +
 .../reviews/phase-1/red-commits                    |    1 +
 .../reviews/phase-1/red-phase.log                  | 4428 ++++++++++++++++++++
 ops/016-types-node-major-guard/tasks.md            |    6 +-
 scripts/hygiene/dependabot-ignores.test.mjs        |   41 +-
 scripts/hygiene/types-node-pin.mjs                 |   15 +
 6 files changed, 4488 insertions(+), 4 deletions(-)
```

## Scratch check (not committed)

With the root `package.json` `@types/node` temporarily edited, then restored with `git checkout -- package.json`
before any commit:

```text
== 22.20.7
ok 1 - root package.json pins @types/node to an exact 22.y.z
== 23.0.0
not ok 1 - root package.json pins @types/node to an exact 22.y.z
  error: 'root package.json @types/node is "23.0.0", not an exact 22.y.z pin'
== ^22.20.4
not ok 1 - root package.json pins @types/node to an exact 22.y.z
  error: 'root package.json @types/node is "^22.20.4", not an exact 22.y.z pin'
```
