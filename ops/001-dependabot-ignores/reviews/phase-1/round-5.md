---
phase: 1
round: 5
reviewer: reviewer-renata
verdict: changes_requested
base: 39d5619dd4346a7b6b451f89b0726c8f33125216
head: 0a6e7e3fcaf8e698b9bf06a56a9e3724f9251c54
tdd_check: fail
lenses: [security, docs-hygiene]
---

# Phase 1 review, round 5

The candidate is `0a6e7e3fcaf8e698b9bf06a56a9e3724f9251c54`. Since the operator round 4 (`25bcaf9`), it adds 3 commits:

- `8fc5785`: the refactor for R4-01;
- `76a66d5`: the fix record `round-4-fixes.md`;
- `0a6e7e3`: the refreshed red/green check outputs.

The refactor works and does what R4-01 asked. SonarCloud now reports 0.0% duplicated lines on new code. The tests are
unchanged and green, and hygiene and lint pass.

However, moving the helper into a new file made its `execFileSync('git', ...)` call new code. SonarCloud flags that
call as a vulnerability (S4036), and the quality gate on PR #66 still fails, now on its security rating (R5-01). The
operator decided to fix the SonarCloud gate before the merge. So the gate must pass, and R5-01 is blocking.

`tdd_check` is `fail` for the tooling reasons the operator accepted at round 3 (`operator-accepted.md`, R3-01). That
gap does not block by itself here.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R5-01 | blocking | `scripts/hygiene/fixture-repo.mjs:12` | The SonarCloud Code Analysis check on `0a6e7e3` (completed 2026-12-21T22:38:48Z) reads "Quality Gate failed: B Security Rating on New Code (required ≥ A)". The SonarCloud API for pull request 66 lists one open issue on new code: rule `javascript:S4036`, type `VULNERABILITY`, severity `MINOR`, at `fixture-repo.mjs:12`, columns 37-42 (the `'git'` argument). The message is "Make sure the "PATH" variable only contains fixed, unwriteable directories". The same call was in the old copies in the test files. It counts now because the file is new, so the fix moved the gate failure from duplication to security. On the substance, the risk is the same trust boundary the repository already accepts: test-only code runs `git` from `PATH`, as the `node` binary running it does. The repository already handles this case in `scripts/check-hygiene.mjs:41`, with `// NOSONAR S4036:` and a stated reason. | Clear S4036 on `fixture-repo.mjs:12` the way the repository already does it: an inline `// NOSONAR S4036: <reason>` with the same trust-boundary justification as `scripts/check-hygiene.mjs:41`, or an equivalent the operator prefers. Keep it within 120 columns. Do not change behaviour. Then confirm on the next candidate that the SonarCloud quality gate passes: security rating A and duplication at or below 3%. |
| R5-02 | note | `ops/001-dependabot-ignores/reviews/phase-1/check-head.log:648` | The refreshed check has a new failing lane: `operator-id.test.mjs` test 6, from `main` (#93). Its `check-hygiene.mjs` subprocess prints nothing in the worktree. The worktree lacks `yaml`, the same cause as the `cargo-pins` (`:406`) and `rust-toolchain` (`:917`) lanes (#63). In the main checkout, `node --test scripts/hygiene/operator-id.test.mjs` passes 14/14 at the candidate. This is not code of this phase, and it falls under the gap the operator accepted at round 3. | None for this phase. |
| R5-03 | note | `scripts/hygiene/index.js:4-9` | `index.js`, which came from `main`, does not import `operator-id.test.mjs`. So `pnpm test:scripts` (`node --test scripts/hygiene ...`) and CI never run that file. This phase did not cause it and does not need to fix it. | None for this phase. The operator may want a follow-up issue against #93. |

## Contract fidelity

- `git diff 25bcaf9..HEAD -- . ':!ops'` changes only the following:
  - it adds `scripts/hygiene/fixture-repo.mjs` (21 lines);
  - in `hygiene.test.mjs` and `dependabot-ignores.test.mjs`, it replaces each local `repo(files)` with a one-line
    wrapper `repo = (files) => fixtureRepo('<old prefix>', files)`, and drops the imports that became unused.
- The shared function has the same body as both removed copies. The only difference is the `mkdtemp` prefix, which is
  now a parameter. Each call site keeps its old prefix (`hyg-`, `hyg-dep-`). So no fixture changes.
- `fixture-repo.mjs` is not a `*.test.mjs` file, and `index.js` does not import it, so `node --test scripts/hygiene`
  does not load it as a suite. The suite still has 163 tests, as the fix record states.
- No gate, rule or configuration changed. FR-001 to FR-006 rest on files that are byte-identical to round 3:
  `.github/dependabot.yml`, `rules.mjs`, `check-hygiene.mjs` and `docs/ci.md`. FR-007: all 3 new commits carry
  `Signed-off-by` and conventional subjects.
- Security lens:
  - The helper writes only under `os.tmpdir()` through `mkdtempSync`, and runs `git` with fixed arguments and
    `stdio: 'ignore'`. It adds no new input surface.
  - The one security concern is SonarCloud's S4036 classification, which fails the merge gate (R5-01).
  - Hotspots on new code: 0.
- Docs-hygiene lens:
  - The header comments of `fixture-repo.mjs` contain no private references, absolute paths or personal data.
  - `round-4-fixes.md` is accurate against the diff. The `operator-id.test.mjs` helper does differ: it filters
    `GIT_*` variables (`operator-id.test.mjs:157-168`).
  - I redacted the refreshed logs and `tdd-check.json` with `redact-sandbox-paths.sh --in-place`. No `/tmp/`,
    `/home/` or `/root` strings remain.
- Tasks: T001 to T007 are still ticked and present. R4-01 was the only new work.

## Test quality

- `git diff 5ee266c..HEAD -- scripts/hygiene/dependabot-ignores.test.mjs` removes only the local helper and its
  imports, and adds the import and the one-line wrapper. No `test(` or `assert` line changed in either test file since
  `25bcaf9`, and none was skipped or loosened.
- R4-01 is a refactor with no behaviour change, so the absence of a `fix-4` red commit is justified. The proof is the
  same test count, all passing, before and after.
- My manual red/green evidence from round 3 still holds for the assertions, because they are unchanged. The automatic
  check still skips `dependabot-ignores.test.mjs` in its worktree (`check-head.log:15`), which is the accepted gap
  R3-01.

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` (rerun, because the recorded `head` was `76a66d5`) | `0a6e7e3` | **fail**: `tests fail at HEAD (exit 1)`. The `cargo-pins`, `rust-toolchain` and `operator-id` lanes fail in the worktree only, and the phase's test file is skipped (missing `yaml`). The operator accepted this at round 3. Outputs refreshed and redacted |
| `pnpm hygiene` (sync-check, then `check-hygiene.mjs`) | `0a6e7e3` | pass, 0 findings |
| `pnpm test:scripts` | `0a6e7e3` | pass, 311/311 |
| `node --test scripts/hygiene` | `0a6e7e3` | pass, 163/163 |
| `node --test scripts/hygiene/dependabot-ignores.test.mjs` | `0a6e7e3` | pass, 14/14 |
| `node --test scripts/hygiene/operator-id.test.mjs` | `0a6e7e3` | pass, 14/14 |
| `pnpm test:terminology` | `0a6e7e3` | pass, 0 findings, 13/13 |
| `pnpm test:no-io` | `0a6e7e3` | pass, 220/220 |
| `npx eslint scripts/` | `0a6e7e3` | pass, no findings |
| SonarCloud Code Analysis check run (GitHub check-runs API, read-only) | `0a6e7e3` | **failure**: security rating B on new code, see R5-01 |
| SonarCloud measures for pull request 66 (public API, read-only) | `0a6e7e3` | `new_duplicated_lines_density` 0.0 (R4-01 resolved); `new_vulnerabilities` 1; `new_security_rating` 2.0 (B); `new_security_hotspots` 0 |
| GitHub Actions CI run 50916305641 | `0a6e7e3` | not run to completion: `in_progress` when I checked. The earlier runs for `25bcaf9` and `76a66d5` were cancelled |
| `cargo fmt --check`, `cargo clippy`, `cargo test` | n/a | not run separately: the round changes no Rust. The `cargo test` lanes inside `tdd-check.sh` passed |

## Earlier findings

| ID | Status | Evidence |
|----|--------|----------|
| R4-01 | resolved, with a new consequence | The helper is shared from `scripts/hygiene/fixture-repo.mjs` (`8fc5785`), and SonarCloud duplication on new code is now 0.0%. The new file raises S4036, so the SonarCloud gate still fails, see R5-01 |
| R3-01 (accepted at round 3) | still accepted | `tdd-check.sh 1` fails for the same tooling reasons (#63). `operator-accepted.md` stands |
| R3-02 | resolved | `pnpm hygiene` passes at `0a6e7e3` with 0 findings |
