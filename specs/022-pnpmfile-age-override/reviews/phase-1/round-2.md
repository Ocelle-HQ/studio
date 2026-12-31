---
phase: 1
round: 2
reviewer: reviewer-renata
verdict: changes_requested
base: e851eec8b901d91deffe0dd22004906d62b4a338
head: e217de4b7b4440558c9854d181a455f15118c917
tdd_check: fail
lenses: [security, ci-perf, docs-hygiene]
architecture_receipt: architecture-2.json
architecture_digest: sha256:bf1c40f3bca8b31f17a1edec0ffa91dbbb58676c1fb1e73bbd49631d35ec8abe
---

# Phase 1 review, round 2

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| ARCH-002 | blocking | scripts/supply-chain/workspace.mjs:141-145 | (Andy) The R13 rm exemption still covers a `.pnpmfile.` path that a command substituted inside rm's argument list writes, so a literal write of the default pnpmfile goes unreported. Such a path is an argument of cp, not of rm, and the contract does not exempt it. I reproduced it at e217de4: `rm -f a $(cp b .pnpmfile.cjs)` and the backtick form give no finding, both in a workflow and in a package.json script. | (Andy) Test first: red cases in workspace.test.mjs for `rm -f a $(cp b .pnpmfile.cjs)`, ``rm -f a `cp b .pnpmfile.cjs` `` and `rm -f "$(cp b .pnpmfile.cjs)"`, one finding each in a workflow and in a package.json script, while the existing clean rm cases stay clean. Then also refuse the exemption when `$(` or a backtick comes before the path in rm's command. |
| ARCH-003 | blocking | specs/022-pnpmfile-age-override/contracts/hygiene-findings.md:25; research.md:78 | (Andy) The approved contract no longer describes R12 as the code enforces it. The operator decided to widen R12 to pnpm global options before `config` (approvals.md row 2026-12-27T21:53:42Z), but the contract and research R-02 still read `pnpm config set [flags] …`. Phases 3 and 4 take their plants and docs wording from the contract. | (Andy) Planner Pim updates the R12 line of contracts/hygiene-findings.md and the R-02 matcher row of research.md to the approved form, citing approvals.md, so that code, contract and the phase 3-4 inputs agree. No code change. |
| R2-01 | blocking | scripts/supply-chain/workspace.mjs:141-145,148-157,169-172,205-207 | A third bypass of the R13 rm exemption: a newline inside one command string. A package.json script value is checked as one string (workspace.mjs:206). `segments` splits only at `&&`, `\|\|`, `;` and `\|`, and `RM_COMMAND` is anchored at the start of the whole string. So the script `"rm -f a\ncp b .pnpmfile.cjs"` (JSON `\n`, a real newline after parsing) gives no finding. The same happens with `"rm -f a\n cp b .pnpmfile.cjs"` and `"rm -f a\r\ncp b .pnpmfile.cjs"`. A workflow step `run: "rm -f a\ncp b .pnpmfile.cjs"` also gives none: in a YAML double-quoted scalar `\n` is a newline, but the line scanner sees one line that starts with rm. Probed at e217de4, outside the tree. The shell runs the second line as its own command, so `.pnpmfile.cjs` is the destination of cp. Contract R13 (contracts/hygiene-findings.md:27-29) exempts only an argument of rm "in the same command segment (up to `&&`, `\|\|`, `;`, `\|` or the end of the line)", and FR-003 counts a cp destination as a write. The defect was already there in round 1, under the old unanchored `RM_COMMAND`. I missed it then. | Red cases first in workspace.test.mjs: a package.json script `rm -f a\ncp b .pnpmfile.cjs` (and the `\r\n` form), and a workflow step `run: "rm -f a\ncp b .pnpmfile.cjs"`, each giving one finding on `.pnpmfile.cjs`. The existing clean rm cases must stay clean. Then end rm's command at a real newline (and a carriage return) for the exemption. Also refuse the exemption when the text before the path in rm's command holds a backslash escape that YAML or the shell can turn into a command break (at least `\n`), or more simply any backslash. |
| ARCH-004 | note | scripts/supply-chain/workspace.mjs:124 | (Andy) R12 is still as narrow as its wording in three forms: flags between `config` and `set` (`pnpm config --location project set pnpmfile y`), the alias `pnpm c set`, and a quoted global-option value that holds a space (`pnpm -C "a b" config set pnpmfile y`). Each gives no finding. | (Andy) Optional: when ARCH-003 updates the contract, decide whether these forms belong to R12. If they do, add red cases first. Otherwise leave them as residual risk. |
| R2-02 | note | scripts/supply-chain/workspace.mjs:136-137 | R1-05 still holds: `pnpm` followed by 20,000 spaces takes about 306 ms. The new R12 pattern adds no new super-linear case: `pnpm ` + `-a b ` × 20,000 takes 5 ms and `-a ` × 20,000 takes 2 ms. | None required. |

## Contract fidelity

- The round-1 fixes (e83b77c) map to contract R13 and the R12 operator decision:
  - `rmArgument` (workspace.mjs:141-145) exempts a `.pnpmfile.` path only when rm is the command word of its command (`RM_COMMAND`, anchored), no `<` or `>` comes before the path, and nothing follows a single `&`. That closes ARCH-001 and R1-01.
  - The widened R12 pattern (workspace.mjs:123-124) accepts global options before `config`, as the operator decided in approvals.md row 2026-12-27T21:53:42Z.
- Departures: substitutions (ARCH-002) and newlines inside one command string (R2-01) still count as rm arguments. The contract text for R12 lags the code (ARCH-003).
- Boundary probes at e217de4 (a disposable script outside the tree that imports `checkAgeOverrides`):
  - Refused as expected: `rm -f a; cp b .pnpmfile.cjs` and `rm -f a 2>&1 .pnpmfile.cjs`.
  - Clean as expected: `rm -f .pnpmfile.cjs` in a workflow and in a script.
  - Wrongly exempt: see ARCH-002 and R2-01.
- Producers and consumers did not change since round 1: `rmArgument` is module-private, the two exports keep check-hygiene.mjs as their only consumer, and the message forms did not change.

## Constitution and lenses

- **security:** the R13 exemption is still wider than the contract in two places (ARCH-002, R2-01). Each lets a workflow or package.json script write the default pnpmfile without a finding, and this phase exists to close those routes. R12 now covers global options before `config`.
- **ci-perf:** I timed `node scripts/check-hygiene.mjs` three times each in clean worktrees on this machine. Base e851eec took 5.66-5.74 s and head e217de4 took 5.86-5.91 s, about 0.2 s (4 %) more. No required check was added, skipped or loosened.
- **docs-hygiene / VII:**
  - The new code comments and test cases hold no absolute or sandbox paths.
  - I regenerated the evidence logs (tdd-check.sh at e217de4). They hold only `<tmp>` placeholders: a grep for home, root and scratch prefixes finds none.
  - The contract drift is ARCH-003.
- **VIII:**
  - Red commit 8e86d05 holds tests only and is signed off. It is listed in `red-commits` as `fix-1`.
  - red-fix-1.log:2559 and :2602 fail with assertion errors on the missing behaviour (`+ []` against the expected finding), not with setup errors.
- **X:** the fix commits are signed off and have conventional subjects.

## Test quality

- New since round 1 (8e86d05): two unit tests in workspace.test.mjs.
  - The first covers R12 after global options. It deep-equals the exact finding in a workflow and in package.json, and checks two clean cases.
  - The second covers the rm command word, a redirect, a single `&`, and rm's own arguments staying clean after sudo, an env assignment and `&&`, and in a multi-line `run: |` block.
- `git diff 8e86d05..HEAD -- '*.test.mjs'` is empty: no test was weakened after the red commit.
- I found no skip, no `only`, no conditional assertion and no swallowed error.
- Missing cases: substitution (ARCH-002) and newline in one command string (R2-01).

## Checks run

| Command | Candidate SHA | Result |
|---------|---------------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 1` (rerun: the recorded check was for 6844239) | e217de4b7b4440558c9854d181a455f15118c917 | `fail`, head_exit 1. The same three `check-hygiene.mjs` tests fail at base and head (check-head.log:454, :766, :1035) because the worktree has no `yaml` (#63). The operator accepted this gap for phases 1-4 in writing (approvals.md row 2026-12-27T21:53:42Z, `tdd-gap-phases-1-4 accept`), so it is not a finding. Red commits phase and fix-1 both exit 1 as required. |
| `node --test scripts/supply-chain/workspace.test.mjs scripts/hygiene/security-age-exception.test.mjs` (clean worktree with dependencies) | e217de4b7b4440558c9854d181a455f15118c917 | pass, 54/54 |
| `test:scripts` body (`node --test scripts/hygiene … tooling/speckit/test/architecture-gates.test.mjs`, clean worktree with dependencies) | e217de4b7b4440558c9854d181a455f15118c917 | pass, 730/730 |
| `test:terminology` body (`node scripts/terminology.mjs && node --test scripts/terminology.test.mjs scripts/drift-story-catalogue.test.mjs`) | e217de4b7b4440558c9854d181a455f15118c917 | pass, 13/13 |
| `npm run hygiene` body (`node tooling/speckit/bin/sync-check.mjs && node scripts/check-hygiene.mjs`, clean worktree) | e217de4b7b4440558c9854d181a455f15118c917 | pass: sync exit 0, hygiene 0 findings |
| `tooling/speckit/bin/architecture-check.sh phase-status 1` | e217de4b7b4440558c9854d181a455f15118c917 | exit 2: 2 blocking (ARCH-002, ARCH-003), none overruled, digest bound above |
| Boundary probes of `checkAgeOverrides` (disposable, not committed) | e217de4b7b4440558c9854d181a455f15118c917 | ARCH-002 and R2-01 reproduced |
| Hygiene proof leg (`node scripts/gate-proof.mjs leg --gate hygiene`) | — | not run: the phase 1 plants arrive in phase 3 (T010) |
| CI on the pushed branch | — | not run: reviewers do not push or read CI state |

## Earlier findings

- **ARCH-001:** resolved. `RM_COMMAND` is now anchored to the command word, and `rmArgument` refuses a path after `<` or `>` (workspace.mjs:141-145). Red test: workspace.test.mjs "exempt only as an argument of the rm command itself", red-fix-1.log:2602. `echo rm > .pnpmfile.cjs` and `rm -f a > .pnpmfile.cjs` each give one finding at e217de4 (tests pass).
- **R1-01:** resolved. `rmArgument` starts rm's command after the last `&`. `rm -f a & cp b .pnpmfile.cjs` and `rm -f a &cp b .pnpmfile.cjs` are red cases in the same test and give a finding at e217de4.
- **R1-02:** resolved by the operator's written acceptance of the #63 gap (approvals.md row 2026-12-27T21:53:42Z). tdd-check still reads `fail` for that reason alone.
- **R1-03 (note):** the operator chose to widen the matcher, and the code now does. Red test: red-fix-1.log:2559. The contract text was not updated (ARCH-003).
- **R1-04, R1-05 (notes):** not changed, as the fix note says. R1-05 is restated as R2-02.
