---
phase: 2
round: 1
reviewer: reviewer-renata
verdict: approved
base: 04386526b1c7c3807fd00135a46abf982c047238
head: 522bdf45b468a44668cdd203166f1d504bdc2292
tdd_check: pass
lenses: [security, contract, ci-perf, docs-hygiene]
---

# Phase 2 review, round 1

Change class `governance-security`; lenses from `node tooling/speckit/bin/review-plan.mjs phase 2` (exit 0): security,
contract, ci-perf, docs-hygiene. No stack lens applies (`stack_lenses: []`). Architect Andy does not apply
(`tooling/speckit/bin/architecture-check.sh required` prints `{"applicable":false}`). Change under review:
`git diff 0438652..522bdf4`. Commits: red 6374036, implementation 7ab83ae, evidence 024a71c, red/green record 522bdf4.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | note | test-quality | contract | scripts/contract/check.test.mjs:263 | After the red commit, the scenario-2 test title changed from "... under pin provenance ..." to "... under the provenance token ...". `git diff 6374036..HEAD -- scripts/contract/check.test.mjs` shows that only the title changed. Every assertion is the same, and the commit body of 7ab83ae gives the reason: the gate proof requires plant tokens to be absent from clean output, and node:test prints titles. No test was weakened. | None. |
| R1-02 | note | boundary-io | contract | scripts/contract/common.mjs:43-58 | The regex moved unchanged, so it still accepts leading zeros and gives the top rc a stable's key. `isReleaseTag('service-v01.002.0003')` is true and sorts with the same key as `service-v1.2.3`. `releaseOrder('service-v1.0.0-rc.9999') === releaseOrder('service-v1.0.0')` (1000000009999). C8 now accepts `service-v9999.9999.9999-rc.9999` (table row, T007). This is pre-existing behaviour, and FR-009 and `data-model.md` "Release tag" do not forbid it. The tie can only matter for `latestReleaseTag` ordering of such tags upstream. | None in this phase. A later phase could forbid leading zeros or use 10000 as the stable rc slot. |
| R1-03 | note | other | ci-perf | gates/plants/contract/plant.json:141-156 | `gate-proof.mjs` runs each plant in a separate planted run (`scripts/gate-proof/lib.mjs:285-286`), so the new plant adds one full `pnpm contract:check && pnpm test:contract` run to the contract proof leg. Measured leg: 268869 ms. Plan R3 planned this cost. Phase 3 will add a second plant. | None. |

No blocking findings.

## Contract fidelity

- **FR-009 (tag part), US4 scenarios 1 and 2:** `provenanceProblems` (`scripts/contract/check.mjs:114`) adds
  `tag <tag> is not a service-v release tag (service-v<major>.<minor>.<patch>[-rc.<n>])` under `TOKENS.pinProvenance`
  when a non-empty tag fails `isReleaseTag`. The check runs whatever `requireMain` is. It matches
  `contracts/pin-record.md` (new tag rule) and the T011 message text. The empty or non-string tag still gives the
  older "needs a non-empty tag" message (`else if`), so one problem is reported, not two. I probed the boundary
  myself:
  - rejected: trailing newline, leading or trailing space, upper case `SERVICE-v`/`-RC.`, `+build`, double rc suffix,
    `refs/tags/` prefix, non-ASCII digits, embedded NUL;
  - accepted: `-rc.0` and leading zeros;
  - for a non-string tag (number, array, object with `toString`) `filled` already reports "needs a non-empty tag";
  - a main pin carrying `tag` keeps its existing message.
  All match the stated rule (R1-02 records the leading-zero case).
- **FR-010, US4 scenario 3:** `RELEASE`, `releaseOrder` and `isReleaseCandidate` now live only in
  `scripts/contract/common.mjs:38-61`, and `isReleaseTag` is new there. `remote.mjs:7,23-24` imports `releaseOrder`
  and re-exports it for `cli.test.mjs:11`. `drift.mjs:14` imports `isReleaseCandidate` from common. No other code in
  the repository imported `isReleaseCandidate` from `remote.mjs` (grep across the repository). The regex text did
  not change from base (`\d{1,4}` bound, as `data-model.md` requires). common.mjs gains no imports. check.mjs's new
  import is `isReleaseTag` from `./common.mjs`.
- **FR-011 (tag plant), US4 scenario 4:** the plant has the same `gate` and `ciCommand` as its neighbours. Its anchor
  `"tag": "service-v` occurs exactly once in `contracts/spec-kitty/PIN.json` (counted). The gate proof caught it
  (Checks run).
- **FR-013 (part):** the README pin paragraph (`README.md:595-597`) describes the offline tag-name rule, the pattern,
  the 1 to 4 digit bound and the `pin provenance` token. The description matches the code.
- **Tasks:** T006 to T014 are ticked and their work is present. The only files changed outside code are this
  phase's review records and `tasks.md`. The routing record (`route.json`, profile implementer-ivan) and `base.sha`
  are present.
- **Constitution and lenses:**
  - security: the gate is tightened, not loosened. No network code enters C8 (the import-graph test passes, and a
    mutation of mine shows it can fail). No workflow, permission or secret changed.
  - contract: the gate and its plant agree, and the producer and consumers of the release pattern share one
    definition.
  - docs-hygiene: the README prose is plain and accurate, with no private references or paths. Hygiene gate green.
  - ci-perf: see R1-03.

## Test quality

- Red commit 6374036 changes only `scripts/contract/check.test.mjs`. `red-phase.log` shows check.test.mjs running,
  with two assertion failures caused by missing behaviour:
  - the invalid-tag table, at its first row `v1.0`: `[]` vs `['pin provenance']`, `ERR_ASSERTION`;
  - the common.mjs export test: `isReleaseTag` is `undefined`, not `function`.
  The valid-tag table and the import-graph guard pass at red, as T009 plans.
- `tdd-check.json` (re-run by me at HEAD 522bdf4): `status: pass`. The final tests fail on base (exit 1) and pass at
  HEAD (exit 0), with no problems.
- The tests assert observable behaviour (token lists, message text with the tag and pattern, function results) with
  messages per row. They have no conditional assertions, skip/only or mocks. Each row runs with and without
  `--require-main`. The table covers every row T007 requires, including the 4-digit boundary on both sides.
- Mutation checks in a disposable worktree (removed afterwards, nothing committed):
  - adding `import { releaseTags } from './remote.mjs'` to check.mjs makes the import-graph test fail;
  - replacing `isReleaseTag(pin.tag)` with `pin.tag.startsWith('service-v')` makes the scenario-2 table fail.
- The only test change after red is the title rename in R1-01.

## Checks run

All on candidate 522bdf45b468a44668cdd203166f1d504bdc2292. The code is the same as at 024a71c; 522bdf4 adds only
red/green logs.

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 2` | pass (`head` 522bdf4, red exit 1, final tests on base exit 1, head exit 0, no problems) |
| `pnpm contract:check` | exit 0, `contract gate: ok (...)` |
| `pnpm test:contract` | exit 0, tests 267, pass 267, fail 0, skipped 0 |
| `node scripts/gate-proof.mjs leg --gate contract --out <temporary directory outside the repository>` | exit 0, `contract proven (clean 0, planted 1, 268868 ms)`, `patternMatched true` (every plant), `tokenAbsentFromCleanOutput true` |
| `npm run hygiene` (sync-check and `check-hygiene.mjs`) | exit 0, in sync, 0 findings |
| `npx eslint --max-warnings 0 scripts/contract/` | exit 0 (covers every changed JavaScript file) |
| full-repository `pnpm lint` | not run by me. The phase changes JavaScript only under `scripts/contract/`, and the scoped eslint run above covers it. The implementer's evidence records `pnpm lint` exit 0 at 7ab83ae. |

No Rust, Lit or Svelte code changed, so no cargo or frontend checks apply.

## Earlier findings

None: this is round 1.
