# Phase 2, review round 4: fixes

Review: [round-4.md](round-4.md) (operator round at landing). Red commit `d12e6e7` contains tests only. `red.sh 2 fix-4`
recorded it (`"tests_only": true, "red": true, "recorded": true, "exit_code": 1`, log [red-fix-4.log](red-fix-4.log)).
That run's clean worktree has no `node_modules`, so it skips `scripts/hygiene/security-age-exception.test.mjs`
("Cannot find package 'yaml'"). Its failures are the known `yaml`-less clean-worktree failures of the hygiene script
tests (`cargo-pins`, `operator-id`, `rust-toolchain`), as in rounds 1 and 2. They are not this round's tests. For the
right reason, [red-fix-4-checkout.log](red-fix-4-checkout.log) runs the same file in the installed checkout at
`d12e6e7`. All 8 tests fail there with `hygiene: fail closed: parseYaml is not defined`.

Fix commit `808abfc` is the tested candidate. `a754fc4` adds only the red evidence. Run 51049836905 (PR #92 at
`a754fc4`, pull request event on the merge with `main`) passed all 24 `ci.yml` jobs.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| L-01 | fixed. `configFindings(root, files, yaml)` now passes `main`'s `yaml` module to `securityAgeExceptionFindings`, which parses `pnpm-workspace.yaml` as `checkLockfile` (#55) parses `pnpm-lock.yaml`: `yaml.parseDocument(text, { merge: true })`, then `toJS()`. A document with errors, or a `toJS()` that throws, is the rule's existing "pnpm-workspace.yaml is not YAML" finding. Plain `yaml.parse` was not used: it leaves `<<` unresolved, so an exclusion behind a merge key would pass hygiene while pnpm's reader applies it (checked by swapping it in: the merge-key test then fails). Anchors, aliases and merge keys in the workspace are not refused as the lockfile's are: the contract does not ask for it. | `scripts/hygiene/security-age-exception.test.mjs`: "an age override in pnpm-workspace.yaml is reported, not a fail closed, on the merged hygiene API"; "an exclusion or an age value behind a << merge key is checked like a written one"; "a pnpm-workspace.yaml that is not YAML is a finding of the rule, not a fail closed". Red commit `d12e6e7`, logs red-fix-4.log and red-fix-4-checkout.log | scripts/check-hygiene.mjs (`configFindings`, `securityAgeExceptionFindings`) |
| L-02 | fixed. On `808abfc`, `pnpm hygiene` reports 0 findings: triage 011's operator-id exception from `main` covers the record paths. `node scripts/gate-proof.mjs leg --gate hygiene` is proven (clean exit 0, all 23 plants matched, including the two plants of this feature and `main`'s three operator-id plants, 135 s locally). In run 51049836905, `Gate: hygiene` and `Gate: proof (hygiene)` passed. tasks.md § Landing condition items ticked. | none (a check, not a behaviour change; L-01's red test covers the behaviour) | tasks.md § Landing condition |
| L-03 | fixed. From run 51049836905 (PR #92 at `a754fc4`, checks API): `all` wall clock 342 s (5 min 42 s), 1686 s over 24 jobs (about 28.1 job-minutes), hygiene job 30 s, hygiene proof leg 105 s (23 plants). The supply-chain figures from run 50908245962 are kept. Docs only, no red test. | none (docs) | docs/ci.md § Performance budgets; tasks.md T037 |

## Checks on the tested candidate `808abfc`

| Command | Result |
|---|---|
| `pnpm install --frozen-lockfile` | up to date |
| `pnpm hygiene` | 0 findings |
| `node scripts/gate-proof.mjs leg --gate hygiene` | pass: `hygiene proven (clean 0, planted 1)`, 23 of 23 plants matched |
| `pnpm test:scripts` | pass, 550/550 |
| `pnpm lint` | pass (exit 0) |
| `node --test scripts/supply-chain scripts/gate-proof scripts/hygiene` | pass, 453/453 |
| `node scripts/gate-proof.mjs leg --gate supply-chain` | pass: `supply-chain proven (clean 0, planted 1)` |
| `node scripts/gate-proof.mjs coverage` | ok |
| CI run 51049836905 (at `a754fc4`) | success, 24 of 24 `ci.yml` jobs |
