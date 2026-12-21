# Tasks: Community files and licence check

**Input**: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md),
[contracts/community-files.md](contracts/community-files.md), [quickstart.md](quickstart.md)

**Tests**: required (FR-003, FR-010, FR-011, constitution VIII). Class `governance-security`. Phases 1, 2 and 3 are
test-first: each starts with a tests-only red commit whose failure is the red evidence named in plan.md "Phases". No
phase has Rust code, so no `tdd-exempt.md` of kind `rust-inline` is expected. Every proof runs in the active `hygiene`
gate (`pnpm hygiene && pnpm test:scripts && pnpm test:terminology`, `ci.yml` job `hygiene`) and its proof leg
(`gates/plants/hygiene/plant.json`).

**Organization**: the three phases of plan.md, in plan order; each phase is one implement → review unit. There is no
separate setup, foundational or polish phase: the hygiene gate, its tests and its plants already exist; the merge of
main the plan requires before phase 1 is the first task of Phase 1, and the cross-cutting checks (gates, hygiene,
quickstart) are tasks inside each phase.

## Format: `[ID] [P?] [Story] Description`. Each task gives its prerequisites and the exact paths it touches.

- **[P]**: can run in parallel with the other [P] tasks of the same block (different files, no open prerequisite).
- **[USn]**: the user story of spec.md the task serves. Paths are relative to the repository root. Line anchors are
  those of `origin/main` at 753b212 (plan Technical Context); they hold on this branch once T001 has merged main.
- Phase evidence that is not a script anchor (gate output at the red commit, quickstart runs, proof-leg output) is
  written, redacted (`tooling/speckit/bin/redact-sandbox-paths.sh`), to
  `specs/010-community-files-and-licence-check/reviews/phase-<N>/evidence.md`.
- **Hygiene rule** (plan Constitution Check rows VII and VIII). Run `node scripts/check-hygiene.mjs` before each commit
  that touches docs, and at each phase's verification. Until triage 011 is on main and merged here, a
  `private-repo-ref` finding for the bare operator id is allowed only when its path is inside triage 011's scope:
  `triage/NNN-*.md`, the top-level `*.md` of `specs/NNN-*/` and `ops/NNN-*/`, and `*.md` under their `reviews/` and
  `checklists/`. Such findings are recorded in the evidence as a known red caused by the pending triage 011, listed by
  file, never as a pass. Every other finding blocks: any other rule, any other path (JSON review evidence such as
  `reviews/**/lens-*.json` and `tdd-check.json`, `contracts/`, the READMEs, the new community files), and any
  reference form of the id (`<id>/<name>`, `github.com/<id>`, `<id>.<host>`) in any path, records included. New gate
  rows and review records will add findings; the rule decides, not a list. JSON evidence writes `<operator-id>`,
  never the id, not even inside a quoted pattern (plan Risks); a lens that needs the pattern cites `rules.mjs:168`.
- **Proof-leg titles** (plan Phase rules): no new test title and no passing output may contain a hygiene
  expectFailPattern, in particular the bare `email-address`, `[licence-field] packages/mission-shell/package.json`
  and `[email-address] SECURITY.md` (`scripts/gate-proof/lib.mjs:235`).
- **Red evidence note (checked against the story scripts).** `red.sh` and `tdd-check.sh` run the story
  `test_command`, `tooling/speckit/bin/story-test.sh`, which runs `node --test` on every tracked `*.test.mjs` (`git
  ls-files -- '*.test.mjs'`, any depth, so `scripts/hygiene/*.test.mjs` is covered: 36 tracked files under `scripts/`
  on main) plus cargo. It runs them in a fresh detached worktree with no npm install (`setup_command` only fetches
  cargo). There, a file that imports `yaml` statically is SKIPPED (`missing-deps.mjs`), and a file whose run fails with
  `Cannot find package '…'` is SKIPPED as a whole; a SKIPPED file never counts as red. Checked on main in such a
  worktree: `hygiene.test.mjs` is SKIPPED (`yaml`); `public-repo.test.mjs` runs (25 pass; its `--scan-dir` spawn of
  `check-hygiene.mjs` needs no `yaml`); a full `check-hygiene.mjs` run (no `--scan-dir`) imports `yaml` and fails
  there. A test file that fails with `ERR_MODULE_NOT_FOUND` or `SyntaxError` makes the run unusable (exit 2), not red.
  `tdd-check.sh` also runs the phase's final test files against the phase's base, where a new module does not exist.
  Consequences for this feature: (1) `licence.test.mjs`, `public-repo.test.mjs` and `community-templates.test.mjs`
  import no npm package, never run `check-hygiene.mjs` without `--scan-dir`, and load the new module under test so
  that its absence is an assertion failure, not a module error (for example
  `const mod = await import('./licence.mjs').catch(() => ({}))` and an assertion that the export is a function; the
  failure message must not contain `ERR_MODULE_NOT_FOUND`); (2) the `hygiene.test.mjs` red cases of every phase are
  SKIPPED by `red.sh`, so their failing output is recorded in `evidence.md` from a run with `yaml` fetched (`node
  .github/scripts/locked-fetch.mjs yaml ajv`, as CI does) and a reviewer judges red from it; (3) Phase 3's "real
  files pass" case needs `yaml` to parse the forms; see T029.
- **Issue references** in the README opening, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md` and the
  templates are written `[studio#N](https://github.com/Ocelle-HQ/studio/issues/N)`; no bare `#N` there (research R5,
  contracts/community-files.md review checklist).

## Phase 1: Licence rule

**Goal**: the hygiene gate's new `licence-field` rule fails on every first-party `package.json` or `Cargo.toml`
(outside `vendor/ocelle/`, a prefix from the repository root) whose licence is not exactly `Apache-2.0`, allowing a
crate's workspace inheritance in both TOML forms; a plant proves it in the proof leg; every `scripts/hygiene/*.test.mjs`
is run by `index.js` (US1; FR-001, FR-002, FR-003).

**Independent test**: `pnpm hygiene && pnpm test:scripts` passes on the tree (apart from the findings the Hygiene rule
allows); setting `"license": "MIT"` in `packages/mission-shell/package.json` makes `pnpm hygiene` print
`FINDING [licence-field] packages/mission-shell/package.json…` (quickstart, Phase 1); the hygiene proof leg
(`node scripts/gate-proof.mjs local --only hygiene`) catches the licence plant.

**Test-first**: yes. Red evidence (plan.md): `scripts/hygiene/licence.test.mjs`, in a temporary git repo (helper
pattern `hygiene.test.mjs:715`): every SC-001 variant fails, including `vendor/other/package.json` and
`packages/x/vendor/package.json`; a `package.yaml` and a `package.json5` each fail; each fail-closed construct of
research R1 fails (multi-line string opener, repeated `[package]`, repeated `[workspace.package]`, second `license` key
in one table, unplaceable `license` key); a value holding a newline gives a one-line message; a non-Apache manifest
under `vendor/ocelle/` is not checked; the current-tree shape passes; both TOML inheritance forms pass.
`scripts/hygiene/hygiene.test.mjs`: every `scripts/hygiene/*.test.mjs` is imported by `index.js` (fails today:
`gitattributes.test.mjs`), and the ordered expectFailPattern list holds the licence pattern (fails until the plant is
appended).

**Touches**: add `scripts/hygiene/licence.mjs`, `scripts/hygiene/licence.test.mjs`; modify
`scripts/hygiene/cargo-pins.mjs` (export `stripComment`, `unquote`, `logicalLines`, `parseHeader`, `inlineFields`; no
behaviour change), `scripts/check-hygiene.mjs` (`configFindings` calls `checkLicences`), `scripts/hygiene/index.js`
(+ `licence.test.mjs`, + `gitattributes.test.mjs`), `scripts/hygiene/hygiene.test.mjs`,
`gates/plants/hygiene/plant.json` (licence plant appended at the end), `README.md` (`## Licence` sentence;
`Gate: hygiene` row: + licence field), `docs/hygiene.md` (+ `licence-field` row).

### Merge and base for Phase 1

- [ ] T001 Merge `origin/main` into `claude/w1-design-c-community` (a merge, never a rebase), signed off
  (`git merge --signoff origin/main`), before `base.sh 1` and before any phase-1 change (plan Risks, "Main has
  moved"; research header). Resolve any conflict keeping main's code and this branch's `specs/010-*/` records. Then
  confirm the anchors the tasks below use still hold on the merged tree, and note any that moved in the phase
  evidence: `scripts/check-hygiene.mjs:44-47`, `:181-222`, `:209`; `scripts/hygiene/cargo-pins.mjs:14`, `:27`, `:68`,
  `:82`, `:109`; `scripts/vendor/integrity.mjs:11`; `scripts/gate-proof/lib.mjs:192-219`, `:235`;
  `scripts/hygiene/rules.mjs:62-76`, `:168`, `:235-242`; `scripts/hygiene/hygiene.test.mjs:715`, `:841-863`;
  `scripts/hygiene/public-repo.test.mjs:182`; `README.md` L44, L221, L487, L665; `gates/plants/hygiene/plant.json`
  (18 entries). Run `node scripts/check-hygiene.mjs` and classify every finding by the Hygiene rule. If
  `git merge-base --is-ancestor origin/main HEAD` already holds, only verify and record. Tick this task in the
  phase-1 commit (T013).
  Prerequisites: none.
  Modifies: the merge commit (main's files); no file of this feature.
- [ ] T002 Run `.specify/extensions/story/scripts/base.sh 1` after T001 and before any other change.
  Prerequisites: T001.
  Adds: `specs/010-community-files-and-licence-check/reviews/phase-1/base.sha` (written by `base.sh`).
- [ ] T003 [US1] Scaffold: add `scripts/hygiene/licence.mjs` exporting `checkLicences(root, files)` that returns `[]`,
  wired into nothing. Commit it alone, signed off: `chore(010-community-files-and-licence-check): phase 1 scaffold`,
  and run `.specify/extensions/story/scripts/scaffold.sh 1` (it must report `"recorded": true`).
  Prerequisites: T002.
  Adds: `scripts/hygiene/licence.mjs`,
  `specs/010-community-files-and-licence-check/reviews/phase-1/scaffold.sha`.

### Tests (red) for Phase 1

- [ ] T004 [P] [US1] Create `scripts/hygiene/licence.test.mjs`: a temporary git repository per case (own helper after
  the pattern of `hygiene.test.mjs:715`; manifests written at test time only, never committed under a manifest name,
  FR-003), its file list from `git ls-files -co --exclude-standard`, `checkLicences(dir, files)` called in-process
  (no `yaml`, no spawn of `check-hygiene.mjs`; see the red evidence note). Cases (SC-001, research R1; `data-model.md`
  First-party manifest, `Finding.rule`, `Finding.message`): fails naming the file for `"license": "MIT"`, no
  `license`, a non-string value, `"private": true` with no licence, an SPDX expression (`Apache-2.0 OR MIT`); a member
  crate with another `license`, with neither `license` nor inheritance, with only `license-file`; a workspace root
  whose `[workspace.package] license` is not `Apache-2.0`; a non-Apache manifest under `gates/fixtures/` and under
  `gates/plants/`, untracked as well as tracked; `vendor/other/package.json`; `packages/x/vendor/package.json`;
  `package.yaml` and `package.json5` (`only package.json manifests are allowed`); each fail-closed construct (a `"""`
  or `'''` opener, repeated `[package]`, repeated `[workspace.package]`, a second `license` key in one table, a
  `license` or `package.license` key that cannot be placed in a table) giving
  `cannot read the licence safely: <construct>` without the file's text. Passes: the current-tree shape (root
  `package.json`, three workspace packages, workspace `Cargo.toml` with `license = "Apache-2.0"`, four crates with
  `license.workspace = true`); `license = { workspace = true }`; a non-Apache manifest under `vendor/ocelle/`; a
  non-Apache manifest in a git-ignored `node_modules/`. Message shape: a value holding a newline, a non-ASCII
  character and a `::` prefix gives one line that does not start with `::`, escaped as `\uXXXX`, cut to 40 characters
  with `...`. Titles hold no expectFailPattern (Format notes).
  Prerequisites: T003.
  Adds: `scripts/hygiene/licence.test.mjs`.
- [ ] T005 [P] [US1] In `scripts/hygiene/hygiene.test.mjs`: add a test that reads `scripts/hygiene/` and asserts
  every `*.test.mjs` there is imported by `scripts/hygiene/index.js` (fails today on `gitattributes.test.mjs`, and
  would fail on `licence.test.mjs`); extend the ordered expectFailPattern list at `:841-863` with
  `[licence-field] packages/mission-shell/package.json` as its last entry, leaving the positional assertions
  (`plants[14]`, `plants.slice(7, 14)`, `plants.slice(15, 17)`, `plants[17]`) as they are (research R2).
  Prerequisites: T003.
  Modifies: `scripts/hygiene/hygiene.test.mjs`.
- [ ] T006 Commit T004–T005 alone, signed off: `test(010-community-files-and-licence-check): phase 1 red — Licence
  rule`. Run `.specify/extensions/story/scripts/red.sh 1 phase`; it must report `"tests_only": true` and
  `"red": true` (from `licence.test.mjs`; `hygiene.test.mjs` is SKIPPED there). With `yaml` fetched, run
  `node --test scripts/hygiene/licence.test.mjs scripts/hygiene/hygiene.test.mjs` at that commit and record its
  failing output (every licence case that expects a finding; the `index.js` import test naming
  `gitattributes.test.mjs` and `licence.test.mjs`; the expectFailPattern list) in the phase evidence file. Every
  failure must be for the missing behaviour, not a typo or an import error.
  Prerequisites: T004, T005.
  Adds: `specs/010-community-files-and-licence-check/reviews/phase-1/red-commits` and `red-phase.log` (by `red.sh`),
  `specs/010-community-files-and-licence-check/reviews/phase-1/evidence.md`.

### Implementation for Phase 1

- [ ] T007 [P] [US1] In `scripts/hygiene/cargo-pins.mjs`, export `stripComment` (`:14`), `unquote` (`:27`),
  `logicalLines` (`:68`), `parseHeader` (`:82`) and `inlineFields` (`:109`) with no behaviour change (research R1);
  `scripts/hygiene/cargo-pins.test.mjs` stays green unchanged.
  Prerequisites: T006.
  Modifies: `scripts/hygiene/cargo-pins.mjs`.
- [ ] T008 [US1] Implement `checkLicences(root, files)` in `scripts/hygiene/licence.mjs` (research R1; `data-model.md`
  First-party manifest, `Finding.rule`, `Finding.message`): keep files whose last path segment is `package.json`,
  `Cargo.toml`, `package.yaml` or `package.json5` and whose path does not start with `` `${VENDOR_DIR}/` `` (imported
  from `scripts/vendor/integrity.mjs:11`; `startsWith`, never `includes()`); apply the `package.json`, workspace and
  member-crate rules and the fail-closed constructs with the TOML helpers imported from `cargo-pins.mjs` (not copied);
  build each message with the escaping and 40-character cut of research R1, so it never carries raw manifest text and
  is one line. Rule id `licence-field`; findings `{ rule, file, line, message }`.
  Prerequisites: T007.
  Modifies: `scripts/hygiene/licence.mjs`.
- [ ] T009 [US1] In `scripts/check-hygiene.mjs`, make `configFindings` (`:181-222`) call `checkLicences(root, files)`
  with the list `listFiles` already builds (`:44-47`, `git ls-files -co --exclude-standard`), so untracked plants are
  seen and ignored build output is not (FR-001).
  Prerequisites: T008.
  Modifies: `scripts/check-hygiene.mjs`.
- [ ] T010 [P] [US1] In `scripts/hygiene/index.js`, add `void import('./licence.test.mjs');` and
  `void import('./gitattributes.test.mjs');` (plan Testing; the `test:scripts` glob and the hygiene `ciCommand` stay
  unchanged). Confirm `gitattributes.test.mjs` passes on the merged tree; if it fails, stop and report it (it has
  never run in CI) rather than leave it out.
  Prerequisites: T006.
  Modifies: `scripts/hygiene/index.js`.
- [ ] T011 [US1] Append the licence plant at the end of `gates/plants/hygiene/plant.json` (research R2): gate
  `hygiene`, the hygiene `ciCommand` as the other entries give it, an `edits` overlay on the tracked
  `packages/mission-shell/package.json` turning `"license": "Apache-2.0",` into `"license": "MIT",` (line 5; the
  overlay kind of the vendor-integrity plant), expectFailPattern `[licence-field] packages/mission-shell/package.json`.
  No generator, no new directory, nothing committed under a manifest name (FR-002, FR-003).
  Prerequisites: T009.
  Modifies: `gates/plants/hygiene/plant.json`.
- [ ] T012 [P] [US1] Docs (research R5): in `README.md`, replace the `## Licence` claim (L665, "Every `package.json`
  and `Cargo.toml` declares the same licence") with "every first-party manifest, outside `vendor/ocelle/`, declares
  Apache-2.0, enforced by the hygiene gate's `licence-field` rule", and add the licence field to the `Gate: hygiene`
  row (L487); in `docs/hygiene.md`, add a `licence-field` row to the Rules table (scope, the exact-`Apache-2.0` rule,
  workspace inheritance, the `vendor/ocelle/` prefix exclusion, fail-closed constructs). Run
  `node scripts/check-hygiene.mjs` (Hygiene rule).
  Prerequisites: T006.
  Modifies: `README.md`, `docs/hygiene.md`.
- [ ] T013 [US1] Verify and record: with `yaml` fetched, `pnpm hygiene && pnpm test:scripts && pnpm test:terminology`
  green apart from the findings the Hygiene rule allows (listed by file as the known red of triage 011);
  `node --test scripts/hygiene/` runs `licence.test.mjs` and `gitattributes.test.mjs`. Quickstart, Phase 1: set
  `"license": "MIT"` in `packages/mission-shell/package.json`, record the `FINDING [licence-field]
  packages/mission-shell/package.json…` line, undo. Run `node scripts/gate-proof.mjs local --only hygiene` and record
  that the licence plant is caught by its pattern and the clean leg's output and test titles hold no expectFailPattern
  (its remaining red, if any, is only the allowed flow-record findings). Confirm `gates/dormant.json` does not list
  `hygiene` (US1 scenario 7). Commit the phase, signed off: `feat(010-community-files-and-licence-check): phase 1 —
  Licence rule`, with the ticked tasks (T001–T013).
  Prerequisites: T010, T011, T012.
  Modifies: `specs/010-community-files-and-licence-check/reviews/phase-1/evidence.md`,
  `specs/010-community-files-and-licence-check/tasks.md`.

**Checkpoint**: US1 complete; a non-Apache first-party manifest fails the active hygiene gate, and every hygiene test
file runs in CI.

## Phase 2: Security, conduct, contributing, README

**Goal**: `CONTRIBUTING.md`, `SECURITY.md` and `CODE_OF_CONDUCT.md` exist with the content of contracts/community-files.md,
the README opening says what Mission Control is, and the hygiene e-mail rule covers the community files with no
address passing at all, proven by a plant (US2, US3; FR-004, FR-005, FR-006, FR-008, FR-009, FR-010).

**Independent test**: `pnpm hygiene && pnpm test:scripts` passes (Hygiene rule); adding any address to `SECURITY.md`,
even one at `example.com`, makes `pnpm hygiene` print `[email-address] SECURITY.md` (quickstart, Phase 2); the
proof leg catches the e-mail plant; a reader can follow `CONTRIBUTING.md` from clone to a green local hygiene and Rust
gate run (US2 Independent Test).

**Test-first**: yes. Red evidence (plan.md): `scripts/hygiene/public-repo.test.mjs`: an address in `CONTRIBUTING.md`,
`SECURITY.md`, `CODE_OF_CONDUCT.md`, `.github/ISSUE_TEMPLATE/*`, `.github/pull_request_template.md` is flagged,
including addresses at `example.com`, `example.org`, `example.net`, `.invalid` and a noreply address (fails today:
those paths are out of scope); README.md and LICENSE are still not flagged. `scripts/hygiene/hygiene.test.mjs`: the
ordered expectFailPattern list holds the e-mail plant pattern.

**Touches**: modify `scripts/hygiene/rules.mjs`, `scripts/hygiene/public-repo.test.mjs`,
`scripts/hygiene/hygiene.test.mjs`, `gates/plants/hygiene/plant.json` (e-mail plant appended at the end), `README.md`
(opening lines 1-4; `Gate: hygiene` row: community files in the e-mail clause), `docs/hygiene.md` (`email-address`
row: community files, no address passes); add `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`.

### Tests (red) for Phase 2

- [ ] T014 Run `.specify/extensions/story/scripts/base.sh 2` before any change.
  Prerequisites: T013.
  Adds: `specs/010-community-files-and-licence-check/reviews/phase-2/base.sha`.
- [ ] T015 [P] [US3] In `scripts/hygiene/public-repo.test.mjs` (research R3): for each of `CONTRIBUTING.md`,
  `SECURITY.md`, `CODE_OF_CONDUCT.md`, `.github/ISSUE_TEMPLATE/bug.yml`, `.github/ISSUE_TEMPLATE/config.yml` and
  `.github/pull_request_template.md`, an ordinary address, addresses at `example.com`, `example.org`, `example.net`
  and an `.invalid` host, and a noreply address are each flagged as `email-address`, and the message withholds the
  value; an scp form `git@host:owner/repo` there is not flagged; the existing assertion that `README.md` and `LICENSE`
  are not flagged (`:182`) stays. Build each address at run time (no literal address in the test source); use
  `scanText` or the existing `--scan-dir` spawn pattern (`:197`), both of which run without `yaml`. Titles hold no
  expectFailPattern, in particular not the bare `email-address` (Format notes).
  Prerequisites: T014.
  Modifies: `scripts/hygiene/public-repo.test.mjs`.
- [ ] T016 [P] [US3] In `scripts/hygiene/hygiene.test.mjs`, extend the ordered expectFailPattern list (`:841-863`)
  with `[email-address] SECURITY.md` after the licence pattern; positional assertions unchanged (research R3).
  Prerequisites: T014.
  Modifies: `scripts/hygiene/hygiene.test.mjs`.
- [ ] T017 Commit T015–T016 alone, signed off: `test(010-community-files-and-licence-check): phase 2 red — Security,
  conduct, contributing, README`. Run `.specify/extensions/story/scripts/red.sh 2 phase` (`"tests_only": true`,
  `"red": true`, from `public-repo.test.mjs`). With `yaml` fetched, run
  `node --test scripts/hygiene/public-repo.test.mjs scripts/hygiene/hygiene.test.mjs` at that commit and record the
  failing output (each community path and reserved-domain case; the expectFailPattern list) in the phase evidence
  file.
  Prerequisites: T015, T016.
  Adds: `specs/010-community-files-and-licence-check/reviews/phase-2/red-commits`, `red-phase.log`, `evidence.md`.

### Implementation for Phase 2

- [ ] T018 [US3] In `scripts/hygiene/rules.mjs`, add `COMMUNITY_FILES` (`^CONTRIBUTING\.md$`, `^SECURITY\.md$`,
  `^CODE_OF_CONDUCT\.md$`, `^\.github/ISSUE_TEMPLATE/`, `^\.github/pull_request_template\.md$`) to the e-mail scope
  (`EMAIL_SCOPE` / `EMAIL_SCOPE_EXTRA`, `:62-68`, `:235-242`) with its own strictest mode: every address is a finding,
  the reserved domains `EMAIL_ALLOWED` lets through elsewhere (`:69-76`) and noreply addresses included; the scp form
  `git@host:` stays skipped; the message withholds the value (research R3; `data-model.md` `Finding.rule`,
  `Finding.message`). The scope and mode elsewhere are unchanged.
  Prerequisites: T017.
  Modifies: `scripts/hygiene/rules.mjs`.
- [ ] T019 [P] [US3] Write `SECURITY.md` (FR-005, US3 scenario 1, research R5): reports through GitHub private
  vulnerability reporting (the repository Security tab); supported versions: the default branch only, pre-release; in
  scope: the dashboard loopback proxy (studio#21), the desktop webview and its CSP (studio#15, studio#20), the
  contract tooling's network path (`scripts/contract/remote.mjs`), CI and supply chain (`docs/ci.md` "Supply chain");
  no address. Issue references as in the Format notes.
  Prerequisites: T017.
  Adds: `SECURITY.md`.
- [ ] T020 [P] [US3] Write `CODE_OF_CONDUCT.md` (FR-006, US3 scenario 2): the Contributor Covenant 2.1 text verbatim
  with its attribution (CC BY 4.0), copied from the published 2.1 text, not reconstructed from memory; its contact
  placeholder replaced by GitHub private vulnerability reporting as the only enforcement route; no address, no
  moderators contact page (operator decision recorded in spec.md).
  Prerequisites: T017.
  Adds: `CODE_OF_CONDUCT.md`.
- [ ] T021 [P] [US2] Write `CONTRIBUTING.md` (FR-004, US2 scenarios 2-4, research R5): link
  `.specify/memory/constitution.md` as the governing document; the Node, pnpm and Rust pins by pointing at `.nvmrc`,
  `package.json` `packageManager` and `rust-toolchain.toml` (no copied versions); the screen rules of principles I, V
  and VI (data in through properties, the view state in as a property, user intents out as `studio-*` CustomEvents, no
  I/O in screens, Ocelle elements instead of hand-written CSS), `studio-*` for new names, and that existing `sk-*`
  names change in the rename PR; the gates by pointing at the gate jobs in `.github/workflows/ci.yml` and at
  `gates/dormant.json`, with the local commands of `docs/ci.md` "Running the gates locally" (no copied list of active
  gates); the dependency age gate by pointing at `pnpm-workspace.yaml` (`minimumReleaseAge`, value not quoted);
  conventional commits with DCO sign-off (`git commit -s`) and the trailer example
  `Signed-off-by: Your Name <your-address>`; the Spec Kit flow (`/ocelle-run`, triage first,
  `docs/development-workflow.md`); a supply-chain section for studio#4 to extend. It does not present the Spec Kitty
  charter or the `sk-*` prefix as the rule for new code. Every version, value or command it quotes matches the
  repository (US2 scenario 3).
  Prerequisites: T017.
  Adds: `CONTRIBUTING.md`.
- [ ] T022 [P] [US2] Rewrite `README.md` lines 1-4 (FR-008, US2 scenario 1, research R5): what Mission Control
  (Studio) is; status (Phase 0/1, screens moving to Ocelle); links to "Run the workbench" (L44) and "Host workspace"
  (L221); the epics studio#1, studio#7, studio#18, studio#19, studio#32 as links; no package renamed. Add the
  community files to the e-mail clause of the `Gate: hygiene` row (L487). In `docs/hygiene.md`, the `email-address`
  row names the community files as a scope where no address passes, reserved domains included. Run
  `node scripts/check-hygiene.mjs` (Hygiene rule).
  Prerequisites: T017.
  Modifies: `README.md`, `docs/hygiene.md`.
- [ ] T023 [US3] Append the e-mail plant at the end of `gates/plants/hygiene/plant.json`, after the licence plant
  (research R3): a generator that appends an address assembled at run time to `SECURITY.md` (restored by
  `git checkout`), gate `hygiene`, the hygiene `ciCommand`, expectFailPattern `[email-address] SECURITY.md`.
  Prerequisites: T018, T019 (the plant needs a tracked `SECURITY.md`).
  Modifies: `gates/plants/hygiene/plant.json`.
- [ ] T024 [US2] [US3] Verify and record: with `yaml` fetched, `pnpm hygiene && pnpm test:scripts &&
  pnpm test:terminology` green apart from the findings the Hygiene rule allows; quickstart, Phase 2: add an address at
  `example.com` to `SECURITY.md`, record `[email-address] SECURITY.md`, undo; `node scripts/gate-proof.mjs local
  --only hygiene` catches both new plants by their patterns and the clean leg holds no expectFailPattern; no bare
  `#N` in the README opening, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`; every pin file, command and
  path named in `CONTRIBUTING.md` exists. Record in the evidence, for the landing PR description, that the operator
  must enable private vulnerability reporting (US3 scenario 3). Commit the phase, signed off:
  `feat(010-community-files-and-licence-check): phase 2 — Security, conduct, contributing, README`, with the ticked
  tasks.
  Prerequisites: T020, T021, T022, T023.
  Modifies: `specs/010-community-files-and-licence-check/reviews/phase-2/evidence.md`,
  `specs/010-community-files-and-licence-check/tasks.md`.

**Checkpoint**: US2 and US3 complete; the community files hold no address, and the gate proves it.

## Phase 3: Issue and PR templates

**Goal**: bug, feature and epic issue forms, a `config.yml` that sends security reports to `SECURITY.md`, and a PR
template with the six prompts, all checked by a test that parses them; issue forms no longer count as gate texts
(US4; FR-007, FR-011).

**Independent test**: `node --test scripts/hygiene/community-templates.test.mjs` passes on the real files and fails
on each variant (quickstart, Phase 3); `pnpm hygiene && pnpm test:scripts` passes (Hygiene rule).

**Test-first**: yes. Red evidence (plan.md): `scripts/hygiene/community-templates.test.mjs`: the real files pass
(fails today: missing); each SC-004 variant fails, and one variant per rule class of research R4 fails (missing
`problem`, `evidence`, `acceptance` or `related` id in each form; `bug.yml` without its security markdown item;
disallowed top-level key; unknown `type`; missing `attributes.label`; duplicate or malformed id; duplicate label;
markdown-only body; contact link missing `name`, `url` or `about`; security contact link on a foreign host or
repository). `scripts/hygiene/hygiene.test.mjs`: an issue form naming a governance `.sh` path does not make that
script a gate script (fails today: `check-hygiene.mjs:209` reads every `.github/*.yml` as a gate text).

**Touches**: add `scripts/hygiene/community-templates.mjs`, `scripts/hygiene/community-templates.test.mjs`,
`.github/ISSUE_TEMPLATE/bug.yml`, `.github/ISSUE_TEMPLATE/feature.yml`, `.github/ISSUE_TEMPLATE/epic.yml`,
`.github/ISSUE_TEMPLATE/config.yml`, `.github/pull_request_template.md`; modify `scripts/hygiene/index.js`
(+ `community-templates.test.mjs`), `scripts/check-hygiene.mjs` (gate-text pattern narrowed to
`^\.github\/(?:workflows|actions)\/.*\.ya?ml$`), `scripts/hygiene/hygiene.test.mjs`.

### Scaffold and tests (red) for Phase 3

- [ ] T025 Run `.specify/extensions/story/scripts/base.sh 3` before any change.
  Prerequisites: T024.
  Adds: `specs/010-community-files-and-licence-check/reviews/phase-3/base.sha`.
- [ ] T026 [US4] Scaffold: add `scripts/hygiene/community-templates.mjs` exporting
  `templateProblems({ forms, config, prTemplate })` that returns `[]`, wired into nothing. Commit it alone, signed
  off: `chore(010-community-files-and-licence-check): phase 3 scaffold`, and run
  `.specify/extensions/story/scripts/scaffold.sh 3` (`"recorded": true`).
  Prerequisites: T025.
  Adds: `scripts/hygiene/community-templates.mjs`,
  `specs/010-community-files-and-licence-check/reviews/phase-3/scaffold.sha`.
- [ ] T027 [P] [US4] Create `scripts/hygiene/community-templates.test.mjs` (research R4; `data-model.md` Templates;
  contracts/community-files.md): the real `.github/ISSUE_TEMPLATE/{bug,feature,epic}.yml`, `config.yml` and
  `.github/pull_request_template.md`, read and parsed, give no problem; then one mutated copy per case, each giving a
  problem that names the file and what is wrong: a form that does not parse; no top-level `name`, `description` or
  `body`; a disallowed top-level key; an unknown body `type`; a non-markdown item without a string `attributes.label`;
  a duplicate id; a malformed id; a duplicate label; a markdown-only body; each form without each of `problem`,
  `evidence`, `acceptance`, `related`; bug without `steps`, `expected` or `actual`, feature without `proposal`, epic
  without `goal` or `children`; `bug.yml` whose first item is not the `type: markdown` security pointer to
  `SECURITY.md`; `config.yml` with `blank_issues_enabled` not `false`, a contact link missing `name`, `url` or
  `about`, no security route, a security route on another host or another repository (for example
  `https://github.com/other/repo/security/policy`); a PR template missing each of the six prompts (linked issue,
  triage record, change class, test-first evidence, gates run, sign-off) and one claiming code-owner review. Build
  the variants as in-memory objects passed to `templateProblems`, so they need no npm package; load the module so
  that its absence is an assertion failure (Format notes). Parsing the real files needs `yaml`: see T029.
  Prerequisites: T026.
  Adds: `scripts/hygiene/community-templates.test.mjs`.
- [ ] T028 [P] [US4] In `scripts/hygiene/hygiene.test.mjs`, add an end-to-end case (temporary repository, helper at
  `:715`) where an issue form under `.github/ISSUE_TEMPLATE/` names a governance `.sh` path and that script is not
  treated as a gate script, while the same path named in a `.github/workflows/*.yml` still is.
  Prerequisites: T025.
  Modifies: `scripts/hygiene/hygiene.test.mjs`.
- [ ] T029 Commit T027–T028 alone, signed off: `test(010-community-files-and-licence-check): phase 3 red — Issue and
  PR templates`. Run `.specify/extensions/story/scripts/red.sh 3 phase`; it must report `"tests_only": true` and
  `"red": true`. With `yaml` fetched, run `node --test scripts/hygiene/community-templates.test.mjs
  scripts/hygiene/hygiene.test.mjs` at that commit and record the failing output (real files missing; every variant;
  the gate-text case) in the phase evidence file. Known limit (Format notes, red evidence note): if
  `community-templates.test.mjs` needs `yaml` for the real files, `story-test.sh` SKIPS the whole file in `red.sh`'s
  worktree, and `hygiene.test.mjs` is SKIPPED too, so `red.sh` reports `"red": false` and `tdd-check.sh` later finds
  the final tests passing against base. Before writing T027, choose a shape that keeps the file runnable without
  `yaml` and red against the scaffold and the base; if none fits plan.md, stop and escalate to the operator (for
  example: the real-files case moves to `hygiene.test.mjs`, which already needs `yaml`). Do not edit
  `.specify/extensions/story/story-config.yml`, do not weaken or skip a test.
  Prerequisites: T027, T028.
  Adds: `specs/010-community-files-and-licence-check/reviews/phase-3/red-commits`, `red-phase.log`, `evidence.md`.

### Implementation for Phase 3

- [ ] T030 [P] [US4] Write `.github/ISSUE_TEMPLATE/bug.yml` (research R4; `data-model.md` Templates): `name`,
  `description`, `body`; first item `type: markdown` sending vulnerability reports to `SECURITY.md` and private
  vulnerability reporting instead of a public issue; items with ids `problem`, `evidence`, `acceptance`, `related`,
  `steps`, `expected`, `actual`; no address; issue references as in the Format notes.
  Prerequisites: T029.
  Adds: `.github/ISSUE_TEMPLATE/bug.yml`.
- [ ] T031 [P] [US4] Write `.github/ISSUE_TEMPLATE/feature.yml`: ids `problem`, `evidence`, `acceptance`, `related`,
  `proposal` (research R4; `data-model.md` Templates).
  Prerequisites: T029.
  Adds: `.github/ISSUE_TEMPLATE/feature.yml`.
- [ ] T032 [P] [US4] Write `.github/ISSUE_TEMPLATE/epic.yml`: ids `problem`, `evidence`, `acceptance`, `related`,
  `goal`, `children` (child issues) (research R4; `data-model.md` Templates).
  Prerequisites: T029.
  Adds: `.github/ISSUE_TEMPLATE/epic.yml`.
- [ ] T033 [P] [US4] Write `.github/ISSUE_TEMPLATE/config.yml`: `blank_issues_enabled: false`; `contact_links` items
  each with `name`, `url`, `about`, one of them `https://github.com/Ocelle-HQ/studio/security/policy` (or one of the
  two other routes research R4 allows) (`data-model.md` Templates).
  Prerequisites: T029.
  Adds: `.github/ISSUE_TEMPLATE/config.yml`.
- [ ] T034 [P] [US4] Write `.github/pull_request_template.md`: prompts for the linked issue, the triage record, the
  change class, test-first evidence, the gates run, and sign-off; no claim of code-owner review (spec Edge Cases;
  CODEOWNERS is studio#4); no address.
  Prerequisites: T029.
  Adds: `.github/pull_request_template.md`.
- [ ] T035 [US4] Implement `templateProblems({ forms, config, prTemplate })` in `scripts/hygiene/community-templates.mjs`:
  pure (parsed objects and text in, problem strings out, each naming the file and what is wrong), every rule class of
  research R4 and contracts/community-files.md (`data-model.md` Templates).
  Prerequisites: T029.
  Modifies: `scripts/hygiene/community-templates.mjs`.
- [ ] T036 [P] [US4] In `scripts/hygiene/index.js`, add `void import('./community-templates.test.mjs');` (the
  phase-1 test requires it).
  Prerequisites: T029.
  Modifies: `scripts/hygiene/index.js`.
- [ ] T037 [P] [US4] In `scripts/check-hygiene.mjs` (`:209`), narrow the gate-text pattern to
  `^\.github\/(?:workflows|actions)\/.*\.ya?ml$`, so issue forms are not gate texts; nothing else changes.
  Prerequisites: T029.
  Modifies: `scripts/check-hygiene.mjs`.
- [ ] T038 [US4] Verify and record: with `yaml` fetched, `node --test scripts/hygiene/community-templates.test.mjs`
  green (quickstart, Phase 3); `pnpm hygiene && pnpm test:scripts && pnpm test:terminology` green apart from the
  findings the Hygiene rule allows (the new templates add no finding: no address, no bare `#N`);
  `node scripts/gate-proof.mjs local --only hygiene` still catches every plant. Record SC-002: the community profile
  paths (README, `LICENSE`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `.github/ISSUE_TEMPLATE/`,
  `.github/pull_request_template.md`) exist. Commit the phase, signed off:
  `feat(010-community-files-and-licence-check): phase 3 — Issue and PR templates`, with the ticked tasks.
  Prerequisites: T030, T031, T032, T033, T034, T035, T036, T037.
  Modifies: `specs/010-community-files-and-licence-check/reviews/phase-3/evidence.md`,
  `specs/010-community-files-and-licence-check/tasks.md`.

**Checkpoint**: US4 complete; every requirement FR-001 to FR-011 has a task.

## Dependencies

- **Phase order**: 1 → 2 → 3 (`base.sh N` refuses a phase while the previous one is incomplete). T001 (merge main)
  comes before `base.sh 1`, so phase 1's base already holds main. Phase 2's e-mail plant follows phase 1's licence
  plant in `plant.json`, and both phases edit `README.md`, `docs/hygiene.md` and `hygiene.test.mjs`; phase 3's forms
  are inside phase 2's e-mail scope, and phases 1 and 3 both edit `check-hygiene.mjs` and `index.js`.
- **Within a phase**: base → scaffold (phases 1 and 3) → red tests → red commit and `red.sh` → implementation →
  verification and phase commit. T023 waits for T018 and T019 (the plant edits a tracked `SECURITY.md`).
- **Story mapping**: US1 → Phase 1; US2 and US3 → Phase 2; US4 → Phase 3. No story depends on another story's
  behaviour.
- **Before landing**: triage 011 on main and main merged here again, so the hygiene gate is green with no allowed
  exception (plan Constitution Check VII, Risks).

| Phase | Tasks | Stories | Requirements | Test-first |
|---|---|---|---|---|
| 1. Licence rule | T001–T013 (13) | US1 | FR-001, FR-002, FR-003 | red: `licence.test.mjs`, `hygiene.test.mjs` |
| 2. Security, conduct, contributing, README | T014–T024 (11) | US2, US3 | FR-004, FR-005, FR-006, FR-008, FR-009, FR-010 | red: `public-repo.test.mjs`, `hygiene.test.mjs` |
| 3. Issue and PR templates | T025–T038 (14) | US4 | FR-007, FR-011 | red: `community-templates.test.mjs`, `hygiene.test.mjs` |

FR-009 (every new and changed file passes the hygiene gate) applies to every phase through the Hygiene rule.

## Parallel execution examples

```text
Phase 1 red:  T004 licence.test.mjs  |  T005 hygiene.test.mjs
Phase 1 impl: T007 cargo-pins.mjs → T008 licence.mjs → T009 check-hygiene.mjs → T011 plant.json
              alongside  T010 index.js  |  T012 README.md + docs/hygiene.md
Phase 2 red:  T015 public-repo.test.mjs  |  T016 hygiene.test.mjs
Phase 2 impl: T018 rules.mjs  |  T019 SECURITY.md  |  T020 CODE_OF_CONDUCT.md  |  T021 CONTRIBUTING.md
              |  T022 README.md + docs/hygiene.md;  then T023 plant.json (after T018, T019)
Phase 3 red:  T027 community-templates.test.mjs  |  T028 hygiene.test.mjs
Phase 3 impl: T030 bug.yml  |  T031 feature.yml  |  T032 epic.yml  |  T033 config.yml  |  T034 PR template
              |  T035 community-templates.mjs  |  T036 index.js  |  T037 check-hygiene.mjs
```

## Implementation strategy

1. **MVP**: Phase 1 (US1). It is the only code acceptance criterion of studio#3 and an active-gate change with its
   plant; it also makes every hygiene test file run in CI.
2. Then Phase 2 (US2, US3: the community files and their e-mail check) and Phase 3 (US4: the templates and their
   test), each reviewed on its own before the next starts.
3. Before landing: triage 011 on main and merged here; the hygiene run on that merged commit is green with no
   allowed exception, and the PR description asks the operator to enable private vulnerability reporting.
