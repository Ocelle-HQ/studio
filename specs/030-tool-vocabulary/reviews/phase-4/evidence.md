# Phase 4 evidence: shell host surface in `mission-shell`

All paths here are relative to the repository root. Command output is quoted after `tooling/speckit/bin/redact-sandbox-paths.sh`.

- Base: `8e08cc7e` (`base.sha`).
- Scaffold: `c5c98cb6` `chore(030-tool-vocabulary): phase 4 scaffold`, recorded by `scaffold.sh 4`
  (`"tests_touched":false,"recorded":true`). It adds `src/core/late-results.ts`, `src/settings/host-settings.ts` and
  `src/client/settings-fixture.ts` with their exported signatures; every body throws or rejects with
  `not implemented`, and `settingsFixtures` is empty. Nothing is exported from `shell.ts` or `testing.ts`.
  - Deviation from the task text, stated here for review: the scaffold also holds T032, the seven optional settings
    members of `ShellHost` in `src/core/host.ts` (type declarations only, `import type` from the deep path) and the
    amended header. Without them the red tests do not type-check: a host object that has only settings members has
    no property in common with the all-optional `ShellHost`, so svelte-check reports a weak-type error (TS2559) in
    the test files, and the red run would fail for a type error instead of the missing behaviour. The members are
    signatures with no behaviour, which is what a scaffold holds. T032 is ticked in the feature commit.
- Red: `07431a31` `test(shell): red settings host surface tests`, recorded by `red.sh 4 phase` (`tests_only: true`,
  `red: true`, `exit_code: 1`; `red-phase.log`). Only the mission-shell suite ran (the phase touches only
  mission-shell and `eslint.config.mjs`). svelte-check exits 0; vitest exits 1 on the four new files only, and every
  pre-existing logic test file exits 0.
  - 141 of 156 tests fail. Each failure is `Error: not implemented (…)` from a scaffold body, or an assertion that
    the behaviour is absent: `testing.ts reaches settings-fixture.ts: expected false to be true` (positive control),
    the `src/shell.ts` name list without the plan D12 names, and `settingsFixtures` empty (`desktop: expected
    undefined to deeply equal …`). None fails on syntax, an import or setup.
  - 15 tests pass against the scaffold. They are the guards the plan names, plus two of mine:
    - `settings-boundary`: the three negative guards (mission-shell `src/index.ts`, `src/shell.ts`, mission-ui
      `src/index.ts` do not reach the settings fixtures);
    - `settings-surface`: the pre-existing `ShellHost` signatures (SC-003), no mount-path reference, the FR-009
      `hostLabel` guard;
    - `settings-surface` "each value is a function of its module": it imports each D12 value from its module, which
      the scaffold already exports; the red half of T030 is the `src/shell.ts` name pin, which fails;
    - `settings-surface` ARCH-013 block (8 tests): the vocabulary collector, the literal scanner self-test, and "spells
      no settings literal" for the six phase 4 shell sources. The scaffold has no settings literal, so these pass
      from the start; they are guards (see ARCH-013 below).
  - Issue #194: the red tests import the phase 4 modules by relative path, so on the base (before the scaffold)
    their failure is a missing relative module, not a missing workspace package. The only workspace-package import
    is `@moes-media/mission-ui/src/contract/settings/index`, which exists at the base (phase 3).
- Tested candidate: `eeb283a6` `feat(030-tool-vocabulary): phase 4 — shell host surface in mission-shell`. The checks
  below ran on it with a clean working tree.

## Operator decisions and notes applied

- **ARCH-009.** `contracts/studio/settings/README.md` is the authority. The entry points follow its § Entry points and
  failures (steps 1 to 7) and the fixture host its § Host enforcement.
- **ARCH-013.** `pnpm lint:data-driven` does not gate the settings vocabulary, so the rule "settings literals are
  spelled only in `packages/mission-ui/src/contract/settings/`" is proved two ways:
  - a committed test, `settings-surface.test.ts` › "no phase 4 shell source spells a settings literal (ARCH-013)". It
    collects every string (values and object keys) held by the non-function exports of the settings deep path, scans
    the string literals of `src/core/host.ts`, `src/core/late-results.ts`, `src/settings/host-settings.ts`,
    `src/client/settings-fixture.ts`, `src/shell.ts` and `src/testing.ts` with comments excluded, and expects no
    match. A scanner self-test and a collector check (it must hold `settings.read`, `capability-missing`,
    `readPreferences`, `project`, `git`, …) keep it from passing vacuously;
  - the grep below, on the tested candidate. Every match of the pattern is in a comment; none is in code.
  The shell sources take the literals by destructuring the table-ordered tuples of `constants.ts` (`CAPABILITIES`,
  `FAILURE_CODES`, `ENTRY_POINTS`, `SCOPES`), so each name carries the literal type of `constants.ts`, and the
  host-settings tests pin every capability/entry-point pairing and every code.
- **Phase 3 R1-02.** `reviews/phase-3/evidence.md` line 5 now names the base `670fa481`, as `base.sha` records
  (commit `07725683`).

```text
$ grep -nE "['\"\`](settings\.|tools\.|diagnostics\.|capability-missing|not-available|host-failed|malformed-answer|cancelled|stale|not-permitted|malformed-patch|invalid-scope|unknown-tool|unknown-field|invalid-value|readPreferences|applyPreferencesPatch|readToolInventory|rescanTools|testTool|browseExecutable|studio-|application['\"]|device['\"]|project['\"]|git['\"]|spec-kitty['\"]|mission-status['\"]|specify['\"])" <the six phase 4 shell sources> | grep -vE '^[^:]+:[0-9]+:\s*(//|/?\*)'
exit 1 (1 = no match outside comments)
```

## Checks on `eeb283a6`

```text
$ pnpm --filter @moes-media/mission-shell exec vitest run --project logic host-settings late-results settings-boundary settings-surface
 RUN  v4.1.11 <repo>/packages/mission-shell


 Test Files  4 passed (4)
      Tests  156 passed (156)
   Start at  19:27:44
   Duration  592ms (transform 652ms, setup 66ms, import 716ms, tests 170ms, environment 0ms)

exit 0
$ pnpm --filter @moes-media/mission-shell test:logic
 Test Files  23 passed (23)
      Tests  603 passed (603)
exit 0
$ pnpm --filter @moes-media/mission-shell typecheck
svelte-check found 0 errors and 0 warnings
exit 0
$ pnpm exec tsc (scoped, quickstart § 2)
exit 0
$ pnpm lint:no-io
$ eslint -c eslint.no-io.config.mjs packages/*/src
exit 0
$ pnpm lint:data-driven
$ eslint -c eslint.data-driven.config.mjs packages/*/src
exit 0
$ pnpm lint
$ eslint . --max-warnings 0 --concurrency=auto
exit 0
$ pnpm contract:check
$ node scripts/contract/check.mjs
contract gate: ok (204 vendored files, 5 anchor files, 157 fixtures, 2 bulk pages, 6 bulk documents, 663 records checked for coherence, 255 files in the hygiene scope, 224 files in the provisional scan, 77 JSON examples, 134 JSON fixtures, 10 routes, 1 bundled document, 5 change items)
exit 0
$ npm run hygiene
sync-check: tooling/speckit and the installed .specify/ and .claude/skills copies are in sync
hygiene: 0 finding(s)
exit 0
```

Not run: the mission-ui package-wide `typecheck` (dormant gate `typecheck`, TS2307 on `@spec-kitty/elements` at the
base, #9 to #14), the mission-shell browser `unit` project and the mission-ui vitest projects (#69). Cargo was not run:
the phase changes no Rust file.

**SC-003:** logic tests pass unchanged; browser mount tests not run (#69). All 19 pre-existing logic test files pass
(603 tests in 23 files, 156 of them new), and no pre-existing test file changed in this phase
(`git diff --stat 8e08cc7e eeb283a6 -- packages/mission-shell/test` lists only the four new files). No mount path calls
the new members: `settings-surface.test.ts` › "no Shell.svelte, src/ui/** or src/controller/** source references a
settings entry point".

## T036: the boundary lint, by a throwaway probe (not committed)

Three probe files, deleted after the run: `src/probe/probe-a.ts` imports `../client/settings-fixture`,
`src/probe/probe-b.ts` imports `contracts/studio/settings/fixtures/desktop.json`, and `src/core/probe-c.ts` imports
both (the layering block re-spreads the patterns). `npx eslint --max-warnings 0` on them:

```text

<repo>/packages/mission-shell/src/core/probe-c.ts
  1:1  error  '../../../../contracts/studio/settings/fixtures/desktop.json' import is restricted from being used by a pattern. Shell sources must not import the settings fixture JSON: only the settings fixture host reads it  no-restricted-imports
  2:1  error  '../client/settings-fixture' import is restricted from being used by a pattern. Shell sources must not import the settings fixture host: it is reached only through the ./testing entry                            no-restricted-imports

<repo>/packages/mission-shell/src/probe/probe-a.ts
  1:1  error  '../client/settings-fixture' import is restricted from being used by a pattern. Shell sources must not import the settings fixture host: it is reached only through the ./testing entry  no-restricted-imports

<repo>/packages/mission-shell/src/probe/probe-b.ts
  1:1  error  '../../../../contracts/studio/settings/fixtures/desktop.json' import is restricted from being used by a pattern. Shell sources must not import the settings fixture JSON: only the settings fixture host reads it  no-restricted-imports

✖ 4 problems (4 errors, 0 warnings)

exit 1
```

`client/settings-fixture.ts` itself imports the fixture JSON and lints clean (the boundary block's `ignores`), and so
does `testing.ts`; `pnpm lint` exits 0 above.

## SC-005 (quickstart § 5) for the four phase 4 test files

```text
$ grep -nE "child_process|node:net|node:http|node:https|node:dgram|node:os|fetch\(|WebSocket" packages/mission-shell/test/logic/{host-settings,late-results,settings-boundary,settings-surface}.test.ts
exit 1 (1 = no match)
$ grep -nE "readFileSync|readdirSync|existsSync|statSync" (read call sites)
packages/mission-shell/test/logic/host-settings.test.ts:38:  const fixture = JSON.parse(readFileSync(new URL(`${name}.json`, FIXTURES), 'utf8')) as { input: unknown };
packages/mission-shell/test/logic/settings-boundary.test.ts:17:const isFile = (url: URL): boolean => existsSync(url) && statSync(url).isFile();
packages/mission-shell/test/logic/settings-boundary.test.ts:47:    const text = readFileSync(file, 'utf8');
packages/mission-shell/test/logic/settings-surface.test.ts:24:const read = (url: URL): string => readFileSync(url, 'utf8');
packages/mission-shell/test/logic/settings-surface.test.ts:141:  return readdirSync(dir, { withFileTypes: true, recursive: true })
$ command -v git spec-kitty mission-status specify
git: present
spec-kitty: absent
mission-status: absent
specify: absent
```

The `grep` prints nothing. Every read resolves under the repository root: `host-settings.test.ts` reads
`contracts/studio/settings/fixtures/` from `import.meta.url`; `settings-boundary.test.ts` reads only files its walker
resolves from `import.meta.url` (relative specifiers and the two workspace packages mapped to their folders); and
`settings-surface.test.ts` reads under `packages/` from `import.meta.url`. No test starts a process or opens a socket,
so whether the four tools are installed cannot change a result.

## SC-006: test per row (plan § Consumer surface)

| Row | Tests | Passed in |
|---|---|---|
| Mount settings actions by host | `host-settings.test.ts` › capabilities (absent, sync throw, async rejection, non-decoding values, each fixture set, host label; console spies and the unhandled-rejection listener in `afterEach`); `settings-surface.test.ts` mount-half guard | phase 4 (above) |
| Hide controls in dashboard mode | `settings-parity` derived `offer` for `dashboard` and `dashboard-fixtures-carry-no-paths-or-mutations` (both runtimes); `result-*-without-edit-path` fixtures; `host-settings.test.ts` › US5-11 and › createSettingsFixtureHost dashboard | phase 2 (`settings_parity.rs`), phase 3 (`settings-parity.test.ts`), phase 4 |
| Rows, totals, last scan | `settings-parity` inventory fixtures and derived `totals` (both runtimes) | phases 2 and 3 |
| Empty, pending, partial, permission-denied, untested | fixtures `inventory-empty`, `inventory-running`, `inventory-partial`, `observation-permission-denied`, `observation-untested` (both runtimes) | phases 2 and 3 |
| Missing service vs incompatible CLI vs optional CLI | fixtures `degraded`, `optional-only` and derived `impact` (both runtimes); `settings_health.rs` | phases 2 and 3 |
| Automatic vs custom path, apply, reset, scope | patch fixtures (both runtimes); `host-settings.test.ts` › apply (projectId filling, `malformed-patch`, FR-024 codes, US5-8, US5-12) and › apply location capability (US5-13 set and reset, theme control, `tools.edit-path` control, step 3 before step 4) | phases 2 and 3; phase 4 |
| Test, browse, stale results | `late-results.test.ts` (US5 scenarios 1, 2, 5, 7 to 9; failure outcome settles); `result:*` fixtures (both runtimes); `host-settings.test.ts` › entry-point order (six entry points × steps 1, 2, 5, 6, 7) | phase 4; phases 2 and 3 |
| Setup guidance and Diagnostics links | intent payload fixtures for `studio-open-setup-guidance`, `studio-open-diagnostics`; derived `offer` with the empty set (both runtimes) | phases 2 and 3 |
| Fixture stories for both hosts | `host-settings.test.ts` › createSettingsFixtureHost (desktop, dashboard, no-capabilities, host label, any list, US5-10 host refusal, FR-030 location refusal, `settingsFixtures`); `settings-boundary.test.ts` (FR-007) | phase 4 |
