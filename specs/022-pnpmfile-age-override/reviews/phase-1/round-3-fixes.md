# Phase 1, round 3 fixes

Fixed under the amended design of commit 5051470 (operator decision at gate "phase 1", option 2 "Drop the rm
exemption", which amends the SPEC-2-02 (a) answer; R12 widened per ARCH-004 as written in
`contracts/hygiene-findings.md`).

Red commit: 4a1f7616e45756bfc067ae9febe4089a15400a96 (`red.sh 1 fix-3`: tests only, red, recorded). The failures are
assertion errors on the missing behaviour (`+ []` against the expected finding): red-fix-3.log:2565 (widened R12),
:2608 (rm forms), :2639 (rm forms in the round-2 test), :2670 (line continuation and YAML folding). The fixture case in
`scripts/hygiene/security-age-exception.test.mjs` is skipped in the red.sh worktree because it has no `yaml` (#63,
operator gap accepted for phases 1-4, approvals.md row 2026-12-27T21:53:42Z). It failed locally at the red commit
with the same `+ []` assertion error, and it passes at the candidate.

Fix commit and tested candidate: 944549a97c098fb84643222e2bf99126b5d4110f.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| ARCH-005 | fixed (moot under the amendment): there is no rm exemption left to bypass. A `.pnpmfile.` path after a shell line continuation is a finding like any other mention. | workspace.test.mjs "a default pnpmfile path after a line continuation or in a folded YAML scalar is a finding (R13, ARCH-005, R3-01)": the tee and cp continuation forms in a workflow `run: \|` block and in a package.json script give one finding each | scripts/supply-chain/workspace.mjs: `RM_COMMAND` and `rmArgument` removed. `PNPMFILE_PATH` is matched over the whole line or script, with no exemption. |
| R3-01 | fixed (moot under the amendment): the folded `>`, `>-`, plain multi-line, double-quoted and single-quoted multi-line `run` values each give one finding on the rm line. The literal `run: \|` form is now a finding too, as contract R13 requires. | same test | same change |
| ARCH-006 | resolved by the amendment (note): the contract has no rm exemption, so code and contract agree. The contract amendment section says so. | none (note) | — |
| ARCH-004 | fixed, per the widened contract R12: config options between `config` and `set`, the `pnpm c` alias, and a single- or double-quoted option value with spaces. | workspace.test.mjs "pnpm config set of a pnpmfile key with config options, the c alias or a quoted option value (R12, ARCH-004)": 8 matching forms in a workflow and a script, with the whole span as the token. 7 non-matches stay clean: `pnpm c get pnpmfile`, `pnpm c set registry y`, `pnpm cx set …`, `pnpm run c set …`, `config … get`, a quoted value with another key, and `set pnpmfile` in a later segment. | scripts/supply-chain/workspace.mjs `r12Matches`: a word scanner over the set of live states replaces the R12 regex |
| R3-02 | not changed (note, none required). The widened R12 adds no super-linear case. A regex version of the widened pattern took 7.0 s on `pnpm ` + `-a config ` × 20,000 and 4.6 s on `pnpm config ` + `-g set ` × 20,000. The scanner prunes states it has already walked at a position, and it scans for the key once per segment, so these take 23 ms and 20 ms. `pnpm` + 20,000 spaces still takes about 310 ms, the same as before. | none | — |

Also updated, as the amendment requires (tasks.md phase 1 note, spec US3 scenario 9, SC-001):

- Every existing case that expected an rm form to be clean now expects one finding. This covers the round-1 and round-2 tests and the `quiet` lists in both test files.
- The round 1–3 bypass forms still assert one finding each: a redirect, a single `&`, a substitution, a newline, a continuation and YAML folding.
- No assertion was removed without a stronger replacement. In the quiet lists, the rm entries became finding assertions in the rm test, and the `clean` script became its own fixture case.

Not a finding: `pnpm lint` failed at b5aa75e because `lineHits` (workspace.mjs:80) had been unused since phase-1 commit b53fe0f. I removed that dead line in the fix commit so that the fast checks pass. It changes no behaviour.

## Checks run at the candidate

| Command | Result |
|---------|--------|
| `node --test scripts/supply-chain/workspace.test.mjs scripts/hygiene/security-age-exception.test.mjs` | pass, 57/57 |
| `pnpm test:scripts` | pass, 733/733 |
| `pnpm test:terminology` | pass |
| `pnpm lint` | pass |
| `pnpm hygiene` (sync-check and check-hygiene) | pass, 0 findings |
