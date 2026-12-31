---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: approved
base: 71ef4bdebf62d8bd191f0ceadd9dcbe32c717973
head: 526f93c170bba323aea216f52f61b000c0b1bfe6
tdd_check: pass
lenses: [svelte]
---

# Phase 1 review, round 1

Lenses come from `node tooling/speckit/bin/review-plan.mjs phase 1` (exit 0): `lenses: [svelte]`. The `security`
area was approved but is listed in `dropped_areas` because none of its area paths match the phase's paths, so it
is not a lens of this round. The supply-chain constraints of op.md are still checked under contract fidelity below.
Architect Andy does not apply (`architecture-check.sh required` printed `{"applicable":false}`).

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | note | test-quality | svelte | ops/018-mission-shell-svelte-align/reviews/phase-1/evidence.md:83 | Scenario 5 (no `init-operations` error in the `unit` project) is backed by an after-only run. No `unit` run on the red commit shows the error before the fix. The spec makes scenario 5 recorded evidence, not a CI test, and the evidence says openly that the before run was not done. | None for this phase. |
| R1-02 | note | other | svelte | ops/018-mission-shell-svelte-align/reviews/phase-1/evidence.md:51 | The whole `unit` project run stalled until the local timeout (exit 124). Each file then ran on its own and finished, and none reported the error. The stall is recorded as out of scope (#69, mission 031). | None; to be followed up under #69. |

No blocking findings.

## Contract fidelity

- **FR-001** (`packages/mission-shell/test/logic/svelte-pin.test.ts:51-77`): four tests map to scenarios 1 to 4. The
  three `package.json` files and `pnpm-lock.yaml` are read relative to the test file (`:27-35`), and the root pin
  is read from root `devDependencies.svelte`, never written as a literal (`:37`). The edge cases are covered:
  - Keys are matched by exact package name (`packageName`, `:40-43`). I ran the parser myself against
    `svelte@5.60.2(...)`, `svelte-check@4.7.9(...)(svelte@5.60.2)`, `svelte-eslint-parser@1.13.0(svelte@5.57.1)`
    and `@sveltejs/vite-plugin-svelte@6.2.4(svelte@5.57.1)`. Only the plain `svelte@` keys returned `svelte`.
  - A missing `peerDependencies` block or importer entry fails with a named `expect(..., message)` and not a
    `TypeError`, because optional chaining guards every access (`:53-55`, `:61-64`).
  - The `snapshots` check also requires at least one svelte entry (`:71`), so an empty map cannot pass.
- **FR-002** (`packages/mission-shell/package.json:17`): `peerDependencies.svelte` is `5.60.2`.
- **FR-003** (`pnpm-lock.yaml`): the diff moves the `packages/mission-shell` importer to `5.60.2(@typescript-eslint/types@8.75.0)`
  (`:132-133`). Its only other changes are removals:
  - `svelte@5.57.1` (package and snapshot);
  - entries that only it used: `devalue@5.9.4`, `esrap@2.4.0` and the snapshot
    `@sveltejs/acorn-typescript@1.0.13(acorn@8.18.0)`.

  No entry is added, and no integrity hash or other version changes. `acorn@8.18.0` stays because another snapshot
  still depends on it (`pnpm-lock.yaml:6076`). `pnpm install --frozen-lockfile` passes on the candidate.
- **FR-004**: the diff from base to HEAD touches only the three planned paths, `tasks.md` (ticks) and phase
  evidence under `ops/018-mission-shell-svelte-align/reviews/phase-1/`. It does not touch `.github/`,
  `pnpm-workspace.yaml`, the security-age exceptions, root or storybook `package.json`, `vitest.config.ts` or any
  resolve setting, and it adds no stand-in or alias.
- **FR-005**: svelte-check `--fail-on-warnings` reports 0 errors and 0 warnings, and `test:logic` passes (Checks run).
- **Supply chain** (op.md constraints): exact pin; no new registry version (5.60.2 was already locked); no
  `minimumReleaseAgeExclude` and no exception entry.
- **Tasks**: T001 to T003 are ticked (`tasks.md:10,16,21`) and their work is present: the red commit f1d5d0ad holds
  only the test file, the green commit 1378b212 holds the pin and lockfile, and evidence.md holds the T003 record.
- **svelte lens**: no shell source, screen, rune or intent table changed. The phase only restores
  CODE-BOUNDARY-004 (Principle II) in the Node project that the required gate runs. svelte-check is clean, and the
  shell does no new I/O. The guard reads files from disk, but it is a Node test, not screen or shell code
  (Principle I does not apply).
- **Constitution**:
  - VIII: the red commit is alone and fails for the right reason.
  - VII: `npm run hygiene` reports 0 findings, and the committed logs hold no absolute home, user or temp paths
    (redacted `<home>`/`<tmp>`).
  - X: the five phase commits since base each carry `Signed-off-by`.

## Test quality

- I re-ran the red check (`red-phase.log`, `check-red-phase.log`). Tests 1 to 3 fail with assertion errors on the
  value, for example `expected '5.57.1' to be '5.60.2'` and `expected [ 'svelte@5.57.1', 'svelte@5.60.2' ] to deeply
  equal [ 'svelte@5.60.2' ]`. These show the missing behaviour, not a load or setup error. Test 4 (storybook guard)
  passes before and after, as planned.
- `git diff f1d5d0ad..HEAD -- packages/mission-shell/test` is empty, so no test was weakened, skipped or loosened
  after its red commit.
- Every test makes unconditional assertions on values read from the real files. There are no mocks, `skip` or
  `only` markers, snapshots or swallowed errors.
- Scenarios 1 to 4 each have a test. Scenario 5 is recorded evidence by design (R1-01). There are no events,
  keyboard paths or UI error paths in scope.
- No `scaffold.sha` and no `tdd-exempt.md`, and none are needed.

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` (re-run because the committed `tdd-check.json` named head 03fd66cf) | 526f93c170bba323aea216f52f61b000c0b1bfe6 | `pass`: red f1d5d0ad exit 1, final tests on base exit 1, head exit 0, no problems |
| `pnpm install --frozen-lockfile` | 526f93c170bba323aea216f52f61b000c0b1bfe6 | exit 0 ("Already up to date") |
| `pnpm --filter @moes-media/mission-shell typecheck` | 526f93c170bba323aea216f52f61b000c0b1bfe6 | exit 0: 0 errors, 0 warnings |
| `pnpm --filter @moes-media/mission-shell test:logic` | 526f93c170bba323aea216f52f61b000c0b1bfe6 | exit 0: 19 files, 425 tests passed |
| `npx eslint --max-warnings 0 packages/mission-shell/test/logic/svelte-pin.test.ts` | 526f93c170bba323aea216f52f61b000c0b1bfe6 | exit 0 |
| `npm run hygiene` | 526f93c170bba323aea216f52f61b000c0b1bfe6 (working tree plus this review) | exit 0: sync-check in sync, 0 findings |
| `vitest run --project unit` (mission-shell) | — | not run by the reviewer: it needs the local Chromium workaround and is not a CI check; the implementer's recorded run on 1378b212 is evidence only (R1-01, R1-02) |

## Earlier findings

None. This is round 1.
