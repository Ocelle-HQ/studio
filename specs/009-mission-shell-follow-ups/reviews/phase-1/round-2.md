---
phase: 1
round: 2
reviewer: reviewer-renata
verdict: approved
base: 36d1f6e488cc9c6972f0bf6623385892fee55690
head: 1050f694b8a20c8b1c9a00a73a1f743e45fe8a1c
tdd_check: pass
lenses: [a11y, docs-hygiene, svelte]
---

# Phase 1 review, round 2

Lenses come from `node tooling/speckit/bin/review-plan.mjs phase 1`: class `feature`; the approved areas `frontend` and
`ci-perf` are dropped because none of their paths match; the stack lens is `svelte`. Architect Andy does not apply
(`architecture-check.sh required` prints `{"applicable":false}`). The change since round 1 is `64c87df` (red),
`931d903` (fix), `c133a4b` (fix note and red evidence) and `1050f69` (red/green check).

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R2-01 | note | docs-hygiene | docs-hygiene | specs/009-mission-shell-follow-ups/reviews/phase-1/round-1-fixes.md:9-10 | Two claims in the fix note do not match what I reproduced. (1) It says every `@ts-expect-error` of the fix red commit was red "because the old accessor accepted the reads". The two `cursr` cases (`intent-types.test.ts:332`, `:334`) were red only because `text` and `field` were not exported yet; the old accessor already rejected `cursr`. They are regression guards for R1-02, which is fine, but the note over-states them. The five union-read cases (`:342`, `:344`, `:352`, `:365`, `:367`) are red for the missing behaviour: I checked this against the old accessor with only `export` added (Checks run). (2) The mutation counts are 6 (distributive `DetailKey`) and 7 (name parameter `string`) on HEAD, not 7 and 8. Both mutations are still caught, so the conclusion stands. | None required. |

## Contract fidelity

- R1-01 / FR-003 read sites, research R1: `DetailKey<D>` is now `keyof D & string` (`packages/mission-shell/src/controller/shell-controller.ts:174`).
  It is not distributive, so `field` and `text` (`:182`, `:187`) accept only a name that every member of the detail
  union has. `member` (`:196-198`) narrows on `target` before a member's own field is read. `retryWorkPackage`
  (`:642-651`) narrows to the two Work Package members, and `retryArtifact` (`:652-661`) reads `path` only from the
  `content` member. Every other read site (`:617-698`) goes through `field` or `text` on the declared detail type, and
  no property access or cast bypasses them. The doc comments at `:86-93` and `:170-180` now describe the guarantee that
  the probes below confirm.
- Behaviour is preserved for every valid detail: `retryWorkPackage` still retries `wp` for `work-package`, retries
  `wp-detail` for `detail` and ignores every other target. `retryArtifact` still retries `artifact` only for `content`
  with a valid path, and `artifacts` for `listing`. One malformed case changed: a `listing` detail carrying an invalid
  extra `path` now retries the listing; before, it was dropped. The fix note records this change. The detail is still
  read tolerantly, as IC-05 and FR-003 require ("a malformed detail does nothing rather than throw"), and nothing
  throws. No requirement covers that malformed shape, so this is not a finding.
- Surface: `field`, `text` and `member` are now exported from `src/controller/shell-controller.ts`. They are not
  reachable through the package: `package.json` `exports` lists only `.`, `./testing` and `./shell`, and neither
  `src/index.ts` nor `src/shell.ts` re-exports the controller module. The README surface table rightly does not list
  them.
- FR-001, FR-002, FR-004, FR-010 and SC-001: unchanged since round 1 and judged met there. The new probes below extend
  SC-001 to the union details.
- Tasks: T000 to T010 are ticked. The fix touched only `shell-controller.ts` and `test/logic/intent-types.test.ts`
  (both in the phase's Touches list) and review evidence under `reviews/phase-1/`.
- Constitution: I (no I/O added), VII (hygiene 0 findings; no home, temporary or user paths in `reviews/phase-1/`),
  VIII (red commit `64c87df` contains the test only and is recorded as `fix-1` in `red-commits`), X (all four new
  commits signed off, conventional subjects). II to VI do not apply to a types-only change.
- Lenses: `a11y`: no markup, focus, keyboard or style change; nothing to judge. `docs-hygiene`: the code comments are
  now accurate; R2-01 concerns the fix note only. `svelte`: svelte-check is clean, the intent table is unchanged, and
  the shell does no I/O.

## Test quality

- The fix red commit `64c87df` adds one describe block, "detail field reads (the read sites of FR-003)"
  (`test/logic/intent-types.test.ts:328-384`). `red-fix-1.log` fails with TS2459/TS2305 (accessors not exported) and
  TS2578. To make sure the TS2578s are not only a side effect of the failed import, I exported the old accessors at
  `64c87df` (distributive `DetailKey` kept, `member` added) in a disposable worktree. svelte-check then still reports
  unused `@ts-expect-error` at `:342`, `:344`, `:352`, `:365` and `:367`, so these tests fail for the missing
  behaviour (see also R2-01).
- `git diff 64c87df..HEAD -- packages/mission-shell/test` is empty: no test changed after the fix red commit. The phase
  red commit's tests are unchanged apart from this addition (`git diff 66eb602..64c87df` adds 63 lines and changes
  only the import line).
- Every `@ts-expect-error` has a positive twin: the same read through `member`, or a shared field. The `member`
  results are pinned with `expectTypeOf(...).toEqualTypeOf<Extract<...> | undefined>()`. Run-time assertions cover the
  tolerant reads (null, a non-string value, a non-object, an undefined detail). There is no `skip`, `only`,
  conditional assertion or swallowed error.
- Mutations on HEAD (disposable worktree, never committed): a distributive `DetailKey` gives 6 errors, and a `string`
  name parameter gives 7. The read sites are now pinned by tests, which settles the round 1 note R1-02.
- No `scaffold.sha` for this phase.

## Checks run

All on candidate `1050f694b8a20c8b1c9a00a73a1f743e45fe8a1c`. The tree was clean apart from the files that the
`tdd-check.sh` re-run rewrote.

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` (re-run: the recorded `tdd-check.json` named `c133a4b`, not HEAD) | pass; red `66eb602` exit 1, red `64c87df` exit 1, final tests on base exit 1, head exit 0, no problems |
| `pnpm --filter @moes-media/mission-shell typecheck` | pass, svelte-check 0 errors, 0 warnings |
| `pnpm --filter @moes-media/mission-shell test:logic` | pass, 15 files, 368 tests |
| `pnpm lint` | pass, exit 0 |
| `pnpm lint:styles` | pass, exit 0 |
| `npm run hygiene` | pass, sync-check in sync, 0 findings |
| Rename probes on HEAD in a disposable worktree, never committed: `path` in `SkOpenArtifactDetail`; `wpId` in `DetailRetryDetail` only; `missionId` in `WorkPackageRetryDetail` only; `path` in the `content` member of `SkArtifactRetryDetail`; `missionId` in its `listing` member only | each fails svelte-check in `src/controller/shell-controller.ts` at the read site (`:629`, `:647`, `:646`, `:657`, `:653`), as well as at the producer and in the tests |
| Old accessor exported at `64c87df` (disposable worktree) | 5 unused `@ts-expect-error` on the union reads: the red is for the missing behaviour |
| Browser `unit` project, `visual`, `storybook-build` | not run: dormant gates; the spec requires none of them for this phase |

## Earlier findings

- R1-01 (blocking): resolved. `DetailKey` is not distributive, `member` narrows union details before member-specific
  reads, and the comments are corrected (`shell-controller.ts:86-93`, `:170-198`, `:642-661`). The round 1
  reproduction (`path` renamed in `SkOpenArtifactDetail`) now fails at `shell-controller.ts:629`, and so does every
  other one-member rename I tried. The behavioural fix came with a red test: `red-commits` line `fix-1` `64c87df`,
  `red-fix-1.log`, and the red reason was checked as described above.
- R1-02 (note): resolved by the same tests. Both accessor mutations are now caught by `test/logic/intent-types.test.ts`.
