---
phase: 1
round: 3
reviewer: reviewer-renata
verdict: changes_requested
base: e851eec8b901d91deffe0dd22004906d62b4a338
head: b5aa75e387223a0f66c2679831fa56c9afcf5f59
tdd_check: fail
lenses: [security, ci-perf, docs-hygiene]
architecture_receipt: architecture-3.json
architecture_digest: sha256:520e616f64a6364ad996168ff7062133b82fa37b5ebca4c94eb360340a21a307
---

# Phase 1 review, round 3

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| ARCH-005 | blocking | scripts/supply-chain/workspace.mjs:144-146, 201-205 | (Andy) The R13 rm exemption still covers a `.pnpmfile.` path that a shell line continuation makes an argument of another command. When the previous line ends with a backslash, the line that starts with rm is not rm's command, so a write of the default pnpmfile goes unreported. | (Andy) Test first: red cases in workspace.test.mjs for the tee and cp forms in a package.json script and in a workflow `run: \|` block, one finding each, while the existing clean rm cases stay clean. Then refuse the exemption when the newline that starts rm's command is preceded by a backslash (script values), and when the previous scanned workflow line ends with a backslash. |
| R3-01 | blocking | scripts/supply-chain/workspace.mjs:144-146, 201-205, 208 | A YAML-folding bypass of the R13 rm exemption, with no backslash involved. The ARCH-005 remedy does not close it. Workflows are scanned one physical line at a time. YAML joins the lines of a folded block scalar (`run: >`, `run: >-`), a plain multi-line scalar and a single- or double-quoted multi-line scalar with a space. So `- run: >` followed by `echo x \| tee` and `rm .pnpmfile.cjs` gives no finding, because the second line starts with rm. The same holds for the plain, `"…"` and `'…'` multi-line forms. Probed at b5aa75e, outside the tree. The `yaml` package parses each of these forms to the single command `echo x \| tee rm .pnpmfile.cjs`, and `sh -c` on that command created `.pnpmfile.cjs`. Contract R13 (contracts/hygiene-findings.md:30-34) exempts only an argument of an rm command, and FR-003 counts a write. Here the path is a destination of tee. | Red cases first in workspace.test.mjs: a workflow step whose `run` value is a folded (`>`, `>-`), plain multi-line, double-quoted multi-line and single-quoted multi-line scalar with `echo x \| tee` then `rm .pnpmfile.cjs`, one finding each. The literal `run: \|` form and the existing clean rm cases must stay clean. Then grant the exemption on a workflow line only when that line cannot be a continuation of the previous scalar line. For example, refuse it when the line is not itself a `run:` line or inside a literal (`\|`) block scalar. Or judge the exemption on the parsed `run` value rather than on the physical line. |
| ARCH-006 | note | contracts/hygiene-findings.md:30-34 | (Andy) The R13 code now exempts less than the contract says. A backslash, `$(` or backtick anywhere before the path, a single `&`, a newline or a carriage return refuses the exemption. This is the safe direction, but the contract still defines the segment as "up to `&&`, `\|\|`, `;`, `\|` or the end of the line". | (Andy) Optional: when ARCH-005 is fixed, Planner Pim adds the refusal conditions to the R13 line of the contract and research R-02, so that phases 3-4 take the same wording. |
| ARCH-004 | note | scripts/supply-chain/workspace.mjs:124 | (Andy) Restated: R12 does not cover `pnpm c set`, flags between `config` and `set`, or a quoted global-option value that holds a space. The updated contract now says so explicitly (unquoted words only), so this is residual risk within the contract. | (Andy) None required. Widen only on a later operator decision, test first. |
| R3-02 | note | scripts/supply-chain/workspace.mjs:136-137 | R1-05 and R2-02 still hold: a script value of `pnpm` followed by 20,000 spaces takes about 330 ms at b5aa75e, and so does `rm` followed by 20,000 spaces. The round-2 change to `rmArgument` adds no super-linear case: `rm ` + `a ` × 20,000 + `.pnpmfile.cjs` takes 1 ms. | None required. |

## Contract fidelity

- Round-2 fix 24fc674 (`rmArgument`, workspace.mjs:144-146):
  - rm's command now starts after the last `&`, newline or carriage return.
  - A `<`, `>`, backtick, backslash or `$(` before the path refuses the exemption.
  - This closes ARCH-002 and R2-01 for package.json scripts and single-line workflow values. It is stricter than the contract text (ARCH-006, note).
- Docs commit 24e8bc1 rewrites R12 in contracts/hygiene-findings.md:25-29 and research.md R-02 to the operator-approved form (approvals.md row 2026-12-27T21:53:42Z). It matches the R12 pattern at workspace.mjs:123-124. ARCH-003 is resolved.
- Remaining departures from R13: workflow lines are judged one physical line at a time. Two kinds of line joining make the line that starts with rm part of another command, and both are wrongly exempt:
  - a shell line continuation (ARCH-005);
  - YAML scalar folding (R3-01).

  package.json scripts are judged on the parsed value, so they are subject only to ARCH-005.
- Boundary probes at b5aa75e: a disposable script outside the tree imports `checkAgeOverrides` from a clean worktree.
  - Clean, as intended: `- run: rm -f .pnpmfile.cjs`, and a literal `run: |` block with `echo x | tee` and `rm .pnpmfile.cjs` on separate lines (there they are two commands).
  - Wrongly exempt: the backslash-continuation `run: |` form (ARCH-005), and the folded `>`, `>-`, plain, double-quoted and single-quoted multi-line forms (R3-01).
- Producers and consumers did not change. `rmArgument` stays module-private, and `checkAgeOverrides` / `checkPnpmfiles` keep check-hygiene.mjs as their only consumer. Message forms did not change.

## Constitution and lenses

- **security:** the R13 exemption still lets a workflow write the default pnpmfile without a finding, through two line-joining routes (ARCH-005, R3-01). ARCH-005 also applies to a package.json script. Closing such routes is the purpose of this phase. No allowance path was added: nothing reads an exception, a variable or a flag that could turn these findings off.
- **ci-perf:** I timed `node scripts/check-hygiene.mjs` three times each in clean worktrees on this machine. Base e851eec took 6.09-6.31 s and head b5aa75e took 6.14-6.30 s, so there is no measurable difference. No required check was added, skipped or loosened.
- **docs-hygiene / VII:**
  - The new code comment, test cases and contract and research text hold no absolute or sandbox paths.
  - I regenerated the evidence logs with tdd-check.sh at b5aa75e. They hold only `<tmp>` placeholders: a grep for home, root and temporary prefixes finds none.
  - The contract text for R12 now matches the code.
- **VIII:**
  - Red commit 320245b holds tests only (workspace.test.mjs, +20 lines) and is signed off. It is listed in `red-commits` as `fix-2`, and tdd-check shows it at exit 1.
  - check-red-fix-2.log:2583 fails with an assertion error on the missing behaviour (`+ []` against the expected finding for `rm -f a $(cp b .pnpmfile.cjs)`), not with a setup error.
- **X:** all six commits since round 2 (320245b, 24fc674, 6e45c6a, 24e8bc1, a015137, b5aa75e) are signed off and have conventional subjects.
- **Tasks:** T001-T006 of `## Phase 1:` are ticked. The code changes since base touch only scripts/check-hygiene.mjs, scripts/supply-chain/workspace.mjs and the two test files. Everything else is under the feature directory.

## Test quality

- New since round 2 (320245b): one unit test in workspace.test.mjs:302.
  - It deep-equals the exact finding in a workflow and in package.json for the three substitution forms (ARCH-002), the three newline forms in a script value, and the YAML `\n`-escape workflow form (R2-01).
  - It checks that three rm-only cases stay clean in both places.
- `git diff 320245b..HEAD -- '*.test.mjs'` is empty: no test was weakened after the red commit.
- I found no skip, no `only`, no conditional assertion and no swallowed error.
- Missing cases: line continuation (ARCH-005) and YAML folding in workflow `run` values (R3-01).

## Checks run

| Command | Candidate SHA | Result |
|---------|---------------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 1` (rerun: the recorded check was for 24e8bc1) | b5aa75e387223a0f66c2679831fa56c9afcf5f59 | `fail`, head_exit 1. The same three `check-hygiene.mjs` tests fail at base and head (check-head.log:454, :766, :1035) because the worktree has no `yaml` (#63). The operator accepted this gap for phases 1-4 in writing (approvals.md row 2026-12-27T21:53:42Z, `tdd-gap-phases-1-4 accept`), so it is not a finding. Red commits phase, fix-1 and fix-2 each exit 1 as required. |
| `node --test scripts/supply-chain/workspace.test.mjs scripts/hygiene/security-age-exception.test.mjs` (clean worktree with dependencies) | b5aa75e387223a0f66c2679831fa56c9afcf5f59 | pass, 55/55 |
| `npm run test:scripts` (clean worktree with dependencies) | b5aa75e387223a0f66c2679831fa56c9afcf5f59 | pass, 731/731 |
| `npm run test:terminology` | b5aa75e387223a0f66c2679831fa56c9afcf5f59 | pass, 13/13, exit 0 |
| `npm run hygiene` (sync-check and check-hygiene, clean worktree) | b5aa75e387223a0f66c2679831fa56c9afcf5f59 | pass: exit 0, sync in step, 0 findings |
| `tooling/speckit/bin/architecture-check.sh phase-status 1` | b5aa75e387223a0f66c2679831fa56c9afcf5f59 | exit 2: 1 blocking (ARCH-005), none overruled, none for the operator. Digest bound above. |
| Boundary probes of `checkAgeOverrides`, plus a `yaml` parse and an `sh -c` run of the folded form (disposable, not committed) | b5aa75e387223a0f66c2679831fa56c9afcf5f59 | R3-01 reproduced, and ARCH-005's workflow form reproduced |
| Hygiene proof leg (`node scripts/gate-proof.mjs leg --gate hygiene`) | — | not run: the phase 1 plants arrive in phase 3 (T010) |
| CI on the pushed branch | — | not run: reviewers do not push or read CI state |

## Earlier findings

- **ARCH-002:** resolved. A `$(` or backtick before the path refuses the exemption (workspace.mjs:146). Red test: workspace.test.mjs:302, check-red-fix-2.log:2583. All three forms give one finding in a workflow and in a script at b5aa75e (tests pass).
- **ARCH-003:** resolved by 24e8bc1. The R12 contract line and the research R-02 row now read `pnpm [global options] config set …` and cite the operator decision. The change is non-behavioural, so no red test is needed.
- **R2-01:** resolved for what it named. A newline or carriage return ends rm's command, and any backslash before the path refuses the exemption (workspace.mjs:145-146). The same red test covers the `\n`, `\n ` and `\r\n` script forms and the YAML-escaped workflow form. The broader issue of line joining in workflow files remains, as ARCH-005 and R3-01.
- **ARCH-004, R2-02 (notes):** not changed, as the fix note says. They are restated as ARCH-004 and R3-02.
