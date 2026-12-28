---
phase: 1
round: 3
reviewer: reviewer-renata
verdict: changes_requested
base: 6fc4e8162b2d3f19fde0160c510c538dbee20638
head: 4a2235d25a8f50becb1fc8ec9534834663c93e63
tdd_check: fail
lenses: [security, docs-hygiene, ci-perf]
---

# Phase 1 review, round 3

Candidate: `4a2235d`. Its code is the same as the tested fix candidate `9f1641b`. After `9f1641b` come only the fix
note and evidence (`9221ecd`) and the tdd-check outputs (`4a2235d`): `git diff 9f1641b..4a2235d -- . ':!specs'` is
empty. Since round 2 (`1c7b9df`), the only change outside `specs/` is 30 added lines at the end of
`scripts/hygiene/licence.test.mjs` (`:345-374`). `scripts/hygiene/licence.mjs` is unchanged. Architect Andy does not
apply: `architecture-check.sh required` prints `{"applicable":false}`.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R3-01 | blocking | `reviews/phase-1/tdd-check.json` | I reran `tdd-check.sh 1` because the recorded `head` was `9221ecd`, not HEAD. At `4a2235d` it gives `status: fail` with "tests fail at HEAD (exit 1)". In `check-head.log`, only `cargo-pins.test.mjs` (`:454`), `operator-id.test.mjs` (`:1064`) and `rust-toolchain.test.mjs` (`:1333`) fail, one test each. Each one spawns the hygiene script and gets no output, because `yaml` is not installed. `hygiene.test.mjs` is SKIPPED (`needs npm install: yaml`, `:16`). Cargo passes (`:4666`). With packages installed, `node --test scripts/hygiene/` passes 253/253 on the same candidate. So the cause is still the missing studio#63 / mission 014 tooling and nothing in this phase. Skill step 3 still makes every tdd-check problem blocking. This carries R1-01 and R2-01 forward. | Land mission 014 (studio#63) and rerun `tdd-check.sh 1` until it gives `pass`, or get the operator's written acceptance of this gap at the phase gate. |
| R3-02 | note | `scripts/hygiene/licence.mjs:81` | In my own probe, one more `:81` mutant survives: `return !path.includes('metadata')`. It differs from the code only for a `metadata` segment at depth 3 or deeper under `package`/`workspace`, for example `[package.x.y.metadata]` holding `license`. Neither key is the crate's or the workspace's licence, and the current code is the stricter of the two (it fails such a key closed). The gate is not weakened. | None. |

## Contract fidelity

- `licence.mjs` is unchanged since round 1, so the round-1 and round-2 fidelity analysis still holds: FR-001 scope,
  `package.json`, Cargo.toml workspace and inheritance, message escaping, the FR-002 plant, FR-003, and US1
  scenarios 1-7.
- The new bypass case (`licence.test.mjs:356-362`) is the valid-TOML manifest from round 2: a multi-line
  `description` hides the only `license` line, so the `[package]` table really has no licence key. The case runs as a
  root crate with no workspace. With `:91` removed, the line reader would take `license = "Apache-2.0"` as the
  package licence and return `[]`. The case expects the exact `a multi-line string` message, so it catches that
  removal. It runs with both `"""` and `'''`.
- The second-key case (`:364-367`) puts `"MIT"` first, so a last-value-wins reader would pass with `"Apache-2.0"`.
  This matches the R2-02 remedy.
- The metadata case (`:369-374`) asserts `[]` for `license` under `[workspace.package.metadata]`,
  `[workspace.package.metadata.x]` and a member's `[package.metadata]`. Cargo does not read those keys as the
  licence, so FR-001 should not fail them.

## Test quality

- `git diff 1c7b9df..HEAD -- '*.test.mjs'` contains only the 30 lines added to `licence.test.mjs`. Nothing was deleted,
  loosened or skipped.
- The new cases use `exact(...)`, which also checks that `SECRET-TEXT` does not appear, or `assert.deepEqual(..., [])`.
  They have no conditional assertions and no `skip` or `only`.
- No `fix-2` red commit exists, and none is needed. `licence.mjs` did not change, and the cases test existing
  behaviour. My mutation run (below) shows that each new case can fail.
- I ran my own mutation probe in a disposable worktree at `9f1641b`, never committed. It ran the new suite (48 tests)
  and the round-2 suite from `1c7b9df` (44 tests). I did not rely on the implementer's runner: it reads the old suite
  from `HEAD`, which is the new suite once the fix is committed.

  | Mutation | Round-2 suite | New suite |
  |---|---|---|
  | `:91` removed | 0/44 | 2/48 |
  | `:91` matches only `"""` | 0/44 | 2/48 |
  | `:91` matches only `'''` | 0/44 | 2/48 |
  | `:131` removed | 0/44 | 1/48 |
  | `:126` removed (control) | 1/44 | 1/48 |
  | `:81` `path[2]` clause removed | 0/44 | 1/48 |
  | `:81` `path[1]` clause removed | 0/44 | 1/48 |
  | `:81` both clauses removed | 0/44 | 1/48 |
  | `:81` replaced by `!path.includes('metadata')` | 0/44 | 0/48 (R3-02, strict side only) |
  | none | 0/44 | 0/48 |

  This reproduces the three rows of `mutation-fix-2.log`.

## Checks run

| Command | Candidate | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` (rerun, since the recorded `head` was `9221ecd`) | `4a2235d` | `fail`: "tests fail at HEAD (exit 1)". Only the three studio#63 files fail, `hygiene.test.mjs` is SKIPPED, cargo passes (R3-01) |
| `pnpm hygiene` (scratch worktree, `pnpm install --frozen-lockfile --offline`) | `4a2235d` | pass: `hygiene: 0 finding(s)`, sync-check in sync, exit 0 |
| `node --test scripts/hygiene/licence.test.mjs` | `4a2235d` | pass, 48/48 |
| `node --test scripts/hygiene/` (with packages) | `4a2235d` | pass, 253/253, 0 skipped |
| `pnpm test:scripts` | `4a2235d` | pass, 752/752 |
| `pnpm test:terminology` | `4a2235d` | pass, 13/13 |
| `npx eslint --max-warnings 0 scripts/hygiene/licence.test.mjs scripts/hygiene/licence.mjs` | `4a2235d` | pass, exit 0 |
| `node scripts/gate-proof.mjs local --only hygiene` | `4a2235d` | pass: `gate-proof: hygiene ok (planted exit 1, 255623 ms)` |
| Mutation probe of my own (disposable worktree, not committed) | `9f1641b` (same code) | see Test quality |
| `cargo fmt --check`, `cargo clippy -- -D warnings`, `cargo test` | n/a | not run separately: the phase changes no Rust. Cargo runs inside tdd-check (`story-test: cargo: pass`) |

## Earlier findings

- **R2-01** (tdd-check fail, studio#63): not resolved. It is deferred to the operator's gate. Story tooling, story
  config and the tests are untouched. The cause is unchanged (R3-01).
- **R2-02** (untested branches at `:91` and `:131`): resolved. The `"""` and `'''` cases now assert the exact
  message, the bypass case catches removal of `:91` on its own, and the workspace second-key case catches removal of
  `:131`. Mutation shows the round-2 suite passes and the new suite fails for each one.
- **R2-03** (note, `:81`): resolved for the clause it named. Removing either clause, or both, now fails a case. One
  weaker variant survives, but it errs only on the strict side (R3-02).
- **R2-04** (note): no change required.
