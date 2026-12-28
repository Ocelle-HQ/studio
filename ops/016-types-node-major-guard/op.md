---
op: 016
triage: triage/023-types-node-major-guard.md
issues: []
class: bounded-op
mode_of_work: task_execution
accountable: "human:MOES-Media"
semver: none
status: started
---

# Op 016: Allow @types/node 22.x in the op-001 guard

## Intent

The op-001 regression guard in `scripts/hygiene/dependabot-ignores.test.mjs` (group 4, "the pinned versions and the
Playwright image are unchanged") asserts that the root `package.json` pins `@types/node` at exactly `22.20.4`. That
is stricter than the Dependabot ignore it guards (`@types/node` semver-major only) and than `docs/ci.md`, which says
minor and patch updates still come. It turns the npm group pull request (#100, and #141 which holds the pin) red.

The op replaces that one assertion with a check that the value is an exact `22.y.z` pin. Any 22 minor or patch
passes; 23 and later, earlier majors and anything that is not an exact version fail. Every other guard stays as it
is. The decision is the operator's (triage 023, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck).

### Open questions of triage 023, settled by the operator

Recorded in commit `e9b349f`, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck:

1. **Source of the major: fixed at 22.** The allowed major is a constant in the check, not derived from
   `engines.node`. When `engines.node` moves to a newer major, that pull request lifts the Dependabot ignore
   (`docs/ci.md`) and moves this constant too; the module's header comment says so.
2. **Minors: allowed.** Any exact `22.y.z` passes, minors included. `23.0.0` and later, ranges (`^`, `~`, `>=`,
   `x`), tags (`latest`, `*`) and partial versions (bare `22`, `22.20`) fail.

Settled here (for approval at the op gate), as implementation detail inside the operator's answers: a prerelease or
build suffix (`22.20.4-beta.1`, `22.20.4+x`), a leading zero (`022.1.0`, `22.01.0`), surrounding whitespace and a
non-string value are not an exact `22.y.z` and fail.

No new public surface and no open design question remain, so the work stays an op. The check lives in a small new
module under `scripts/hygiene/` so the red commit can be tests only (plan.md, "Where the check lives"); it is not a
hygiene rule and is not wired into `scripts/check-hygiene.mjs`.

## Acceptance

Each check below fails on the red commit (the test exists, the module does not) and passes on the green commit.

1. **Accepted values.** A test in `scripts/hygiene/dependabot-ignores.test.mjs` shows that the check accepts
   `22.20.4`, `22.20.7`, `22.21.0` and `22.0.0`.
2. **Refused values.** A test in the same file shows that the check refuses `23.0.0`, `26.0.0`, `21.9.9`, `222.0.0`,
   `^22.20.4`, `~22.20.4`, `>=22.20.4`, `22.x`, `22.20.x`, `22`, `22.20`, `latest`, `*`, `22.20.4-beta.1`,
   `22.20.4+build`, `022.1.0`, `22.01.0`, ` 22.20.4`, the empty string, `undefined` and the number `22`.
3. **The live pin is checked with the same function.** A test asserts that the root `package.json`
   `devDependencies['@types/node']` passes the check, with a message naming the value. The exact `'22.20.4'`
   assertion is gone.
4. **Nothing else is relaxed.** The other group 3 and group 4 assertions are unchanged: the exact npm ignore list
   (including the `@types/node` semver-major ignore), cooldowns, `versioning-strategy`, `minimumReleaseAge`,
   `@playwright/test` `1.62.1`, `postcss-lit` `1.4.1` and the Playwright image in `scripts/visual.sh`.
5. **Suite green.** On the green commit `node --test scripts/hygiene/dependabot-ignores.test.mjs`,
   `pnpm test:scripts` and `pnpm hygiene` pass. `package.json`, `pnpm-lock.yaml`, `.github/`, `docs/`,
   `scripts/check-hygiene.mjs`, `scripts/hygiene/rules.mjs` and `scripts/hygiene/index.js` are unchanged.

## Constitution principles touched

- **VIII. Test-first, evidence-based acceptance.** The red commit is the test file alone and fails for the named
  reason (the check does not exist yet); the module follows. No exemption: no Rust.
- **VII. Public-repository hygiene.** Values are in-memory literals; evidence is redacted with
  `tooling/speckit/bin/redact-sandbox-paths.sh`.
- **IX and X.** Phase review for class `bounded-op` with the lenses `security` (`scripts/hygiene/**`, dependency-pin
  guard) and `ci-perf` (the `test:scripts` signal). Signed-off, conventional commits. The guard is narrowed by
  operator decision, not weakened silently: majors other than 22 and non-exact pins still fail.
- Not touched: I to VI.
