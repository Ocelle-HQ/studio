---
scope: landing
round: 1
reviewer: reviewer-renata
verdict: approved
base: 58a9e14c19c05cb4ef31e5e2ced6999dc6f5c537
head: c5190e3dbbc39a1c99128292088fd4366ae57b20
tdd_check: pass
lenses: [frontend, a11y, ci-perf, docs-hygiene, svelte]
---

# Landing review, round 1

## Scope

This round reviews the integrated diff `origin/main...HEAD`. `origin/main` is at dffa390 (#155). The merge base is
58a9e14, so the candidate does not yet contain main's last three commits, which touch only two files under
`specs/001-stack-specialist-implementers/` (L1-03).

**Candidate.** HEAD is c5190e3. It is fc7b832, the head named in the brief, plus one operator row in `approvals.md`
(`tdd-gap-landing-window accept`), pushed while this review was running. I fast-forwarded the local branch to it, so
this review commit does not diverge from the remote, and I re-ran every local check on c5190e3.

**Class and lenses.** The class is `feature`, with areas frontend, a11y, ci-perf and docs-hygiene
(`review-plan.mjs current`, which prints `landing_review: false`). `review-plan.mjs phase N` adds the `svelte` stack
lens to every phase. Architect Andy does not apply (`architecture-check.sh required` → `{"applicable":false}`).

**What changes.** Outside `specs/` and `triage/`, 23 files change. The substance:

- `ShellOptions` is declared explicitly, and `MountedShell` is exported (FR-001, FR-002).
- The intent commands take the screens' exported detail types. `field` and `text` accept only keys shared by every
  member of the detail type, and `member` narrows a union detail (FR-003, FR-004).
- The degraded chrome rule moves from `MissionShell.svelte` into `chromeOf` (FR-005).
- A per-episode latch fixes the degraded banner body (FR-006).
- `routeChanged(route, { replace })` gets a `replace` value at every call site (FR-009).
- The self-checking control is removed (FR-010).
- A second stylelint plant entry is added (FR-011).
- The `openExternalLink` residual risks are documented (FR-012).
- Tests are added for the `via` hop, partial data and the epoch guards (FR-007, FR-008).

**Verdict.** No blocking findings. Every check I ran passed. `tdd_check` is `pass`: phases 1 to 3 pass and phase 4
has a justified `no-behaviour` exemption (see Test quality).

**CI is not green on the candidate (L1-01).** `Gate: proof (hygiene)` hit its 10-minute job timeout. On main the same
leg timed out on dffa390 and also on this branch's merge base 58a9e14. This PR changes none of that leg's inputs. The
merge still waits for a green `Gate: all`, as the operator's feature approval row requires.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| L1-01 | note | other | ci-perf | `.github/workflows/ci.yml:265-268` (proof-leg `timeout-minutes`); run 52365474581, job 161968149473 | **CI is red on c5190e3.** `Gate: proof (hygiene)` ran 19:10:03-19:20:18, about 10 min 15 s, and its log ends in `##[error]The operation was canceled.` during `gate-proof.mjs leg --gate hygiene`. `Gate: all` failed as a result, and every other job succeeded. The cause is on main: the same leg was cancelled the same way on main dffa390 (17:23:16-17:33:31) and on the merge base 58a9e14 (16:32:58-16:43:09), while earlier main heads passed in 3.5-6.5 min. On this branch the leg passed in 7 min 03 s at 1409ead and 8 min 01 s at 63f6c49; the code there equals c5190e3's (only review and approvals files differ). The fc7b832 run was cancelled when c5190e3 was pushed. My local run of the leg on c5190e3 passed (`hygiene ok (planted exit 1, 623523 ms)`), but took 624 s, which is over the 600 s budget. The detectors work; the leg no longer fits its time budget. | Nothing for this PR. Orchestrator, per `ocelle-land` §2 step 3: classify the job as **pre-existing on main** (or a runner limit), then re-run once with the operator's yes and record both runs, or offer an op to raise or split the hygiene proof leg's budget. Merge only on a green `Gate: all`. |
| L1-02 | note | scope | ci-perf | `.specify/feature.json` (local, gitignored) | The brief says `.specify/feature.json` points at this feature. In the main checkout it points at `specs/001-stack-specialist-implementers`, so `review-plan.mjs current` there reports class `governance-security` with lenses security and docs-hygiene, which is the wrong plan. I did not edit it. Every feature-scoped tool (`review-plan.mjs`, `units.sh`, `verdict.sh`, `tdd-check.sh`, `architecture-check.sh`) ran in a disposable worktree whose `feature.json` names `specs/009-mission-shell-follow-ups`. | Orchestrator: point the checkout's `feature.json` at this feature before running `verdict.sh`, `units.sh` or `landing-record.mjs` here. |
| L1-03 | note | scope | ci-perf | `origin/main` dffa390 | The candidate does not include `origin/main`. `HEAD..origin/main` has three commits (#155, the squash record of 001), which change `specs/001-stack-specialist-implementers/approvals.md` and `.../reviews/landing.json` only. `git merge-tree --write-tree origin/main HEAD` merges cleanly. On a mission PR this follows `ocelle-land` §2 step 2: merge after the fold, or after the operator's choice to skip it. | After the merge of main, check that CI is green on the merged head (see L1-01). |
| L1-04 | note | red-first | ci-perf | `.specify/extensions/story/scripts/units.sh --require-all` (run at c5190e3) | `units.sh --require-all` prints `ok: false`: "phase 3: code changed after review round 3" and "phase 4: code changed after review round 1". The cause is the landing-window commits. 34acab7 (docs and the `normaliseRoute` JSDoc for OP-01 to OP-03) lands after phase 4's base, so phase 3's approved head 63f6c49 is not phase 3's end, and phase 4's approved head f15e097 is not HEAD. I checked the content. `git diff --name-only f15e097 c5190e3`, outside review files and `approvals.md`, shows `data-model.md`, `quickstart.md`, `routes.ts` (comment only, reviewed in phase 3 round 3) and the run summary. The operator accepted this gap in `approvals.md` (row 2026-12-28T19:09:20Z, `tdd-gap-landing-window accept`). That row is not an `operator-accepted.md`, so `units.sh` still fails. | Orchestrator: `ocelle-land` §1 requires `units.sh --require-all` to succeed. Settle how the accepted gate row satisfies it (the 001 precedent) before `landing-record.mjs write`. |
| L1-05 | note | docs-hygiene | docs-hygiene | `knowledge/speckit-flows/runs/009-mission-shell-follow-ups.md:11,19` | The run summary is stale. It was generated at 17:51:08Z, before the landing operator round. It shows 5 review rounds and 1 blocking finding in total, and phase 3 with 1 round. Phase 3 now has 3 rounds, and round 2 (the operator round) has 3 blocking findings, OP-01 to OP-03. The prose is accurate for its timestamp but is not the final record. | Regenerate the summary (`summary.sh`) at landing, after the last review commit. |
| L1-06 | note | test-quality | svelte | `packages/mission-shell/src/controller/shell-controller.ts:352`, `:463` | Two of my mutations survived, and both are equivalent mutants, not gaps. I removed `trackBannerEpisode()` from `attach`, then from `onState`, then from both; all 421 logic tests still passed. In `onState` the presenter's `onChange` already runs `trackBannerEpisode`, because `presenter.setState` calls it on every change of `condition()`. In `attach`, a client that is already degraded has a closed gate, so no data can arrive before its first `onChange`, and the live `dataLoaded` fallback gives the same body. The other five mutations failed: no reset in `detach`, a reset on a switch between the degraded conditions, `navigate` always pushing, `setRoute` pushing, and the degraded chrome keeping its error text. | None required. Optionally remove the two redundant calls, or say in a comment that they are defensive. |
| L1-07 | note | test-quality | svelte | `packages/mission-shell/test/shell/helpers.ts:129-131` | The browser-test host records only `routeChanged(route)` and drops `change`. `intents.test.ts`, `mount.test.ts`, `props.test.ts`, `refresh.test.ts` and `routing.test.ts` read `args[0]`, so they stay compatible with the two-argument call. They will not observe `replace` once the browser project runs again (#9 to #14). `test/logic/route-changed.test.ts` covers every call site today. | Follow-up when the browser project is revived: record `change` in the helper. |

## Contract fidelity

- **ShellOptions and MountedShell (FR-001, FR-002).**
  - `src/ui/options.ts` declares the seven keys.
  - `test/shell/entry.test.ts` pins the exact key set and type equality with `Omit<ShellControllerOptions,
    'afterRender'>` in both directions, so drift on either side fails `svelte-check`.
  - `MountedShell` is exported from `src/shell.ts:7`. `mount.ts` now derives `ShellExports` from it.
  - The README surface table lists it.
- **Typed intents (FR-003, FR-004).**
  - `DetailKey<D> = keyof D & string` is not distributive, so a key that only some union members have is rejected.
  - `member` narrows on `target` before a member's own field is read: `retryWorkPackage`, and `retryArtifact`'s
    `path`.
  - Run-time reads stay tolerant, because `intent()` still receives an untrusted detail.
  - `INTENT_TABLE` is typed by `MissionUiIntents`, so a table entry that hands the wrong detail to a command fails
    type-checking.
  - One small run-time change: a `listing` retry no longer reads a stray `path` field into its validity check. That is
    more permissive only for a field the listing detail does not have, and it is safe.
  - The binding samples use `satisfies` with the exported detail types.
- **Chrome rule (FR-005, CP-1 A1).**
  - `chromeState` in `snapshot.ts` reproduces the removed view rule exactly: under a degraded condition, `error`
    becomes `ready` and the error text is cleared, while `loading` and `ready` pass through. It applies in both
    `chromeOf` cases.
  - The dashboard no-project error returns before the rule, as before. Its condition is null in any case.
  - Only `MissionShell.svelte` reads `chrome.status` and `chrome.errorMessage`, and it now passes them through.
- **Banner latch (FR-006, research R5).**
  - The episode opens when the condition enters {service-missing, contract-mismatch}. It survives navigation and a
    switch between the two, and it ends on leaving the set or in `detach`, which `setClient` and `destroy` call.
  - `build()` stays free of state changes. When no episode is open it falls back to the live `dataLoaded`.
  - Host overrides are shown as given.
  - This matches `contracts/connection-presentation.md` and the README.
  - a11y: the banner keeps its text through the episode, so there is no re-announcement on navigation.
- **routeChanged replace (FR-009).**
  - `safeRouteChanged` now requires `replace`, so no call site can omit it.
  - The values per call site in `shell-controller.ts` match the table in `host.ts` JSDoc, `shell-api.md`,
    `data-model.md`, the README and the quickstart:
    - `navigate` → `same`;
    - host-set normalisation or coercion → `true`;
    - `setClient` → `true`;
    - Refresh on artifacts or ops → `true`;
    - mount → `true`.
  - Under the null-client coercion, a navigation that lands on the shown `/projects` is now a replace, not a duplicate
    push, which is correct.
  - The second parameter is optional, so existing one-parameter hosts still type-check
    (`route-changed.test.ts` type test). Nothing outside `packages/mission-shell` implements `ShellHost` (searched
    `apps/`, `packages/`, `crates/`).
- **Plant (FR-011).**
  - The second entry has the same overlay and `expectFailPattern: "#ff0000 is a literal"`, a payload-specific
    message of `scale-unlimited/declaration-strict-value`.
  - My `gate-proof.mjs local --only stylelint` run passed, which requires every token to match and to be absent from
    the clean output.
  - The leg added about 4 s on CI (main 103 s, branch 107 s), which is negligible.
- **Docs (FR-012).** The residual-risk text is identical in `host.ts` and `shell-api.md`, and the MUST and SHOULD
  obligations are unchanged.
- **Out of scope as recorded.** The picker clock (#17), the `--ocelle-*` plant context (#9), the fixture alignment and
  the navigation model are untouched.
- **frontend and svelte lenses.** No I/O was added to the shell. The view now derives nothing (three `$derived` lines
  removed), Svelte 5 runes are unchanged, and `svelte-check --fail-on-warnings` is clean.
- **docs-hygiene.** `npm run hygiene` reports 0 findings. I found no private references or sandbox paths in the
  changed prose.

## Test quality

**Phase records.** Every phase's TDD record is consistent with the candidate:

- Phases 1 to 3: `tdd-check.json` `pass`, with red commits 66eb602 (and fix-1 64c87df), 48a5d7e and d8f6809.
- Phase 3: its committed record ran at 63f6c49. `git diff --name-only 63f6c49 c5190e3` lists only review files and
  `approvals.md`, so it covers the candidate's code.
- Phase 4: I re-ran `tdd-check.sh 4` at c5190e3 in a disposable worktree; it returned `exempt` (`no-behaviour`) with no
  problems. The exemption is justified. Phase 4 adds tests for behaviour that already existed (the `via` hop, partial
  data, the epoch guards), with four recorded mutation runs that each fail the matching test. It also adds a plant
  entry and docs. The only code-path change in its window is the comment-only 34acab7.

**The tests.**

- `banner-latch.test.ts` runs every case with and without a subscriber, so a latch that changed state inside `build`
  would fail it.
- `chrome.test.ts` crosses every condition with both data states on both layouts.
- `route-changed.test.ts` has one row per call site.
- `intent-types.test.ts` pairs every `@ts-expect-error` with a positive call.
- No `skip` or `only`, no conditional assertions, and no snapshot-only assertions. I found no test weakened after its
  red commit.

My own mutations (L1-06) confirm that the latch, chrome and replace tests can fail.

## Checks run

| Command | Candidate | Result |
|---|---|---|
| `pnpm --filter @moes-media/mission-shell typecheck` (svelte-check, `--fail-on-warnings`) | c5190e3 | pass: 0 errors, 0 warnings |
| `pnpm --filter @moes-media/mission-shell test:logic` | c5190e3 | pass: 18 files, 421 tests |
| `pnpm lint` | c5190e3 | pass |
| `pnpm lint:styles` | c5190e3 | pass |
| `pnpm lint:no-io` | c5190e3 | pass |
| `pnpm lint:data-driven` | c5190e3 | pass |
| `npm run hygiene` | c5190e3 | pass: 0 findings |
| `node scripts/gate-proof.mjs local --only stylelint` | fc7b832 (code identical to c5190e3; only `approvals.md` differs) | pass: `stylelint ok (planted exit 2, 82445 ms)` |
| `node scripts/gate-proof.mjs local --only hygiene` | c5190e3 | pass: `hygiene ok (planted exit 1, 623523 ms)`; over CI's 600 s budget (L1-01) |
| `git merge-tree --write-tree origin/main HEAD` | c5190e3 + dffa390 | clean |
| `.specify/extensions/story/scripts/tdd-check.sh 4` (disposable worktree) | c5190e3 | `exempt`, no problems |
| `.specify/extensions/story/scripts/tdd-check.sh 3` (disposable worktree) | c5190e3 | **not run**: two attempts stopped at my time limits (280 s, then 1500 s) inside the speckit fixture suites before a result. The committed record (pass at 63f6c49, same code) stands. |
| `.specify/extensions/story/scripts/units.sh --require-all` | c5190e3 | `ok: false`, freshness of phases 3 and 4 (L1-04) |
| `verdict.sh 3`, `verdict.sh 4` | c5190e3 | `ok: true`, `approved`, `fresh: false` (L1-04) |
| Mutation runs (7) on the logic tests, disposable worktree | c5190e3 | 5 killed, 2 equivalent (L1-06) |
| CI run 52365474581 (read through `gh api`) | c5190e3 | 25 jobs succeeded; `Gate: proof (hygiene)` cancelled at the timeout; `Gate: all` failure (L1-01) |
| `cargo fmt`, `clippy`, `cargo test` | n/a | not run: no Rust changed (CI `Gate: rust` and `Gate: proof (rust)` succeeded on c5190e3) |

## Earlier findings

This is the first landing round. Every phase's latest round is approved: phase 1 round 2, phase 2 round 1, phase 3
round 3 and phase 4 round 1. Phase 3 round 3 verified the operator round's OP-01 to OP-03 (fix 34acab7, docs and
comment only), and I confirmed those three passages in the diff above.
