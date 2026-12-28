---
phase: 7
round: 4
reviewer: reviewer-renata
verdict: changes_requested
base: 4ee5cd979057909b6f903e0f6b74ee06bde7a121
head: f1f53498e747436b066fa543e6bd668b6a6985c3
tdd_check: fail
lenses: [security, docs-hygiene, rust-host]
---

# Phase 7 review, round 4

This round reviews the fix for OP-01 to OP-04, the blocking findings of the operator's landing round 3 (SonarCloud
S2871, S4036 and S8786). It covers red commit `efe5325`, fix commit `d2b3f87`, the fix note `9729cfe` and the evidence
commit `f1f5349`. All four OP findings are resolved as the fix note says. I found no blocking finding in the code.

The verdict is still `changes_requested` because the automatic red/green check is `fail`. The skill makes each
tdd-check problem a blocking finding, and `verdict.sh:47` rejects an approval with `tdd_check: fail`. Both problems
come from the environment, and the operator has accepted both in writing:

- `approvals.md:12` (`tdd-gap-phases-2-8 accept`) covers the three hygiene tests that fail because the check worktree
  has no `yaml`.
- `approvals.md:13` (`tdd-gap-merge-artifact-landing accept`) covers the base lane exiting 2 on landing fixes.

The implementer has nothing to change. The operator decides at the escalation gate, as for phases 1, 3 and 5 at this
landing.

The candidate is `f1f5349`. Its code is the code of `d2b3f87`: `9729cfe` and `f1f5349` only change files under
`reviews/phase-7/` (`git diff --stat d2b3f87 9729cfe`, and `git show --stat f1f5349`).

The lenses come from `node tooling/speckit/bin/review-plan.mjs phase 7` (exit 0): class `governance-security`, areas
`security` and `docs-hygiene`, `stack_lenses: [rust-host]`, `dropped_areas: []`. `rust-host` is new since round 2. The
`main` merges bring `Cargo.toml` into `git diff <base>..HEAD`; the phase's own commits change no Rust file. Plan
decision I1 still holds: the branch has no `docs/governance/` directory, and no scorecard or snapshot was created or
run against the repository. `tooling/speckit/bin/architecture-check.sh required` prints `{"applicable":false}`, so this
round binds no Architect Andy receipt.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R4-01 | blocking | red-first | security | specs/001-stack-specialist-implementers/reviews/phase-7/tdd-check.json | The committed file had `head` `9729cfe`, not HEAD, so I re-ran `tdd-check.sh 7` on `f1f5349`. It returns `status: fail` with two problems. Problem 1 is "tests fail at HEAD (exit 1)". The only failures in `check-head.log` are `cargo-pins.test.mjs` (line 565), `operator-id.test.mjs` (line 848) and `rust-toolchain.test.mjs` (line 1080). These are the `yaml`-dependent hygiene tests: the check worktree has no npm dependencies, so the `yaml` suites are skipped (lines 14-16). In the main checkout `npm run test:scripts` passes 911/911. Problem 2 is "final tests on base: unusable red evidence (exit 2)". Test files that came in through the `main` merges import modules that do not exist at base, for example `scripts/supply-chain/*.test.mjs` (`check-final-tests-on-base.log`:1552 onwards). All three red commits exit 1 (`phase`, `fix-1`, `fix-3`), and `cargo test` passes in the check worktree (`check-head.log`:5732). The operator has accepted the first gap (`approvals.md:12`, `tdd-gap-phases-2-8`) and the second (`approvals.md:13`, `tdd-gap-merge-artifact-landing`). | No code change. The operator decides at the escalation gate whether the recorded acceptances cover this round. The environment fix is mission 014 phase 1 (#63). |
| R4-02 | note | security | security | tooling/speckit/bin/landing-record.mjs:44, :47; tooling/speckit/bin/profile-scorecard.mjs:231, :528, :609 | I could not check here whether SonarCloud's quality gate on PR #96 now passes. Each location named in OP-01 to OP-04 now uses an absolute binary, the explicit compare or the new regex, and eslint is clean. Round 3's plan allowed "one NOSONAR where the code already uses a fixed binary"; none was added, and no OP row requires one. | None for this phase. Confirm the SonarCloud gate on the PR at landing. |
| R4-03 | note | red-first | security | specs/001-stack-specialist-implementers/reviews/phase-7/red-fix-3.log:3861, :4189, :4216, :4243 | Four of the seven new tests failed at red because the scripts had no exported `cli` and ran their top-level code on import. The tests are: the two "no git in the fixed locations" refusals, the null-`gh` refresh test and the regex test. They fail with exit 2 (`usage` or `not inside a git repository`), not with the missing behaviour. For the refusals and the null-`gh` test, the missing entry point is part of the missing behaviour. The regex test's timing assertion never ran at red. I checked it myself (Contract fidelity): the old `/^([a-z_]+):\s*(.*)$/` takes 4388 ms on the test's adversarial line, so the 500 ms assertion fails on the old regex for the right reason. The two PATH-planting tests (`landing-record.test.mjs:374`, `profile-scorecard.test.mjs:648`) failed at red for the right reason: the planted git ran. | None. |
| R4-04 | note | boundary-io | security | tooling/speckit/bin/landing-record.mjs:225; tooling/speckit/bin/profile-scorecard.mjs:620 | The new main-module guard compares `resolve(process.argv[1])` with the real path of the module. When a script is started through an absolute path that goes through a symlink, the guard is false: the script does nothing and exits 0. I reproduced this from a symlinked checkout (a scratch symlink, not committed): `landing-record.mjs` with no arguments exits 0 silently, where the relative call exits 2 with the usage text. Before the fix, both scripts always ran. Every documented call is relative to the repository root (`.claude/skills/ocelle-land/SKILL.md:56`, `B=tooling/speckit/bin`), and that path still works. `route-implementer.mjs:256`, `sync-check.mjs:481`, `review-plan.mjs:338` and `architecture-evidence.mjs:453` use the same guard. | Optional, repository-wide: compare real paths (`realpathSync`), so that a call through a symlink cannot succeed silently. |
| R4-05 | note | docs-hygiene | docs-hygiene | specs/001-stack-specialist-implementers/contracts/scorecard-cli.md:41 | The contract still says the refresh test uses "a stub `gh` on `PATH`". `refresh` no longer runs a `gh` from `PATH`, and the tests now pass the stub to the exported `cli`. The fix note reports this and leaves it to the planner, because the implementer may not edit the contract. `docs/development-workflow.md:236-238` describes the new behaviour correctly. | Planner: reword the contract sentence to "a stub `gh` passed to the script". |
| R4-06 | note | test-quality | security | tooling/speckit/bin/profile-scorecard.mjs:604 | No test covers the default `gh` choice, `firstExisting(GH_LOCATIONS)`. The tests pass `ghBin` explicitly, either a stub or `null`. A test that ran `refresh` with the default would call a real `gh` wherever one is installed, which is why the tests avoid it. The git default is covered end to end (`profile-scorecard.test.mjs:648` and `landing-record.test.mjs:374` run the script with no injected git). The `gh` default is the same one-line `find` over a fixed array. | None. |
| R4-07 | note | scope | security | tooling/speckit/bin/profile-scorecard.mjs:213, :217 | `amendmentWindows` still runs `git` from `PATH`. These are the lines round 3 called :197 and :201, and they belong to phase 8's operator round. They are deliberately unchanged here (fix note, last but one bullet). The header at :24-28 scopes the fixed-location rule to the repository lookup, the revert scan and `refresh`, so the header is accurate. | None in this phase; phase 8's round covers it. |

## Contract fidelity

- **OP-01 (S2871).** `landing-record.mjs:54` sorts object keys with `byCodeUnit` (:50),
  `(a, b) => (a < b ? -1 : a > b ? 1 : 0)`. With no compare function, `Array.prototype.sort` orders strings by UTF-16
  code units. The relational operators on two strings also compare code units. Keys are unique, so `0` never decides
  an order. The operator required no behaviour change; this meets it. Nothing can observe the difference, so the fix
  note correctly gives no red test.
- **OP-02 (S4036, landing-record).** Every git call goes through `requireGit()` (:39-41, used at :44 and :47). Its
  binary is set by `cli()` (:212) to the first of `route-implementer.mjs`'s `GIT_LOCATIONS` that exists (`/usr/bin`,
  `/usr/local/bin`, `/opt/homebrew/bin`, `/bin`). This is the convention the operator chose (option a). A missing git
  is a `Refusal` with exit 1, and the header (:15-17) documents it. Importing `route-implementer.mjs` has no side
  effect apart from one `existsSync`, because its main is guarded (:256). The exit codes are unchanged otherwise:
  outside a repository it still exits 2, and usage still exits 2.
- **OP-03 (S4036, profile-scorecard).** The repository lookup (:609) and the revert scan (:231) use `bins.git`.
  `refresh` uses `bins.gh` (:528) from `GH_LOCATIONS` (:47). When there is no `gh`, `checkRuns` returns `null` (:523),
  so every SHA is `{"read": false}`. That is the contract's existing "could not read" outcome, so it is not a
  refusal. The `gh` argv is unchanged (`api --method GET ... filter=all`). The security lens: no new input, no shell,
  and no write path. The `gh` slug still comes from `classes.json`, and the fixed binaries cannot be shadowed through
  `PATH`.
- **OP-04 (S8786).** `FRONTMATTER_LINE` (:101) is `/^([a-z_]+):\s*((?:\S[^\n\r\u2028\u2029]*)?)$/`. `\s*` and the
  leading `\S` are disjoint, so the value can start in only one place. I checked equivalence with my own inputs in a
  scratch script, with nothing written to the repository. I generated 300,000 random lines from an alphabet of ASCII
  letters, `_`, `-`, `:`, blanks, tab, CR, LF, VT, FF, NBSP, U+2028, U+2029, U+3000, U+FEFF, `"`, `#`, digits, an
  astral emoji and a lone high surrogate. The old and new regex gave the same match and the same two groups on all of
  them (0 differences). Timing on the adversarial line `"a:" + 100000 blanks + "x\r"`: old 4388 ms, new 0 ms. Two more
  shapes stay at 1 ms or less: 100,000 `" x"` pairs then CR, and a 100,000-character key with no colon.
- **Docs.** `docs/development-workflow.md:236-238` documents the `gh` locations and the unread outcome. Both script
  headers document the binaries.
- **Scope.** Since round 3 the phase changed only `landing-record.mjs`, `profile-scorecard.mjs`, their two test files,
  `docs/development-workflow.md` and this phase's review evidence, all inside the phase's paths. `sync-check` reports
  the installed copies in sync. Every task under `## Phase 7:` is still ticked.
- **Constitution.** VII: no home, temporary or sandbox path in the fix, the fix note or the refreshed evidence. I
  grepped every file in `reviews/phase-7/` for `/home/`, `/tmp/` and `/root/` and found none; the logs show `<tmp>`.
  VIII: each behavioural fix (OP-02, OP-03, OP-04) has a red test in `efe5325` (`red-commits` `fix-3`), and OP-01
  correctly has none (see R4-03 for the red reasons). X: `efe5325`, `d2b3f87`, `9729cfe` and `f1f5349` are signed
  off and have conventional subjects.
- **rust-host.** The phase's commits touch no Rust file or host. The workspace Rust checks pass on the candidate
  (below).

## Test quality

- New tests (red `efe5325`): `landing-record.test.mjs:374`, `:396`; `profile-scorecard.test.mjs:648`, `:666`, `:674`,
  `:685`. Each test asserts observable behaviour: exit codes, exact stderr, files written or not written, marker or
  log files of a planted git, the snapshot contents, and an exact 18-row match table for the regex. None has a
  conditional assertion, a skip or a swallowed error.
- `git diff efe5325..HEAD -- tooling/speckit/test/landing-record.test.mjs` is empty.
  `git diff efe5325..HEAD -- tooling/speckit/test/profile-scorecard.test.mjs` changes four existing refresh/generate
  tests. They now pass the stub through `cliWith(d, args, { ghBin })` instead of putting it on `PATH`. Every
  assertion is unchanged, including `gh.calls()` equal to `[]` and the exact argv checks. The change is forced by the
  behaviour under test: a `gh` on `PATH` is never run any more. It does not weaken the tests, and the fix note and the
  file header (:5-6) give the reason. None of the six new tests changed after red.
- The PATH-planting tests run the real script with its default binary choice. They prove the planted binary is not
  used and that the result is the same (`profile-scorecard.test.mjs:648` compares the measurement byte for byte).
- No `scaffold.sha`; none needed.

## Checks run

| Command | Candidate SHA | Result |
|---------|---------------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 7` | f1f5349 | `fail`: the same 3 `yaml` hygiene tests at HEAD; base lane exit 2 from main-merge tests (R4-01). Red commits `phase`, `fix-1` and `fix-3` exit 1; cargo passes in the check worktree |
| `node --test tooling/speckit/test/*.test.mjs` | f1f5349 | pass, 390/390 |
| `npm run test:scripts` | f1f5349 | pass, 911/911 |
| `npm run hygiene` | f1f5349 | pass, in sync, 0 findings |
| `node tooling/speckit/bin/sync-check.mjs` | f1f5349 | pass, in sync |
| `npx eslint` on the two scripts and their two tests | f1f5349 | pass, clean |
| `node tooling/speckit/bin/review-plan.mjs phase 7` | f1f5349 | exit 0, lenses `[security, docs-hygiene, rust-host]` |
| `tooling/speckit/bin/architecture-check.sh required` | f1f5349 | `{"applicable":false}`; no receipt to bind |
| `cargo fmt --all --check` | f1f5349 | pass |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` | f1f5349 | pass |
| `cargo test --workspace --frozen` | f1f5349 | pass, every test binary ok. The first run failed 3 `kitty-stub` `openapi` tests. `target/debug/kitty-stub` had been built inside the since-deleted tdd-check worktree, and its compiled-in fixtures path pointed there (the same thing happened in phase 5 round 3). After a rebuild (touching `crates/kitty-stub/src/main.rs`, no content change) every test passed |
| Scratch regex equivalence and timing script (not committed) | d2b3f87 code | 300,000 cases, 0 differences; adversarial line old 4388 ms, new 0 ms |
| Scratch symlink call (not committed) | f1f5349 | the call through a symlink exits 0 silently (R4-04) |
| SonarCloud quality gate (PR #96) | - | not run: needs the remote analysis; see R4-02 |

## Earlier findings

Round 3 is the operator's landing round:

- **OP-01 (blocking): resolved.** `landing-record.mjs:50`, `:54` add the explicit code-unit compare. Nothing can
  observe the change, so there is no red test, and that is correct.
- **OP-02 (blocking): resolved.** Every git call in `landing-record.mjs` uses the first existing
  `GIT_LOCATIONS` entry (:39-47, :212). The red tests are `landing-record.test.mjs:374` and `:396` (`fix-3`).
- **OP-03 (blocking): resolved** for the lines it names (old :215, :511 and :583, now :231, :528 and :609). The red
  tests are `profile-scorecard.test.mjs:648`, `:666` and `:674`. The `amendmentWindows` calls are phase 8's (R4-07).
- **OP-04 (blocking): resolved.** `profile-scorecard.mjs:101` cannot backtrack and matches exactly what the old regex
  matched (Contract fidelity). The red test is `profile-scorecard.test.mjs:685`.
