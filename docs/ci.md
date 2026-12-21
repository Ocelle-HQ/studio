# CI

How Studio's CI is built, what it costs, and what the operator has to set in the repository settings (issue #4). The
workflow is `.github/workflows/ci.yml`. The scheduled upstream check is `.github/workflows/contract-drift.yml`, and
Dependabot is configured in `.github/dependabot.yml`.

## Lean gate set (decision 2026-12-20)

The imported code base is reference material. Studio will be rebuilt on Ocelle components (#7, #8). The private
`@spec-kitty` design library that the imported UI code builds against no longer exists, so no `pnpm install` of this
workspace can succeed. pnpm 11 checks the supply-chain policy of every lockfile entry first, and the `@spec-kitty/*`
entries cannot be resolved. CI therefore runs only the gates that run honestly without that library:

| Gate | What it checks | Needs |
|---|---|---|
| `hygiene` | The repository scan (paths, tokens, e-mail, identity and the other content rules). Workflow security: SHA-pinned actions in workflows and in composite actions, digest-pinned images, least-privilege permissions, no `continue-on-error`. Gate structure and the dormant list. Exact pins in `package.json`, Cargo and the toolchain. The lockfile shape. The terminology check. The 11 script suites that need no workspace package. | Node, pnpm (runs scripts only), `yaml` and `ajv` from the locked fetch |
| `rust` | `cargo fmt --check`, `clippy -D warnings` and `cargo test` over the workspace, offline (`--frozen`) | the pinned toolchain, locked crates |

"Every PR runs the full gate set" (#4) now means the full set of gates defined at the time. Every PR runs both gates
and both proofs. No job holds a registry credential, and no job runs `pnpm install`.

## Architecture

```
hygiene ─────────────────────────────┐
rust ────────────────────────────────┤
proof-leg (matrix: hygiene, rust) ─► proof ─┤
                                            └─► all   (if: always(); the one required check)
```

- **Job ids are gate ids.** The `proof-leg` `matrix.gate` list equals the gate jobs, and equals the ACTIVE plant
  directories: `gates/plants/*` minus `gates/dormant.json`. `proof`, `all` and `proof-leg` are not gates. Coverage never
  reads display names.
- **The gating step is bound to the plant.** Each gate job has exactly one step with `id: gate`, no `if:`, and a `run`
  equal to its plant's `ciCommand`. The proof leg runs that same command on a clean tree, then once per plant, and every
  plant must fail with its expected text.
- **`all` fails unless every need succeeded.** It has `if: always()` and needs every gate job, `proof-leg` and `proof`.
  Its step fails unless every need's result is `success`; skipped, cancelled and failed all fail, and so does an empty
  needs set. `scripts/gate-proof/gate-proof.test.mjs` runs that exact script through `jq`.
- **Where the invariants are checked:** `node scripts/gate-proof.mjs coverage`, run by the hygiene suite and by `proof`,
  and `checkGateStructure`, run by the hygiene scan. A hygiene test runs the scan end to end against a copy of `ci.yml`
  with a broken proof matrix and expects a `gate-coverage` finding. That proves the structure rules run in CI.
- **Setup is the composite action `.github/actions/node`.** It pins and asserts Node 22.22.2, and can also set up
  pnpm 11.18.0 to run `package.json` scripts and run the locked fetch. `pnpm_config_verify_deps_before_run: false`
  stops pnpm 11 from trying to install before `pnpm run`.

**Locked fetch.** `.github/scripts/locked-fetch.mjs` installs `yaml` and `ajv` without pnpm and without a credential.
It checks that:

- the versions and the dependency closure are exactly those in `pnpm-lock.yaml`;
- nothing comes from the `@spec-kitty` scope or an explicit tarball, and no package needs two versions;
- every version is at least `minimumReleaseAge` (14 days) old;
- the registry's integrity matches the lockfile, and the downloaded bytes match the lockfile sha512.

It runs no install scripts. It is not a mock and does not relax the policy: what runs is exactly what the lockfile
pins, under the same age rule pnpm applies. Tests: `scripts/gate-proof/locked-fetch.test.mjs`.

**Hygiene secrets.** The hygiene gate step reads `HYGIENE_FORBIDDEN_NAMES` and `HYGIENE_PRIVATE_REPOS` from repository
secrets, in that step only. On a fork pull request they are empty, and the rules still run with their built-in lists.

## Dormant gates

`gates/dormant.json` lists the gates whose plants are kept as reference but which have no job: `preflight`,
`typecheck`, `eslint`, `stylelint`, `no-io`, `manifest`, `contract`, `data-driven`, `storybook-build`, `unit-tests`
and `visual`. Each entry has a reason:

- All of them need the workspace install, and with it the `@spec-kitty/*` packages.
- `contract` has no private package of its own, but needs two `js-yaml` versions side by side, which only a pnpm
  install can lay out.
- `preflight` checked the credential for the dead registry.

Their scripts, configs and plants stay. So do the four script suites that need workspace packages: they moved from
`test:scripts` to `test:scripts:dormant` (`manifest-screen`, `stylelint-exceptions`, `bundle-budget`, `typings`).

Rules, enforced by coverage and by the hygiene scan:

- A dormant plant never counts as coverage. A dormant id that still has a job or a matrix entry fails.
- A dormant id without a plant directory fails, and so does an active gate job without a plant.
- Each reason must be at least a sentence (20 characters) and name the issue that blocks the gate (`#N`).
  Whether a reviewer must approve changes to `gates/dormant.json` is the CODEOWNERS decision below.
- **Re-activating a gate is one pull request** that does all of this:
  - removes the gate from `gates/dormant.json`;
  - adds its gate job (job id = gate id, one `id: gate` step running the plant's `ciCommand`);
  - adds it to the `proof-leg` matrix with a timeout of about twice its measured leg;
  - adds it to `all.needs`;
  - checks that the leg proves every plant.

Most gates can only come back once #8 has removed the `@spec-kitty` pins and `pnpm install --frozen-lockfile` works.

## Run budget per change

| | Studio | ocelle-components (report of 2026-12-07, #4) |
|---|---|---|
| Workflows on a pull request | 1 (`CI`) | 1 + 4 shadow workflows (869 runs in the week) |
| Runs per push to a PR | 1. A newer push cancels the superseded run (`concurrency`, PRs only) | several |
| Runs per merged change | the pushes to the PR, + 1 push run on `main` | |
| Jobs per run | 6: `hygiene`, `rust`, 2 proof legs, `proof`, `all` | |
| Skipped jobs | none (no path filters, no shadow workflows, no credential-gated jobs) | 973 of 1,697 runs skipped |
| Scheduled | `Contract drift`: 7 runs a week, 1 job, no install | |
| Dependabot | at most 3 grouped PRs a week (+ majors), 14-day cooldown | |

A week with 10 merged changes of 3 pushes each costs about 10 × 3 + 10 + 7 + 3 ≈ 50 runs, against 1,697. Before this
change a run had 28 jobs, 24 of them doing a credentialed full install, and 26 were skipped because preflight failed.

## Performance budgets

| Budget | Target | Measured |
|---|---|---|
| First useful PR feedback | < 2 min | 24 s (`hygiene`, run 50682034395) |
| Normal PR completion (`all`) | < 8 min | 102 s wall clock; about 3.9 job-minutes |

Run 50682034395 (ubuntu-24.04, no caches): `hygiene` 24 s (setup and locked fetch 12 s, gate 6 s), `proof (hygiene)`
33 s, `rust` 82 s, `proof (rust)` 77 s, `proof` 16 s, `all` 3 s. The critical path is `proof (rust)` → `proof` → `all`,
about 98 s.

Local measurements (4 vCPU): the hygiene gate command takes about 4 s, its proof leg 17 s (7 plants), and the rust proof
leg 29 s with a warm target. In CI the cold `rust` gate step took 55 s (run 50680717799). The timeouts are budgets: the
gates have 5 minutes each, and the legs have hygiene 10 and rust 6. Re-size each to about twice its measured p95. The
hygiene leg grows with every plant (M1's pull request adds 7).

**Known flake (pre-existing, not changed here).** `kitty-core`'s
`supervisor::tests::a_child_that_has_exited_beats_a_ready_future` is timing-sensitive. Under the load of repeated runs
it can fail ("round 0: the ready future beat the exit"). Locally it failed in 2 of 5 rust proof legs, and it passed
10 of 10 times on its own. When it fails in the leg's third planted run, the plant token is missing and the leg goes
red. It needs a fix in `crates/kitty-core/src/supervisor`. Do not skip or retry it in CI.

### Rust caching

**Decision: no target cache** (research R-02), re-evaluated with numbers:

- The cold `rust` job is about 60 s (gate step 55 s), well under the first-feedback budget.
- `Swatinem/rust-cache` would save an estimated 30 to 40 s per job. In exchange it restores and saves a target
  directory of about 1.9 GB uncompressed on every lockfile change, inside the repository's 10 GB cache quota, and it
  adds a third-party action to pin and review.

Revisit if the rust job passes 2 minutes.

## Supply chain

- **npm.** Exact pins are enforced by the hygiene gate. `pnpm-workspace.yaml` sets `minimumReleaseAge: 20160`
  (14 days) for every direct and transitive version, so `pnpm install` refuses anything younger. The locked fetch
  applies the same rule. On 2026-12-20 all 657 public lockfile entries were older than 14 days. There is no exclusion
  for `@spec-kitty/*`: those packages cannot be installed at all, and #8 removes them.
- **Cargo.** Exact `=x.y.z` requirements and an exact toolchain, both enforced by the hygiene gate. Cargo has no
  release-age setting, so the 14-day rule applies through the Dependabot cooldown and review.
- **Actions.** Every `uses:` in the workflows and in `.github/actions/*/action.yml` is pinned to a 40-hex SHA. The
  hygiene gate fails otherwise; its plant `is not pinned to a 40-hex SHA` proves this for workflows, and unit tests
  cover composite actions. Images are digest-pinned.
- **Dependabot.** npm, cargo and github-actions (composite actions included): weekly, grouped, 14-day cooldown, exact
  pins kept. npm updates cannot succeed until #8, because the lockfile still pins `@spec-kitty/*`. No registry
  credential is configured.

## Running the gates locally

```bash
node .github/scripts/locked-fetch.mjs yaml ajv          # or a full pnpm install, once #8 makes one possible
export pnpm_config_verify_deps_before_run=false
pnpm hygiene && pnpm test:scripts && pnpm test:terminology                      # Gate: hygiene
cargo fmt --all --check && cargo clippy --workspace --all-targets --frozen -- -D warnings && cargo test --workspace --frozen   # Gate: rust
node scripts/gate-proof.mjs leg --gate hygiene --out proof-output/fragments    # one proof leg (commit first: it restores from HEAD)
node scripts/gate-proof.mjs coverage
```

`node scripts/gate-proof.mjs` (local mode) proves every active gate in a throwaway worktree. It needs a working
`pnpm install`, so it waits for #8. Delete the fetched `node_modules` before a later `pnpm install`.

## Contract drift

`Contract drift` runs daily. It never runs on pull requests and is not a required check.

**Upstream.** The Mission Status contract comes from Spec Kitty, its maintainer's project: `open-kitty/spec-kitty`,
formerly `spec-kitty/spec-kitty`, which redirects. Upstream commit `a212ccdf` (2026-11-01) removed
`contracts/mission-status` and `contracts/_shared` from core. Upstream ADR 2026-10-29-1 moved them, with their history and
under the same paths, to [open-kitty/spec-kitty-events](https://github.com/open-kitty/spec-kitty-events). There they are
released as `contract-bundles-<ver>.tar.gz` on the `service-v*` tag line. The old pin (`805e122d` in core) made the
alert fail every day from 2026-12-08 to the re-pin, with all 200 files removed.

**The pin (operator decision, 2026-12-21).** The pin is `service-v0.1.0-rc.5`, commit
`c4ae9879fb032518153be8c32b33fa591d7a1772` of `open-kitty/spec-kitty-events`, recorded as `provenance: "tag"`.
`pnpm contract:update --tag service-v0.1.0-rc.5 --sha c4ae9879fb032518153be8c32b33fa591d7a1772` wrote it, and the tag
must resolve upstream to that sha. The re-pin changed 12 files, +157/−20:

- four vendored files changed, and the four `_shared/schemas/WpWindow*` schemas were added;
- `PIN.json` now records `repo`, `sha`, `provenance` and `tag`;
- the bundled `mission-status.openapi.json` changed;
- in the generated types and fixtures, only the header SHA and one description changed.

196 of the 200 old files are byte-identical. The literal file-count floor in `check.test.mjs` moved from 200 to 204.

**What drift compares against.** For a tag pin, `drift.mjs` fetches the **newest `service-v*` release tag** of
`open-kitty/spec-kitty-events`, by version, with a release candidate below its release. It does not fetch `main`, so
commits on upstream `main` between releases never alert. Each exit code means:

| Exit | Meaning |
|---|---|
| 0 | The newest release has the pinned bytes. |
| 1 | It differs. |
| 2 | Upstream was unreachable. |
| 3 | Error, including an upstream with no release tag. |
| 4 | Every pinned file is gone. |

Exit 4 also covers a rename of every file within the same paths; the new names are then listed as added. A `main` pin
would still be compared with upstream `main`.

**When to re-pin:** at the first non-rc `service-v*` release (for example `service-v0.1.0`). From then on, the summary
carries the line "Stable release: … Re-pin to it". If the release changes a contract file, the run is also red
(exit 1). Re-pin with `pnpm contract:update --tag <that tag> --sha <its commit>`, after reading the diff. The contract
is still `1.0.0-SNAPSHOT`, so expect its `info.version` to change at the release.

`PIN.json` `repo` must equal the tooling's `REPO` (check C1). `contract:verify-remote` reads the producer's lane weights
from core (`open-kitty/spec-kitty` HEAD), because the contract repository does not hold them.

## `main` ruleset (operator actions)

These are repository settings, which CI cannot change. Create a branch ruleset for `main` under Settings, Rules,
Rulesets:

1. **Require status checks to pass: `Gate: all` only.** It already needs every gate and proof. Do not list the
   individual gates: GitHub treats a skipped required check as passed, while `all` fails on it.
2. **Require linear history,** and allow only the squash and/or rebase merge methods.
3. **Block force pushes and deletion.**
4. **Decide on required review and signed commits.** Dependabot's commits are signed by GitHub; this repository's own
   commits carry `Signed-off-by`.
5. **Create the optional secrets** `HYGIENE_FORBIDDEN_NAMES` and `HYGIENE_PRIVATE_REPOS` (comma-separated). The
   hygiene gate works without them.
6. **Remove the `NPM_TOKEN` repository secret.** Nothing uses it any more.
7. **Decide on CODEOWNERS** for `.github/`, `gates/` (the plants and `gates/dormant.json`) and `scripts/gate-proof*`,
   combined with "require review from code owners" in the ruleset. Without it, one PR could make a gate dormant and
   lower its own coverage; the checks only demand a reason and an issue reference.
