---
triage: 033
issues: [203]
decision: op
class: bug-fix
areas: [svelte, security]
target: "mission-shell-svelte-align"
in_scope: [203]
out_of_scope: [69, 165]
semver: patch
spec_prompt: "Op per triage 033 for #203: align mission-shell's svelte peer pin (packages/mission-shell/package.json, 5.57.1) with the workspace pin (root devDependencies and apps/storybook, 5.60.2) and update pnpm-lock.yaml so the workspace resolves one svelte, test-first: a red test in mission-shell's Node logic project asserting the peer pin equals the root pin, then the alignment, then evidence that the browser unit project starts without the 'Missing ./internal/init-operations specifier' unhandled error; no new package version, no stand-in packages, no security-age exception entry; must land on main before mission 031's phase 1."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-30T20:36:48Z
---
# Triage 033: mission-shell's svelte pin lags the workspace, so its browser unit project cannot start

## Issues read

- **#203** "mission-shell: browser unit project can't start (svelte 5.57.1 in mission-shell vs 5.60.2 resolved by
  vite-plugin-svelte)". It is open, has no labels, comments, parent, sub-issues or linked pull requests, and was filed
  from lane 032's local probe. What it reports:
  - On main, mission-shell's browser-mode vitest `unit` project fails before any test runs, with the unhandled error
    `Missing "./internal/init-operations" specifier in "svelte" package`.
  - `packages/mission-shell/package.json` pins `svelte` at 5.57.1. The root `package.json` has
    `@sveltejs/vite-plugin-svelte` 6.2.4 and `svelte` 5.60.2. The plugin compiles against the root svelte, so the
    output imports a 5.60 internal that mission-shell's 5.57.1 runtime does not export.
  - Required change: align the svelte versions, or make the plugin resolve mission-shell's own svelte. The 14-day
    release-age rule applies.
- **Operator context** (relayed by the orchestrator for this record):
  - Mission 031's open question O-2 is decided (a): #203 must land on main **before mission 031's phase 1**. That is
    earlier than the "before phase 3" in 031's plan.
  - Unit files that still fail on stale `@spec-kitty/*` imports are out of scope, because mission 031 removes those
    imports.
  - No stand-in packages.
  - Any chosen version must satisfy the 14-day release-age policy (`pnpm-workspace.yaml` `minimumReleaseAge: 20160`,
    `.github/security-age-exceptions.json`). Agents may not add or change exception entries. The file currently has
    `"entries": []`.
- Also read: `.specify/memory/constitution.md`; `tooling/speckit/governance/classes.json`; triage records 001 to 027;
  `package.json`; `packages/mission-shell/package.json`; `apps/storybook/package.json`;
  `packages/mission-shell/vitest.config.ts`; `packages/mission-shell/test/package.test.ts`; the `pnpm-lock.yaml`
  importers and package entries for svelte; `pnpm-workspace.yaml`; `.github/dependabot.yml`; `.github/workflows/ci.yml`
  (`mission-shell` gate); commit 5855631; mission 031's `plan.md` and `research.md` (R4) on branch
  `claude/031-ocelle-base`; and the registry publish times for svelte, read with `npm view svelte time`.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| 5855631 (#100) | merged Dependabot PR | cause | The npm group bump moved `svelte` 5.57.1 to 5.60.2 in the root `devDependencies` and in `apps/storybook`, but not in mission-shell's `peerDependencies`. The lockfile now holds both `svelte@5.57.1`, linked only to `packages/mission-shell` (autoInstallPeers), and `svelte@5.60.2`, which the plugin, svelte-check, eslint-plugin-svelte and svelte-eslint-parser use. |
| `packages/mission-shell/test/package.test.ts:13` | existing test | dormant guard | It asserts that mission-shell's svelte peer equals `rootPackage.devDependencies.svelte` (CODE-BOUNDARY-004). It belongs to the browser `unit` project, which no CI job runs (the `Gate: mission-shell` job runs only svelte-check and `test:logic`, `ci.yml:136`). So the drift went unnoticed. |
| `packages/mission-shell/test/logic/` | test project | fix site for the red test | It runs in Node in the required `Gate: mission-shell` job. The same assertion placed here fails today and passes after the fix, and it keeps a later drift from merging. |
| #165 | open Dependabot PR | sequencing risk | It bumps root `svelte` from 5.60.2 to 5.61.0, and `svelte-check` too. Dependabot left the peer behind in #100 and is likely to do so again. Once the logic-project guard is on main, #165 goes red until someone moves mission-shell's peer with it. Not folded: it is a routine update. |
| #69 | open issue | out of scope | Turning on mission-shell's browser `unit` project in the story suites. This op only makes the project able to start. |
| Mission 031 (`specs/031-mission-ui-on-ocelle`, branch `claude/031-ocelle-base`) | mission in progress | dependent | Its plan names #203 as a separate dependency that 031 does not fix (§ Phases step 0, phase 3; O-2). With O-2 = (a) as relayed, #203 lands before 031's phase 1. Not folded: 031 is a mission-ui change, and the operator wants this on main first. |
| Lane 032 (`specs/032-mission-ui-story-suite`, branch `claude/032-mission-ui-story-suite`) | mission in progress | reporter | Found the error in a probe and classed it as exit 2. A package change is outside its scope. |
| `.github/security-age-exceptions.json` | policy file | constraint | Empty. The fix must not need an entry. |

## Decision and class

**Decision: `op`, class `bug-fix`, areas `[svelte, security]`, semver `patch`.**

- **The defect is clear, and so is the expected behaviour.** Since #100, two svelte copies live in one workspace.
  The compiler (through vite-plugin-svelte) comes from 5.60.2, but mission-shell's runtime imports resolve to 5.57.1.
  Expected: the workspace has one svelte pin, and the `unit` project starts. An existing guard already states this
  rule (`package.test.ts:13`), but it is dormant. Copying that assertion into the Node `logic` project gives a red test
  that can fail, and the required CI gate runs it. That fits `bug-fix` (a red test before the fix).
- **No open design question.** The issue gives two routes. Aligning the pins is the one that keeps the existing
  CODE-BOUNDARY-004 rule. Making the plugin resolve a second svelte keeps two runtimes in one workspace and goes
  against that rule. The spec prompt names the alignment.
- **Version: 5.60.2.** It was published on 2026-12-04, 26 days before this triage, so it satisfies the 14-day rule.
  It is already in the lockfile and already passed pnpm's `minimumReleaseAge`, and the root and storybook already use
  it. Aligning on it adds no new package version and drops `svelte@5.57.1` from the lockfile. A newer target (5.61.0
  from 2026-12-13, or 5.61.1 from 2026-12-15, both older than 14 days) would bring in a new version and widen the
  change to root, storybook and the svelte tooling, which is #165's job. Versions from 5.62.0 on are younger than 14
  days and not allowed.
- **Why not `governance-security`:** the change applies the supply-chain policy as written and does not change it.
  It touches no `.github/`, CI, hygiene rule, `pnpm-workspace.yaml` or exception file. The only files are
  `packages/mission-shell/package.json`, `pnpm-lock.yaml` and one mission-shell logic test. The `security` area is
  included anyway, because the review must check the pin and lockfile change (exact pin, no new registry version, no
  `minimumReleaseAgeExclude`, no exception entry, no stand-in package).
- **Architectural impact (FR-018): none.** No responsibility moves across the screen, shell, host or core boundary.
  mission-shell's dependency on svelte already exists and only its version changes. No dependency direction between
  units changes, and no `contracts/` file is touched.
- **Heavier alternative for the operator:** if the operator wants a repo-wide rule that every svelte pin agrees (a
  hygiene rule or a supply-chain check across all `package.json` files, or a Dependabot setting for peer
  dependencies), that is a `governance-security` mission, not this op.

Routing (`review-plan.mjs plan bug-fix --areas svelte,security`): op setup (planner-pim), operator gate,
implementer-ivan, `tdd-check.sh` (TDD required), phase review by reviewer-renata with the `svelte` and `security`
lenses, operator gate. At least 4 agent calls.

## Scope

In scope (#203):

- **Red:** a test in `packages/mission-shell/test/logic/` that asserts mission-shell's `peerDependencies.svelte`
  equals the root `devDependencies.svelte` and is an exact `x.y.z`. It fails on main (5.57.1 vs 5.60.2). It could also
  check `apps/storybook`'s `svelte` if the op setup sees fit. The dormant `package.test.ts` case may stay, or be
  removed as a duplicate, as the op setup decides.
- **Green:** `packages/mission-shell/package.json` `peerDependencies.svelte` becomes `5.60.2`. `pnpm-lock.yaml` is
  regenerated with the pinned pnpm and a normal install, so `packages/mission-shell` resolves `svelte@5.60.2` and the
  `svelte@5.57.1` entries are gone. `pnpm install --frozen-lockfile` must pass with the age gate on.
- **Evidence:** svelte-check (`--fail-on-warnings`) and `test:logic` stay green. The `unit` project starts with no
  `Missing "./internal/init-operations"` unhandled error. Files that do not reach `@moes-media/mission-ui` run.
  Record the per-file result, with files that fail only on stale `@spec-kitty/*` imports listed as such. Starting
  the browser locally may need the per-run `PLAYWRIGHT_BROWSERS_PATH` workaround from 031's research R4 (#69). That
  is local evidence only, not a CI or config change.
- Order: on main before mission 031's phase 1 (operator decision O-2 = a).

Out of scope:

- Unit files that fail on stale `@spec-kitty/*` imports (mission 031 removes them).
- Turning on the browser `unit` project in CI or the story suites (#69).
- Bumping svelte, svelte-check or the plugin past 5.60.2 (#165).
- Any change to `.github/security-age-exceptions.json`, `minimumReleaseAgeExclude` or `pnpm-workspace.yaml`.
- Stand-in or shim packages.
- Vite or plugin resolution tricks (`resolve.dedupe`, aliases) in place of the alignment.

## Risks and open questions

- **#165 order.** If #165 merges first, the root moves to 5.61.0 and the op must follow. 5.61.0 is older than 14 days
  by then, but that brings in a new version and the review must check it. If this op merges first, #165 goes red on
  the new logic guard until mission-shell's peer is bumped on its branch. Dependabot will not do that, so a maintainer
  has to. This should be written down for the operator, who merges both.
- **Svelte 5.57 to 5.60 behaviour.** svelte-check runs with `--fail-on-warnings`, and mission-shell's components and
  tests have so far compiled and checked against 5.60.2 tooling but run on 5.57.1. New warnings or runtime
  differences may show up. If they need more than the pin change, the op stops and comes back to triage.
- **Root cause not proven.** The resolution path (plugin from the root, runtime from mission-shell) comes from the
  issue and lane 032's probe, and this triage did not run it again. The evidence step must show that the error is
  gone after the alignment. If another cause remains, the op reports it and does not widen its scope.
- **Browser start in the sandbox.** The Chromium build mismatch (#69) can block local evidence that has nothing to do
  with this defect. A browser that fails to start is exit 2 with its cause, and is never counted as red or as this
  defect.
- **Not verified:** mission 031's `approvals.md` entry for O-2 = (a). The decision is as relayed by the orchestrator.
