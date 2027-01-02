---
phase: 4
round: 4
reviewer: reviewer-renata
verdict: changes_requested
base: 0171f7d0e0441a85afa2cf9df7dbe789ca3a7c6f
head: 4897904ff81fbb9d3ba73da78e80f577f2e79a97
tdd_check: fail
lenses: [svelte, lit, a11y, visual, rust-host]
architecture_receipt: architecture-3.json
architecture_digest: sha256:61edc53d6e3ba7f6ed7a3959cd98eb941934532d52f667175ee14885763e5a25
---

# Phase 4 review, round 4

This round reviews the fix for the operator's round 3 (OP-01 to OP-03): `1a8a789c..221168ea`, plus the evidence
commits `3363fc65` and `4897904f`. The code of round 3 is sound. It changes no source, and the equivalence and red
evidence hold. The verdict is `changes_requested` for two reasons. The red/green check fails on this head, and no
written operator acceptance or `tdd-exempt.md` covers that failure. The SonarCloud gate that round 3 requires has not
been observed.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R4-01 | blocking | red-first | rust-host | specs/029-shell-settings-tools/reviews/phase-4/tdd-check.json (`final_tests_on_base_reason`); check-final-tests-on-scaffold.log:17051 | `tdd-check.sh 4` on HEAD `4897904f` returns `fail`. Problem 1 is that the final tests on the scaffold exit 2, not 1. The cause is the cargo suite. The landing merge `79fa2ded` of origin/main puts the studio-core tests of `36397b68` (for example `retry_drain.rs`, `stream_generation.rs`) into `base..HEAD`. Those tests do not build on the phase scaffold (`E0599: no method named endpoint/generation found for struct ChangeStream`). This is not a defect in phase 4's code. Still, the check did not pass, and the procedure makes each problem it lists a blocking finding. | The operator decides. One option is a written acceptance of this gap for the operator round: `round-3.md` asks for equivalence instead of red for OP-01/OP-02, but says nothing about the merge's cargo tests. The other option is a tooling fix, in its own change, that leaves merged-in mainline tests out of the phase's final-test set. Do not weaken `tdd-check.sh` to get it to pass (ARCH-003). |
| R4-02 | blocking | red-first | svelte | packages/mission-shell/test/shell/studio-external-tools-screen.render.test.ts; tdd-check.json | Problem 2 is that the svelte-check red of `render.test.ts` is no longer located in that file on the scaffold ("no failed assertion and no test-located diagnostic in it"). OP-02 moved the typed property writes into `studio-external-tools-screen.fixture.ts`, so the scaffold's TS2339 diagnostics now point at the fixture module. The test itself was not weakened: its inventory and assertion counts are unchanged (see Test quality). But the check cannot show the file failing against the scaffold, so it reports a problem. | The same operator decision as R4-01. Either the operator accepts in writing that, for this test-only refactor, equivalence replaces the scaffold red of this file, or the tooling learns to attribute a diagnostic in a test-only fixture module to the test files that import it. |
| R4-03 | blocking | other | svelte | PR #230, SonarCloud quality gate | `round-3.md` says that the SonarCloud gate on #230 must report OK, with new-code duplicated lines at or below 3%. Nobody has observed this. The gate runs only after a push, and neither this lane nor the fix lane pushes. The local `jscpd` scan in `round-3-fixes.md` is a stand-in, not the gate. | After the orchestrator pushes, record the SonarCloud gate result on #230 (OK, density ≤ 3%). Otherwise the operator accepts the gap in writing. |
| R4-04 | note | test-quality | svelte | tooling/speckit/test/story-test-lists.test.mjs:39-56 | `dcd6399e` amends this pre-existing test after the red commit. The rule "exactly one of two lists" becomes "exactly one of three", with the `node --test` step of `manifest:check` as the third. The amendment makes the test looser in one respect: a file may now live in `manifest:check`. It also adds a stricter rule: a file named there must be a tracked scripts test. Both changes follow from the agreed OP-03 fix recorded in `provenance-round-3.md`. I accept the amendment. The test still fails with the file in two lists or in none (the fix note's probes, and Andy's enforcement topic). | None. |
| ARCH-002 | note | test-quality | architecture | packages/mission-shell/test/shell/intents.test.ts | (Architect Andy) Carried from architecture-2.json. `intents.test.ts` and the mounted External tools flows still do not run in a committed gate. Round 3 ran the five screen files and `settings-focus-return` only under a local, uncommitted Vitest config. | (Andy's remedy) None in this phase. #14 runs them under `handoff-14.md` item 17. |
| ARCH-003 | note | red-first | architecture | specs/029-shell-settings-tools/reviews/phase-4/tdd-check.json | (Architect Andy) The phase 4 red/green check now fails after round 3, for two reasons that are not architecture defects: the landing merge brings the studio-core tests into the final tests, and OP-02 moves the screen setup into the fixture module. | (Andy's remedy) Reviewer Renata records tdd_check as fail or a justified exempt. Do not weaken `tdd-check.sh` to pass it. Recorded as `fail`: no `tdd-exempt.md` exists, so an exemption would not be justified. |

## Contract fidelity

- **No source change.** `git diff --name-only eb365ded 221168ea -- 'packages/*/src' contracts crates` prints nothing.
  The contract analysis of rounds 1 and 2 (screen events, rendering rules, shell wiring, manifest gate) therefore
  stands for this head.
- **OP-03 (hygiene job and `typescript`).** `package.json` moves `scripts/check-manifest.test.mjs` from `test:scripts`
  to the end of `manifest:check`. The `manifest` CI job does a frozen install, so `typescript` is present there.
  `pnpm manifest:check` on HEAD runs the file: 6 pass, 0 fail. The new guard in
  `scripts/hygiene/entry-points.test.mjs:216-298` works as follows:
  - it reads the hygiene job's `fetch:` list from `ci.yml`;
  - it walks the static and re-export imports of every `test:scripts` file, following relative imports;
  - it refuses any bare, non-built-in package that the job does not fetch.

  It has a positive control and a non-vacuity bound (more than 50 files, a non-empty fetch list). Its limit is the
  one Andy names: it follows static imports only, not dynamic `import()`. That limit is within what OP-03 asked for.
  `docs/ci.md` describes the manifest row accurately.
- **Lenses.**
  - `svelte`, `lit`: no screen, element or intent-table change in this round.
  - `a11y`: the focus-return table keeps both fallback cases with the same titles and bodies.
  - `visual`: no story or baseline change.
  - `rust-host`: the only Rust changes in `base..HEAD` come from the mainline merge (studio-core, mission 006),
    which is already reviewed and landed. Phase 4 adds no Rust.

## Test quality

- **TDD check.** The committed `tdd-check.json` recorded head `221168ea`, not HEAD, so I ran
  `.specify/extensions/story/scripts/tdd-check.sh 4` on `4897904f`. It returned `fail`:
  - red `phase` `00a3e19b` exit 1;
  - red `fix-3` `5f03f83e` exit 1;
  - final tests on base exit 2 and on the scaffold exit 2;
  - HEAD exit 0.

  The two listed problems are R4-01 and R4-02. The regenerated JSON and logs are committed with this round.
- **Fix red test.** `red-commits` has a `fix-3` entry. `red-fix-3.log:1852-1884` shows two failures on their
  assertions. One is the import walk, which names `scripts/manifest-rules.mjs -> typescript`. The other is
  "the manifest rules test runs in manifest:check". Neither is a setup error. Both pass on HEAD (`pnpm test:scripts`).
- **Equivalence for OP-01 and OP-02.**
  - `round-3-equivalence-before.tsv` and `-after.tsv` are byte-identical (`cmp`): 257 tests, all passed, with
    per-test executed-assertion counts.
  - I re-counted `expect(` in the source of each of the 13 files at `eb365ded` and at HEAD. Every count is equal
    except `settings-focus-return.test.ts` (33 to 31), where two identical bodies became one `it.each` with the same
    two titles. The removed lines are exactly the duplicated body, and the two `unfocus` actions (`remove()`,
    `hidden = true`) are kept.
  - The four new support modules contain no `expect`.
  - I read `studio-external-tools-screen.fixture.ts` in full. It sets every view property, keeps the one-update
    `firstRender` and the three-step `settle` apart, and the element is registered by the screen module itself, not
    by `helpers.ts`.
- **Weakening scan.** The round 3 diff under `packages/` adds no `.skip`, `.only`, `.todo`, snapshot or conditional
  assertion.
- **Tasks.** Every task of `## Phase 4:` in `tasks.md` is ticked (T036, T053, T037 to T041, T046, T042 to T045, T047).
  Round 3 is an operator round without new tasks.

## Checks run

All checks ran on candidate `4897904ff81fbb9d3ba73da78e80f577f2e79a97`, on a clean tree apart from the tdd-check
evidence this round rewrote.

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 4` | **fail**. Head 4897904f; problems R4-01, R4-02; head exit 0 |
| `tooling/speckit/bin/architecture-check.sh phase-status 4` | exit 0: ready, 0 blocking, 0 operator_required, digest bound above |
| `pnpm --filter @moes-media/mission-shell typecheck` | pass: svelte-check 0 errors, 0 warnings |
| `pnpm --filter @moes-media/mission-shell test:logic` | pass: 39 files, 1023 tests |
| `pnpm lint`, `pnpm lint:no-io`, `pnpm lint:data-driven`, `pnpm lint:styles` | pass (exit 0 each) |
| `pnpm manifest:check` | pass; includes `scripts/check-manifest.test.mjs`: 6 pass, 0 fail |
| `pnpm test:scripts` | pass: 1631 tests, 0 fail |
| `pnpm test:terminology` | pass |
| `npm run hygiene` | pass: 0 findings, sync-check in sync |
| `cargo fmt --all --check` | pass |
| `cargo clippy --workspace --all-targets -- -D warnings` | pass |
| `cargo test --workspace` | pass: 337 tests, 0 fail, in a fresh target directory. A first run in the shared `target/` failed 1 test, `studio-stub` `the_default_fixtures_directory_is_the_studio_one_and_the_old_one_is_not_read`. The stub binary there was a stale build from a tdd-check worktree, and its compiled-in `CARGO_MANIFEST_DIR` pointed at the removed worktree. The same test passes from a clean build, and `crates/studio-stub` is unchanged since base. |
| mission-shell `unit` project (the five screen files, `settings-focus-return`, `intents.test.ts`), Storybook, visual baselines | not run. The `unit` project does not start here (`@spec-kitty/elements` is absent). This was operator-approved as a not-run item in plan.md Phases row 4 and `approvals.md`. ARCH-002 and `handoff-14.md` item 17 cover it. |
| SonarCloud quality gate on #230 | not run: the gate needs a push, and this lane does not push (R4-03) |

## Earlier findings

Round 3 is the operator's round:

| Finding | Status |
|---|---|
| OP-01 (blocking) | **Resolved as code**, with no behaviour change. The shared setup is in `test/logic/support/{settings-literals,fake-settings-port,settings-tools}.ts`, and the inventories and assertion counts are identical (Test quality). Whether SonarCloud's duplication target is met is unverified (R4-03). |
| OP-02 (blocking) | **Resolved as code**, with no behaviour change. The shared mount is in `test/shell/studio-external-tools-screen.fixture.ts`, with the focus-return `it.each`. The fix note explains why `helpers.ts` was left unchanged (research R9), and I accept it. This change causes R4-02. SonarCloud is unverified (R4-03). |
| OP-03 (blocking) | **Resolved.** The red is `5f03f83e` and the fixes are `58aa909a` and `dcd6399e`. `test:scripts` no longer reaches `typescript`, and `manifest:check` runs the manifest rules test. I checked both on HEAD. Andy's enforcement probe ran it with only `yaml` and `ajv` installed. |
