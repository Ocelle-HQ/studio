# CI

How Studio's CI is built, what each part costs, and what the operator has to set in the repository settings. Scope:
issue #4. The workflow is `.github/workflows/ci.yml`; the scheduled upstream check is
`.github/workflows/contract-drift.yml`; Dependabot is `.github/dependabot.yml`.

## Architecture

One workflow (`CI`) runs on `pull_request` to `main` and `push` to `main`, nothing else. It has one job per gate, and the
job id is the gate id. Every gate is proven on every run: a proof leg runs the gate's own command on a clean tree, then
with each plant from `gates/plants/<gate>/plant.json`, and must see every plant fail with its expected message. `proof`
checks coverage and assembles the record; `all` is the single required check.

```
class A (no needs)                       class C (needs: preflight)
  preflight ──┬──────────────────────────► typecheck  eslint  stylelint  no-io  manifest  hygiene  contract
              │                           data-driven  storybook-build ──► visual   unit-tests
              └──────────────────────────► proof-leg-c (11 legs) ─┐
  rust                                                            ├─► proof ─┐
  proof-leg-a (preflight, rust) ──────────────────────────────────┘          ├─► all  (if: always())
  every gate job ────────────────────────────────────────────────────────────┘
```

Invariants (checked by `node scripts/gate-proof.mjs coverage` and by the hygiene scan's `checkGateStructure`):

- gate job ids == union of the `matrix.gate` lists of `proof-leg-a` and `proof-leg-c` == `gates/plants/*` directories;
  `proof`, `all` and the `proof-leg-*` jobs are not gates;
- each gate job has exactly one step `id: gate` with no `if:`, and its `run` equals the plant's `ciCommand`;
- a gate and its proof leg agree on needing `preflight` (a class A gate is proven without the credential, a class C leg
  is skipped, not run red, when the credential is missing);
- `all` has `if: always()`, needs every gate job, every proof-leg job and `proof`, and its one step fails unless every
  need's result is `success`. Skipped, failed and cancelled are all failures. `scripts/gate-proof/gate-proof.test.mjs`
  runs that exact script through `jq` with skipped, failed and cancelled needs, and with a failed preflight.

Setup lives in two composite actions. `.github/actions/node` pins and asserts Node 22.22.2 and can run the locked fetch
(below). `.github/actions/install` is the whole class C setup: pnpm 11.18.0, Node, the pnpm store cache keyed on
`pnpm-lock.yaml` and `pnpm-workspace.yaml`, and the registry credential's lifecycle (step env only, masked, written
`umask 077`/`chmod 600`, used by `pnpm install --frozen-lockfile` only, deleted at once and again in an `always()` step).

## Gate classes

The private `@spec-kitty/*` design library decides the classes. pnpm 11 checks the supply-chain policy of every lockfile
entry before it installs anything, so without the registry token even a root-only install fails (HTTP 401): there is no
partial pnpm install.

| Class | Gates | Needs the credential | Runs on fork and Dependabot PRs |
|---|---|---|---|
| A | `preflight`, `rust` (+ their proof legs in `proof-leg-a`) | no | yes |
| C | `typecheck`, `eslint`, `stylelint`, `no-io`, `manifest`, `hygiene`, `contract`, `data-driven`, `storybook-build`, `unit-tests`, `visual` (+ legs in `proof-leg-c`) | yes | only with the secret (see below) |
| B | (none) | public npm packages only | blocked: same pnpm policy check as C |

Why `hygiene` is class C: its command is `pnpm hygiene && pnpm test:scripts && pnpm test:terminology`, and four of the
`test:scripts` suites import workspace packages (`manifest-screen`, `stylelint-exceptions`, `bundle-budget`, `typings`
need `lit`, `eslint`, `stylelint`, `vite` and `@moes-media/mission-ui`, which depends on `@spec-kitty/*`). The repository
scan itself (`node scripts/check-hygiene.mjs`) and 11 of the 15 script suites need only `yaml` and `ajv`. Splitting that
part into its own class A gate is proposed below; it needs a widening of the proof-record schema's gate enum in
`kitty-specs/storybook-scaffold-01M3SYDA/contracts/gate-proof-record.schema.json`, a spec change this repository records
as an exception (as X-1 did for `contract` and `data-driven`).

Why `contract` is class C: its tooling needs two versions of `js-yaml` side by side (via `openapi-typescript` and
`@apidevtools/json-schema-ref-parser`), which only a real pnpm install lays out.

**Locked fetch.** `.github/scripts/locked-fetch.mjs` installs a handful of public root devDependencies without pnpm and
without any credential: it takes the exact versions and the dependency closure from `pnpm-lock.yaml`, refuses the
`@spec-kitty` scope, explicit tarballs and version conflicts, refuses a version younger than `minimumReleaseAge`, checks
the registry's integrity against the lockfile and the downloaded bytes against the lockfile sha512, and runs no install
scripts. CI uses it for `yaml` and `ajv` in the `proof` job, which therefore no longer holds the credential or does a
full install. It is not a mock and does not relax the policy: what runs is exactly what the lockfile pins, under the same
age rule.

**Fork and Dependabot pull requests.** GitHub gives a fork's pull request no repository secrets and a Dependabot pull
request only Dependabot secrets. `preflight` then exits 9 with a message (and an error annotation) that says which case
it is and that the class A gates still ran; `all` adds an annotation that preflight did not succeed and that every class
C gate was skipped, which counts as a failure. A rejected token exits 10 ("replace the NPM_TOKEN secret"). Exit codes:
`scripts/preflight.mjs`. After #8 there is no private registry: remove `NPM_TOKEN`, the preflight gate and its plant, and
move every gate to class A.

## Run budget per change

| | Studio | ocelle-components (report of 2026-12-07, #4) |
|---|---|---|
| Workflows on a pull request | 1 (`CI`) | 1 + 4 shadow workflows (869 runs in the week) |
| Runs per push to a PR | 1; a newer push cancels the superseded run (`concurrency`, PRs only) | several |
| Runs per merged change | (pushes to the PR) + 1 push run on `main` | |
| Jobs per run | 28: 13 gates + 13 proof legs + `proof` + `all` | |
| Skipped runs | none by design (no path filters, no shadow workflows) | 973 of 1,697 |
| Scheduled | `Contract drift`, 7 runs/week, 1 job, no install | |
| Dependabot | at most 3 grouped PRs/week (+ majors), 14-day cooldown | |

A week with 10 merged changes of 3 pushes each costs about 10 × 3 + 10 + 7 + 3 ≈ 50 runs, against 1,697.

What the restructure removed per run (same 28 jobs as before):

- credentialed full `pnpm install`s: 24 → 22 (the rust proof leg installed the whole workspace for nothing; `proof`
  now uses the locked fetch), and the credential is in 22 jobs instead of 24;
- per-job setup: eight repeated steps per class C job are one composite action; `preflight` no longer sets up pnpm;
- the class A gates no longer wait for `preflight`, and when the credential is broken they still report (before: every
  gate was skipped, run 47899221546).

## Performance budgets

| Budget | Target | Measured |
|---|---|---|
| First useful PR feedback | < 2 min | `preflight` 12 s, `rust` 68 s (run 50680234989) |
| Normal PR completion | < 8 min | class C not measurable yet: `NPM_TOKEN` is rejected (exit 10) |
| Full verification (all proofs) | < 15 min | class A proofs: 104 s; class C pending the token |
| Cold cache | < 20 min | pending the token |

Measured class A (run 50680234989, ubuntu-24.04, 4 vCPU, no caches): `rust` job 68 s, of which toolchain 7 s, crate
fetch 1 s, fmt + clippy + test 55 s (cold compile). `proof (rust)` 104 s (clean run plus three planted runs, 83 s).
`preflight` 12 s, `proof (preflight)` 11 s, `all` 3 s. Wall clock 109 s; about 3.3 job-minutes.

The job timeouts are budgets, not gates. Once a run with a valid token exists, set each class C timeout to about twice its
measured p95; until then the previous values stay (`visual` 28 min, its proof leg 60 min).

### Rust caching

Decision: no target cache (as before, research R-02), re-evaluated with numbers. The cold gate step is 55 s and the job
68 s, under the 2-minute first-feedback budget and off the critical path (class C, which takes minutes, decides when
`all` reports). `Swatinem/rust-cache` would save the dependency compile (an estimated 30 to 40 s per job, two jobs) but
restores and saves a target directory of about 1.9 GB uncompressed on every lockfile change, inside the repository's
10 GB cache quota that the pnpm store also needs, and adds a third-party action to pin and review. Revisit if the rust
job passes 2 minutes.

## Proposals (not implemented; every PR still runs the full gate set and proof)

1. **Class A `scan` gate.** A gate running `check-hygiene`, `gate-proof coverage`, `terminology` and the 11 package-free
   script suites with the locked fetch of `yaml` and `ajv` takes about 3 s of work in a ~15 s job and would give fork
   and Dependabot PRs the workflow-security and supply-chain checks (SHA pins, age gate) without the credential.
   Cost: 2 jobs per run (gate and leg), about 0.5 job-minutes. Needs the schema enum exception above.
2. **Merge each proof leg into its gate job.** The leg's clean run repeats the gate's command, and each class C leg
   repeats the install. Running the leg in the gate job after the gate step would remove 11 installs and 13 runners per
   run (28 → 15 jobs) at the cost of longer gate jobs (gate + planted runs). Needs a coverage-model change (one job per
   gate with a `proof` step instead of the matrix) and a decision on whether the check name per proof leg must stay.
3. **`visual` repeat-each.** `--repeat-each=5` runs every screenshot five times in the gate, and again five times in the
   clean and in the planted run of its proof leg (15 passes and 2 Storybook builds per run). It is an anti-flake check,
   so it stays in the gate. The planted run only has to fail once: a leg-only `--repeat-each=1` would cut about a third
   of the visual leg, but the proof rule is that a leg runs the gate's exact command, so this needs a plant-format change
   (`plantedCommand`) and is left as a proposal. Measure first, once the token works.
4. **Post-merge run on `main`.** It costs one run per change. A merge queue (required `all` on the queue's merge group)
   would test the exact merge result before merge and make the push run redundant; it needs `merge_group` added to the
   allowed triggers.

## Supply chain

- **npm:** exact pins (hygiene gate); `pnpm-workspace.yaml` `minimumReleaseAge: 20160` (14 days) applies to every
  direct and transitive version, so `pnpm install` refuses a younger one. On 2026-12-20 all 657 public lockfile entries
  were older than 14 days. **No exclusion for `@spec-kitty/*`:** those are release candidates (`1.1.0-rc.10`) whose
  publish dates are not visible without the token; if one is younger than 14 days the class C install fails until it
  ages. Whether to add `minimumReleaseAgeExclude: ['@spec-kitty/*']` is an operator decision (default: no).
- **Cargo:** exact `=x.y.z` requirements (hygiene gate) and an exact toolchain. Cargo has no release-age setting; the
  14-day rule applies through the Dependabot cooldown and review.
- **Actions:** every `uses:` in workflows and in `.github/actions/*/action.yml` is pinned to a 40-hex SHA (the hygiene
  gate fails otherwise; the plant `is not pinned to a 40-hex SHA` proves it for workflows). Images are digest-pinned.
- **Dependabot:** npm, cargo and github-actions, weekly, grouped, 14-day cooldown, exact pins kept. npm needs a
  Dependabot secret `NPM_TOKEN` to read the private registry.

## Running the gates locally

Prerequisites: Node 22.22.2, pnpm 11.18.0, the toolchain from `rust-toolchain.toml`, and for class C the registry token
in `~/.npmrc` (`node scripts/preflight.mjs` checks it).

| Gate | Command |
|---|---|
| preflight | `node scripts/preflight.mjs` |
| rust | `cargo fmt --all --check && cargo clippy --workspace --all-targets --frozen -- -D warnings && cargo test --workspace --frozen` |
| typecheck | `pnpm typecheck` |
| eslint | `pnpm lint` |
| stylelint | `pnpm lint:styles` |
| no-io | `pnpm lint:no-io && pnpm test:no-io` |
| manifest | `pnpm manifest:check` |
| hygiene | `pnpm hygiene && pnpm test:scripts && pnpm test:terminology` |
| contract | `pnpm contract:check && pnpm test:contract` |
| data-driven | `pnpm lint:data-driven && pnpm test:data-driven` |
| storybook-build | `pnpm build-storybook` |
| unit-tests | `pnpm test` |
| visual | `pnpm build-storybook && bash scripts/visual.sh -- --repeat-each=5` (inside the pinned Playwright image) |
| all proofs | `node scripts/gate-proof.mjs` (one gate: `--only <gate>`) |

Without the token: `node .github/scripts/locked-fetch.mjs yaml ajv`, then `node scripts/check-hygiene.mjs`,
`node scripts/gate-proof.mjs coverage` and `node --test scripts/hygiene scripts/gate-proof scripts/preflight.test.mjs`.
Delete `node_modules` before a later `pnpm install`.

## Contract drift

`Contract drift` runs daily, never on pull requests, and is not a required check. It has failed every day since
2026-12-08: upstream `spec-kitty/spec-kitty` no longer has `contracts/mission-status` or `contracts/_shared` (all 200
pinned files are reported removed). At upstream HEAD `eacde182` (2026-12-20) no copy of the contract files exists
anywhere outside upstream's own `kitty-specs/`, and upstream's ADR "a mission status read API replaces the CLI-bundled
dashboard (extract and replace)" says the producer contract is kept in-repo "and extracted when its contract freezes",
into another package or repository. The pin is unchanged and the PR gates keep checking against the vendored copy. The
workflow now adds one annotation that says what the failure means. **Operator decision:** where the contract lives now,
and whether to re-pin `contracts/spec-kitty/PIN.json` to it (changing `UPSTREAM_PATHS`/the repository URL in
`scripts/contract/common.mjs`), or to disable the schedule until it is published.

## `main` ruleset (operator actions)

These are repository settings; CI cannot set them. Under Settings, Rules, Rulesets, a branch ruleset for `main`:

1. Require status checks to pass: add **`Gate: all`** (the only required check; it already depends on every gate and
   proof). Do not add the individual gates instead: GitHub treats a skipped required check as passed, so a gate skipped
   because preflight failed would not block the merge, while `all` fails on it.
2. Require linear history.
3. Block force pushes.
4. Restrict deletions.
5. Decide: required review (number of approvals, dismiss stale approvals) and required signed commits. Dependabot's
   commits are signed by GitHub; the repository's own commits carry `Signed-off-by`.
6. Set the merge methods to match linear history (squash and/or rebase; disable merge commits).
7. Replace the `NPM_TOKEN` Actions secret (currently rejected, exit 10) and add `NPM_TOKEN` as a Dependabot secret.
