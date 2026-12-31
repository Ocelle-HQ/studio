# Phase 2, review round 1: fixes

Review: [round-1.md](round-1.md). Red commit `cefe16a` (tests only), recorded by `red.sh 2 fix-1`
(`"tests_only": true, "red": true, "recorded": true, "exit_code": 1`, log [red-fix-1.log](red-fix-1.log)): the five
new tests fail by assertion (R2-05: exit 0 where 1 is expected; R2-07: a foreign `::error` line in the output; R2-08:
the summary still says "at least 14 days old"). The log's two other failures are the known `yaml`-less clean-worktree
failures of R2-02 (`cargo-pins.test.mjs`, `rust-toolchain.test.mjs`), not this round's tests.

Fix commit `9b41d1a` is the tested candidate.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R2-01 | deferred: operator decision (a), relayed by the orchestrator. A tooling issue (`tdd-check.sh` and scaffolds), fixed by missions 011/014; no change to this phase's code. | none | — |
| R2-02 | deferred: operator decision (a), relayed by the orchestrator. A tooling issue (no `yaml` in the runner's clean worktree), fixed by missions 011/014, plus the known supervisor flake (`crates/kitty-core/src/supervisor/mod.rs:705`); no change to this phase's code. | none | — |
| R2-03 | deferred: operator decision (a), relayed by the orchestrator. Waits on the `main` merge at `/ocelle-land` (triage 011); already in tasks.md § Landing condition. | none | — |
| R2-04 | deferred: operator decision (a), relayed by the orchestrator. Waits on the `main` merge at `/ocelle-land` (the `configFindings` API conflict, the hygiene proof leg, `Gate: all`); already in tasks.md § Landing condition. The `parseYaml` call in `configFindings` is not touched in this round. | none | — |
| R2-05 | fixed: operator decision (a). `checkFixAvailable` judges "fix available" on the recorded evidence and on the live OSV record and refuses when either shows an old patched release on the same line; a live-only finding says "(by the live record <id>; the recorded evidence does not show it)". The live record is read once per run (`liveAdvisory`, cached) and shared with `checkLiveRecord`, which still reports withdrawn, missing, unreadable or unsupporting live records, and still prints the "differs" line. A source under which the version is not itself patched is skipped here (the offline rule or `checkLiveRecord` reports it). Docs: docs/ci.md § Security age exceptions (Necessity and Who checks what bullets) and research R-11 now say the online gate judges necessity on both. spec.md is unchanged: its "(same rule, same evidence)" ties necessity to the evidence the patched rule uses, and online that rule already uses the live record, so it does not misstate the rule; plan.md and contracts/cli.md ("re-checks the patched-version rule and necessity") are also still accurate. | `check-online.test.mjs`: "fix available by the live record: recorded ranges narrower than the live record do not hide an old patched release (R2-05)" (the review's probe: recorded `[0, 1.2.5)`, live `[0, 1.2.0)`, `1.2.0` old; also asserts the "differs" line and one OSV read); "fix available: the recorded evidence still refuses when the live record shows no old fix" (the recorded-evidence check is kept, one refusal line) | scripts/supply-chain/check.mjs (`liveAdvisory`, `checkLiveRecord`, `checkFixAvailable`); docs/ci.md; specs/003-security-age-exceptions/research.md R-11 |
| R2-06 | fixed (wording only, no red test: not behavioural). docs/ci.md § Performance budgets: the `Gate: hygiene` row of run 50908245962 now says "crashed, exit 2 (not a measured run)" with its time pending; the text says why (the `parseYaml is not defined` crash from the `main` `configFindings` API conflict on the merge ref, exit 1 would be findings), that `Gate: eslint` still fails on the merge ref for the same conflict and is fixed at landing (tasks.md § Landing condition), and that the hygiene job time is pending the next green run. T037 drops the "runs to completion, so its time is valid" claim and the 21 s, and records the crash. | none | docs/ci.md; specs/003-security-age-exceptions/tasks.md (T037) |
| R2-07 | fixed. Narrowest sound point: the single line writer `out` in `main` (and the usage message on stderr) shows CR and LF as the visible text `\r` and `\n` (`oneLine`). Every line the script prints starts with its own prefix (`supply-chain:`, the deadline message, or the listing's `::warning title=security age exception::`, whose data is already escaped by `escapeData`), so once no CR or LF from OSV, a registry or an entry can break a line, no foreign text reaches a line start and `::` cannot begin a workflow command. The string itself stays visible on its line. Not changed: the stderr stack trace of an unexpected (internal) error, which is multi-line by nature, and the step summary, whose cells already strip CR, LF and `\|`. | `check-online.test.mjs`: "strings from the live record cannot print a workflow command (withdrawn, live id)", "strings from an entry cannot print a workflow command", "strings from the registry and from a helper refusal cannot print a workflow command" (every output line must be ours, no CR) | scripts/supply-chain/check.mjs (`oneLine`, `main`) |
| R2-08 | fixed. The Cargo age check counts crates whose index read could not be verified; the summary then says `cargo: N crates checked, F refused, U could not be verified` instead of "at least 14 days old". Exit 2 is unchanged. | `cargo-age.test.mjs`: "a crate whose index read failed is not counted as old: the summary says it could not be verified (R2-08)" | scripts/supply-chain/check.mjs (`cargoAgeCheck`) |
| R2-09 | no change (note, none required) | — | — |
| R2-10 | no change (note, none required) | — | — |
| R2-11 | no change (note, none required) | — | — |

## Checks on the tested candidate `9b41d1a`

| Command | Result |
|---|---|
| `node --test scripts/supply-chain scripts/gate-proof scripts/hygiene` | pass, 404/404, about 5 s |
| `pnpm test:scripts` | pass, 501/501 |
| `pnpm lint` | pass (exit 0) |
| `node scripts/gate-proof.mjs leg --gate supply-chain` | pass: `supply-chain proven (clean 0, planted 1)` |
| `node scripts/supply-chain/check.mjs --online` (real network) | pass, exit 0: "0 entries (no advisory lookup)", "cargo: 63 crates at least 14 days old" |
