---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 39d5619dd4346a7b6b451f89b0726c8f33125216
head: ca044e91968f0bb28d2c91a1f7a9802c644b912f
tdd_check: fail
lenses: [security, docs-hygiene]
---

# Phase 1 review, round 1

Candidate: `ca044e91968f0bb28d2c91a1f7a9802c644b912f` (green commit `3579df1`, plus the commit that records the
red/green check outputs). Red commit: `5ee266c93a30da3f3d3259966600c8682cb883b9`. The phase's own code, tests and docs
are correct and match the spec and plan. I found no blocking defect in the diff itself. The phase cannot be approved
because two required checks fail on the candidate. Both failures come from outside the phase diff, and both need an
operator decision.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | `ops/001-dependabot-ignores/reviews/phase-1/tdd-check.json` | I reran `tdd-check.sh 1` at the candidate because the recorded `head` was `3579df1`, not HEAD. It returns `status: fail`, with the problem `tests fail at HEAD (exit 1)`. The failures are not in this phase. In a clean worktree, `scripts/hygiene/cargo-pins.test.mjs:104` and `scripts/hygiene/rust-toolchain.test.mjs:54` fail at base, red and HEAD; both pass in the main checkout. The Rust test `supervisor::tests::a_child_that_has_exited_beats_a_ready_future` (`crates/kitty-core/src/supervisor/mod.rs:705`) fails at base and HEAD but passes at red, so it is flaky. `story-test.sh` also reports `SKIPPED scripts/hygiene/dependabot-ignores.test.mjs (needs npm install: yaml)` in all three lanes. So the automatic check never ran this phase's tests, and its red exit 1 rests only on the failures above. The recorded red/green evidence is therefore vacuous for this phase. | This needs the operator. Either (a) make the check's worktrees able to run the hygiene suites (install `yaml` in them, or link the dependencies through `setup_command`) and fix or quarantine the three failures that exist before this phase, then rerun `tdd-check.sh 1`; or (b) accept the gap in writing and cite the manual red/green run under "Test quality" below. |
| R1-02 | blocking | `ops/001-dependabot-ignores/op.md:7`, `ops/001-dependabot-ignores/approvals.md:7`, `triage/001-dependabot-ignores.md:13`, `triage/002-dependabot-ignores-op.md:13` | `pnpm hygiene` fails at the candidate (exit 1, `hygiene: 4 finding(s)`, all `private-repo-ref`). The operator id recorded in these four lines contains the former private organisation name. `PRIVATE_OWNER` in `scripts/hygiene/rules.mjs:168` rejects that name. The workflow wrote these lines before the phase base (through `op-new.sh` `accountable:` and `record-gate.sh`), so they are not part of the phase diff. They are still on the branch that would land. Constitution VII says the hygiene gate must pass on every commit that lands. | Escalate to the operator. Decide how the operator id is recorded so it passes the hygiene gate: either a different id, or a scoped allow-list entry the operator approves. Then fix the four records. Agents must not rewrite triage and approval records on their own. |
| R1-03 | note | `scripts/hygiene/index.js:9` | T002 asks for the `index.js` registration to land in the red commit. It landed in the green commit `3579df1`, and the red commit `5ee266c` adds only the test file. The red evidence is not affected: my run of the file at `5ee266c` fails for the right reason. However, `pnpm test:scripts` at the red commit would not have run the new file. | None required; keep red commits complete in the future. |
| R1-04 | note | `scripts/hygiene/rules.mjs:495` | The rule checks only the first `updates` entry with `package-ecosystem: npm`, as `plan.md` specifies. With a second npm entry (for example one for another directory) that lacks the ignore, the rule passes, although Dependabot would propose `@playwright/test` bumps there. Today the repository has exactly one npm entry. A wildcard such as `@playwright/*` counts as missing, which is conservative and acceptable. | Optional hardening in a later op: check every npm entry. |
| R1-05 | note | `docs/ci.md:229` | Security lens: the new text explains each ignore and how to lift it. It does not say what happens when a security advisory affects an ignored package (`@playwright/test` of any version, an `@types/node` major, `postcss-lit` 1.4.2). The manual bump procedure is the implied path. | Optional: add one sentence saying that an advisory on an ignored package is handled through the manual bump (or by lifting the ignore). |
| R1-06 | note | `docs/ci.md:141` | The edited `lit` bullet is now 141 characters wide and was not rewrapped. The rest of the paragraph wraps at 120. This is cosmetic. | Optional rewrap. |
| R1-07 | note | `ops/001-dependabot-ignores/reviews/phase-1/red-phase.log` | The implementer's red log does not contain the output of `dependabot-ignores.test.mjs`. It shows unrelated suites failing for want of installed dependencies. The red evidence for this phase is my run recorded below. | None. |

## Contract fidelity

- **FR-001 to FR-003** (`.github/dependabot.yml`): the npm `ignore` list is exactly `lit`, `@types/node` with
  `update-types: ['version-update:semver-major']`, `postcss-lit` with `versions: ['1.4.2']`, and `@playwright/test`
  with no restriction. Each entry has a comment giving the rationale and the condition for lifting it. The header
  comment mentions the new entries. The cargo and github-actions entries, the cooldowns, `versioning-strategy` and the
  groups are unchanged. I checked the factual claims:
  - `engines.node` is `22.22.2`.
  - The npm registry shows that `postcss-lit` 1.4.2 depends on `@babel/parser` `^8.0.7` and was published on
    2026-12-05.
  - The lockfile peer range of `@vitest/browser-playwright` 4.1.11 for `playwright` is `*`.
  - No `@babel/parser` ignore or override was added.
- **FR-004** (`scripts/hygiene/rules.mjs:488`, `scripts/check-hygiene.mjs:167`):
  - `checkDependabotPlaywrightIgnore` is called only inside the existing `if (pw)` block, next to `checkPlaywrightTag`.
    `checkPlaywrightTag` itself is unchanged.
  - A missing file gives `null`, and a file that does not parse gives `''`. Both produce a finding.
  - I probed the boundary with my own cases, which I did not commit:
    - an empty `versions` list, `update-types: null`, an ignore value that is not a list, a case variant of the
      package name, a wildcard, a document that is a string, a document that is an array, and `updates` that is not a
      list: each gives one finding;
    - an unrestricted entry next to a narrowed one gives no finding, which is correct because the unrestricted entry
      takes effect;
    - a second npm entry without the ignore gives no finding (R1-04, as planned).
- **FR-005**: `docs/ci.md` "Supply chain" covers all four ignores with the reason for each and the condition for
  lifting it, plus the manual Playwright bump (one PR for `package.json`, `pnpm-lock.yaml` and the `scripts/visual.sh`
  tag and digest; each at least 14 days old). `docs/hygiene.md` and the README `Gate: hygiene` row name
  `dependabot-playwright-ignore`.
- **FR-006**: `git diff 39d5619..HEAD` does not touch `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml` or
  `scripts/visual.sh`. The regression guards in group 4 of the tests pass.
- **FR-007**: every commit since base is signed off. I did not touch GitHub state.
- **Tasks**: T001 to T007 are ticked and their work is present. The phase changed nothing outside its file list except
  its own `tasks.md` and the review evidence. See R1-03 for where T002 landed.
- **Lenses**:
  - security: pins, cooldowns and `minimumReleaseAge` are unchanged, and no credential or workflow change was made.
    The new guard makes the Playwright ignore hard to drop by accident. See R1-05.
  - docs-hygiene: the diff has no private references, sandbox paths or personal data. The upstream reference
    (`43081j/postcss-lit#49`) is public. Issue references (#56, #59) are to this repository. The hygiene failure
    (R1-02) is in records written before the phase, not in this diff.

## Test quality

- I ran `scripts/hygiene/dependabot-ignores.test.mjs` in disposable worktrees, with the main checkout's
  `node_modules` linked in:
  - at the red commit `5ee266c`: 10 fail and 4 pass, exit 1. Groups 1 and 2 fail with the assertion
    `checkDependabotPlaywrightIgnore is exported` (the export is missing; this is the right reason, not a setup
    error). Group 3 fails on the missing ignore entries. The 4 regression guards in group 4 pass as planned;
  - against the base code, using the final test file from HEAD: 10 fail and 4 pass, exit 1;
  - at the candidate: 14 of 14 pass.
- `git diff 5ee266c..HEAD -- scripts/hygiene/dependabot-ignores.test.mjs` is empty, so no test was weakened after red.
- Each rule test asserts the count, rule name, file and a non-empty message. The end-to-end test asserts on the rule
  name, has a positive control (the summary line) and cleans up in `finally`. No test skips, uses `only` or has
  conditional assertions. Temporary directories come from `os.tmpdir()` at run time. The test file contains no
  absolute paths.
- Coverage of acceptance scenarios:
  - 1: group 3;
  - 2: group 1 negatives and the end-to-end test without the ignore (there is no unit case for a missing npm entry in
    the end-to-end test, but the unit test covers it);
  - 3: the positive control and the end-to-end test with the ignore;
  - 4: group 4;
  - 5: documentation, which I checked in this review.
- This phase adds no scaffold and no Rust.

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` | `ca044e9` | **fail** (`tests fail at HEAD (exit 1)`), see R1-01; outputs refreshed in this directory |
| `node --test scripts/hygiene/dependabot-ignores.test.mjs` (worktree) | `5ee266c` (red) | exit 1, 10 fail / 4 pass, right reason |
| `node --test scripts/hygiene/dependabot-ignores.test.mjs` (HEAD test on base code) | `39d5619` | exit 1, 10 fail / 4 pass |
| `node --test scripts/hygiene/dependabot-ignores.test.mjs` | `ca044e9` | pass, 14/14 |
| `node --test scripts/hygiene` | `ca044e9` | pass, 160/160 |
| `pnpm test:scripts` | `ca044e9` | pass, 306/306 |
| `pnpm hygiene` (sync-check, then `check-hygiene.mjs`) | `ca044e9` | **fail**, 4 `private-repo-ref` findings, see R1-02 |
| `cargo fmt --check`, `cargo clippy`, `cargo test` | n/a | not run: the phase changes no Rust (the `cargo test` lane inside `tdd-check.sh` ran, see R1-01) |

## Earlier findings

None. This is round 1.
