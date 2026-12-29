---
phase: 5
round: 1
reviewer: reviewer-renata
verdict: approved
base: 05c8f052533a719041bb6a6fcf18196c9ee1d5ee
head: 6914eb3e7ce0c91ad457ce8c0b73b75d256ee795
tdd_check: pass
lenses: [security, contract, ci-perf, docs-hygiene]
---

# Phase 5 review, round 1

Change under review: `git diff 05c8f05..6914eb3` (red b5269cd, implementation fa6e7ab, evidence 816ca2f, red/green
record 6914eb3). Lenses from `review-plan.mjs phase 5`: security, contract, ci-perf, docs-hygiene; no stack lens
applies (scripts, workflow and docs only). Architect Andy does not apply (`architecture-check.sh required` prints
`{"applicable":false}`).

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | note | contract-fidelity | contract | scripts/contract/common.mjs:56, scripts/contract/drift.mjs:76-80 | `releaseOrder` gives a stable release the rc slot 9999, so a pin `service-vX.Y.Z-rc.9999` (a valid release tag under the 1-4 digit bound C8 accepts) orders equal to `service-vX.Y.Z`, and `newerStableReleases` (strict `>`) returns `[]`: such a pin would exit 0 rather than 5 when its stable release appears. Reproduced in a scratch script: `newerStableReleases(['service-v0.1.0'], 'service-v0.1.0-rc.9999')` gives `[]`. This bug predates this phase (phase 2, 7ab83ae; analysis-report I2, LOW), and phase 5 implements T042 as written ("order above the pin, by `releaseOrder`"). Neither the data model nor the plan has resolved it, and data-model.md:28 still says "stable after its rcs". | No change in this phase. Decide it at the spec level: either accept the bound in data-model.md "Release tag", or cap release-candidate numbers at 9998 (C8 and a test row). |
| R1-02 | note | docs-hygiene | docs-hygiene | README.md:452-453 | The earlier sentence still says drift "says so when a stable (non-rc) release exists while the pin is a release candidate". It leaves out "newer than the pin", which docs/ci.md and the exit-5 item a few lines later state. An older stable release never triggers the cue. | Optional wording fix: "when a stable release newer than the release-candidate pin exists". |
| R1-03 | note | docs-hygiene | docs-hygiene | README.md:599-601 | FR-013 names "the README re-pin procedure". The re-pin sentence in "The Mission Status contract" does not mention the exit-5 cue. The cue is described in README "Upstream drift alert" (L456-458), which is the only README place T044 assigns, so I do not treat this as a gap against the approved tasks. | None required. A later docs pass may add a cross-reference. |

No blocking findings.

## Contract fidelity

- **FR-007 / US3 scenarios 1, 5, 6**. `drift()` calls `releaseTags()` once (drift.mjs:139), picks the newest tag by
  `releaseOrder`, and computes `stable` as the newest non-rc release ordered above an rc pin (drift.mjs:76-80, 140).
  An in-sync comparison with `stable` set returns 5 (drift.mjs:165). Precedence holds: exits 1 and 4 come from the
  kind map, and 2 and 3 come from the catch paths. The stable line is present on every return after the tag list:
  `summarise` (drift.mjs:97) covers 0, 1, 4 and 5, and `brief` (drift.mjs:132) covers the fetch-failure path (2 or 3)
  and the reader-failure path (3). The "no release tag" exit 3 and an `ls-remote` failure return before `release` is
  set, so they carry no line, as scenario 4 specifies. Main and branch pins never set `release`, so they never exit 5.
  Taking the newest tag from `releaseTags()` matches `latestReleaseTag` (same filter, same ordering, remote.mjs:43,
  52-55), so the tag a pin is compared with is unchanged.
- **Boundary challenge (scratch script outside the repository, nothing committed)**. A newer rc only gives `[]`. An
  older stable over a newer rc pin gives `[]`. A stable pin gives `[]`. A `main` pin name gives `[]`. Non-release names
  (`v9.0.0`, `-beta`) are ignored. Several stables come back newest first. A patch-level stable above an rc pin is
  found. The one wrong result is `rc.9999` (R1-01, predates this phase).
- **FR-008 / contracts/drift-exit-codes.md**. drift.mjs header (L1-12), docs/ci.md table (L458-465, row 5 at L465),
  README "Exit codes: … 5 …" and "Exit 1 to 5" (L453-458), and the workflow arms {1, 2, 4, 5} with 3 under `*)`
  (contract-drift.yml:45-54). The workflow header names red exits 1 to 5, with 3 as "the drift check itself failed"
  (L5-7). All four sources agree, and `contract-drift-workflow.test.mjs` parses each one in its own form.
- **Workflow (security lens)**. The `5)` arm is a static string with no expression interpolation. Triggers
  (`schedule`, `workflow_dispatch`), `permissions: contents: read`, pinned actions and `persist-credentials: false`
  are unchanged. The annotation title `Contract drift (exit 5)` contains no characters that need escaping.
- **Docs (FR-013 part)**. In docs/ci.md, "When to re-pin" (L472-478) describes the cue for any newer stable release,
  including one that is not the newest tag, the exit 5 / red-until-re-pin rule and precedence. The README is updated
  as T044 requires. See R1-02 and R1-03 (notes).
- **Tasks**. T038-T045 are ticked and their work is present. Files changed outside the phase's Touches are the
  feature's own reviews/ records and tasks.md only.

## Test quality

- Red commit b5269cd changes tests only. `red-phase.log` shows 16 of 16 contract files run. The failures are
  assertion failures from missing behaviour: exit 0 where 5, 2 or 3 is expected, the old stable-line wording, the
  missing stable line on exit 1 after a newer rc and on exit 4, the generic message for 5, sources listing 0-4, and a
  header lacking 3 and 5. None is a setup error.
- `git diff b5269cd..6914eb3 -- scripts/contract/drift.test.mjs scripts/contract/contract-drift-workflow.test.mjs` is
  empty, so nothing was weakened after red. The one changed expectation at red (the stable-line wording of the
  existing exit-1 test) is the change T039 orders. The red commit also tightens `run()` (`GIT_ALLOW_PROTOCOL=file`, a
  missing core URL), which is stricter.
- Every test asserts exact stdout, summary, exit code or parsed sets. There is no skip or only. The `code === 3`
  branch in the workflow loop asserts on both sides. The in-process tests assert behaviour of `drift()` itself: code,
  full text, one tag listing, the ref fetched, and cleanup called once. The injection is used only to fail after the
  tag list.
- Scenario coverage. 1 and 5: two consecutive runs, exit 5, stdout equal to the summary. 2: only newer rcs plus an
  older stable give exit 0 with no line. 3: stable pin unchanged. 4: exits 1 (newest stable, and newest a newer rc),
  2, 3 (fetch and reader) and 4, each with the line; an `ls-remote` failure without a line is covered by the existing
  unreachable test. 6: `rc.5` pin, `0.1.0`, newest `0.2.0-rc.1`. Main pin never 5. Workflow run test for 0-5 with
  annotation and bold summary line; exit-5 phrases; table test.
- No scaffold commit (`scaffold.sha` absent).

## Checks run

All on candidate 6914eb3e7ce0c91ad457ce8c0b73b75d256ee795 (code identical to fa6e7ab; 816ca2f and 6914eb3 add
reviews/ records only).

| Command | Candidate | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 5` (re-run: the committed record's head was 816ca2f, not HEAD) | 6914eb3 | pass: red exit 1, final tests on base exit 1, head exit 0, no problems |
| `node --test scripts/contract/drift.test.mjs scripts/contract/contract-drift-workflow.test.mjs` | 6914eb3 | pass, 41/41 |
| `pnpm contract:check` | 6914eb3 | pass (`contract gate: ok`, 204 vendored files) |
| `pnpm test:contract` | 6914eb3 | pass, 315/315, 0 skipped |
| `npm run hygiene` (sync-check + check-hygiene) | 6914eb3 | pass, in sync, `hygiene: 0 finding(s)` |
| `pnpm lint` | 6914eb3 | pass (exit 0) |
| `node scripts/gate-proof.mjs local --only contract` | 6914eb3 (working tree differed only by the uncommitted tdd-check logs under reviews/phase-5/) | pass: coverage ok, contract ok (planted exit 1) |
| `pnpm run test:scripts` | — | not run: no file in its suites changed in this phase (the evidence records a run at fa6e7ab, which this review does not count) |
| actionlint / zizmor on contract-drift.yml | — | not run: not installed here and not a project check. The workflow change is covered by the run test above, which runs the step under bash |

The CI contract gate (`pnpm contract:check && pnpm test:contract`, ci.yml:111) picks up the new test file through
the `scripts/contract/*.test.mjs` glob, with no path filter. The added tests take about 3 s locally, well within the
job's 8-minute timeout (ci-perf).

## Earlier findings

None: this is round 1.
