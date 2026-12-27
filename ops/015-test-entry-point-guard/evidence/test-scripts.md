# Evidence: test:scripts runs every hygiene test file (op 015, phase 1)

Red commit: `eb94f5b` (`test(op-015): guard that directory test entry points import every test file`).
Green commit (tested candidate for all runs below): `1bef895` (`fix(op-015): run every hygiene test file in test:scripts`).
Node: `v22.24.0`. Paths are redacted with `tooling/speckit/bin/redact-sandbox-paths.sh`.

## Red: `node --test scripts/hygiene/entry-points.test.mjs` on `eb94f5b`

Exit code 1. The repository test fails and names exactly the three unwired files; the nine parser and gap tests pass.
`red.sh 1 phase` reported `tests_only: true`, `red: true`, `recorded: true` (log: `reviews/phase-1/red-phase.log`). The
guard's own failure is at lines 530-541 of that log. The log also shows three spawn-based hygiene tests failing in the
tdd-check worktree, whose `node scripts/check-hygiene.mjs` cannot load the package `yaml` there:
`cargo-pins.test.mjs` test 9 (line 417), `operator-id.test.mjs` test 6, end to end (line 760), and
`rust-toolchain.test.mjs` test 5 (line 1029). `hygiene.test.mjs` is skipped there (line 27). None of those files
changed in this phase; that is the known worktree failure on an unchanged base (#63, out of scope), not part of this
red.

```text
TAP version 13
# Subtest: entry points: every *.test.mjs in a test:scripts directory is imported by its index.js
not ok 1 - entry points: every *.test.mjs in a test:scripts directory is imported by its index.js
  ---
  duration_ms: 4.065002
  type: 'test'
  location: '<repo>/scripts/hygiene/entry-points.test.mjs:77:1'
  failureType: 'testCodeFailure'
  error: |-
    directory test entry points with gaps:
    missing: scripts/hygiene/entry-points.test.mjs
    missing: scripts/hygiene/gitattributes.test.mjs
    missing: scripts/hygiene/operator-id.test.mjs
    + actual - expected
    
    + [
    +   'missing: scripts/hygiene/entry-points.test.mjs',
    +   'missing: scripts/hygiene/gitattributes.test.mjs',
    +   'missing: scripts/hygiene/operator-id.test.mjs'
    + ]
    - []
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
  actual:
    0: 'missing: scripts/hygiene/entry-points.test.mjs'
    1: 'missing: scripts/hygiene/gitattributes.test.mjs'
    2: 'missing: scripts/hygiene/operator-id.test.mjs'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file://<repo>/scripts/hygiene/entry-points.test.mjs:96:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: entry points: bare and void imports, with or without ";", single or double quotes, are accepted
ok 2 - entry points: bare and void imports, with or without ";", single or double quotes, are accepted
  ---
  duration_ms: 0.293074
  type: 'test'
  ...
# Subtest: entry points: an import only in a // or /* */ comment counts as not imported (scenario 4)
ok 3 - entry points: an import only in a // or /* */ comment counts as not imported (scenario 4)
  ---
  duration_ms: 0.21768
  type: 'test'
  ...
# Subtest: entry points: an import of a file that does not exist is a dead import (scenario 3)
ok 4 - entry points: an import of a file that does not exist is a dead import (scenario 3)
  ---
  duration_ms: 0.140972
  type: 'test'
  ...
# Subtest: entry points: any other line with import( is unrecognised; require is not an import (scenario 5)
ok 5 - entry points: any other line with import( is unrecognised; require is not an import (scenario 5)
  ---
  duration_ms: 0.163487
  type: 'test'
  ...
# Subtest: entry points: a directory without index.js or without test files is a gap
ok 6 - entry points: a directory without index.js or without test files is a gap
  ---
  duration_ms: 0.09267
  type: 'test'
  ...
# Subtest: entry points: files that are not *.test.mjs are not required imports
ok 7 - entry points: files that are not *.test.mjs are not required imports
  ---
  duration_ms: 0.11407
  type: 'test'
  ...
# Subtest: entry points: directories come from node --test arguments, flags dropped, trailing / removed
ok 8 - entry points: directories come from node --test arguments, flags dropped, trailing / removed
  ---
  duration_ms: 0.380517
  type: 'test'
  ...
# Subtest: entry points: no derived directory, or none equal to the guard's own, fails (scenario 6)
ok 9 - entry points: no derived directory, or none equal to the guard's own, fails (scenario 6)
  ---
  duration_ms: 0.472809
  type: 'test'
  ...
# Subtest: entry points: a failure lists every gap with repository-relative paths
ok 10 - entry points: a failure lists every gap with repository-relative paths
  ---
  duration_ms: 0.320013
  type: 'test'
  ...
1..10
# tests 10
# suites 0
# pass 9
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 64.443736
```

## Green, on `1bef895`

### `node --test scripts/hygiene/entry-points.test.mjs`

Exit code 0.

```text
ok 1 - entry points: every *.test.mjs in a test:scripts directory is imported by its index.js
ok 2 - entry points: bare and void imports, with or without ";", single or double quotes, are accepted
ok 3 - entry points: an import only in a // or /* */ comment counts as not imported (scenario 4)
ok 4 - entry points: an import of a file that does not exist is a dead import (scenario 3)
ok 5 - entry points: any other line with import( is unrecognised; require is not an import (scenario 5)
ok 6 - entry points: a directory without index.js or without test files is a gap
ok 7 - entry points: files that are not *.test.mjs are not required imports
ok 8 - entry points: directories come from node --test arguments, flags dropped, trailing / removed
ok 9 - entry points: no derived directory, or none equal to the guard's own, fails (scenario 6)
ok 10 - entry points: a failure lists every gap with repository-relative paths
# tests 10
# pass 10
# fail 0
```

### Directory and file-by-file counts (spec acceptance 4)

| Command | Exit | `# tests` | `# pass` | `# fail` |
|---|---|---|---|---|
| `node --test scripts/hygiene scripts/gate-proof scripts/vendor` | 0 | 246 | 246 | 0 |
| `node --test scripts/hygiene/*.test.mjs scripts/gate-proof/*.test.mjs scripts/vendor/*.test.mjs` | 0 | 246 | 246 | 0 |

The counts are equal: the directory entry points now load every test file.

### `pnpm test:scripts`, three runs

| Run | Exit | `# tests` | `# pass` | `# fail` |
|---|---|---|---|---|
| 1 | 0 | 323 | 323 | 0 |
| 2 | 0 | 323 | 323 | 0 |
| 3 | 0 | 323 | 323 | 0 |

No run failed, so no rerun was needed. Test names from the three wired files in run 1
(`grep -E '^\s*ok [0-9]+ - (the bare id passes|a multi-row approvals|gitattributes:|entry points:)'`):

```text
ok 65 - gitattributes: the generated mission-status fixtures are LF text marked generated
ok 66 - gitattributes: the hand-written changes script is LF text and not marked generated
ok 67 - entry points: every *.test.mjs in a test:scripts directory is imported by its index.js
ok 68 - entry points: bare and void imports, with or without ";", single or double quotes, are accepted
ok 69 - entry points: an import only in a // or /* */ comment counts as not imported (scenario 4)
ok 70 - entry points: an import of a file that does not exist is a dead import (scenario 3)
ok 71 - entry points: any other line with import( is unrecognised; require is not an import (scenario 5)
ok 72 - entry points: a directory without index.js or without test files is a gap
ok 73 - entry points: files that are not *.test.mjs are not required imports
ok 74 - entry points: directories come from node --test arguments, flags dropped, trailing / removed
ok 75 - entry points: no derived directory, or none equal to the guard's own, fails (scenario 6)
ok 76 - entry points: a failure lists every gap with repository-relative paths
ok 188 - the bare id passes in every allowed record path, in every letter case, with LF and CRLF
ok 189 - a multi-row approvals table with the id in every operator cell and in a note passes
```

The `gitattributes:` lines are from `gitattributes.test.mjs`, the `entry points:` lines from `entry-points.test.mjs`,
and the last two lines (`the bare id passes ...`, `a multi-row approvals ...`) from `operator-id.test.mjs`.

### `pnpm hygiene`

Exit code 0.

```text
[WARN] Unsupported engine: wanted: {"node":"22.22.2"} (current: {"node":"v22.24.0","pnpm":"11.18.0"})
sync-check: tooling/speckit and the installed .specify/ and .claude/skills copies are in sync
hygiene: 0 finding(s)
```

### `pnpm test:terminology`

Exit code 0.

```text
# tests 13
# pass 13
# fail 0
```
