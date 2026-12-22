---
phase: 4
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 90e96ce482f98518e43574a54215b5248c3426ef
head: 639a4cb2c5c4c9bf3ab6794684f2ecc66b26f4ff
tdd_check: fail
lenses: [security, docs-hygiene]
---

# Phase 4 review, round 1

The code of this phase has no blocking finding. `rust-randy` lands with its routing entry in the same change, the
routing configuration is byte-for-byte the one in `contracts/routing-config.md`, and the profile matches
`implementer-ivan` in its tools, procedures and shared contract. The verdict is still `changes_requested` because the
automatic red/green check is `fail`. It fails on the same three environmental hygiene tests as in phases 1-3: the
check worktree lacks the `yaml` package. The operator has accepted this gap in writing for phases 2-8
(`approvals.md:12`, `tdd-gap-phases-2-8 accept`). The skill still makes a tdd-check problem a blocking finding, and
`verdict.sh` does not accept an approval with `tdd_check: fail`. The implementer has nothing to change. The operator
decides at the escalation gate.

The candidate is `639a4cb`. Its code is the code of `c41fbc9`; `639a4cb` only adds the check evidence.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | specs/001-stack-specialist-implementers/reviews/phase-4/tdd-check.json | The recorded `head` was `c41fbc9`, not HEAD, so I re-ran `tdd-check.sh 4` on `639a4cb`. It gives `status: fail`, "tests fail at HEAD (exit 1)". The red commit `3c35ba0` exits 1, the final tests exit 1 on base, and `cargo test` passes. In `check-head.log` the only failures are `cargo-pins.test.mjs` test 9 (line 405), `operator-id.test.mjs` test 6 (line 647) and `rust-toolchain.test.mjs` test 5 (line 916). These are the same tests as in phases 1-3; each skips or fails for lack of `yaml` in the check worktree. In the main checkout `npm run test:scripts` passes 414/414. The operator's written acceptance (`approvals.md:12`, `tdd-gap-phases-2-8 accept`) covers this gap for phase 4. | No code change. The operator decides at the escalation gate whether to accept the phase on the recorded gap acceptance. The environment fix belongs to mission 014 phase 1 (#63). |
| R1-02 | note | .claude/agents/rust-randy.md:30-31 | The profile tells the agent to use `tokio::time::pause` and `start_paused = true`. Both need tokio's `test-util` feature, which the workspace does not enable (`Cargo.toml:13` has `rt-multi-thread`, `macros`, `net`, `time` and `signal`; no crate adds `test-util`). A red test that uses paused time would fail to compile, not fail on an assertion. `red.sh` and `tdd-check.sh` treat that as unusable red evidence, and enabling the feature means a `Cargo.toml` change, which a test-only red commit cannot hold. The guidance is correct in substance but leaves this trap unnamed. | Optional: add that paused time needs tokio's `test-util` feature as a dev-dependency, which is an implementation change made before the red commit or named by a task. |
| R1-03 | note | tooling/speckit/test/phase-paths.test.mjs:226-235, tooling/speckit/test/sync-check.test.mjs:240-248, 327-346, 414 | `c41fbc9` changes the tests of earlier phases after the green commit, outside phase 4's task list. The cause is that those tests read the committed `routing.json` and agent files, which T025/T026 change. I checked each change. The phase-paths case still uses an exact `deepEqual`, now against the contract's configuration. The sync-check cases start from `withoutSpecialists()`, which removes `rust-randy.md`, resets `routing.json` to `implementer-ivan` only, and asserts that check 10 is clean. Every original assertion is unchanged. Nothing was weakened, and the commit message gives the reason. | None. |
| R1-04 | note | tooling/speckit/test/route-implementer.test.mjs:564-568 | The real-config case asserts that `lit-lilly.md` and `svelte-sven.md` do not exist. The change that lands either profile must update this case. That is intended (US5 s5 holds only until then), but the case does not say so. | Optional: a comment that the landing change of `lit-lilly` or `svelte-sven` replaces this assertion. |

## Contract fidelity

- **Tasks:** T024, T025 and T026 of `## Phase 4:` are ticked, and the work is present. T024 adds six real-config
  cases (`route-implementer.test.mjs:522-614`). T025 adds `.claude/agents/rust-randy.md`. T026 changes
  `tooling/speckit/governance/routing.json`. The other changed files are the phase's review records and the two
  earlier-suite updates of R1-03. `route.json` shows phase 4 routed to `implementer-ivan` (`unmatched`), as the
  tasks.md routing header says.
- **FR-002, `contracts/routing-config.md`:** `routing.json` equals the contract's JSON: default `implementer-ivan`,
  implementers `[implementer-ivan, rust-randy]`, and one specialist `rust-randy` with exactly the six Rust host
  patterns. There is no `lit-lilly` or `svelte-sven` entry (US5 s5). The profile and the entry land in one commit,
  `80e2ee5` (US5 s7, F-2a).
- **Router boundary, challenged on the real configuration:** I copied the router, the story scripts, the committed
  `routing.json`, `root-files.json` and both profiles into a disposable repository with my own phases, and deleted
  it afterwards. The results:
  - nested `crates/x/Cargo.toml` with `apps/desktop/src-tauri/tauri.conf.json` gives `rust-randy`,
    `stack:rust-randy`;
  - the dashboard server tree with `rust-toolchain.toml` and `Cargo.lock` gives `rust-randy`;
  - a crate path with `apps/desktop/src/main.ts` (not the Tauri tree) gives `implementer-ivan`, `mixed`;
  - `Cargo.toml` with `package.json` gives `mixed`;
  - `apps/dashboard/server-old/x.rs` gives `unmatched`, so the pattern does not over-match a prefix;
  - a `..` token gives exit 1 with the token named;
  - after I removed `rust-randy.md`, a Rust phase gives exit 1 ("profile rust-randy has no
    .claude/agents/rust-randy.md"). Routing fails closed (US5 s6).

  This also covers quickstart § 2.
- **US5 s1, FR-011:** The profile has the same `tools` line as `implementer-ivan` (Read, Grep, Glob, Edit, Write,
  Bash). It names `speckit-story-implement` and `speckit-story-fix` and never the reviewer's procedure. Its shared
  contract block equals Ivan's byte for byte (test 68, and sync-check check 10 is clean on the repository).
- **US5 s2:** The `## Stack: Rust host` section covers the following:
  - the exact toolchain pin, matching `rust-toolchain.toml` (`1.98.1`, `rustfmt` and `clippy`);
  - the CI cargo commands, which match `.github/workflows/ci.yml:90` exactly;
  - `--locked` or `--frozen` dependencies;
  - red tests in `tests/`, with `rust-inline` as the exception;
  - deterministic tokio tests (see R1-02);
  - loopback binding and Host and Origin checks;
  - the Tauri webview and credential boundary;
  - contract coupling;
  - no `unwrap` on external input.
- **Constitution:**
  - II: the profile restates the host boundaries in the constitution's own words.
  - III: contract changes are cross-runtime changes.
  - VII: see the lenses below.
  - VIII: red tests go in `tests/`, and the exemption kind is `rust-inline`.
  - IX: no reviewer procedure, and the separation of roles is kept.
  - X: every phase commit is signed off and conventional.
- **Security lens:** The new profile gets no tool beyond Ivan's. Routing only chooses between two implementer
  profiles with the same procedures, so review depth and lenses do not change (FR-013; `review-plan.mjs` does not read
  `routing.json`). The profile tells the agent never to silence warnings without a plan reason, to change the
  toolchain pin only when a task names it, and to add crates only when the plan or a task names them. It weakens no
  gate, pin or permission. No workflow, secret or CSP file changed.
- **Docs-hygiene lens:**
  - `npm run hygiene` reports 0 findings.
  - The profile and the evidence logs contain no home, user or temporary paths; the logs use `<repo>` and `<tmp>`.
  - The profile names no private reference and no bare legacy issue number.
  - No document outside `specs/` claims that routing is still "everything to implementer-ivan". The docs and flow
    skills that name the routing are phase 6's work.

## Test quality

- **Red reasons:** In `red-phase.log`, the six new cases (64-69) fail on assertions about missing behaviour, not on
  setup errors:
  - 64: `implementer-ivan` instead of `rust-randy`;
  - 67: `unmatched` instead of `mixed` for a crate plus mission-ui phase;
  - 68 and 69: `.claude/agents/rust-randy.md exists`, expected true, actual false.
  The final tests also exit 1 against base.
- **No weakening:** `git diff 3c35ba0..c41fbc9 -- tooling/speckit/test/route-implementer.test.mjs` is empty. The
  red tests are unchanged at HEAD. The later changes to earlier suites are not weakened (R1-03).
- **Assertions:** Every case asserts observable behaviour:
  - the exact router output line, including the `profile_section` hash of the real stack section;
  - the exact configuration;
  - tools and shared-contract equality;
  - sync-check `profiles:` problems equal to `[]`;
  - the stack-section keywords.
  There is no skip, `only`, conditional assertion or swallowed error. The guarded `import(...).catch(() => null)`
  is followed by an assert that it loaded.
- **Coverage of US5:**
  - s1: test 68.
  - s2: test 69. A keyword check is the most a test can say about prose; I read the section for the rest.
  - s5: tests 66 and 67.
  - s6: an existing phase-2 refusal test, plus my probe on the real configuration.
  - s7: tests 66 and 68.
  - s3 and s4 are out of scope (F-2a).
  - US1 s1 on the real configuration: tests 64 and 65.
- **Scaffold:** none (no `scaffold.sha`).

## Checks run

| Command | Candidate | Result |
|---------|-----------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 4` | 639a4cb | `fail`: "tests fail at HEAD (exit 1)". The only failures are the 3 hygiene tests of the accepted gap (R1-01). The red commit exits 1, the final tests exit 1 on base, `story-test: cargo: pass`. |
| `node --test tooling/speckit/test/*.test.mjs` | 639a4cb | pass, 151/151 |
| `npm run test:scripts` | 639a4cb | pass, 414/414 (includes the 3 hygiene tests that fail only in the check worktree) |
| `npm run hygiene` (sync-check and `scripts/check-hygiene.mjs`) | 639a4cb | pass: sync-check in sync, 0 hygiene findings |
| `node tooling/speckit/bin/sync-check.mjs` | 639a4cb | pass |
| Router boundary probe (disposable repository, real config) | 639a4cb | as expected for all 7 cases (see Contract fidelity) |
| `cargo fmt --check`, `cargo clippy -- -D warnings` | 639a4cb | not run: the phase changes no Rust source or Cargo file. `cargo test --workspace` ran inside `tdd-check.sh` and passed. |

## Earlier findings

None: this is round 1.
