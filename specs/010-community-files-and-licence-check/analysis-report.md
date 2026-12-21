---
analyzed_at: 2026-12-21T16:52:51Z
input_digest: sha256:dd46c6d38ded49c745471c5473c47c5d1f264720b6633d4208bd751166c36bc1
critical: 0
high: 1
medium: 5
low: 3
coverage: 100
---

## Specification Analysis Report

Feature `specs/010-community-files-and-licence-check` (class `governance-security`). Inputs: spec.md, plan.md
(approved at e914fee, gate ffa4ee9), tasks.md (22c0f21), research.md, data-model.md, quickstart.md,
contracts/community-files.md, `.specify/memory/constitution.md`. No `before_analyze` or `after_analyze` hook is
registered in `.specify/extensions.yml`.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| E1 | Underspecification | HIGH | tasks.md:L38-55, L143-152, L253-260, L384-396; `tooling/speckit/bin/story-test.sh`; `.specify/extensions/story/scripts/red.sh` (`red=true` when exit is 1); `tdd-check.sh:113-114` | The red evidence note gets the story worktree wrong. In a worktree with no `node_modules`, `scripts/hygiene/cargo-pins.test.mjs` and `rust-toolchain.test.mjs` are **not** skipped. They spawn `check-hygiene.mjs`, which fails closed on the missing `yaml`, but `story-test.sh` only finds "Cannot find package" in the test file's own output, so it counts them as assertion failures (studio#63, cause 2). Reproduced on this branch with no `node_modules`: cargo-pins 20 pass and 1 fail, rust-toolchain 5 pass and 1 fail, both exit 1, with no "Cannot find package" in the output. As a result: (a) `red.sh` reports `"red": true` at every commit, whatever the phase's own tests do. That makes the red evidence of T006, T017 and T029 meaningless, and it cannot be "from `licence.test.mjs`" as T006 says. The note's claim that phase 3 gives `"red": false` is wrong under the current tooling: it gives a meaningless `true`. (b) The `tdd-check.sh` "final tests on base" and "on scaffold" checks prove nothing for the same reason. (c) `tdd-check.sh` "tests pass at HEAD" fails in every phase, so every phase's `tdd-check.json` is `fail`, which the review records as blocking. The studio#62 cargo flake can also fail any run at random. Op 014 (see the note below the table) would fix this once it lands and is merged here, but today it is only an approved triage. | Before T002, either (1) wait for op 014 (studio#63) to land on main and merge main here in T001, or (2) get an operator decision on interim acceptance of manual red/green evidence and record it (the precedent is ops/001 R1-01). In either case, change T006, T017 and T029: whether a red counts is decided by reading `red-phase.log` file by file (the phase's own test files must fail on the missing behaviour), and the studio#63 failures are listed as unrelated, never counted as red. |
| E2 | Underspecification | MEDIUM | tasks.md:L52-54, T006, T017, T029; plan.md Phases (red tests in `hygiene.test.mjs` in all three phases) | `hygiene.test.mjs` imports `yaml` statically, so `story-test.sh` SKIPS it (`missing-deps.mjs`), and `red.sh` and `tdd-check.sh` never see its red cases: the `index.js` import test, the ordered expectFailPattern list, and the phase 3 gate-text case. The tasks record these from a manual run with `yaml` fetched, and a reviewer judges them. This is allowed under constitution VIII (evidence recorded against a named commit), as long as the evidence says that run was manual and that the story scripts reported those cases as not run. | In T006, T017 and T029, require the evidence entry to name the red commit sha, the exact command, how `yaml` was fetched, and the statement "SKIPPED by story-test.sh; not seen by red.sh or tdd-check.sh". Op 014's install removes the need for this. |
| E3 | Inconsistency | MEDIUM | plan.md:L111 (phase 3 red: `community-templates.test.mjs`, "the real files pass"); tasks.md T027, T029 (L376, L388-394) | The plan puts the "real files pass" case in `community-templates.test.mjs`. Parsing the real forms needs `yaml`. A static import makes the whole file SKIPPED, and a dynamic import that fails prints "Cannot find package", which also skips the whole file. T029 leaves the shape open, and its fallback (move the real-files case to `hygiene.test.mjs`) goes against the plan's phase 3 row. With no `yaml` and no op 014, phase 3 has no red that the scripts see in a file of its own, apart from the in-memory variants. | Decide before T027 starts. If op 014 is on main and merged in, keep the plan as written. If not, the operator picks the fallback, and plan.md's phase 3 row and T027 are amended to match before the red commit. Do not weaken or skip a test (T029 already says this). |
| E4 | Underspecification | MEDIUM | tasks.md T020 (L279-284); plan.md Risks (Contributor Covenant) | T020 requires the Contributor Covenant 2.1 text "copied from the published 2.1 text, not reconstructed from memory", but names no source, no way to verify the copy, and nothing to do if the network is unavailable. The text is not in the repository. Getting it needs network access while writing the file. FR-003's "no network access" applies to the licence check, not to writing the file, so there is no conflict with the spec. | Name the source in T020 (the 2.1 Markdown published by contributor-covenant.org, or the upstream repository at a pinned commit). Record its URL and the sha256 of the fetched text in `reviews/phase-2/evidence.md`. The phase review diffs the committed file against that text, and the only allowed change is the contact placeholder becoming the private reporting route. If the text cannot be fetched, stop and escalate rather than write it from memory. |
| C1 | Coverage | MEDIUM | spec.md:L78-79 (US2 Independent Test); tasks.md T024 (L313-324) | No task runs the US2 independent test ("a reader with no prior context follows `CONTRIBUTING.md` from clone to a green local hygiene and Rust gate run"). T024 only checks that the named pin files, commands and paths exist. | In T024, add a walkthrough in a fresh worktree that runs exactly the commands `CONTRIBUTING.md` gives for the hygiene and Rust gates. Record the output in the phase 2 evidence (hygiene red only for findings the Hygiene rule allows, listed by file). |
| G1 | Inconsistency | MEDIUM | spec.md:L17-21; plan.md:L5-6; approvals.md (spec row at 40029b6, plan row at e914fee); `spec-status.sh` reports `"fresh": false` | The spec was amended in ce6f41d (FR-001's vendor exclusion, fork PLAN-SECURITY-1-002 (a)) after the spec approval (40029b6) and after spec check 3. Both spec.md and plan.md say the amendment "needs a fresh spec approval". No new `spec` gate row exists. Only the plan approval's note says it "covers the squad spec amendments". | This is the operator's call (constitution IX). Either record a fresh `spec` gate row with `record-gate.sh`, or have the operator confirm that the plan approval covers it and update the "needs a fresh spec approval" sentences. Settle it before the tasks gate. |
| T1 | Underspecification | LOW | tasks.md T010 (L175-180); plan.md Testing (L31-36) | T010 adds `gitattributes.test.mjs`, which has never run in CI, to `scripts/hygiene/index.js`. The plan decided this, and no FR maps to it directly; it supports the phase 1 "every hygiene test runs" test. Checked on this branch: `node --test scripts/hygiene/gitattributes.test.mjs` gives 2 pass and 0 fail, and it imports only Node built-ins. The only risk is that T001's merge of main changes `.gitattributes` or `contracts/fixtures/`, and T010's "stop and report" rule covers that. | None needed. Optionally, record the T010 pass in the phase 1 evidence as the test's first run. |
| T2 | Inconsistency | LOW | plan.md:L62 (Constitution Check VII cites triage 011 "at c8ca396"); tasks.md:L25-34 (Hygiene rule) | The Hygiene rule in tasks.md matches the approved 011 spec (spec gate 0e8dd5b), FR-002 to FR-004: the same three path patterns, every other path a finding, and reference forms flagged everywhere. The plan cites c8ca396, which predates 011's spec checks. FR-001 to FR-004 are word for word the same at both commits, so the citation is stale but correct in substance. Checked on this branch: no occurrence of the operator id outside 011's path scope, and no reference form in any record. Triage 011 is still in plan squad; its FR-004 lets the plan add reference forms. No record needs rewording. | Optionally cite 0e8dd5b. Before landing, check the hygiene run against triage 011 as merged on main, not against this list (tasks.md Dependencies already says this). |
| I1 | Inconsistency | LOW | spec.md:L216-218 (Key Entity "First-party manifest": `package.json` or `Cargo.toml`); data-model.md:L15-18; research.md R1; tasks.md T004, T008 | The plan side treats `package.yaml` and `package.json5` outside `vendor/ocelle/` as an automatic finding ("only package.json manifests are allowed"). The spec's entity and FR-001 name only `package.json` and `Cargo.toml`. This tightens the spec rather than contradicting it, but the term "first-party manifest" now means slightly different things in different files. | Optionally add one sentence to the spec's Key Entity, or a note in data-model.md saying the two extra names are a plan tightening. |

**Assessment of op 014 (asked for under E1).** The approved triage `triage/014-story-test-ts-suites.md`
(origin `claude/tooling-story-test-suites`, b744964) has no spec yet. It puts these in scope: an offline
`pnpm install --frozen-lockfile --offline` (or equivalent) from the shared store in `setup_command` (scope item 4);
the two studio#63 hygiene tests passing in a temporary worktree, and spawned children covered by the
missing-package check, "so a missing package is SKIPPED or unusable, never an assertion failure" (item 5); and an
unchanged base exiting 0 apart from studio#62 (item 6). `yaml` 2.9.1 is a root devDependency in `pnpm-lock.yaml`, so
that install would make it resolvable. Then `hygiene.test.mjs` and a `yaml`-using `community-templates.test.mjs`
would run, and E1, E2 and E3 would be resolved.

This holds under these conditions:
- 014 lands on main and main is merged here before the phase's `red.sh` and `tdd-check.sh` runs. `setup_command` is
  read from the current checkout's `story-config.yml` (`common.sh:117-118`), so later runs against older base
  commits get the install too. `story-test.sh` itself comes from the commit under test.
- The shared store holds the lockfile's packages. A store miss is exit 2, unusable.
- The studio#62 cargo flake stays until op 004 lands, unless 014's suite selection keeps cargo out of a phase
  that does not touch Rust.

Until all of this is true, E1 stands.

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 licence-gate-fails-non-apache | Yes | T004, T007, T008, T009, T012, T013 | Active hygiene gate; `vendor/ocelle/` prefix only |
| FR-002 licence-plant | Yes | T005, T011, T013 | Overlay plant on `packages/mission-shell/package.json` |
| FR-003 test-first-no-network | Yes | T003, T004, T006 | Red evidence quality: E1, E2 |
| FR-004 contributing | Yes | T021, T024 | US2 walkthrough not executed: C1 |
| FR-005 security-md | Yes | T019, T015, T018, T023 | |
| FR-006 code-of-conduct | Yes | T020 | Source unnamed: E4 |
| FR-007 issue-and-pr-templates | Yes | T030, T031, T032, T033, T034 | |
| FR-008 readme-opening | Yes | T022 | |
| FR-009 hygiene-clean | Yes | T012, T022, T013, T024, T038 | Through the Hygiene rule |
| FR-010 no-email-test | Yes | T015, T016, T018, T023 | Strictest mode, plant on `SECURITY.md` |
| FR-011 template-test | Yes | T026, T027, T035, T036, T038 | Real-files case shape: E3 |
| SC-001 licence-variants | Yes | T004, T013 | |
| SC-002 community-paths-exist | Yes | T038 | Live profile is post-merge operator evidence |
| SC-003 active-gates-green | Yes | T013, T024, T038 | Hygiene red only for the findings the Hygiene rule allows until triage 011 |
| SC-004 email-and-template-variants | Yes | T015, T027 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Finding.rule` | data-model.md:L3-6 | T004, T008, T018 | Cited explicitly; `licence-field` and `email-address` consistent |
| `Finding.message` | data-model.md:L8-11 | T004, T008, T018 | Cited explicitly; one line, `\uXXXX` escaping, 40-character cut, value withheld for e-mail; consistent with research R1 and R3 |
| `First-party manifest` (path scope) | data-model.md:L13-20 | T004, T008 | Cited explicitly; `startsWith` on `vendor/ocelle/`; see I1 |
| `Templates` (per-file shape) | data-model.md:L22-28 | T027, T030, T031, T032, T033, T035 | Cited by entity and file path; ids, `blank_issues_enabled: false` and the security route consistent with research R4 |

**Constitution Alignment Issues:** none. E1 and E2 concern how much the test-first evidence is worth
(principle VIII), but the artifacts do not conflict with a MUST: they record manual evidence as manual and never
as a pass. The hygiene gate staying red on this branch until triage 011 merges is a dependency the plan records,
and landing needs a fully green hygiene run (tasks.md Dependencies).

**Unmapped Tasks:** none that matter. T001, T002, T014 and T025 are flow steps. T010's `gitattributes.test.mjs`
import is a plan decision with no FR of its own (T1).

**Metrics:**

- Total Requirements: 15 (FR-001 to FR-011, SC-001 to SC-004)
- Total Tasks: 38
- Coverage % (requirements with >=1 task): 100
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- No CRITICAL issue. E1 (HIGH) does not block the tasks gate, but it blocks phase acceptance: as the tooling stands,
  every phase's `tdd-check.json` is `fail` and `red.sh`'s red cannot be trusted. Before T002, the operator should
  choose between landing op 014 first and an interim decision on manual red/green evidence. Then amend T006, T017
  and T029 to match (manually edit tasks.md).
- Settle G1 (a fresh spec gate row, or the operator confirming the plan approval covers the amendment) before the
  tasks gate.
- MEDIUM items to fold into tasks.md before implementation: E2 (the wording of the manual-evidence entry), E3 (the
  phase 3 real-files shape, decided before T027), E4 (the Covenant source and how the copy is checked), C1 (the US2
  walkthrough in T024).
- LOW items (T1, T2, I1) are optional wording fixes.
