---
phase: 1
round: 4
reviewer: reviewer-renata
verdict: changes_requested
base: e851eec8b901d91deffe0dd22004906d62b4a338
head: 37d122d4608fb1416a2fa51745fdbc0b32e62f04
tdd_check: fail
lenses: [security, ci-perf, docs-hygiene]
architecture_receipt: architecture-4.json
architecture_digest: sha256:279b12016a6b12a344edf6fadd6aff45748eafc4b12de95df6dc736b00cc4382
---

# Phase 1 review, round 4

The verdict is `changes_requested` for one reason: `tdd_check` is `fail`. No code change is required. The failure
comes from the three yaml-dependent `check-hygiene.mjs` tests that also fail at base, because the tdd-check worktree
has no `yaml` (#63). The operator accepted that gap in writing for phases 1-4 (approvals.md row
2026-12-27T21:53:42Z, `tdd-gap-phases-1-4 accept`), so I record no blocking row for it. `verdict.sh` refuses an
approval while `tdd_check` is not `pass` or `exempt`. Accepting the phase under that gap is the operator's decision
(constitution IX). I found no blocking finding in the code, the tests or the evidence.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R4-01 | note | scripts/supply-chain/workspace.mjs:141-165 | In a workflow, a shell line continuation between the words of a `pnpm add` / `pnpm install` command hides the R13 bare `--config` form. A `run: \|` block with `pnpm install \` and then `--config x` on the next line gives no finding (probe at 37d122d). This follows the contract: segments end at a decoded newline. It is also inside the accepted residual, because spec.md:349-351 says a shell backslash-newline is not decoded (Q2 (a), U2, #153). The spec's examples name only a continuation inside a word. In a package.json script the same command is found. | None required. Optional: add the between-words example to follow-up #153 so that the residual is written down. |
| R4-02 | note | scripts/supply-chain/workspace.mjs:141, 146-155 | In a package.json script a newline does not end the bare-`--config` segment. So `pnpm i` followed by a newline and `echo --config x` gives a finding. research.md:94 says the segment ends "at the end of the line". This is stricter than written, which is the safe direction. | None required. |
| ARCH-007 | note | scripts/supply-chain/workspace.mjs:142 | (Andy) The PNPM_INSTALL matcher of the bare `--config` rule is superlinear in the number of words in one segment. A committed line can slow the hygiene gate until its 5-minute timeout, which fails closed. I reproduced it at 37d122d: a script of `pnpm ` repeated 5,000, 10,000 and 20,000 times takes 174 ms, 699 ms and 2,879 ms (quadratic). | (Andy) Optional: test first with a timing bound, then decide "is a pnpm add/install/i command" with a linear word scan of the segment. |
| ARCH-008 | note | scripts/supply-chain/workspace.mjs:198 | (Andy) A scalar with a non-string standard tag such as `!!binary` is matched as `String(node.value)`, so a value hidden that way gives no finding. I reproduced it at 37d122d: `x: !!binary cG5wbWZpbGU=` gives no finding. | (Andy) Optional: add it to follow-up #153, or refuse workflow and action scalars that carry a tag other than `!!str`, `!!int`, `!!float`, `!!bool` or `!!null`, test first. |

## Contract fidelity

Commits since round 3 (head b5aa75e):

- 944549a and 37ac743: round-3 fix (rm exemption dropped, R12 widened).
- b08b32b: analysis C3 (R11 anywhere, `npm config set`).
- 0caaa1b: C4/C5 pnpmfile mention rule.
- 23443ee: C6/C7 decoded YAML.
- The spec, analysis, gate and evidence commits around them.

I mapped each mechanism to contracts/hygiene-findings.md:

- **Mention rule** (workspace.mjs `mentions`, `ignoreForm`):
  - The code matches every case-insensitive `pnpmfile`. It skips an occurrence only when it is directly preceded by `ignore-` or `ignore_`, or by `ignore` before `Pnpmfile`.
  - The token is the `[A-Za-z0-9_.-]` run around the occurrence. This matches the contract's "Pnpmfile mention" bullet and FR-004.
  - Probes at 37d122d:
    - `NPM_CONFIG_IGNORE_PNPMFILE` is a finding, because the ignore forms are case-sensitive as the contract says.
    - `--ignore-pnpmfile=false` gives none. It is an ignore form, and the default already loads hooks, so it opens no route.
- **R13 without the word, R14:**
  - `CONFIG_DEPENDENCIES`, the bare `--config` matcher inside a `pnpm add|install|i` segment and the four R14 patterns match the contract's R13 and R14 bullets.
  - R4-01 and R4-02 are the two segment-edge notes.
- **Decoded YAML** (`decodedYamlLines`, workspace.mjs:191-206):
  - The code calls `parseDocument`, so any error, including a multi-document file, is the one "is not YAML" finding on line 0.
  - It visits every scalar: keys become `<key>:`, string values are matched decoded, other scalars by their source text, and aliases are not followed.
  - A literal block takes its line as header + 1 + index; every other scalar takes its start line.
  - Only `*.yml` / `*.yaml` workflow and action files take this path. Every other file under `.github/actions/` keeps the raw scan with no comment rule (Q1 (a), Q3 (a)).
  - My own probes at 37d122d, in a disposable worktree, not committed:
    - Each of these gives the expected finding: a `|2+` keep block with a leading blank line (line 6), a flow mapping with `\x66`, `a#pnpmfile` with no space, a multi-line quoted key, a `!!set` key, a `!!timestamp` sibling, an aliased complex key, a scalar document, an escaped `configDependencies` and a quoted `"H\x4fME"` key.
    - A multi-document file gives "is not YAML".
    - An empty file and a comment-only file give nothing.
    - `!!binary` gives nothing (ARCH-008).
- **Analysis I1 deviation** (check-hygiene.mjs:140-158, recorded "for the phase review to judge"). Judged acceptable:
  - `workflowFindings` now skips a workflow or composite action only when `parse` throws a `YAMLParseError`.
  - `parse` throws exactly when `parseDocument` reports errors, and both run with default options from the same `yaml` package.
  - The workflow filter of `workflowFindings` equals `WORKFLOW_FILE`. Its action filter is a subset of `ACTION_YAML_FILE`. `securityAgeExceptionFindings` scans every such file.
  - So each skipped file carries the blocking "is not YAML" finding, and the run still exits non-zero.
  - End-to-end probes at 37d122d, with untracked files removed afterwards:
    - An unclosed flow sequence in a workflow gives exactly that finding and exit 1.
    - A duplicate key in `.github/actions/zz/action.yml` gives the same.
    - An alias-bomb workflow still fails closed with exit 2 (`Excessive alias count`), because that error is not a `YAMLParseError`. The decoded-YAML scan does not follow aliases, so it finished quickly on the same file.
  - CI runs `pnpm hygiene` as a plain step (ci.yml:71), so exit 1 and exit 2 both fail the gate.
- **Producers and consumers:**
  - `checkAgeOverrides(files, yaml)` has one non-test caller, check-hygiene.mjs, which passes the loaded `yaml` module.
  - `workspace.mjs` still imports only `./exceptions.mjs`.
  - Message forms match the contract table.
  - Plant patterns P1-P4 are unchanged and arrive in phase 3.

## Constitution and lenses

- **security:**
  - The round-3 bypasses (ARCH-005, R3-01) are closed because no rm exemption remains.
  - C3 to C7 add coverage, and nothing reads an exception, a variable or a flag that could turn the findings off (FR-007; the security-age-exception.test.mjs case still passes).
  - The remaining gaps are within operator-accepted residuals (#153) or are notes: R4-01, ARCH-007 (fails closed) and ARCH-008.
  - No required check was weakened.
- **ci-perf:**
  - `node scripts/check-hygiene.mjs` on this machine, clean worktrees, 0 findings each run:
    - base e851eec: 6.00, 5.76, 5.77, 6.19, 5.56 s;
    - head 37d122d: 6.11, 6.71, 7.45, 6.49, 6.07 s.
  - That is about 0.3-0.9 s more per run, from parsing the workflow files as YAML. This is small against the job's 5-minute timeout.
  - No gate was added, skipped or made optional. ARCH-007 is the only superlinear input, and a run it slows fails closed.
- **docs-hygiene / VII:**
  - The changed code, tests, spec, plan, research, contract and evidence logs hold no absolute home, root or temporary path. A grep of the diff and of the regenerated `check-*.log` files finds none; the logs use `<tmp>` and `<repo>` placeholders.
  - Issue references (#63, #153) pass the hygiene gate.
  - The spec 003 FR-017 note and docs/ci.md are phase 4 tasks (T013, T014), so their lag is planned.
- **VIII:**
  - Each red commit since round 3 holds tests only and exits 1 in tdd-check.json: fix-3 4a1f761, fix-4 b3eeb3f, fix-5 03641bd, fix-6 c9a9842.
  - At fix-6 the red.sh worktree cannot load `workspace.test.mjs`, because there is no `yaml`. I reproduced the red at c9a9842 in a worktree with dependencies: 8 failures, 64 passes, the same tests as red-fix-6-local.log. Each failure is an assertion on the missing behaviour; for example, test 68 expects the "is not YAML" finding and gets the `--pnpmfile` finding on line 5.
  - The fix-4 and fix-5 red logs fail only on the new and changed R11, R12 and mention tests, besides the three standing #63 tests.
- **IX / X:**
  - All 31 commits since round 3 carry a Signed-off-by and a conventional subject.
  - No review file was edited after commit.
- **Tasks:**
  - T001-T006 and T016-T019 of `## Phase 1:` are ticked, and their work is present.
  - Code changes since base touch only scripts/check-hygiene.mjs, scripts/supply-chain/workspace.mjs and their two test files. Everything else is under the feature directory.

## Test quality

- `git diff c9a9842..37d122d -- '*.test.mjs'` is empty: no test changed after the last red commit.
- Changes to existing expectations since round 3 each follow a recorded amendment, and each was made in a red commit:
  - The phase 1 gate drops the rm exemption, so rm forms become findings.
  - C4/C5: `echo pnpmfile` and `node .pnpmfile-plant.cjs` leave the quiet list, and R12 cases name the key token.
  - C6/C7: hits in folded, plain and quoted multi-line scalars name the scalar's first line. The c9a9842 commit body lists each of these.
- No assertion was dropped without a stricter replacement: the rm entries of the quiet lists became exact finding assertions.
- The new tests deep-equal exact `file|line|message` lists. Each acceptance scenario of the amendments has a case, in a workflow, an action and a package.json script where the task asks for it:
  - C3 R11 and `npm config set`;
  - C4 `set` alias;
  - C5 quoted and `[]` `.npmrc` keys;
  - C6 `#` inside a scalar;
  - C7 escapes and escaped line breaks;
  - alias once;
  - "is not YAML" for unclosed and duplicate-key files across four YAML file names;
  - YAML comments quiet;
  - Q1 raw `.sh` and `.txt`;
  - Q3 no comment rule;
  - the end-to-end "is not YAML" fixture through the real script.
- I found no skip, no `only`, no conditional assertion and no swallowed error.

## Checks run

| Command | Candidate SHA | Result |
|---------|---------------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 1` (rerun: the recorded check was for 7fe4b0b) | 37d122d4608fb1416a2fa51745fdbc0b32e62f04 | `fail`, head_exit 1. The only failures are the three `check-hygiene.mjs` tests that also fail at base (check-head.log:455, :767, :1036) because the worktree has no `yaml` (#63, operator-accepted gap). `workspace.test.mjs` is skipped there for the same reason. All seven red commits exit 1, and cargo passes. |
| `node --test scripts/supply-chain/workspace.test.mjs scripts/hygiene/security-age-exception.test.mjs` (clean worktree with dependencies) | 37d122d4608fb1416a2fa51745fdbc0b32e62f04 | pass, 72/72 |
| Same two files at red commit c9a9842 (worktree with dependencies) | c9a98428c511efd29c1a7c3d5d06277470eec67e | 8 fail / 64 pass, as red-fix-6-local.log records |
| `npm run test:scripts` (clean worktree with dependencies) | 37d122d4608fb1416a2fa51745fdbc0b32e62f04 | pass, 748/748 |
| `npm run test:terminology` | 37d122d4608fb1416a2fa51745fdbc0b32e62f04 | pass, exit 0 |
| `node tooling/speckit/bin/sync-check.mjs` and `node scripts/check-hygiene.mjs` (the two steps of `npm run hygiene`, clean worktree) | 37d122d4608fb1416a2fa51745fdbc0b32e62f04 | pass: sync in step, exit 0, 0 findings |
| `npx eslint . --max-warnings 0 --concurrency=auto` (`pnpm lint`; main checkout at HEAD, clean except evidence logs being rewritten) | 37d122d4608fb1416a2fa51745fdbc0b32e62f04 | pass, exit 0. In the disposable worktree it reported type-resolution errors in packages/mission-ui and packages/mission-shell only, because workspace package dependencies were not linked there. That run does not count. |
| `tooling/speckit/bin/architecture-check.sh phase-status 1` | 37d122d4608fb1416a2fa51745fdbc0b32e62f04 | exit 0: ready, 0 blocking, 0 for the operator, none overruled; digest bound above |
| Boundary probes of `checkAgeOverrides` and end-to-end non-YAML workflow and action probes (disposable, not committed) | 37d122d4608fb1416a2fa51745fdbc0b32e62f04 | as described under Contract fidelity; R4-01, R4-02 and ARCH-007 and ARCH-008 reproduced |
| Hygiene proof leg (`node scripts/gate-proof.mjs leg --gate hygiene`) | — | not run: the phase 1 plants arrive in phase 3 (T010) |
| CI on the pushed branch | — | not run: reviewers do not push or read CI state |

## Earlier findings

- **ARCH-005:** resolved by 944549a. The rm exemption (`RM_COMMAND`, `rmArgument`) is removed, so a `.pnpmfile.` path after a continuation is a finding. Red test: workspace.test.mjs "a default pnpmfile path after a line continuation or in a folded YAML scalar is a finding" (red at 4a1f761, red-fix-3.log:2670). It passes at 37d122d: the tee and cp forms give one finding each in a `run: |` block and in a script.
- **R3-01:** resolved by the same change. The folded `>` and `>-`, plain multi-line and double- and single-quoted multi-line `run` values each give one finding, now on the scalar's first line since C6/C7. The same red test covers them, and it passes.
- **ARCH-006, ARCH-004, R3-02 (notes):**
  - ARCH-006 no longer applies: there is no exemption left.
  - ARCH-004 is superseded by the mention rule: `pnpm c set pnpmfile y` and `pnpm -C "a b" config set pnpmfile y` are findings, and the tests pass.
  - R3-02 is restated with a worse input as ARCH-007 (note).
