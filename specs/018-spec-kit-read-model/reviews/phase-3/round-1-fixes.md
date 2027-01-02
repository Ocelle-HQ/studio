# Phase 3, review round 1: fixes

Red commit `368cc29` (tests only), recorded by `red.sh 3 fix-1` (`red-commits` line `fix-1`, log `red-fix-1.log`,
exit 1). Exactly the five new cases failed, each on an assertion and not on a load error:

- `no-copy.test.mjs` "the ticked stock checklist ... does not fail (review R1-02)": exit 1, a 310-character body copy
  of the ticked checklist;
- `no-copy.test.mjs` "the checkbox state hides no body copy ... (review R1-02)": exit 0 where a copy exists (ticked
  against unticked task lines);
- `no-copy.test.mjs` "as a command: git comes from a fixed location, never from PATH (SonarCloud S4036)": exit 2,
  `the git on PATH ran`;
- `no-parse.test.mjs` "git comes from a fixed location, never from PATH (SonarCloud S4036)": `GIT_LOCATIONS` not
  exported;
- `generate.test.mjs` "every sort in the spec-kit-contract modules names its comparator (SonarCloud S2871)": the five
  bare `.sort()` calls.

Fix commits: `8291c4c` (code and PROVENANCE.md), `f8d64e4` (measurements and the T038 tick). Tested candidate: `8291c4c`
(the commits after it change only `tasks.md` and files under `reviews/phase-3/`).

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | fixed: CI run 53108260502 at `749ae47` (same code as the review candidate `ba9a15b`), 24/24 green, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck: `contract` job 207 s (+9 s over the base job's 198 s; the relay gives the job, not the step alone), `proof (contract)` 357 s (-93 s from 450 s, budget +70 s), `proof (rust)` 148 s. No budget is exceeded, so nothing goes to the operator. T038 ticked after its local checks passed on `8291c4c`. Not a behaviour defect, so no red test. | none (evidence) | `reviews/phase-3/measurements.md` § "CI, phase 3"; `tasks.md` T038 |
| R1-02 | fixed, operator answer A: no-copy reads every ticked list checkbox (`- [x]`, `- [X]`, also `*` and `+` items) as the stock `- [ ]` on every side (corpus, Studio, stock set) before the comparison, so the ticked stock checklist is stock text. The length is kept, so run lengths are unchanged. A ticked copy of unticked Studio lines is still a finding. contracts/no-copy.md and R12 are unchanged. The per-item results in the raw checklists stay. Without them, a replay still fails: the agent fills in the header line `**Feature**: [spec.md](../spec.md)`, which is not stock (the prompt holds `[Link to spec.md]`), and every Studio checklist holds it too, so that line plus the stock items is a shared run of about 234 characters. I probed this in a disposable worktree: the notes stripped from the five raw checklists gave 15 findings before the fix and 5 after, all 234 or 235 characters, against `specs/005-rust-crate-rename`. PROVENANCE.md now says the results are the agent's output, that they stay, and why a replay keeps them. Making the filled-in header stock as well would go beyond answer A, so it is left for the operator (see the report). | `no-copy.test.mjs`: "the ticked stock checklist, in a raw tree and in specs/*/checklists/requirements.md, does not fail (review R1-02)" (ticked, an `[X]` and CRLF on the Studio side, with a flagged control), "the checkbox state hides no body copy: a ticked copy of unticked Studio task lines is still found (review R1-02)" | `scripts/spec-kit-contract/no-copy.mjs` (`uncheck`, `normalize`, the Studio and stock-set scans); `contracts/spec-kit/fixtures/PROVENANCE.md` § Generation |
| R1-03 | none required (note) | none | - |
| R1-04 | deferred: note only; a sentence in contracts/no-copy.md is a contract change, and answer A keeps that file unchanged | none | - |
| R1-05 | deferred: note only; matches contracts/no-copy.md § Sides | none | - |
| R1-06 | deferred: note only; the operator may choose a neutral placeholder path | none | - |
| R1-07 | deferred: note only; needs access to `github/spec-kit` to diff the licence text | none | - |
| R1-08 | none required (note) | none | - |
| Sonar S2871 | fixed: the four sorts in `check.mjs` (lines 121, 181, 200, 209) and the one in `no-parse.mjs` (line 69, and the tree sort next to it) use `byCodeUnit` from `generate.mjs`. That is the default order, so the output is byte-identical (`pnpm contract:generate` leaves the tree clean, and the no-parse and check outputs did not change). | `generate.test.mjs`: "every sort in the spec-kit-contract modules names its comparator (SonarCloud S2871)" | `scripts/spec-kit-contract/check.mjs`, `scripts/spec-kit-contract/no-parse.mjs` |
| Sonar S4036 | fixed: `no-parse.mjs` exports `GIT_LOCATIONS` (`/usr/bin/git`, `/usr/local/bin/git`, `/opt/homebrew/bin/git`, `/bin/git`, as in `tooling/speckit/bin/route-implementer.mjs`) and runs the first that exists. If none exists, `trackedFiles` throws and the CLI fails closed with exit 2. `no-copy.mjs` drops its own copy and uses no-parse's `trackedFiles`. No spawn needed PATH. Both spawns were git, and the tests already start node by `process.execPath`. | `no-parse.test.mjs` and `no-copy.test.mjs`: "git comes from a fixed location, never from PATH (SonarCloud S4036)" (a PATH that holds only a failing git) | `scripts/spec-kit-contract/no-parse.mjs`, `scripts/spec-kit-contract/no-copy.mjs` |

## Checks on `8291c4c`

Local: 4 vCPU Linux container, Node v22.24.0 (the repository pins 22.22.2).

| Command | Result |
|---|---|
| `pnpm contract:generate`, then `git status` | exit 0, clean |
| `pnpm contract:check` | exit 0; `validated 138 documents`; `no-copy: 0 findings (294 corpus files, 1736 Studio files, 189 stock-set files)`; `no-parse: 0 findings (4473 files searched, 6 raw trees)` |
| `pnpm test:contract` | exit 0; 462 tests, 462 pass |
| `pnpm hygiene` | exit 0; in sync; `hygiene: 0 finding(s)` |
| `pnpm test:scripts && pnpm test:terminology` | exit 0; 1624 pass; 15 pass |
| `pnpm lint` | exit 0 |
| `cargo test -p studio-core --test spec_kit_wire --frozen` | exit 0; 8 passed |
| `node scripts/gate-proof.mjs local --only contract` | exit 0; `gate-proof: contract ok (planted exit 1, 258661 ms)`, 4 min 21 s wall |
