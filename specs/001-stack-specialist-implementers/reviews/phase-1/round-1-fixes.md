# Phase 1 review round 1: fixes

Tested candidate: `9b7202bd8324b062c9e15541d82664f3ebb1d5f5`. Red commit: `5db6164ebf355a4dac9d1b12f4fbac8124cdee69`
(`red-commits` label `fix-1`, `red-fix-1.log`; the two new tests fail on their assertions).

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | fixed | `a trailing ".." or "." segment is refused before trailing punctuation is stripped (review R1-01)` in `tooling/speckit/test/phase-paths.test.mjs`: `` `crates/..` ``, `` `crates/kitty-core/..` ``, `` `specs/..` ``, `` `crates/x/.` ``, `` `crates/x/..)` ``, `in crates/..`, `in crates/..,` and `in crates/x/.;` are refused; sentence punctuation after a real name is still stripped | `tooling/speckit/bin/lib/phase-paths.mjs` `stripTrailing`: trailing `,.;:)` is stripped one character at a time, but never a dot of a last segment that is dots only, so `normalisePath` sees the token as written |
| R1-02 | disputed: not a defect of this phase's code, and not fixable within the implementer's scope. The three failing tests (`scripts/hygiene/cargo-pins.test.mjs`, `operator-id.test.mjs`, `rust-toolchain.test.mjs`) spawn `scripts/check-hygiene.mjs`, which needs the `yaml` package; the tdd-check worktree has no npm install (`setup_command` runs only `cargo fetch`), and the child's "Cannot find package" does not reach the test output, so `story-test.sh` counts them as assertion failures instead of skipped. They fail the same way at base and pass with dependencies installed. A pass needs either a check-environment change (`story-config.yml` `setup_command` or `story-test.sh`, outside this phase) or the operator's written acceptance; escalated to the coordinator. | none (environmental) | - |
| R1-03 | fixed | `a root-files read error names the file without an absolute path (review R1-03)` | `loadRootFiles` names the file repository-relative, or by its name alone outside the repository, and gives the error code instead of the system message that repeats the path |
| R1-04 | deferred: note, no change required (fails toward fewer paths, so routing falls back to Ivan) | - | - |
| R1-05 | deferred: note, no change required while no specialist pattern ends in `/*` | - | - |

One change to the round's own red test after the red commit: its positive case `at apps/x/.` contradicted R1-01 (a
`.` right after a `/` is a `.` segment, which must be refused). It now ends in `;`; the assertion that sentence
punctuation after a real name is stripped is kept, and every refusal case is unchanged.

Checks on the candidate: `node --test tooling/speckit/test/phase-paths.test.mjs` 18/18; `npm run test:scripts`
315/315, 0 skipped; `npm run hygiene` 0 findings; eslint on the two changed files clean. The full node suite in the
main checkout also fails in `scripts/contract/{check,cli,update}.test.mjs`, because the sandbox account name occurs
in a committed fixture; those files are untouched by this phase.
