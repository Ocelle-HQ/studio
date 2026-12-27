---
op: 015
triage: triage/015-test-entry-point-guard.md
issues: [97]
class: bounded-op
mode_of_work: task_execution
accountable: "the operator (decided_by of triage/015-test-entry-point-guard.md)"
semver: none
status: started
---

# Op 015: Directory test entry points must import every test file

## Intent

This op closes GitHub issue #97. `pnpm test:scripts` passes the directories `scripts/hygiene`, `scripts/gate-proof`
and `scripts/vendor` to `node --test`. On Node 22 a directory argument loads the directory's `index.js`, so only the
test files that `index.js` imports run. On the base, `scripts/hygiene/index.js` does not import
`operator-id.test.mjs` or `gitattributes.test.mjs`, so neither runs in `test:scripts`, and so neither runs in the
hygiene CI job. A test that never runs counts as a pass, which constitution VIII forbids.

The op adds a guard test that fails, naming each file, when a directory entry point named in `test:scripts` does not
import one of its `*.test.mjs` files, or imports one that does not exist. It then wires the missing files into
`scripts/hygiene/index.js`. The directory scope (all three entry points, not only `scripts/hygiene`) and the class
`bounded-op` are the operator's, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck at the triage gate.

### Op-setup questions of triage 015, settled here (for approval at the op gate)

1. **Mechanism: (a), explicit imports plus a guard test.** Each `index.js` keeps its explicit list; the guard makes a
   missing or dead entry fail loudly. (b), loading every file at run time, would run a stray work-in-progress file
   silently and could load nothing and pass; (c) would change `package.json` and the CI wiring more widely. Neither
   is needed, so the op stays one bounded change.
2. **Directory list: (a), parsed from `test:scripts` in `package.json`.** The guard takes every argument of
   `test:scripts` that is a directory, so a fourth directory entry point is covered without editing the guard. To keep
   the parse from passing vacuously, the guard also fails when the parse finds no directory, or does not find the
   guard's own directory (`scripts/hygiene`), since then the guard itself would not run in CI.
3. **Top-level and tooling test files: no.** The guard covers directory entry points only. Whether every
   `scripts/*.test.mjs` and `tooling/speckit/test/*.test.mjs` is named in `test:scripts` or `test:scripts:dormant` is
   left for a separate issue, if the operator wants one.

No new public surface and no design choice remain open, so the op is not a mission. `docs-hygiene` is not added: the
rule is stated in the comment of `scripts/hygiene/index.js` and enforced by the guard, and nothing under `docs/`
changes.

## Acceptance

Each check below fails before the change (on the red commit the guard exists and fails; on the base it does not
exist).

1. **The guard names the gap.** `node --test scripts/hygiene/entry-points.test.mjs` on the red commit exits non-zero,
   and its failure message names exactly `scripts/hygiene/operator-id.test.mjs`,
   `scripts/hygiene/gitattributes.test.mjs` and `scripts/hygiene/entry-points.test.mjs` (the guard is not yet wired
   in either) as not imported, and no file in `scripts/gate-proof` or `scripts/vendor`. On the green commit it
   passes.
2. **The guard's parser is exact.** Tests in the same file, on in-memory fixtures, show that it accepts
   `void import('./x.test.mjs')` and `import('./x.test.mjs')` (with or without `;`, single or double quotes); ignores
   an import inside a `//` line comment or a `/* */` block comment; reports an import of a file that is not in the
   directory as dead; and reports any other line that contains `import(` as an unrecognised form.
3. **The guard cannot pass vacuously.** It fails when `test:scripts` yields no directory, when the guard's own
   directory is not among them, when a listed directory has no `index.js`, or when it has no `*.test.mjs` file.
4. **The tests run in CI's command.** On the green commit, `pnpm test:scripts` passes, its output contains test names
   from `operator-id.test.mjs`, `gitattributes.test.mjs` and `entry-points.test.mjs`, and the number of tests that
   `node --test scripts/hygiene scripts/gate-proof scripts/vendor` reports equals the number that
   `node --test scripts/hygiene/*.test.mjs scripts/gate-proof/*.test.mjs scripts/vendor/*.test.mjs` reports (on the
   base: 149 against 165 for `scripts/hygiene` alone).
5. **Nothing else regresses.** `pnpm hygiene`, `pnpm test:scripts` (three runs) and `pnpm test:terminology` pass on
   the green commit. `scripts/gate-proof/index.js`, `scripts/vendor/index.js`, `package.json`, `.github/` and every
   hygiene rule are unchanged.

## Constitution principles touched

- **VIII. Test-first, evidence-based acceptance.** The op restores "a check that did not run is reported as not run,
  never as a pass" for the three directory entry points. The guard is the red commit, committed alone (it is a
  `*.test.mjs` file, so the commit is tests-only); the wiring follows. No exemption is needed.
- **VII. Public-repository hygiene.** The guard uses in-memory fixtures and repository-relative paths only. Evidence
  logs are redacted with `tooling/speckit/bin/redact-sandbox-paths.sh` before they are committed.
- **IX and X.** Independent phase review for class `bounded-op` with the lenses `security` (`scripts/hygiene/**`) and
  `ci-perf` (the signal of the hygiene CI job). Signed-off, conventional commits. No check is skipped or retried in
  CI.
- Not touched: I to VI.
