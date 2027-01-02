# CI

How Studio's CI is built, what it costs, and what the operator has to set in the repository settings (issue #4). The
workflow is `.github/workflows/ci.yml`. The scheduled upstream check is `.github/workflows/contract-drift.yml`, and
Dependabot is configured in `.github/dependabot.yml`.

## Lean gate set (decision 2026-12-20, extended by #8)

The imported code base is reference material. Studio will be rebuilt on Ocelle components (#7, #8). The private
`@spec-kitty` design library that the imported UI code builds against no longer exists. #8 removed it from every
`package.json` and from the lockfile, removed the private-registry setup (the `.npmrc` scope line, the `.pnpmfile.cjs`
credential check, `scripts/preflight*` and the `preflight` gate), and vendored the built Ocelle packages as workspace
packages (see "Vendored packages"). `pnpm install --frozen-lockfile` now works from the public registry with no
credential, so every gate that only needed the install is active again:

| Gate | What it checks | Needs |
|---|---|---|
| `hygiene` | The repository scan (paths, tokens, e-mail, identity and the other content rules). Workflow security: SHA-pinned actions in workflows and in composite actions, digest-pinned images, least-privilege permissions, no `continue-on-error`. Gate structure and the dormant list. Exact pins in `package.json`, Cargo and the toolchain. No committed `.npmrc`, and no committed symbolic link except a Spec Kit skill link (`.claude/skills/speckit-*/SKILL.md`, relative, to a tracked regular file inside the repository, not under `vendor/` or `.git/`); the lockfile, parsed as pnpm reads it, resolves every package from the default registry with integrity, `@ocelle/*` only from `vendor/ocelle/`, and holds no YAML anchor, alias or `<<` merge key. The vendored files against `vendor/ocelle/VENDOR.json`. The old crate-owned names (`old-crate-name`, `scripts/hygiene/crate-names.mjs`, default scan only). The terminology check. The script suites that need no workspace package. | Node, pnpm (runs scripts only), `yaml` and `ajv` from the locked fetch |
| `rust` | `cargo fmt --check`, `clippy -D warnings` and `cargo test` over the workspace, offline (`--frozen`) | the pinned toolchain, locked crates |
| `contract` | The vendored Mission Status contract against its pin, generated types and fixtures fresh, fixtures valid. Then the Spec Kit check (`scripts/spec-kit-contract/check.mjs`): Studio's own read model in `contracts/spec-kit/`, its generated files fresh, every example valid, the construct, stage-derivation and coherence checks, and at least one document validated | frozen install |
| `mission-shell` | `svelte-check` over `packages/mission-shell` and its Node `logic` vitest project (338 tests; the shell's plants of the dormant `typecheck` and `unit-tests` gates) | frozen install |
| `eslint` | `pnpm lint`: eslint over the workspace, `vendor/**` ignored | frozen install |
| `stylelint` | `pnpm lint:styles` | frozen install |
| `no-io` | `pnpm lint:no-io && pnpm test:no-io` | frozen install |
| `data-driven` | `pnpm lint:data-driven && pnpm test:data-driven` | frozen install |
| `manifest` | `pnpm manifest:check` (the custom-elements manifests of mission-ui and studio-rules, each with its own event prefixes, the shell's element typings and the manifest rules tests, which need `typescript`) | frozen install |
| `vendor` | `pnpm vendor:check`: rebuilds `@ocelle/*` from the commit `VENDOR.json` records with upstream's toolchain and compares with `vendor/ocelle/` (below) | Node and pnpm; the script fetches and verifies Node 26.13.0 and pnpm 12.16.1 |
| `supply-chain` | `node scripts/supply-chain/check.mjs --online`: lists every security age exception in the job summary and as a warning, re-checks each against api.osv.dev and its registry, and checks that every crate in `Cargo.lock` is at least 14 days old (index.crates.io) unless an entry covers it ("Supply chain", below) | Node only (built-ins); api.osv.dev, registry.npmjs.org and index.crates.io, no credential |
| `studio-rules` | `pnpm --filter @ocelle/studio-rules check`: types, logic tests and browser tests of the Rules screens ("The gate `studio-rules`", below) | frozen install; a Chromium from Playwright's servers |

`mission-shell` is a new gate id: the workspace-wide `typecheck` and `unit-tests` gates cannot pass while
`packages/mission-ui` imports `@spec-kitty/*` (it stays as it is until #9 to #14), but mission-shell's own typecheck and
its Node logic tests pass honestly (its browser tests do not: 12 of 31 files mount mission-ui elements). Its plants: two
type errors in a Svelte component, and three logic plants (an intent mapping, the drift screen's copy command and the
missions refresh policy). `vendor` is new too. The proof-record schema's gate enum is widened by `mission-shell` and
`vendor` (the same kind of change as exception X-1), and by `supply-chain` (security age exceptions, specs/003).

"Every PR runs the full gate set" (#4) means the full set of gates defined at the time. Every PR runs every active gate
and its proof leg. No job holds a registry credential.

## Architecture

```
hygiene, rust, vendor, supply-chain ────────────────────────┐   (no install)
contract, mission-shell, eslint, stylelint, no-io, data-driven, manifest ┤   (frozen install)
proof-leg (matrix: one leg per active gate) ─► proof ───────┤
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
  pnpm 11.18.0 and then either run the locked fetch (`fetch:`; pnpm runs `package.json` scripts only, and
  `pnpm_config_verify_deps_before_run: false` stops pnpm 11 from trying to install before `pnpm run`) or run
  `pnpm install --frozen-lockfile` (`install: 'true'`). The two are exclusive.

**Locked fetch.** `.github/scripts/locked-fetch.mjs` installs `yaml` and `ajv` without pnpm and without a credential.
It checks that:

- the versions and the dependency closure are exactly those in `pnpm-lock.yaml`;
- nothing comes from an explicit tarball (or the former `@spec-kitty` scope), and no package needs two versions;
- every version is at least `minimumReleaseAge` (14 days) old, unless `.github/security-age-exceptions.json` has a
  valid, unexpired npm entry for that exact name and version ("Supply chain", below). It validates the file with the
  same offline rule as the hygiene gate; an invalid file or entry grants nothing, and a young dependency of an excepted
  version still needs its own entry;
- the registry's integrity matches the lockfile, and the downloaded bytes match the lockfile sha512.

It runs no install scripts. It is not a mock and does not relax the policy: what runs is exactly what the lockfile
pins, under the same age rule pnpm applies. Tests: `scripts/gate-proof/locked-fetch.test.mjs`.

**Hygiene secrets.** The hygiene gate step reads `HYGIENE_FORBIDDEN_NAMES` and `HYGIENE_PRIVATE_REPOS` from repository
secrets, in that step only. On a fork pull request they are empty, and the rules still run with their built-in lists.

## The proof leg (specs/027)

`node scripts/gate-proof.mjs leg --gate <id> [--jobs N] [--deadline-ms M]` runs the gate's `ciCommand` once on the
clean tree and once per plant, and fails unless the clean run exits 0 without any plant's token and every planted run
exits non-zero with its `expectFailPattern` (contract: `specs/027-hygiene-proof-leg-cost/contracts/leg-cli.md`).

- **Per-run lines.** Each run prints one line when it ends: `run clean` or `run plant <id> '<pattern>'`, its worker,
  its start offset, its exit status, its time and its refusing stage. A summary line follows
  (`runs <count>, sum <ms> ms, jobs <N>, leg <ms> ms`), then the unchanged `proven` line. The fragment holds the same
  records (`runs`) and `jobs`, and `assemble` refuses a fragment whose runs do not match the plants one to one (a run
  missing, duplicated or unknown, a wrong pattern, a planted run that exited 0 or did not match). `PROOF.md` shows each
  gate's slowest run. On a failing leg the lines of the completed runs come before the problems.
- **Traced runner (hygiene only).** Hygiene's clean and planted commands run as `/bin/bash -c <ciCommand>` (a fixed
  path, not a `PATH` lookup; the run's `PATH` is unchanged) in their own process group, with an xtrace on a separate file descriptor whose settings come from a per-leg `BASH_ENV` file
  (mode 0600, under the temp dir, removed when the leg ends). So each planted run names the stage that refused it
  (0 `sync-check.mjs`, 1 `check-hygiene.mjs`, 2 `pnpm test:scripts`, 3 `pnpm test:terminology`) while the output its
  pattern is matched against stays the command's own stdout and stderr. The leg first probes `/bin/bash` and refuses,
  before any run, when it is older than 4.1 (no `BASH_XTRACEFD`): "stage tracing needs bash 4.1 or later at /bin/bash
  (found X.Y)". Every other gate keeps `sh -c` and records no stage.
- **Pool (hygiene, `--jobs 4` in CI).** With `--jobs N` > 1 the checkout must be committed and clean (`git status
  --porcelain` empty), or the leg refuses to start. The leg makes N worktrees of `HEAD` once, under
  `proof-output/worktrees/gp-pool-*`. Worker 0 runs the clean run in the checkout and then takes plants in `w0`;
  workers 1 to N-1 take plants in their worktrees from the start; the queue is `plant.json` order. So at most N
  commands run at once, the clean run included. After each plant the worktree is restored and must be clean again,
  or the leg fails naming the plant. The worktrees are removed when the leg ends, on success, failure, SIGINT or
  SIGTERM. N = 4 was the fastest of 3, 4 and 5 in the local pool-mix measurement (specs/027 research.md § R2). With
  `jobs` > 1 a run's time is contended wall time; compare per-run costs with `--jobs 1`. `--jobs` > 1 is refused for
  a gate without the traced runner.
- **Deadline (hygiene only).** `--deadline-ms M` has no default. When reached, the leg kills every live run's process
  group and fails with `deadline reached; unfinished: ...`, naming the unfinished runs (`clean` for the clean run).
  CI passes `480000` for hygiene: its 10-minute timeout minus 120 s for checkout, setup, the locked fetch and the
  upload. The other legs keep ending at their job timeout, which fails `all` closed.
- **No default shell under a gating step.** Coverage refuses a workflow or gate-job `defaults.run.shell` or
  `defaults.run.working-directory` and a gate-job `container:`, so every gating step runs under the runner's default
  `bash -e {0}`, which the traced runner mirrors.

## The gate `studio-rules`

It protects `packages/studio-rules` (specs/030, `contracts/ci-gate.md`). Its command is
`pnpm --filter @ocelle/studio-rules check`, which stops at the first part that fails:

1. `tsc --noEmit` over the package, its stories and its gallery;
2. the logic tests, with Node alone;
3. `layout.test.mjs`: the columns of the mosaic at three widths;
4. the other browser tests, up to six files at a time: every story in light and dark at 1280, 900 and 390 pixels with axe's
   default rules, the events, the focus, what is announced, 320 x 256 pixels, text at 200 %, forced colours, reduced motion
   and very long data.

A missing browser, or a list of tests that is empty, fails the gate. Nothing is skipped. It has three plants: a story with an
argument of a wrong type, a comparison that sees no change, and a mosaic with three columns at every width.

| | Goal in CI | Measured locally on 2027-01-02 | Limit |
|---|---|---|---|
| Gate step | 2.5 min | 122 to 130 s | job: 7 min |
| Proof leg, without its setup | 6 min with its setup | 151 s and 165 s (of the longer one: clean run 128 s, plants 3, 8 and 26 s) | job: 8 min |

The machine had 4 cores and Node 22.24.0 (CI has 22.22.2), and the packages and the browser were there already. No run in CI
was measured yet: after the first one, put its times here and correct the limits, which are about twice the measured time.

**The browser.** Only this gate and its proof leg run `pnpm exec playwright install --only-shell chromium`, before the gate
step. The pinned Playwright version fixes the revision. **The bytes are not checked against a hash**: a file that was swapped
at the source would run in the gate and in its proof. The operator accepted this on 2026-12-30, until Playwright offers a
checksum or another way is chosen. The job has `contents: read` and no secret.

**Not checked.** There is no pixel comparison of these screens: nothing here says that they look as they did. Only Chromium
runs, no other engine and no screen reader. The gate is not a part of the dormant gates and does not replace one.

**When `visual` comes back.** The shared Storybook loads only the two older packages, so the gate would be green without one
Rules story. The pull request that takes `visual` out of `gates/dormant.json` therefore adds the stories of
`packages/studio-rules` to Storybook, runs their steps there, and adds their width tags and their baselines from the pinned
image.

## Dormant gates

`gates/dormant.json` lists the gates whose plants are kept as reference but which have no job: `typecheck`,
`storybook-build`, `unit-tests` and `visual`. Each entry has a reason. All four cover `packages/mission-ui`, which
still imports `@spec-kitty/*` and stays as it is until each screen moves to Ocelle (#9 to #14):

- `typecheck` (workspace-wide): two mission-ui tests import `@spec-kitty/elements/custom-elements.json`.
- `unit-tests`: mission-ui's tests, and 12 of mission-shell's 31 browser test files, which mount mission-ui elements.
- `storybook-build` and `visual`: the stories import mission-ui.

The four script suites that need workspace packages stay in `test:scripts:dormant` (`manifest-screen`,
`stylelint-exceptions`, `bundle-budget`, `typings`) until a gate runs them.

`test:story-flow` holds the story tooling's own tests that need the pnpm store, cargo, the real svelte-check and
vitest or a real browser: `story-test-worktree.test.mjs` (the worktree reproduction), `story-test-fixtures.test.mjs`
(the real-tool fixtures, the node suite's `gates` tool and their `red.sh` and `tdd-check` flows) and
`story-browser-real.test.mjs` (specs/032: the mission-ui and mission-shell browser projects in headless Chromium and
their flows). The real-browser tests need `STORY_BROWSER_CACHE` or `PLAYWRIGHT_BROWSERS_PATH`; without one they fail,
they never skip. No CI job runs it: the story flow and the quickstarts of specs/014 and specs/032 run it. The story
tooling's other tests are in `test:scripts`, which the hygiene gate runs; specs/032 added `story-browser.test.mjs`
(the browser start and the vitest mapping on recorded output) and `story-bound.test.mjs` (the browser tool bound on
stub processes) there.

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

The remaining gates come back with the screen migrations (#9 to #14), each in the pull request that makes it pass.

## Vendored packages

`@ocelle/tokens`, `@ocelle/styles` and `@ocelle/elements` are not published yet (version `0.0.0`, `private: true`, no
tag). Operator decision 2026-12-21 (#8): vendor their **built** output, exactly what npm would ship, until #50 swaps
them for the npm packages.

- **Where.** `vendor/ocelle/{tokens,styles,elements}/`, each the unpacked `pnpm pack` tarball with the published
  layout, and workspace packages (`pnpm-workspace.yaml`). `packages/mission-ui`, `packages/studio-rules` and
  `apps/storybook` depend on them as `workspace:*`; the lockfile links them, and the hygiene lockfile rule refuses `@ocelle/*` from any registry.
- **Provenance.** `vendor/ocelle/VENDOR.json`: the upstream repository and commit (`ca11119`), the build toolchain
  (upstream's own `engines`: Node 26.13.0 from nodejs.org, checked against `SHASUMS256.txt`; pnpm 12.16.1 and its
  `@pnpm/exe.<platform>` binary, checked against the registry's sha512; both at least 14 days old), the commands, each
  tarball's sha512, the `workspace:` peer-range rewrites, and the sha256 of every vendored file.
- **Rewrites.** The only change to a packed file is a `workspace:` range. `pnpm pack` already rewrites
  `"@ocelle/tokens": "workspace:0.0.0"` to `"0.0.0"` in the peer dependencies of `@ocelle/styles` and
  `@ocelle/elements`; VENDOR.json records both rewrites with `by: "pnpm pack"`, and the vendored bytes equal the
  tarball's. `linkWorkspacePackages: true` lets that exact version link to the vendored `@ocelle/tokens`.
- **Integrity check.** `scripts/vendor/integrity.mjs`, run by the hygiene scan (rule `vendor-integrity`): any file
  whose sha256 differs (a hand edit), any file VENDOR.json does not record (an extra file, tracked or untracked), any
  recorded file that is missing, a non-regular file, and a missing or malformed VENDOR.json are findings. Tests:
  `scripts/vendor/integrity.test.mjs`. Plants: a hand edit of `vendor/ocelle/styles/package.json` and an extra file in
  `vendor/ocelle/elements/dist/`. A consistent edit of a file *and* its recorded hash passes this offline check by
  construction; the `vendor` gate below catches that.
- **Reproduce.** `pnpm vendor:ocelle --commit <sha>` redoes it all for a commit: clone into a temporary directory
  outside the repository, fetch and check the toolchain, `pnpm install --frozen-lockfile` under upstream's own
  `pnpm-workspace.yaml` policy (never relaxed), `pnpm run build` and `pnpm pack` per package, unpack, record.
  `--check` compares the rebuild with what is committed and writes nothing; without `--commit` it rebuilds the commit
  `VENDOR.json` records. On 2026-12-21 two independent builds of `ca11119` gave identical tarballs.
- **The `vendor` gate** runs `pnpm vendor:check` on every PR. It is not path-filtered: a skipped gate fails `all`, and a
  cold check takes about 15 s locally (fresh home, empty pnpm store). Its plant edits a vendored file and its hash in
  `VENDOR.json` together, which the offline integrity check accepts by construction; the rebuild rejects it.
- **Licences.** Apache-2.0 (ocelle-components, with its NOTICE), OFL-1.1 (Schibsted Grotesk) and BSD-3-Clause (Lit, in
  the browser bundle): `NOTICE`. One `lit` copy, 3.3.3, serves `@ocelle/elements`, mission-ui and
  studio-rules.
- **lit moves only with the vendored copy.** `@ocelle/elements` pins lit exactly. mission-ui, studio-rules and storybook pin
  the same version, and Dependabot ignores lit (see "Supply chain"). A lit bump happens only through `pnpm vendor:ocelle`
  (when upstream's pin moves), or with #50, and the same pull request moves the pins of mission-ui, studio-rules and storybook, so the
  bundle never holds two copies.
- **Hygiene allow-list.** The vendored `elements/README.md` documents an `ocelle-listbox` with folders of a fictional
  user, `ana`, under a home directory. The bytes cannot change, so one allow-list entry exempts exactly those lines of that file
  (`docs/hygiene.md`, "Allow-list policy").

## Run budget per change

| | Studio | ocelle-components (report of 2026-12-07, #4) |
|---|---|---|
| Workflows on a pull request | 1 (`CI`) | 1 + 4 shadow workflows (869 runs in the week) |
| Runs per push to a PR | 1. A newer push cancels the superseded run (`concurrency`, PRs only) | several |
| Runs per merged change | the pushes to the PR, + 1 push run on `main` | |
| Jobs per run | 26: 12 gates, 12 proof legs, `proof`, `all` | |
| Skipped jobs | none (no path filters, no shadow workflows, no credential-gated jobs) | 973 of 1,697 runs skipped |
| Installs per run | 16 frozen installs from the public registry (8 gates, 8 legs), no cache. One gate and one leg also fetch a browser | |
| Scheduled | `Contract drift`: 7 runs a week, 1 job, no install | |
| Dependabot | at most 3 grouped PRs a week (+ majors), 14-day cooldown | |

A week with 10 merged changes of 3 pushes each costs about 10 × 3 + 10 + 7 + 3 ≈ 50 runs, against 1,697. Before this
change a run had 28 jobs, 24 of them doing a credentialed full install, and 26 were skipped because preflight failed.

## Performance budgets

| Budget | Target | Measured |
|---|---|---|
| First useful PR feedback | < 2 min | 21 s (`stylelint`, run 50823081041); 25 s for `hygiene` |
| Normal PR completion (`all`) | < 8 min | 404 s wall clock; about 29 job-minutes (run 50823081041, 22 jobs) |

Run 50823081041 (#8, ubuntu-24.04, no caches; each install job does a cold `pnpm install --frozen-lockfile`):

| Gate | Gate job | Proof leg | Leg timeout |
|---|---|---|---|
| `hygiene` | 25 s | 251-327 s at the final code head (30 plants, `--jobs 4`; jobs 162771679052, 162777905047), down from 592 s serial after #150 (job 161872978759) | 10 min |
| `rust` | 84 s | 97 s | 6 min |
| `contract` | 163 s | 374 s (9 plants) | 10 min |
| `mission-shell` | 28 s | 65 s (5 plants) | 8 min |
| `eslint` | 45 s | 308 s (12 plants) | 12 min |
| `stylelint` | 21 s | 76 s (14 plants) | 4 min |
| `no-io` | 42 s | 54 s (4 plants) | 3 min |
| `data-driven` | 33 s | 55 s (5 plants) | 3 min |
| `manifest` | 24 s | 31 s (2 plants) | 3 min |
| `vendor` | 33 s | 52 s (1 plant) | 5 min |

Since specs/030 the `stylelint` leg has 17 plants and the `manifest` leg 7 (the rules of `packages/studio-rules`). Measured
locally on 2026-12-30, while another suite ran: 127 s and 30 s.

**Hygiene proof leg, before and after specs/027 (FR-011).**

- Before: `main`'s push run 52228653090 at `dee076e`, job 161511122373 (`Gate: proof (hygiene)`, success),
  `gate-proof: hygiene proven (clean 0, planted 1, 371745 ms)`: 27 plants, one after another. Since #150 landed, its
  larger `test:scripts` suite runs in the clean run and in the node-test plant: `main`'s serial hygiene leg then took
  about 592 s and was cancelled at its 10-minute timeout (job 161872978759).
- After #150, serial: about 592 s, cancelled (job 161872978759), as above.
- After, pooled with `--jobs 4`. Every run proven:
  - at the final code and workflow head `7bb778c7` (after the merge of `main` `49948b7f`, 30 plants, 31 runs; later
    commits change only docs, research and review files), measured at `09f346bb`, which differs from it only in one
    review file (run 52602426456): job 162771679052 (attempt 1), 251 146 ms (run time summed over the 4 workers
    993 271 ms, clean run 214 551 ms); job 162777905047 (attempt 2), 326 846 ms (summed 1 277 739 ms, clean run
    255 932 ms);
  - earlier, at heads before the phase 2 review fixes (29 plants, 30 runs): job 162068801653 at `b9883493`,
    341 571 ms; job 162092014520 at `b9883493`, 327 506 ms; job 162158214490 at `9fa511d8`, 250 291 ms; job
    162163808235 at `c615a3b6`, 301 104 ms.
  In every run, each plant was refused at the same stage as at `dee076e`, and the three plants added since (#74 and
  specs/005) at stage 1. The per-run lines are kept in `specs/027-hygiene-proof-leg-cost/research/`. The leg is
  CPU-bound on the 4-vCPU runner: in each run it took a little longer than its summed run time divided by 4 (242-331 s
  across the six), and the summed time itself varies by runner by up to about 30%. SC-001 was amended to "proven, at most
  480 s" by operator decision. The original 300 s goal moved to #179 (a faster `check-hygiene.mjs`) and #180 (a
  shorter `test:scripts` critical path).

The `hygiene` leg time in the table is from specs/027 (above). Before it, the leg time was from run 52222116959 (PR #162, specs/022-pnpmfile-age-override, at `fa8e368`, the landing
merge with `main`): `gate-proof: hygiene proven` in 336385 ms for 27 plants, job 04:10:35Z to 04:16:28Z. It replaces
the 84 s for 17 plants of this run. The leg grew by about 131 s over about 205 s on `main` (run 52205472026, at `85b82e7`), more than the planned about 20 s
for the four specs/022 plants, mostly because every planted run that reaches `pnpm test:scripts` repeats a larger
suite. Every other figure in the table is from run 50823081041.

`proof` took 20 s and `all` 2 s. The critical path is `proof (contract)` → `proof` → `all`, about 400 s, with
`proof (eslint)` next at 308 s. The eslint leg runs the full type-aware lint (551 files) 13 times; `pnpm lint` uses
`--concurrency=auto` (worker threads, same files and rules), which took the leg from 422 s (run 50819040576) to 308 s.
Each further cut was rejected because it would weaken a plant: `--cache` reuses per-file results that type-aware rules
make stale across files, linting only the plant's file breaks the rule that the leg runs the gate's own command, and
one long-lived process would reuse TypeScript state between runs. The contract gate's own step is dominated by
`scripts/contract/check.test.mjs` (about 92 s locally); it is the first candidate if the run needs to get shorter. A
pnpm store cache would save part of the 14 cold installs; not added yet. Before #8 the run was 6 jobs, 102 s and about
3.9 job-minutes (run 50682034395), with only `hygiene` and `rust` active.

The timeouts are budgets: the gates have 5 minutes each (`contract` 8, `supply-chain` 3), and the legs those above.
Re-size each to about twice its measured p95. The hygiene leg grows with every plant.

**`supply-chain` (specs/003).** Run 50908245962 (PR #92 at `92ed207`, the first run with the gate; times from the
checks API), with the empty exceptions file:

| Job | Started | Done | Time | Result | Timeout |
|---|---|---|---|---|---|
| `Gate: supply-chain` | 21:54:23Z | 21:54:35Z | 12 s | success | 3 min |
| `Gate: proof (supply-chain)` | 21:54:22Z | 21:54:34Z | 12 s (3 plants) | success | 8 min |
| `Gate: hygiene` | 21:54:22Z | 21:54:43Z | not measured (see below) | crashed, exit 2 | 5 min |

Both `supply-chain` jobs stay well inside their budgets, and at 12 s the gate is the first feedback of that run. The run
had 24 jobs, as above. The run as a whole was red for reasons outside this gate. `Gate: hygiene` did not run to
completion: it ended with exit 2 when a rule crashed on `parseYaml is not defined`, the conflict between this branch's
`scripts/check-hygiene.mjs` and `main`'s `configFindings` API on the pull request's merge ref (a findings failure would
be exit 1), so its 21 s are not a hygiene time. `Gate: eslint` still fails on the merge ref for the same conflict
(`scripts/check-hygiene.mjs:224 'parseYaml' is not defined`); it is fixed at landing, when `main` is merged (tasks.md
§ Landing condition). The jobs after them were cancelled, and `proof (hygiene)` failed, so its time is not a passing
leg's.

After the landing merge with `main` and the fix of that conflict, run 51049836905 (PR #92 at `a754fc4`, pull request
event on the merge with `main`; times from the checks API) passed all 24 `ci.yml` jobs:

| Job | Started | Done | Time | Result | Timeout |
|---|---|---|---|---|---|
| `Gate: hygiene` | 11:49:05Z | 11:49:35Z | 30 s | success | 5 min |
| `Gate: proof (hygiene)` | 11:49:05Z | 11:50:50Z | 105 s (23 plants) | success | 10 min |
| `Gate: all` | 11:49:02Z (run start) | 11:54:44Z | 342 s (5 min 42 s) wall clock | success | |

The 24 jobs took 1686 s together, about 28.1 job-minutes. In the same run `supply-chain` took 15 s and its proof leg
13 s. The longest job was `proof (contract)` at 310 s, then `proof (eslint)` at 255 s. The `all` wall clock is inside
the 8-minute budget, and the hygiene leg, at 105 s for 23 plants (84 s for 17 in run 50823081041), is well inside its
10 minutes.

**Spec Kit read model, phase 4 (specs/018, T051).** The phase adds the `SpecKitClient` port and stub to
`packages/mission-shell`, three logic test files, a mission-shell plant (`plantExtraOperation`), and
`scripts/spec-kit-contract/discriminator.test.mjs` with the union-tag mapping in `generate.mjs` (T038a). Three runs of
the phase-4 code, all pull request events with 24 of 24 jobs green (times from the checks API; the later commits change
only a test helper's types, review evidence and docs):

| Run | Head | `contract` step | Growth over 173 s (budget +20 s) | `proof (contract)` | Growth over 450 s (budget +70 s) |
|---|---|---|---|---|---|
| 53161172421 | `ac70c0a` | 242 s (job 164621846439) | +69 s, over | 439 s (job 164621846422) | -11 s, within |
| 53166888725 | `9dccb40` | 232 s | +59 s, over | | |
| 53167496003 | `ba1fe98` | 253 s | +80 s, over | 439 s | -11 s, within |

In run 53161172421 `Gate: contract` took 273 s, `Gate: mission-shell` 45 s, `proof (mission-shell)` 73 s, and
`Gate: all` 475 s from run start (information only, issue #233). SonarCloud passed in both runs that report it (1.1%
duplication in the first).

**Why the step grew (per-test analysis).** The step runs `pnpm contract:check && pnpm test:contract`. The
`test:contract` wall time went from 152.6 s at `bac0365` (run 53152912765, phase-3 code) to 240.4 s. The 122 existing
tests that take more than 0.5 s grew by a median factor of 1.57 (1.50 in run 53161172421), and the largest growers are
`scripts/contract` tests of the vendored tooling, which phase 4 does not touch. Phase 4's own 4 discriminator tests take
0.5 s together, and `generateTypesSource` takes 79-84 ms at base against 83-86 ms at head. Locally, on 2 cores, the
full suite takes 107 s at base and 105 s at head. The runners used the same image, in the regions eastus2, westus and
eastus. The growth is spread evenly over tests that phase 4 does not change, so it is runner variance, not the phase.

**Decision.** The operator accepted the contract-step overrun as runner variance: `approvals.md` row `budget` |
`option-a` (specs/018-spec-kit-read-model/approvals.md, recorded at `cfa141b` for candidate `ba1fe98`; see #233). The
proof leg is within its budget in every run. T051 is closed on that decision.

### Rust caching

**Decision: no target cache** (research R-02), re-evaluated with numbers:

- The cold `rust` job is about 60 s (gate step 55 s), well under the first-feedback budget.
- `Swatinem/rust-cache` would save an estimated 30 to 40 s per job. In exchange it restores and saves a target
  directory of about 1.9 GB uncompressed on every lockfile change, inside the repository's 10 GB cache quota, and it
  adds a third-party action to pin and review.

Revisit if the rust job passes 2 minutes.

## Supply chain

- **npm.** Exact pins are enforced by the hygiene gate (`workspace:*` for workspace packages). `pnpm-workspace.yaml`
  sets `minimumReleaseAge: 20160` (14 days) for every direct and transitive version, so `pnpm install` refuses anything
  younger. The only exclusions are the exact items of security age exceptions (below). The locked fetch applies the
  same rule. #8 removed `@spec-kitty/*` from the lockfile: pnpm could not even read those entries (HTTP 401 on the dead
  registry), so they were deleted and pnpm re-resolved the lockfile against the new manifests; every other entry kept
  its version. The vendored `@ocelle/*` packages are
  workspace links, not registry entries; their own build used upstream's policy (`minimumReleaseAge` 7 days, strict).
- **Cargo.** Exact `=x.y.z` requirements and an exact toolchain, both enforced by the hygiene gate. Cargo has no
  release-age setting, so the `supply-chain` gate enforces the 14-day rule: on every run it reads the `pubtime` of
  every registry crate in `Cargo.lock` from index.crates.io and fails on a crate younger than 14 days without a valid
  cargo entry ("too young"), or one the index does not have ("not in index"). The Dependabot cooldown applies too.
- **Actions.** Every `uses:` in the workflows and in `.github/actions/*/action.yml` is pinned to a 40-hex SHA. The
  hygiene gate fails otherwise; its plant `is not pinned to a 40-hex SHA` proves this for workflows, and unit tests
  cover composite actions. Images are digest-pinned.
- **Dependabot.** npm, cargo and github-actions (composite actions included): weekly, grouped, 14-day cooldown, exact
  pins kept. No registry credential is configured. Security updates are not delayed by the cooldown. The npm entry ignores four packages, each for a reason and until a
  condition (#56, #59):
  - `lit`: moves only with the vendored copy (see "Vendored packages", #8, #50). Lift when lit is no longer pinned by
    the vendored `@ocelle/elements`.
  - `@types/node`, semver-major updates only: the runtime is Node 22.22.2 (`engines.node` in `package.json`), and a
    newer major declares APIs it lacks (#59). Minor and patch updates still come. Lift in the pull request that moves
    `engines.node` to a newer major.
  - `postcss-lit`, version 1.4.2 only: 1.4.2 (2026-12-05) moved `@babel/parser` from `^7.16.2` to `^8.0.7`, which
    resolves to 8.1.5, and the stylelint gate then fails with `SyntaxError: Unexpected token '>' (218:47)`, parsing a
    TypeScript file as JSX. Upstream has no issue for it (43081j/postcss-lit#49 is related but older). A later release
    is proposed again; remove the entry once a newer release has been accepted or 1.4.2 is out of range. No ignore or
    override of `@babel/parser` is used.
  - `@playwright/test`: its version must equal the Playwright image tag in `scripts/visual.sh` (hygiene rule
    `playwright-tag`), and Dependabot cannot edit that script, so every Dependabot bump would be red. The hygiene rule
    `dependabot-playwright-ignore` fails the gate unless the npm entry ignores `@playwright/test` with no `versions`
    or `update-types`; it runs wherever `playwright-tag` runs, so the ignore can go when `playwright-tag` goes.

  **Manual Playwright bump.** One pull request moves `@playwright/test` in `package.json`, `pnpm-lock.yaml`, and the
  `scripts/visual.sh` image tag and digest together. The npm version and the image are each at least 14 days old:
  pnpm's `minimumReleaseAge` enforces the npm side, and the image's publication date is checked by hand. The
  `@vitest/browser-playwright` 4.1.11 peer range for `playwright` is `*`, so it does not constrain the bump. `pnpm
  hygiene` (`playwright-tag`, `dependabot-playwright-ignore`) confirms the versions match; the `visual` gate, dormant
  today (see "Dormant gates"), would confirm the baselines in the new image, and `pnpm visual` runs it locally.

  **Security advisory on an ignored package.** `dependabot.yml` does not affect Dependabot alerts, so an advisory
  still raises an alert for an ignored package. Security-update pull requests, where security updates are enabled for
  the repository, honour only the `versions` form of `ignore`: in a security-update job dependabot-core drops
  unrestricted and `update-types` ignores (`common/lib/dependabot/config/ignore_condition.rb`, `ignored_versions`
  starts with `return versions if security_updates_only`, called from `ignore_conditions_for` in
  `updater/lib/dependabot/job.rb`; `dependabot/dependabot-core` at `f34ccb4`, read on 2026-12-21). So only the
  `postcss-lit` entry holds there, and a security pull request never proposes `postcss-lit` 1.4.2. A security pull
  request can still open for the other three:
  - `@playwright/test`: it moves the package without the `scripts/visual.sh` image tag, so `playwright-tag` fails the
    hygiene gate. Close it and do the manual Playwright bump above.
  - `@types/node`, when the fix needs a new major: the runtime rule of #59 applies. Close it unless `engines.node` moves
    to that major in the same change.
  - `lit`: close it; lit moves only with the vendored copy (see "Vendored packages").

  Otherwise the alert is resolved by hand, with a pull request that bumps the package or lifts its ignore. The 14-day
  `minimumReleaseAge` still applies; only a security fix may skip it, through an entry in
  `.github/security-age-exceptions.json` (see "Security age exceptions").

### Security age exceptions

**The rule:** a security fix may skip the 14-day age rule only through a verified, expiring entry in
`.github/security-age-exceptions.json`, and nothing else may. The file's normal state is
`{"version": 1, "entries": []}`. Each entry names one ecosystem (`npm` or `cargo`), one package and one exact version.
The schema is `specs/003-security-age-exceptions/contracts/security-age-exceptions.schema.json`, and the field rules are
in that spec's `data-model.md`.

- **Advisory entry.** It is for a patched version of a published advisory (`GHSA-…`, `CVE-…` or `RUSTSEC-…`, looked up
  through api.osv.dev). It records the advisory, the interval the version fixes (`fixes`), a reason, the date added,
  the registry publish time, the expiry (publish time + 14 days), and the evidence copied from the OSV record: its id,
  aliases, modification time, withdrawn flag, and the affected ranges and versions for that package. The version must
  be patched: no recorded range or listed version affects it, and a fix is at or below it.
- **Linked entry.** It is for a young version that a fix pulls in. It names its parent advisory entry and has the
  parent's advisory. It must be in the parent version's lockfile closure, and a direct dependency of it.
- **Necessity.** An exception is only for a fix that cannot be had any other way, judged at the entry's `added` date.
  An advisory entry is refused ("fix available") when a patched release at least 14 days old existed then on the same
  line (same major, or same major and minor for `0.x`; pre-releases and yanked crates do not count). The online gate
  judges this on the recorded evidence and on the live OSV record, and refuses when either shows such a fix: a
  recorded range narrowed by hand cannot hide an old patched release that the live record shows. A linked entry
  is refused ("not required") when it is not a direct dependency of the parent version, or when a version at least
  14 days old already satisfied the parent's requirement. A young transitive dependency two levels down therefore
  cannot be excepted: wait for it, or pin an older version of the dependency in between.
- **pnpm.** For each npm package with entries, `minimumReleaseAgeExclude` in `pnpm-workspace.yaml` holds exactly one
  item, `name@v` or `name@v1||v2`, directly after `minimumReleaseAge`. pnpm then accepts exactly those versions, and
  their dependencies keep the age rule. Cargo entries need no item.
- **Who checks what.** The hygiene gate (rule `security-age-exception`) validates the file offline on every run. It
  checks shape, evidence, patched version, parent and closure, duplicates, unused entries and expiry. It also checks
  that the exclusion items match the entries, and fails ("age override") on any other age setting (an environment
  variable, a `--config` flag, an `.npmrc` key, or a `minimumReleaseAge` other than 20160). The locked fetch honours
  only valid, unexpired npm entries. The `supply-chain` gate re-reads every entry online: the OSV record (missing,
  withdrawn, another id, no longer listing the package or the version as patched all fail), the registry publish time
  and necessity (on the recorded and the live ranges). It prints differences of the live record that still support
  the entry, and they do not fail it.
  With no entries it makes no advisory lookup and reports "0 entries (no advisory lookup)". It fails closed when a
  service is unreachable, answers an error or does not answer within 90 s.
- **pnpmfile hooks are an age override (specs/022).** A pnpmfile hook can change any setting pnpm reads, the age rule
  included, so the hygiene gate also fails ("age override") on every pnpmfile hook route, with no allowance: no
  exception entry, environment variable or flag silences it. It refuses a tracked path with a segment that starts
  `.pnpmfile.` (any case); the `pnpmfile`, `globalPnpmfile` and `configDependencies` keys of any
  `pnpm-workspace.yaml`; and, in a workflow, a composite action, a `package.json` script or an `.npmrc`, any mention
  of the word `pnpmfile` (flags, environment variables, `.npmrc` keys, `pnpm config set`, `.pnpmfile.` paths) other
  than the four `ignore-pnpmfile` forms; the word `configDependencies`; a bare `--config` in a `pnpm add` / `install`
  command; and the config-location settings (`--userconfig`, `--globalconfig` and their variables, `XDG_CONFIG_HOME`,
  `HOME`). The only exemptions are the four `ignore-pnpmfile` forms. `*.yml` / `*.yaml` workflow and action files
  are matched on their decoded YAML (one that is not YAML is a finding), every other file under `.github/actions/` on
  all its raw lines. The routes are R1–R14 of the
  [hook-route table](../specs/022-pnpmfile-age-override/spec.md#hook-routes-in-pnpm-11180); the messages are in
  [contracts/hygiene-findings.md](../specs/022-pnpmfile-age-override/contracts/hygiene-findings.md).
- **The hygiene gate checks before pnpm runs (specs/022 FR-013).** The gate step runs both detectors with node,
  `node tooling/speckit/bin/sync-check.mjs && node scripts/check-hygiene.mjs`, before `pnpm test:scripts` and
  `pnpm test:terminology`, and so does every hygiene plant's command, so a refused pnpmfile is reported before pnpm
  could load it. No pnpm command, `pnpm --version` included, may run in the checkout before the hygiene gate step.
  That holds today: in `.github/actions/node` the pinned `pnpm/action-setup` (73e46992, v6.1.1) runs `npm ci` and
  `pnpm self-update` in its own directory outside the checkout, and `actions/setup-node` (8fccf151, v7.2.0) does no
  pnpm caching (ARCH-001, confirmed from their sources in execution receipt
  `specs/022-pnpmfile-age-override/reviews/execution/architecture-3.json`). No check enforces it: re-confirm it when
  either pin or `.github/actions/node` changes. The other jobs still run `pnpm install --frozen-lockfile`, which would
  load a hook added by the same pull request; they hold no registry credential and the hygiene gate fails that pull
  request (#139).

**Adding an entry.** On the pull request that moves to the fix:

```bash
node scripts/supply-chain/check.mjs add npm <package> <version> <GHSA-…|CVE-…> --reason "<why, at least 20 characters>"
node scripts/supply-chain/check.mjs add cargo <crate> <version> <RUSTSEC-…|GHSA-…> --reason "…"
node scripts/supply-chain/check.mjs add-linked npm <package> <version> --parent <package>@<version> --reason "…"
```

`add` fetches the OSV record (a CVE or RUSTSEC id that OSV serves only as an alias is resolved by package) and the
registry publish time. It refuses a version that is not patched, one already 14 days old (no entry needed) and an
unnecessary one. It writes the entry and, for npm, the exclusion item. `add-linked` also refuses a version outside the
parent's lockfile closure. An entry can be written by hand too; the gates verify it either way. Then run
`pnpm install` and commit the file, `pnpm-workspace.yaml` and the lockfile together.

**Removing an entry.** An entry expires when its version turns 14 days old (an advisory entry not before its linked
entries). From then on the hygiene gate fails ("expired: remove the entry") on every run. Removing it is always safe,
because the version is then old enough. `node scripts/supply-chain/check.mjs prune` removes every entry past its expiry,
together with its exclusion item. An entry whose version left the lockfile fails as "unused entry".

**Dependabot.** A Dependabot security update to a version younger than 14 days cannot add the entry or the exclusion
item, so its pull request stays red. A maintainer adds both to its branch with `add`, and the gates then go green.

**Before merging.** The `supply-chain` gate lists every entry in its job summary and as a warning annotation
("security age exception": kind, `ecosystem:package@version`, advisory, effective expiry), on every run, including a
failing one. The operator looks for these before merging. A pull request that adds or changes an entry is approved by
its merge, which is the operator's alone: agents never merge a pull request that adds or changes an exception entry.

**Repository settings (operator).** Dependabot alerts and Dependabot security updates (Settings, "Code security").
Without them nothing proposes fixes automatically, but the manual path above still works.

## Running the gates locally

```bash
pnpm install --frozen-lockfile                          # or, for hygiene alone: node .github/scripts/locked-fetch.mjs yaml ajv
node tooling/speckit/bin/sync-check.mjs && node scripts/check-hygiene.mjs && pnpm test:scripts && pnpm test:terminology   # Gate: hygiene
pnpm contract:check && pnpm test:contract                                       # Gate: contract
pnpm --filter @moes-media/mission-shell typecheck && pnpm --filter @moes-media/mission-shell test:logic   # Gate: mission-shell
pnpm lint                                                                       # Gate: eslint
pnpm vendor:check                                                               # Gate: vendor
node scripts/supply-chain/check.mjs --online                                    # Gate: supply-chain
cargo fmt --all --check && cargo clippy --workspace --all-targets --frozen -- -D warnings && cargo test --workspace --frozen   # Gate: rust
node scripts/gate-proof.mjs leg --gate hygiene --out proof-output/fragments    # one proof leg, one plant after another (commit first: it restores from HEAD)
node scripts/gate-proof.mjs leg --gate hygiene --jobs 4 --out proof-output/fragments    # as in CI: a pool of 4 worktrees (commit first: it refuses a dirty checkout)
node scripts/gate-proof.mjs coverage
```

For the hygiene leg the locked fetch is enough, as in its CI job. `--deadline-ms M` adds the CI deadline; local mode
never passes one.

`node scripts/gate-proof.mjs` (local mode) proves every active gate in a throwaway worktree, with an offline frozen
install, so run one online `pnpm install --frozen-lockfile` first. `local --ref <rev>` runs the legs in a worktree of
`<rev>`, but checks their runs and coverage against the checkout's `gates/plants/*/plant.json` and `ci.yml`, so `<rev>`
must have the same `gates/plants/*/plant.json` as the checkout. Delete a locked-fetch `node_modules` before a
later `pnpm install`. The `contract` gate flags the name of the account running it (`root` included), so run it as a
personal account, not as a shared one such as `root` (CI runs as `runner`).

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

`PIN.json` also records `coreSha`: the Spec Kitty core (`open-kitty/spec-kitty`) commit at which the producer lane
weights were compared with `PRODUCER_LANE_WEIGHTS` in `check.mjs`. It is the one record of that commit. Gate C8 requires
it on every pin as 40 lowercase hex (`a pin needs coreSha` otherwise). A re-pin of the same contract commit that adds
it changes only `coreSha` and `retrievedAt`.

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
| 5 | The newest release has the pinned bytes, but a stable release is newer than the release-candidate pin. |

Exits 1 to 4 take precedence over 5. A `main` or `branch` pin never exits 5.

Exit 4 also covers a rename of every file within the same paths; the new names are then listed as added. A `main` pin
would still be compared with upstream `main`.

**When to re-pin:** at the first non-rc `service-v*` release (for example `service-v0.1.0`). From then on, while the pin
is a release candidate and any stable release is newer than it (even when the newest tag is a newer release
candidate), every summary after the tag list carries the line "Stable release: `<stable>` is newer than the pinned
release candidate `<pin>`. Re-pin to it". With unchanged contract bytes the run exits 5 and stays red until the
re-pin; if the release changes a contract file, the run exits 1 (drift), and exits 2 to 4 also keep their code. Re-pin
with `pnpm contract:update --tag <that tag> --sha <its commit>`, after reading the diff. The contract
is still `1.0.0-SNAPSHOT`, so expect its `info.version` to change at the release.

The re-pin also records the core commit as `coreSha`: core HEAD, or the commit given with `--core-sha <sha>`. Before it
writes anything it refuses (exit 2) when that commit is not an ancestor of core `main`, when core `main` cannot be
fetched (`cannot fetch Spec Kitty core main`), or when the lane weights at that commit differ from
`PRODUCER_LANE_WEIGHTS`, naming each differing lane. A refusal on the weights is producer drift: resolve it before the
re-pin. A local re-pin, `pnpm contract:update --from-repo <dir> --sha <sha> --core-from-repo <core dir> --core-sha
<core sha>`, reads core from that checkout without the network and checks no core ancestry; it refuses without both
`--core-*` options.

`PIN.json` `repo` must equal the tooling's `REPO` (check C1). `contract:verify-remote` reads the producer's lane weights
from core (`open-kitty/spec-kitty`), because the contract repository does not hold them, at the `PIN.json` `coreSha`,
not core HEAD. On every provenance it first refuses (exit 1) a missing or malformed `coreSha`. For a main or tag pin it
then checks that coreSha is an ancestor of core `main`: exit 1 when it is not, exit 2 (`fail closed: cannot fetch Spec
Kitty core main`) when core `main` cannot be fetched. A core HEAD that differs from coreSha is printed as information
and does not change the exit code.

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
6. **`NPM_TOKEN`.** No workflow uses it. It is an organisation secret shared with other repositories: do not delete
   it; studio can be left out of its repository access list.
7. **Decide on CODEOWNERS** for `.github/`, `gates/` (the plants and `gates/dormant.json`) and `scripts/gate-proof*`,
   combined with "require review from code owners" in the ruleset. Without it, one PR could make a gate dormant and
   lower its own coverage; the checks only demand a reason and an issue reference.
