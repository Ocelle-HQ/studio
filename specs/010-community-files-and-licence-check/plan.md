# Implementation Plan: Community files and licence check

**Branch**: `claude/w1-design-c-community` | **Date**: 2026-12-21 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/010-community-files-and-licence-check/spec.md` (spec gate approved,
`approvals.md`; the FR-001 vendor exclusion, amended after plan squad round 1, fork PLAN-SECURITY-1-002 (a), is
covered by the fresh spec approval recorded in 3384d07; the later wording of PLAN-SECURITY-1-003 into the spec,
analysis I1, is reported to the operator). Triage: `triage/010-licence-readme-community-files.md` (class
`governance-security`; areas docs-hygiene, security, ci-perf). Issue studio#3.

## Summary

Add a licence-field rule to the active hygiene gate (every first-party `package.json` and `Cargo.toml`, outside
`vendor/ocelle/`, says exactly `Apache-2.0`, crates may inherit it from the workspace), with a plant. Widen the
hygiene e-mail rule to the community files, where no address passes at all, with a plant. Write `CONTRIBUTING.md`,
`SECURITY.md`, `CODE_OF_CONDUCT.md` (Contributor Covenant 2.1, GitHub private vulnerability reporting as the only
enforcement route), the README opening, three issue forms with a `config.yml`, and a PR template, the templates
checked by a test that parses them. Decisions: [research.md](research.md).

## Technical Context

Line anchors are those of `origin/main` at 753b212; the lane orchestrator merges main into this branch before
phase 1, once mission 014 is on main (tasks.md T001; Risks).

**Language/Version**: Node 22.22.2 ESM (`scripts/hygiene/*.mjs`), Markdown, GitHub issue-form YAML

**Primary Dependencies**: Node built-ins; `yaml` (already fetched for the hygiene gate by
`.github/actions/node` with `fetch: yaml ajv`, and statically imported by `scripts/hygiene/hygiene.test.mjs:10`).
No new dependency. In the story worktrees of `red.sh` and `tdd-check.sh`, `yaml` resolves once mission 014 is merged in
(its offline install from the shared pnpm store; Risks).

**Storage**: N/A

**Testing**: `node --test` through `pnpm test:scripts` (directory `scripts/hygiene`, loaded via
`scripts/hygiene/index.js`). A test file `index.js` does not import never runs in CI (`gitattributes.test.mjs` today),
so phase 1 adds a test in `hygiene.test.mjs` that every `scripts/hygiene/*.test.mjs` is imported by `index.js`, and
imports `gitattributes.test.mjs`. The `test:scripts` glob is not changed: that would change the hygiene ciCommand in
`plant.json` and `ci.yml` together. Gate: `hygiene` job (`ci.yml:47-70`:
`pnpm hygiene && pnpm test:scripts && pnpm test:terminology`) and its proof leg (`gates/plants/hygiene/plant.json`).

**Target Platform**: CI and contributor machines; GitHub's issue and PR UI for the templates.

**Project Type**: repository governance files plus one hygiene rule.

**Performance Goals**: the hygiene gate stays within its current budget (the licence rule reads ~9 small files).

**Constraints**: the rule reads `git ls-files -co --exclude-standard` (the list check-hygiene already builds,
`check-hygiene.mjs:44-47`), outside `vendor/ocelle/` (`VENDOR_DIR`, a prefix from the repository root, never a
substring match); no network; no committed non-Apache manifest under a manifest file name; no email address at all in
the community files, the reserved placeholder domains included (spec FR-010; operator decision
PLAN-DOCS-HYGIENE-1-003 (b)).

**Scale/Scope**: 2 new hygiene modules, 2 new test files (`licence.test.mjs`, `community-templates.test.mjs`) and 2
extended (`public-repo.test.mjs`, `hygiene.test.mjs`), 2 plant entries, 8 new repository files, the README opening,
`## Licence` sentence and `Gate: hygiene` row, and `docs/hygiene.md`.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Note |
|---|---|---|
| I, V, VI | Pass | `CONTRIBUTING.md` describes the screen rules of I, V, VI and links the constitution (spec FR-004). |
| II, III, IV | Pass | No runtime or contract change. |
| VII. Hygiene | Pass, with a known dependency | Both new rules strengthen the gate; every new file passes it. Known dependency: the `private-repo-ref` rule (`rules.mjs:168`) flags the bare operator id in this mission's flow records (`spec.md`, `approvals.md`, the triage 010 record, the spec check records); the records stay as they are. Triage 011 (at c8ca396; its spec FR-002, FR-003, FR-004 and User Story 2, word for word the same at its spec gate 0e8dd5b) allows the bare id only in markdown flow records, decided by path: `triage/NNN-*.md`, the top-level `*.md` of `specs/NNN-*/` and `ops/NNN-*/`, and `*.md` under their `reviews/` and `checklists/`. Every other file stays a finding, including JSON review evidence (`reviews/**/lens-*.json`, `tdd-check.json`), `contracts/` and the READMEs, and any org or repository reference form of the id (`<id>/<name>`, `github.com/<id>`, `<id>.<host>`) stays a finding everywhere, records included. Every current operator-id finding on this branch is a bare occurrence in an allowed markdown record; none is in a `.json` file (the one JSON occurrence, `reviews/plan/round-1/lens-correctness.json:33`, was redacted to `<operator-id>` in e32abef on the operator's authorisation). Triage 011 must land on main, and main must be merged into this branch, before this branch lands. That second merge of main, after triage 011 lands and before this branch lands, is `/ocelle-land` step 7's own `git merge --signoff origin/main`, which comes after the landing fold; it needs no exception, and no lane or implementer merges main a second time during the run. Until then the hygiene gate is red on this branch for those records only; a finding outside 011's scope (a JSON file, another path, a reference form) is a real failure that this branch must clear itself. |
| VIII. Test-first | Pass (dependency: mission 014) | Phases 1–3 each start with a red test; README/prose ride along in the phase whose red test covers them. Until triage 011 is merged in, every phase's green evidence and the hygiene proof leg record the `private-repo-ref` findings on those flow records as a known red caused by the pending triage 011, listed by file, never as a pass; any other finding is a real failure. The story tooling must see this feature's tests (analysis E1, E2, E3): today `story-test.sh` (the story `test_command`) runs in a worktree with no npm install, so `hygiene.test.mjs` (static `yaml` import) and a `community-templates.test.mjs` that parses the real forms with `yaml` are SKIPPED, while `cargo-pins.test.mjs` and `rust-toolchain.test.mjs` fail on an unchanged base (studio#63: their spawned `check-hygiene.mjs` misses `yaml`, which `story-test.sh` does not detect), so `red.sh` reports `"red": true` at every commit and `tdd-check.sh` fails every phase. Operator decision (a) on analysis E1, relayed 2026-12-21: this feature depends on mission 014 (triage 014, decision mission, class `governance-security`, branch `claude/tooling-story-test-suites`, studio#63), which adds an offline pnpm install from the shared store to the story worktree setup, makes `cargo-pins.test.mjs` and `rust-toolchain.test.mjs` pass in a worktree, and treats a missing package in a spawned child as SKIPPED or unusable, never an assertion failure. Implementation of this feature does not start until mission 014 is on main and main is merged into this branch (tasks.md T001). How that merge is done is operator decision (a) on analysis finding E1 (2026-12-21, relayed by the orchestrator), the operator's recorded exception to the `ocelle-run` rule "never merge `main` during a run" (`.claude/skills/ocelle-run/SKILL.md` step 4.1): the lane orchestrator itself runs `git merge --signoff origin/main` (never a rebase), outside any delegated step, only after mission 014 is on main, and before `base.sh 1`; no implementer agent ever merges. `ocelle-run` step 4.1 is then read as "no merge commit after the fold base": every phase fold starts at or after `reviews/phase-1/base.sha`, which follows the merge. The landing fold (`/ocelle-land` step 7) starts at `reviews/phase-1/base.sha` (or a later remap commit of a phase fold), never at the PR base, because `fold-history.sh` refuses a range that holds a merge commit; `/ocelle-land` does not read plan.md, so that base is also written in the PR body and the run summary (Risks "Merge of main before Phase 1"). After the merge, T001 checks that `story-test.sh`, run as `red.sh` and `tdd-check.sh` run it, runs `hygiene.test.mjs` without skipping it and passes on the unchanged merged base; T029 checks the same for `community-templates.test.mjs`; if either does not hold, stop and ask the operator. `red.sh` and its recorded `red-commits` are then the red evidence (T006, T017, T029), with `red-phase.log` read file by file as support: the phase's own test files fail on the missing behaviour, and a failure in any other file is listed as unrelated, never counted as red. `reviews/phase-N/evidence.md` stays a supplementary record; no manual red run replaces `red.sh`. |
| IX. Independent review | Pass | governance-security: phase reviews with security, docs-hygiene, ci-perf lenses; landing review. |
| X. Signed-off commits | Pass | `CONTRIBUTING.md` documents it. |

Post-design re-check: I–VII and IX–X unchanged; VIII passes once mission 014 is merged in (its row).

## Project Structure

### Documentation (this feature)

```text
specs/010-community-files-and-licence-check/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── contracts/community-files.md   # what each file must contain, what the tests assert
└── tasks.md
```

### Source Code (repository root)

```text
scripts/hygiene/
├── licence.mjs                 # NEW: checkLicences(root, files) → findings, rule 'licence-field'
├── licence.test.mjs            # NEW (red first)
├── cargo-pins.mjs              # export the TOML line helpers (no behaviour change)
├── rules.mjs                   # e-mail scope: + COMMUNITY_FILES (every address flagged)
├── public-repo.test.mjs        # + community paths flagged (reserved domains too), README/LICENSE still not
├── hygiene.test.mjs            # + index.js imports every *.test.mjs; plant list; issue forms are not gate texts
├── community-templates.mjs     # NEW: templateProblems({ forms, config, prTemplate })
├── community-templates.test.mjs# NEW: real files pass; each variant fails
└── index.js                    # + licence, community-templates and gitattributes test files
scripts/check-hygiene.mjs       # configFindings calls checkLicences; gate texts read only workflows and actions
gates/plants/hygiene/plant.json # + licence plant, + community e-mail plant (appended at the end)
docs/hygiene.md                 # Rules table: + licence-field; email-address row names the community files
CONTRIBUTING.md, SECURITY.md, CODE_OF_CONDUCT.md            # NEW
.github/ISSUE_TEMPLATE/{bug,feature,epic}.yml, config.yml  # NEW
.github/pull_request_template.md                            # NEW
README.md                       # opening (lines 1-4) rewritten; `## Licence` sentence; `Gate: hygiene` row
```

**Structure Decision**: both checks live in the hygiene gate (active, no install, already reads every unignored
file); not the manifest gate (it needs a full install and checks mission-ui only).

## Phases

| Phase | Requirements | Red test first | Touches |
|---|---|---|---|
| 1. Licence rule | FR-001, FR-002, FR-003 | `scripts/hygiene/licence.test.mjs`, in a temporary git repo (helper pattern `hygiene.test.mjs:715`): every SC-001 variant fails, including `vendor/other/package.json` and `packages/x/vendor/package.json`; a `package.yaml` and a `package.json5` each fail; each fail-closed construct of research R1 fails (multi-line string opener, repeated `[package]`, repeated `[workspace.package]`, second `license` key in one table, unplaceable `license` key); a value holding a newline gives a one-line message; a non-Apache manifest under `vendor/ocelle/` is not checked; the current-tree shape passes; both TOML inheritance forms pass. `scripts/hygiene/hygiene.test.mjs`: every `scripts/hygiene/*.test.mjs` is imported by `index.js` (fails today: `gitattributes.test.mjs`), and the ordered expectFailPattern list holds the licence pattern (fails until the plant is appended) | add `scripts/hygiene/licence.mjs`, `scripts/hygiene/licence.test.mjs`; modify `scripts/hygiene/cargo-pins.mjs` (export `stripComment`, `unquote`, `logicalLines`, `parseHeader`, `inlineFields`; no behaviour change), `scripts/check-hygiene.mjs` (`configFindings` calls `checkLicences`), `scripts/hygiene/index.js` (+ `licence.test.mjs`, + `gitattributes.test.mjs`), `scripts/hygiene/hygiene.test.mjs`, `gates/plants/hygiene/plant.json` (licence plant appended at the end), `README.md` (`## Licence`: "every first-party manifest, outside `vendor/ocelle/`, declares Apache-2.0, enforced by the hygiene gate's `licence-field` rule", replacing the claim about every `package.json`; `Gate: hygiene` row: + licence field), `docs/hygiene.md` (+ `licence-field` row) |
| 2. Security, conduct, contributing, README | FR-004, FR-005, FR-006, FR-008, FR-009, FR-010 | `scripts/hygiene/public-repo.test.mjs`: an address in `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `.github/ISSUE_TEMPLATE/*`, `.github/pull_request_template.md` is flagged, including addresses at `example.com`, `example.org`, `example.net`, `.invalid` and a noreply address (fails today: those paths are out of scope); README.md and LICENSE are still not flagged. `scripts/hygiene/hygiene.test.mjs`: the ordered expectFailPattern list holds the e-mail plant pattern | modify `scripts/hygiene/rules.mjs`, `scripts/hygiene/public-repo.test.mjs`, `scripts/hygiene/hygiene.test.mjs`, `gates/plants/hygiene/plant.json` (e-mail plant appended at the end), `README.md` (opening lines 1-4; `Gate: hygiene` row: community files in the e-mail clause), `docs/hygiene.md` (`email-address` row: community files, no address passes); add `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md` |
| 3. Issue and PR templates | FR-007, FR-011 | `scripts/hygiene/community-templates.test.mjs`: the real files pass (fails today: missing); each SC-004 variant fails, and one variant per rule class of research R4 fails (missing `problem`, `evidence`, `acceptance` or `related` id in each form; `bug.yml` without its security markdown item; disallowed top-level key; unknown `type`; missing `attributes.label`; duplicate or malformed id; duplicate label; markdown-only body; contact link missing `name`, `url` or `about`; security contact link on a foreign host or repository). `scripts/hygiene/hygiene.test.mjs`: an issue form naming a governance `.sh` path does not make that script a gate script (fails today: `check-hygiene.mjs:209` reads every `.github/*.yml` as a gate text) | add `scripts/hygiene/community-templates.mjs`, `scripts/hygiene/community-templates.test.mjs`, `.github/ISSUE_TEMPLATE/bug.yml`, `.github/ISSUE_TEMPLATE/feature.yml`, `.github/ISSUE_TEMPLATE/epic.yml`, `.github/ISSUE_TEMPLATE/config.yml`, `.github/pull_request_template.md`; modify `scripts/hygiene/index.js` (+ `community-templates.test.mjs`), `scripts/check-hygiene.mjs` (gate-text pattern narrowed to `^\.github\/(?:workflows\|actions)\/.*\.ya?ml$`), `scripts/hygiene/hygiene.test.mjs` |

Phase rules:

- Phases run in this order; each depends on the one before it (phase 2's e-mail plant follows phase 1's licence plant
  in `plant.json`; phase 3's forms are inside phase 2's e-mail scope).
- New plants are appended at the end of `plant.json`; the positional assertions in `hygiene.test.mjs:841-863` stay
  as they are, and its ordered expectFailPattern list is extended with each new pattern in the same phase.
- The proof leg fails when any expectFailPattern appears in the clean run's output, test titles included
  (`scripts/gate-proof/lib.mjs:235`). New test titles and passing output MUST NOT contain any hygiene
  expectFailPattern, in particular the bare `email-address` (the second plant), `[licence-field] packages/mission-shell/package.json`
  and `[email-address] SECURITY.md`.
- Every new `scripts/hygiene/*.test.mjs` is imported by `index.js` in the phase that adds it (the phase 1 test
  enforces this).
- No phase has Rust code; no `tdd-exempt.md` of kind `rust-inline` is expected.

## Risks

- **#4 adds to CONTRIBUTING.md later** (Cargo age policy): this mission creates the file with a section for supply
  chain that studio#4 extends.
- **Main has moved**: PR 55 (hygiene) is merged on main (52d32c0), and main is not an ancestor of this branch. The
  lane orchestrator merges main before phase 1, after mission 014 is on main (tasks.md T001); the anchors in this plan
  and in research.md are main's, and T002 checks them on the merged tree.
- **Story tooling dependency (mission 014)**: as the story tooling stands, `red.sh` and `tdd-check.sh` cannot judge
  this feature (Constitution Check VIII; analysis E1, E2, E3). Mission 014 (triage 014, branch
  `claude/tooling-story-test-suites`, studio#63) installs the Node dependencies offline from the shared pnpm store in
  the story worktree setup, makes the two studio#63 hygiene tests pass there, and treats a missing package in a spawned
  child as SKIPPED or unusable. It lands first. Implementation does not start until mission 014 is on main and main is
  merged here, and the merged `story-test.sh` is checked to run `hygiene.test.mjs` unskipped and to pass on the
  unchanged base (tasks.md T001). With it, phase 3's real-files case stays in `community-templates.test.mjs` as the
  Phases table says. If mission 014 lands with a different scope, or a phase's own test file is still SKIPPED, stop and
  ask the operator. The studio#62 cargo flake can still fail a run at random until op 004 lands; such a failure is
  listed as unrelated in the phase evidence, never counted as red or green.
- **Merge of main before Phase 1 (operator decision (a) on analysis E1, 2026-12-21)**: the operator's recorded
  exception to the `ocelle-run` rule "never merge `main` during a run". The lane orchestrator runs
  `git merge --signoff origin/main` itself (never a rebase), outside any delegated step, only after mission 014 is on
  main, and before `base.sh 1`; no implementer agent ever merges. Every phase fold starts at or after
  `reviews/phase-1/base.sha`, and the landing fold starts at that `base.sha` (or a later remap commit of a phase
  fold), never at the PR base, because `fold-history.sh` refuses a range that holds a merge commit. `/ocelle-land`
  does not read plan.md or tasks.md (its step 7 otherwise folds from the PR base, which `fold-history.sh` rejects).
  So the landing-fold base (phase 1's `base.sha`, or a later remap commit of a phase fold, named by its commit) must
  also be written in the PR body and in the run summary (`summary.sh --commit`), where the landing pass reads it.
  If the merged `story-test.sh` skips `hygiene.test.mjs` or fails on the unchanged base, stop and ask the operator.
- **Triage 011 is the remaining hygiene overlap**: it changes `rules.mjs` (the `private-repo-ref` allowance for the
  bare operator id in markdown flow records only, by path; JSON evidence and reference forms stay findings) and may
  touch `plant.json`. It must land on main and main must be merged in before this branch lands
  (Constitution Check VII); any textual conflict is resolved in that merge. That second merge of main is
  `/ocelle-land` step 7's own merge of main, after the landing fold; it needs no exception, and no lane or
  implementer merges main a second time during the run.
- **Operator id in JSON review evidence**: triage 011 never allows the id in `.json` files. New JSON review evidence
  (`reviews/**/lens-*.json`, `tdd-check.json`) must never quote the operator id, not even inside a probe or a quoted
  pattern; it writes `<operator-id>` instead. A lens that needs the pattern cites `rules.mjs:168` (`PRIVATE_OWNER`).
- **Private vulnerability reporting is off**: SECURITY.md and the CoC point at it; the PR description must tell the
  operator to enable it.
- **Contributor Covenant text**: copied verbatim from version 2.1 (CC BY 4.0, attribution kept), fetched from
  `https://www.contributor-covenant.org/version/2/1/code_of_conduct/code_of_conduct.md`; the URL and the sha256 of
  the fetched text are recorded in the phase 2 evidence, and the phase review diffs `CODE_OF_CONDUCT.md` against that
  text. The only change allowed is its contact placeholder, replaced by the private reporting route, so the file holds
  no address. If the text cannot be fetched, stop and escalate; never write it from memory (tasks.md T020).

## Complexity Tracking

No constitution violations.
