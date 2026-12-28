---
phase: 2
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: acc72f090be32c13260db51564d9a69f3ebc16ca
head: f04f3cad0e862eeeaee7fd2a76f68f396706e33a
tdd_check: fail
lenses: [security, docs-hygiene]
---

# Phase 2 review, round 1

The code of this phase has no blocking finding. The verdict is `changes_requested` because the automatic red/green
check is `fail`. It fails on the same three hygiene tests that need the `yaml` package, which is missing in the check
worktree, as in phase 1. The skill makes each listed tdd-check problem a blocking finding. The operator's written
acceptance in `approvals.md` (`tdd-gap-phase-1 accept`) names phase 1 only. The coordinator relays that the operator
extended it to every phase until mission 014 phase 1 (#63) lands, but `approvals.md` has no row for phase 2. Even with
such a row, `verdict.sh` does not accept an approval with `tdd_check: fail`. The implementer has nothing to change.
The operator decides at the escalation gate.

The candidate is `f04f3ca`. Its code is the code of `26857c5`, because `f04f3ca` only adds the check evidence under
`reviews/phase-2/`.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | specs/001-stack-specialist-implementers/reviews/phase-2/tdd-check.json | I re-ran `tdd-check.sh 2` on the candidate, because the recorded `head` was `26857c5` and not HEAD. It gives `status: fail`, "tests fail at HEAD (exit 1)". The red commit exits 1, the final tests exit 1 on base, and `cargo test` passes. In `check-head.log` the only failures are `scripts/hygiene/cargo-pins.test.mjs` test 9 (line 405), `operator-id.test.mjs` test 6 (line 647) and `rust-toolchain.test.mjs` test 5 (line 916). Phase 1 had the same three failures (its R2-01). They are environmental: they also fail on base, and in the main checkout `npm run test:scripts` passes 386/386. Every test of this phase passes at HEAD in the check worktree. The written acceptance (`approvals.md`, `tdd-gap-phase-1 accept`) names phase 1. The extension to later phases comes from the coordinator and is not recorded in the feature. | No code change. The operator records the gap acceptance for phase 2 (for example with `record-gate.sh`) and decides at the escalation gate whether to accept the phase without approval. The environment fix belongs to mission 014 phase 1 (#63). |
| R1-02 | note | tooling/speckit/bin/route-implementer.mjs:109-114, tooling/speckit/bin/lib/phase-paths.mjs:108-110 | The comment says the router runs "git from fixed system locations only, never from a PATH entry the caller controls". `route()` still calls `topLevelDirs()` (phase-paths.mjs:109), which runs `git` from `PATH`, and `route.sh` also runs `git` from `PATH`. The hardening covers only `git show HEAD:<agent>`. No requirement asks for fixed locations, so this is a wording and consistency issue, not a bypass. | Either make the comment state the narrower guarantee, or have `topLevelDirs` use the same resolved git. |
| R1-03 | note | tooling/speckit/bin/route-implementer.mjs:111-114, 140-146 | When no git is found in the fixed locations, `git()` throws a `Refusal`. `agentAtHead` catches it and returns `null`. A run without `--record` then prints `profile_section: null` for a profile that has a stack section, with exit 0. A `--record` run is refused, but the message says the agent file "differs from HEAD", not that git is missing. Either way it fails closed for the record. | Let a missing git propagate as its own refusal, not as "not at HEAD". |
| R1-04 | note | tooling/speckit/bin/route-implementer.mjs:194-221 | `currentFeature` resolves the feature directory with `realpath` and confines it to the repository. The record path below it is not checked that way. In a scratch fixture (not committed), `reviews/phase-1` was a symlink to a directory outside the repository, and `--record` wrote `route.json` there (exit 0). Getting such a symlink in takes a committed change, and the file written is the fixed routing line, so the impact is low. The confinement is still uneven. | Optional: refuse when the record's real path is outside the feature directory. |
| R1-05 | note | tooling/speckit/extensions/story/scripts/route.sh:15-24 | `route.sh` decides "existed" from the working tree. If `route.json` exists but is untracked (for example after an interrupted earlier run), it exits 0, prints the line and commits nothing, so the record stays uncommitted. This follows the contract's wording ("nothing to commit when the record already existed"). The later `scope-check.sh implement` would then flag the untracked file, so the flow still stops, but later and with a less clear cause. | Optional: also commit when the record exists but is not tracked at HEAD. |

## Contract fidelity

- **Tasks:** T006-T019 of `## Phase 2:` are ticked (`tasks.md:68-86`) and their work is present. The diff since base
  touches the planned files (`route-implementer.mjs`, `lib/profile-section.mjs`, `route.sh`, `scope-check.sh`, the
  implement and fix commands, `extension.yml`, `studio-story/workflow.yml`, `package.json`, the three test files), the
  re-rendered installed copies (`.specify/extensions/story/**`, `.specify/workflows/**`, `.specify/extensions/.registry`)
  and the phase's records. The `.claude/skills/speckit-story-{implement,fix}/SKILL.md` paths named in T019 are symlinks
  into `.specify/extensions/story/.specify-dev/agent-commands/claude/`, so the re-rendered targets are what changed. The
  `speckit-story-review` skill changed only in its version line, through the same re-render. Nothing outside the phase
  changed.
- **Rules (FR-004, route-cli table):** `route-implementer.mjs:177-189` gives `unmatched` with no owned path (including
  no path), `stack:P` only when every path has the same single owner, and `mixed` otherwise. That is the table
  exactly. Only configured specialists are matched (FR-002, US1 s7).
- **Refusals (FR-006, routing-config rules 1-7):** `routingProblems` (`route-implementer.mjs:47-89`) implements each
  rule. A non-implementer is refused wherever it is named, whether or not a phase uses it. The two-specialist match,
  the `..` and normalisation tokens (through `PhasePathError`), a missing agent file, no current feature (the regex
  plus a `realpath` confinement), a phase missing from `tasks.md`, and an unreadable `route.json` or one naming a
  non-implementer or a different profile are all refused, in both modes, with no stdout. I checked the real
  repository: phases 1-9 all give `implementer-ivan`/`unmatched`, and phase 10 is refused.
- **Record (FR-027, route-cli):** without `--record` nothing is written. `--record` refuses while the agent file
  differs from HEAD, writes exactly the printed line once, and never rewrites an existing record. `profile_section`
  hashes the section at HEAD (`profile-section.mjs`). The section runs from `## Stack: …` or `## General notes` up to
  the next `## ` heading or the shared-contract begin marker, as the contract says. An existing record is compared on
  `profile` only, which the contract allows. My probe: a record with another `phase` and `rule` but the same profile is
  accepted.
- **route.sh:** commits only the record, with a pathspec and `-s`, sends the commit output to stderr so stdout holds
  only the JSON line, keeps the router's exit, and commits nothing on a refusal or when a record exists. A phase
  argument like `2;id` is refused with exit 2 by `story_require_phase`. See R1-05 for an untracked record.
- **Workflow and commands (US1 s12, D1):** the `route` shell step sits between `base` and `implement`, with
  `output_format: json` and no error override. `implement` and `fix` get
  `profile={{ steps.route.output.data.profile }}`. Both commands refuse a `profile=` that does not equal the one in
  `route.json` and then follow `.claude/agents/<p>.md`. The workflow version is 1.1.0 in the source, the installed
  copy and the registry, and the story extension version is 2.1.0.
- **Custody (scope-check):** `*/reviews/phase-*/route.json` is in `anchors` (denied to review) and in `route_record`
  (denied to implement). The allowed paths of both roles are unchanged.
- **Security lens:** no new dependency (Node built-ins only), no permission, trigger or secret change. git and node run
  with fixed argument lists and no shell interpolation of untrusted input. The role separation the phase exists for
  holds: a reviewer profile is refused in the configuration and in a record, and the record cannot be rewritten by the
  implement or review role. R1-02 to R1-04 are hardening notes, not bypasses.
- **Docs-hygiene lens:** the code, comments, command text, tests and committed logs contain no home, user or temporary
  paths (logs use `<tmp>`), no private references, no personal data and no bare legacy issue numbers. The wording is
  plain. The one inaccurate comment is R1-02.

## Test quality

- `route-implementer.test.mjs` (58 tests), `scope-check.test.mjs` (4) and `studio-story-workflow.test.mjs` (11) run on
  fixture repositories and fixture configurations, or read the real workflow and command files. They have no
  `skip`/`only`, no conditional assertions, no mocks of the unit and no snapshots. `profile-section.mjs` is loaded
  through a guarded import.
- Coverage: US1 s1-s13 and US2 s1-s5 each have a case. Each routing-config rule (1-7) and each `root-files.json` rule
  has a refusal fixture. Usage errors, unsafe tokens, a `route.json` naming `reviewer-renata`, an unreadable record,
  `profile_section` at HEAD, and the `route.sh` commit, no-commit and refusal paths are covered. The missing-agent
  refusal is a regression case, as FR-007 requires.
- Red `6b96314` (`red-phase.log`): the new cases fail for the right reasons. The old router prints
  `{"phase":…,"profile":"implementer-ivan","rule":"default"}`, so the routing cases fail on that output (for example
  line 1528), and `profile-section.mjs` is missing. Scope-check finds no violation (`ok:true`, line 3190), the workflow
  has no `route` step (line 3281), and the command text has no `profile=`. Cases that already pass at red are
  legitimate regressions: usage errors (test 14) and the scope roles' allowed paths (test 3).
- The red commit holds test files only. `git diff 6b96314..HEAD -- tooling/speckit/test` is empty, so no test was
  weakened after red. The removed old test pinned the real repository to `implementer-ivan`. Fixtures replace it, and
  `phase-paths.test.mjs` test 18 keeps the real configuration check.
- `check-final-tests-on-base.log`: the same 74 failures as the red run, so every phase test fails on base. There is no
  `scaffold.sha`.

## Checks run

| Check | Candidate SHA | Result |
|-------|---------------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 2` (re-run, because the recorded `head` was `26857c5`) | f04f3cad0e862eeeaee7fd2a76f68f396706e33a | fail: "tests fail at HEAD (exit 1)". The only failures are the three environmental hygiene tests (R1-01). Red exits 1, final tests on base exit 1, cargo tests pass |
| `node --test` on `route-implementer`, `scope-check`, `studio-story-workflow` and `phase-paths` tests | f04f3cad0e862eeeaee7fd2a76f68f396706e33a | pass, 91/91 |
| `npm run test:scripts` (main checkout, dependencies installed) | f04f3cad0e862eeeaee7fd2a76f68f396706e33a | pass, 386/386, 0 skipped |
| `npm run hygiene` (sync-check and `check-hygiene.mjs`) | f04f3cad0e862eeeaee7fd2a76f68f396706e33a | pass, exit 0: sync-check in sync, 0 findings |
| `npx eslint` on the two changed modules and the three test files | f04f3cad0e862eeeaee7fd2a76f68f396706e33a | pass, no output |
| `node tooling/speckit/bin/route-implementer.mjs N` for N = 1..10 on the real repository | f04f3cad0e862eeeaee7fd2a76f68f396706e33a | 1-9 give `implementer-ivan`/`unmatched`; 10 is refused (exit 1) |
| Boundary probes of the router and `route.sh` (disposable fixture outside the repository, not committed) | f04f3cad0e862eeeaee7fd2a76f68f396706e33a | as described in Contract fidelity and R1-04, R1-05 |
| `shellcheck` on `route.sh` and `scope-check.sh` | - | not run: `shellcheck` is not installed here |
| `cargo fmt --check`, `cargo clippy -- -D warnings` | - | not run: this phase changes no Rust file (`cargo test` ran inside tdd-check and passed) |

## Earlier findings

None: this is the first round of phase 2.
