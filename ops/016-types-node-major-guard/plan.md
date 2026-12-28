# Plan: Allow @types/node 22.x in the op-001 guard

**Op**: [op.md](op.md) | **Spec**: [spec.md](spec.md) | **Class**: bounded-op | **Semver**: none |
**Areas**: security, ci-perf

## Summary

Move the `@types/node` check out of an exact string comparison into a pure function `typesNodePinAllowed` in a new
module `scripts/hygiene/types-node-pin.mjs`. The red commit changes only the test file: it adds the value tests and
checks the live pin through the function, which does not exist yet, so those tests fail. The green commit adds the
module.

## Files to change

| Path | Change |
|---|---|
| `scripts/hygiene/dependabot-ignores.test.mjs` | Red commit: load the module, add the value tests, replace the exact `@types/node` assertion with a test through the function, extend the header comment. |
| `scripts/hygiene/types-node-pin.mjs` | New (green commit): `TYPES_NODE_MAJOR` and `typesNodePinAllowed`. |

Not changed: `package.json`, `pnpm-lock.yaml`, `.github/dependabot.yml`, `docs/ci.md` (it already says minor and
patch updates still come), `scripts/check-hygiene.mjs`, `scripts/hygiene/rules.mjs`, `scripts/hygiene/index.js`
(the new module is not a `*.test.mjs` file, so `entry-points.test.mjs` does not require it there), any other test.
Phase evidence the story scripts write under `ops/016-types-node-major-guard/reviews/phase-1/` is added by those
scripts.

## Approach

### Where the check lives

Today the policy is the test's own literal, so a tests-only red commit that also held the new check would pass at
once. Putting the check in a module the test imports gives a real red: the test commit fails until the module lands.
It is not added to `scripts/hygiene/rules.mjs`, because that module holds the hygiene gate's rules and triage 023
excludes rule changes; the new module is used by the test only.

### The module (`scripts/hygiene/types-node-pin.mjs`)

Header comment: op 016 / triage 023; the allowed major is fixed at 22 by operator decision; the pull request that
moves `engines.node` to a newer major and lifts the Dependabot `@types/node` ignore (`docs/ci.md`) moves this
constant too.

```js
export const TYPES_NODE_MAJOR = 22;
export function typesNodePinAllowed(spec) // true only for an exact `22.y.z` string, false otherwise
```

Implementation: `typeof spec === 'string'` and a full match of
`new RegExp(`^${TYPES_NODE_MAJOR}\\.(0|[1-9][0-9]*)\\.(0|[1-9][0-9]*)$`)`. No I/O, no import.

### The test file (`scripts/hygiene/dependabot-ignores.test.mjs`)

- Header comment: add that op 016 (triage 023) narrowed the `@types/node` guard to an exact 22.y.z.
- Load the module so that a missing module fails only the tests that use it, not the whole file (the file's existing
  pattern for `rules.checkDependabotPlaywrightIgnore`): a top-level
  `const pin = await import('./types-node-pin.mjs').catch((error) => ({ loadError: error }));` and a helper
  `allowed(spec)` that asserts `typeof pin.typesNodePinAllowed === 'function'` with a message that says the module
  or export is missing (including `pin.loadError?.message` when set), then returns the call's result.
- New group 4 tests, after the existing ones:
  - `'@types/node pin check accepts exact 22.y.z versions'`: `22.20.4`, `22.20.7`, `22.21.0`, `22.0.0` each
    `true`, and `pin.TYPES_NODE_MAJOR === 22`.
  - `'@types/node pin check refuses other majors, ranges, tags and inexact versions'`: every refused value of op.md
    acceptance 2 is `false`, each assertion labelled with the value (`JSON.stringify`, so whitespace and `undefined`
    show).
  - `'root package.json pins @types/node to an exact 22.y.z'`: `assert.ok(allowed(dev['@types/node']), ...)` with a
    message naming the value.
- In `'the pinned versions and the Playwright image are unchanged'`, remove only the line
  `assert.equal(dev['@types/node'], '22.20.4');`. The `@playwright/test`, `postcss-lit` and image assertions stay.

## Test approach (red first)

1. **Red (T001, T002).** Commit the test file alone: `test(op-016): check @types/node as an exact 22.y.z pin`,
   signed off. Run `.specify/extensions/story/scripts/red.sh 1 phase`; expected `tests_only: true`, `red: true`,
   `recorded: true`. In `red-phase.log`, exactly the three new `@types/node` tests of
   `dependabot-ignores.test.mjs` must fail, with the "module or export is missing" message, and every other test of
   that file must pass. Two hygiene tests are known to fail in tdd-check worktrees on an unchanged base (#63, out of
   scope); the red evidence is the named failure in the log, not the exit code alone. Also run
   `node --test scripts/hygiene/dependabot-ignores.test.mjs` on the red commit and keep its redacted output.
2. **Green (T003).** Add the module: `test(op-016): allow any exact @types/node 22.y.z in the op-001 guard`, signed
   off (the change is test support only, semver none).
3. **Evidence (T004).** On the green commit, record (redacted, with red and green SHAs):
   `node --test scripts/hygiene/dependabot-ignores.test.mjs` (all pass), `pnpm test:scripts` with its `# tests`,
   `# pass`, `# fail` lines, `pnpm hygiene`, and `git diff --stat <base>..HEAD` showing only the two files above and
   the op directory. Optionally, as a scratch check not committed: with `package.json` temporarily set to `22.20.7`,
   then `23.0.0`, the live test passes, then fails naming the value; restore `package.json` before any commit.
   A failing run is recorded as failing, rerun once alone, and reported to the orchestrator.

## Constitution Check

| Principle | Check |
|---|---|
| I to VI | Not touched: no app, host, contract, UI, design-system or naming change. |
| VII. Public-repository hygiene | Literals only; no temporary paths in the new tests; evidence redacted; `pnpm hygiene` passes on the green commit. |
| VIII. Test-first, evidence-based acceptance | Red commit is the test file alone and fails for the named reason; green adds the module; runs recorded on a named commit. No Rust, so no `tdd-exempt.md`. |
| IX. Independent review | Phase review by reviewer-renata, lenses security and ci-perf; the operator decides at the gates. The narrowing of the guard is the operator's decision (triage 023, answers in `e9b349f`). |
| X. Signed-off, conventional commits | `test(op-016): ...` and `docs(op-016): ...`, each with `-s`. No CI check skipped. |
| Quality gates | No gate removed. The guard still refuses majors other than 22 and every non-exact pin. |

No new public surface and no open design decision: the op stays an op.
