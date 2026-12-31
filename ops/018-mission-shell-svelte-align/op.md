---
op: 018
triage: triage/033-mission-shell-svelte-align.md
issues: [203]
class: bug-fix
mode_of_work: task_execution
accountable: "human:MOES-Media"
semver: patch
status: started
---

# Op 018: Align mission-shell's svelte peer pin with the workspace pin

## Intent

Op per triage 033 for #203. Since #100 (commit 5855631) the workspace holds two svelte copies: the root
`devDependencies` and `apps/storybook` pin `svelte` 5.60.2, which `@sveltejs/vite-plugin-svelte` compiles against,
while `packages/mission-shell/package.json` still has `peerDependencies.svelte` 5.57.1, which mission-shell's runtime
imports resolve to. Compiled output then imports a 5.60 internal that 5.57.1 does not export, and mission-shell's
browser `unit` project fails before any test runs with `Missing "./internal/init-operations" specifier in "svelte"
package`.

The op moves mission-shell's peer pin to 5.60.2 and regenerates `pnpm-lock.yaml`, so the workspace resolves one
svelte. It is test-first: a red guard in mission-shell's Node `logic` project (which the required `Gate:
mission-shell` job runs), then the alignment, then evidence that the `unit` project starts without that error.

## Acceptance

Each check below is a test in `packages/mission-shell/test/logic/svelte-pin.test.ts` that fails on the red commit
(main today) and passes after the change, unless marked as a guard:

1. mission-shell's `peerDependencies.svelte` equals the root `devDependencies.svelte` and is an exact `x.y.z`
   (fails today: 5.57.1 vs 5.60.2).
2. In `pnpm-lock.yaml`, the `packages/mission-shell` importer's `svelte` specifier equals the root pin (fails today:
   5.57.1).
3. `pnpm-lock.yaml` has exactly one `svelte@<version>` package entry, and its version is the root pin (fails today:
   `svelte@5.57.1` and `svelte@5.60.2`).
4. Guard, passes before and after: `apps/storybook`'s `svelte` equals the root pin.

Evidence recorded with the phase (not tests in CI):

- `pnpm install --frozen-lockfile` passes with the age gate on; `pnpm --filter @moes-media/mission-shell typecheck`
  (svelte-check `--fail-on-warnings`) and `test:logic` pass.
- `pnpm --filter @moes-media/mission-shell exec vitest run --project unit` starts and reports no `Missing
  "./internal/init-operations"` unhandled error. The per-file result is recorded; files that fail only on stale
  `@spec-kitty/*` imports are listed as such and are out of scope.

## Constraints (operator answers)

- **Ordering:** this op must land on main before mission 031's phase 1 (031 O-2 = (a)).
- **Dependabot #165:** if this op lands first, Dependabot PR #165 (root `svelte` to 5.61.0) goes red on the new
  logic guard, and mission-shell's `peerDependencies.svelte` pin must be bumped by hand on #165's branch (with the
  lockfile). The operator handles that PR; this op does not touch it.
- **No stand-in packages.** No shim, alias or substitute package for svelte.
- **Release age:** any version must satisfy the 14-day release-age policy (`pnpm-workspace.yaml`
  `minimumReleaseAge`, `.github/security-age-exceptions.json`). 5.60.2 (published 2026-12-04) does and is already in
  the lockfile. No exception entry is added or changed, and `minimumReleaseAgeExclude` is not used.
- **Out of scope:** unit files that still fail on stale `@spec-kitty/*` imports (mission 031 removes them); turning
  on the `unit` project in CI (#69); bumping svelte or its tooling past 5.60.2 (#165); `resolve.dedupe` or alias
  tricks in place of the alignment.
- **Local browser start:** in this sandbox the Chromium build that Playwright expects may be missing. A per-run
  `PLAYWRIGHT_BROWSERS_PATH` directory (in the scratch area, never committed) that symlinks the expected Chromium build
  directory name to the cached build under `/opt/pw-browsers` lets the browser start offline (lane 032's probe). This
  is local evidence only, never a config or CI change. A browser that still fails to start is reported as exit 2 with
  its cause, never as red or as this defect.

## Constitution principles touched

- VIII. Test-first, evidence-based acceptance (red guard committed alone, evidence on a named commit).
- VII. Public-repository hygiene (evidence redacted; no sandbox paths committed).
- IX. Independent review; the operator decides (review with the `svelte` and `security` lenses; operator merges).
- X. Signed-off, conventional commits.
- II. Explicit host and app boundaries, through CODE-BOUNDARY-004 (shell's svelte peer equals the workspace pin):
  restored, not changed.
