---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: e851eec8b901d91deffe0dd22004906d62b4a338
head: d8b4068116c84304c0be08f18fa9cbf8dba1e1ec
tdd_check: fail
lenses: [security, ci-perf, docs-hygiene]
architecture_receipt: architecture-1.json
architecture_digest: sha256:32e82c7a89bf8b3a1f84c8d0d05af60b124207ef96d945a246b2590a5b910d30
---

# Phase 1 review, round 1

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| ARCH-001 | blocking | scripts/supply-chain/workspace.mjs:138,163-167 | (Andy) R13's rm exemption is broader than the approved contract. A `.pnpmfile.` path is exempt whenever `rm ` appears anywhere earlier in its command segment, not only when it is an argument of an rm command, so a literal write of the default pnpmfile in a workflow, action or package.json script goes unreported (`echo rm > .pnpmfile.cjs`, `printf 'x // rm ' > .pnpmfile.cjs`). I reproduced both, and also `rm -f a > .pnpmfile.cjs`: each gives no finding. | (Andy) Test first: red cases in workspace.test.mjs for an rm word that is not the command (`echo rm > .pnpmfile.cjs`, a quoted `rm ` before a redirect to `.pnpmfile.cjs`), one finding each, while `rm -f .pnpmfile.cjs`, `rm -f old .pnpmfile.cjs` and `sudo rm -f .pnpmfile.cjs` stay clean. Then exempt the path only when rm is the command word of its segment (at the segment start after whitespace, optionally after env assignments or sudo) and the path comes after no redirect operator. |
| R1-01 | blocking | scripts/supply-chain/workspace.mjs:135,141-150,163-167 | A second bypass of the same exemption that Andy's remedy would not close: `SEGMENT_BREAK` does not split at a single `&` (background operator), so in `rm -f a & cp b .pnpmfile.cjs` the path is the destination of `cp`, not an argument of rm, yet it gives no finding (probe at d8b4068: `[]`). The contract (contracts/hygiene-findings.md, R13) exempts only a path that "is an argument of an rm command"; FR-003 (spec.md:230-231) names a `cp` destination as a write. Even when rm is the command word of the line's first segment, the path here belongs to another command. | Red case first in workspace.test.mjs: `rm -f a & cp b .pnpmfile.cjs` (and a newline-free `rm -f a &cp b .pnpmfile.cjs`) give one finding on `.pnpmfile.cjs`. Then end the rm command's argument list at a single `&` too, for the rm exemption at least (the bare `--config` segment rule may keep its contract boundaries), so that only rm's own arguments are exempt. |
| R1-02 | blocking | specs/022-pnpmfile-age-override/reviews/phase-1/tdd-check.json | `tdd-check.sh 1`, rerun at HEAD d8b4068 because the recorded check was for b53fe0f, reports `status: fail`, problem "tests fail at HEAD (exit 1)". The three failing tests (check-head.log:454 cargo-pins, :766 end-to-end exception scan, :1035 rust-toolchain) spawn `check-hygiene.mjs`, which needs `yaml`, and the worktree has no `node_modules`. The same three fail in check-final-tests-on-base.log, and the log skips `security-age-exception.test.mjs` for the same reason (check-head.log:1081). This is the known tooling gap #63 that tasks.md names. It is not a defect of this phase, but the recorded check fails, and no operator has accepted in writing that this gap does not block. | Either the operator accepts the #63 gap in writing for this phase, or the tooling gives the tdd-check worktree its dependencies, and `tdd-check.json` passes at the fix head. |
| R1-03 | note | scripts/supply-chain/workspace.mjs:123 | R12 matches only `pnpm config set` with nothing between `pnpm` and `config`. So `pnpm --dir x config set pnpmfile y` (and `-C x`) gives no finding (probe: `[]`). The approved contract and research R-02 spell the form `pnpm config set [flags] …`, so the code follows them. FR-003 says "a `pnpm config set` argument", though, and a pnpm global option before `config` is still that command. | Operator decision: widen R12 to allow pnpm global options before `config` (with a red case), or record this as accepted residual risk. Not blocking: the approved contract defines the boundary. |
| R1-04 | note | scripts/supply-chain/workspace.test.mjs:244-253 | The R12 cases check the token with a loose regex (`'[^']*key'`), not the exact matched text. Every other route deep-equals the exact finding. | Optional: pin the exact R12 token, as the other routes do. |
| R1-05 | note | scripts/supply-chain/workspace.mjs:136 | `PNPM_INSTALL` is super-linear on pathological input: a line of `pnpm` followed by 20,000 spaces takes about 314 ms (other long lines take about 1-3 ms). Real files are nowhere near this, and the hygiene wall time did not change measurably (see Checks run). | None required. |

## Contract fidelity

- FR-001 / R1-R2, `checkPnpmfiles` (workspace.mjs:92-99): segment test `^\.pnpmfile\.` with any case, `node_modules` skipped, no content read, message word for word as the contract. Matches. Fed from the `git ls-files` list in check-hygiene.mjs:289.
- FR-002 / R3-R5, `checkWorkspaceHookKeys` (workspace.mjs:108-113): plain objects only, `Object.hasOwn`, never throws, exact camelCase keys only. Matches. Wired for the root workspace only when it parsed (check-hygiene.mjs:269-271) and for every other listed `pnpm-workspace.yaml` outside `node_modules` with `parseDocument(…, { merge: true })`. Not YAML gives the contract's message (check-hygiene.mjs:273-288; research R-03).
- FR-003 / R6-R14 in `checkAgeOverrides` (workspace.mjs:118-178, 188-216): flags, variables, `.npmrc` keys, `pnpm config set`, bare `--config` per pnpm add/install/i segment, key words, default-pnpmfile paths and config-location routes, with longest-span overlap resolution and token-only messages. These agree with the contract table and its message forms. Two departures: the rm exemption (ARCH-001, R1-01). R12 is narrower than the FR-003 wording but as wide as the contract (R1-03).
- FR-006: every new message starts with `age override: `. FR-007 / Design 5: no exception, variable or flag is read on these paths. Confirmed by reading and by the FR-007 fixture test.
- FR-011: the existing workspace findings are unchanged for a missing, empty or comments-only root workspace (fixture test). The existing age-setting messages and the FINDING output format are unchanged.
- Producer and consumer agree: the two new exports have one consumer, check-hygiene.mjs, and no output is dropped (`add` copies `file`, `line` and `message`).
- Boundary probes, run in a disposable worktree and not committed. Refused as expected: `npm rm x && cp a .pnpmfile.cjs`, `cp a $(echo .pnpmfile.cjs)`, backtick form, `env npm_config_pnpmfile=x pnpm i`, `--config.pnpmfile=x`, `pnpm -C x install --pnpmfile y`, `Home=x pnpm i` (case-insensitive, as the contract says). Wrongly exempt: see ARCH-001, R1-01 and R1-03.

## Constitution and lenses

- VII / docs-hygiene: the new code comments and test fixtures hold no absolute or sandbox paths. Fixtures use `mkdtempSync(tmpdir())` at run time. The regenerated evidence logs hold only `<tmp>` placeholders (grep for home, root and temp prefixes: none). No private references or personal data. Issue references (#63, #139) appear only in tasks.md, as named gaps.
- VIII: red commit 8a271bf is tests-only and signed off. Its new unit tests fail on missing exports, which are assertion failures (red-phase.log:2517-2938). The fixture tests (skipped in the recorded red logs for lack of `yaml`) I ran myself at 8a271bf with dependencies present: 9 of 9 new cases fail with assertion errors, and the 9 old cases pass. The one post-red test change (b53fe0f, workspace.test.mjs R13 path case) replaces a broken regex with an exact `deepEqual` and adds a case. It is stricter, and the commit body gives the reason.
- X: every phase commit is signed off with a conventional subject.
- security: the rule closes the hook routes with no allowance path. Two contract-level bypasses of the R13 rm exemption remain (ARCH-001, R1-01). The pnpm pin tripwire (Design 9) is present and passes.
- ci-perf: `node scripts/check-hygiene.mjs` wall time, three runs each, is base e851eec 6.5-7.1 s and head d8b4068 6.2-8.0 s: no measurable change. No required check was added, skipped or loosened in this phase. Running checks before pnpm is phase 2.

## Test quality

- 18 new unit cases (workspace.test.mjs) and 9 new fixture cases through the real script (security-age-exception.test.mjs). They cover R1-R14, the no-finding forms, overlap, one finding of each kind on one line, token-only messages, FR-007 (exceptions entry and variables) and FR-011. Every assertion is exact (`deepEqual`) except R12's token (R1-04). There is no skip, no `only`, no conditional assertion and no swallowed error. Titles and passing output assemble rule strings from parts, as the proof leg requires.
- Missing tests are tracked by the blocking rows: an rm word that is not the command, a redirect after rm, and `&` after rm.

## Checks run

| Command | Candidate SHA | Result |
|---------|---------------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 1` | d8b4068116c84304c0be08f18fa9cbf8dba1e1ec | `fail`: head_exit 1, the #63 worktree gap, same 3 failures on base (R1-02) |
| `node --test scripts/supply-chain/workspace.test.mjs scripts/hygiene/security-age-exception.test.mjs` (worktree with dependencies) | d8b4068116c84304c0be08f18fa9cbf8dba1e1ec | pass, 52/52 |
| `node --test scripts/hygiene/security-age-exception.test.mjs` at the red commit (worktree with dependencies) | 8a271bfee1b0bb13f97e7ea00fa400ae5cae71ad | red as required: 9 new cases fail on assertions, 9 old cases pass |
| `pnpm test:scripts` (checkout at HEAD; only uncommitted review logs differ) | d8b4068116c84304c0be08f18fa9cbf8dba1e1ec | pass, 728/728 |
| `pnpm test:terminology` | d8b4068116c84304c0be08f18fa9cbf8dba1e1ec | pass |
| `npm run hygiene` body (`node tooling/speckit/bin/sync-check.mjs && node scripts/check-hygiene.mjs`, clean worktree) | d8b4068116c84304c0be08f18fa9cbf8dba1e1ec | pass, sync in order, 0 findings (SC-003) |
| `tooling/speckit/bin/architecture-check.sh phase-status 1` | d8b4068116c84304c0be08f18fa9cbf8dba1e1ec | exit 2, 1 blocking finding (ARCH-001), none overruled |
| Hygiene proof leg (`node scripts/gate-proof.mjs leg --gate hygiene`) | — | not run: the phase 1 plants arrive in phase 3 (T010) |
| CI on the pushed branch | — | not run: reviewers do not push or read CI state |

## Earlier findings

None: this is round 1.
