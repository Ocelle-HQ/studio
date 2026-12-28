# Feature Specification: Community files and licence check

**Feature Branch**: `claude/w1-design-c-community`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "Finish #3 per triage 010: CONTRIBUTING.md, SECURITY.md, CODE_OF_CONDUCT.md, issue and pull request templates, a README opening that says what Mission Control is, and an active CI check with a plant that fails on any licence field other than Apache-2.0. CODEOWNERS (#4), the About screen (#20) and operator-only GitHub settings are out of scope."

Triage record: `triage/010-licence-readme-community-files.md` (approved). Issue: #3.

Operator decision (2026-12-21, `human:MOES-Media`, relayed by the orchestrator; answer to spec check 1, SPEC-1-03,
option (a) "Private reporting only"): the Code of Conduct is the Contributor Covenant 2.1, with no email address, and
GitHub private vulnerability reporting is the only enforcement route; there is no moderators contact page.

Operator decision (2026-12-21, plan squad round 1, fork PLAN-SECURITY-1-002, option (a)): the licence check's only
exclusion that git does not ignore is `vendor/ocelle/`, the vendored Ocelle packages pinned by
`vendor/ocelle/VENDOR.json` (`VENDOR_DIR` in `scripts/vendor/integrity.mjs`), matched as a path prefix from the
repository root. Any other path under `vendor/`, and any nested `vendor/` directory, is checked. This amends FR-001,
User Story 1, the Edge Cases, Key Entities and SC-001; the operator approved the amended spec at the spec gate
recorded in 3384d07 (`approvals.md`).

Plan squad round 1 fix PLAN-SECURITY-1-003 (squad-confirmed; folded in from analysis I1, after that spec gate):
pnpm also reads `package.yaml` and `package.json5` as project manifests, so a first-party `package.yaml` or
`package.json5` fails the check outright (User Story 1 scope, FR-001, Key Entities, SC-001).

## User Scenarios & Testing *(mandatory)*

The users are a first-time contributor, a security researcher, an issue reporter, and the maintainer who relies on CI
to keep the licence consistent.

### User Story 1 - The licence cannot drift (Priority: P1)

A contributor adds a package or crate, or edits a manifest, with a licence other than Apache-2.0 (or none). CI fails
with a message naming the file and the field, before the change can merge.

**Why this priority**: It is the only acceptance criterion of #3 that is code, and it protects the relicensing
already done. It is an active-gate change, so it needs its plant.

**Independent Test**: Run the check on the current tree (passes) and on test manifests created in a temporary
directory at test time (each fails); run the gate proof leg.

**Scope of the check**: every `package.json` and `Cargo.toml` that git does not ignore, tracked or untracked, outside
`vendor/ocelle/` (matched as a path prefix from the repository root). Git-ignored paths (`node_modules/`, `target/`,
`storybook-static/`, `apps/desktop/src-tauri/gen/`, `proof-output/` and any later ignore entry) are therefore not
checked, and `vendor/ocelle/` is the only excluded path that git does not ignore: a manifest elsewhere under
`vendor/` (for example `vendor/other/package.json`) or in a nested `vendor/` directory (for example
`packages/x/vendor/package.json`) is checked like any other. There is no other exclusion: the check's own non-Apache test manifests are never committed under
the file name `package.json` or `Cargo.toml`; they are created in a temporary directory at test time, and the plant is
stored under a non-manifest name and placed only while the proof leg runs. A `package.yaml` or `package.json5` in that
scope fails the check outright (only `package.json` manifests are allowed; FR-001).

**Acceptance Scenarios**:

1. **Given** the current tree, **When** the check runs, **Then** it passes.
2. **Given** a `package.json` outside `vendor/ocelle/` with `"license": "MIT"`, with no `license` field, or with a non-string
   value, **When** the check runs, **Then** it fails naming the file.
3. **Given** a `Cargo.toml` member crate with its own `license` other than `Apache-2.0`, with neither a `license`
   nor workspace inheritance, or with only `license-file`, **When** the check runs, **Then** it fails naming the file;
   the workspace root's `[workspace.package] license` must be `Apache-2.0`. Workspace inheritance passes in both TOML
   forms, `license.workspace = true` and `license = { workspace = true }`.
4. **Given** files under `vendor/ocelle/` (vendored third-party code with its own licences, pinned by
   `vendor/ocelle/VENDOR.json`) and git-ignored paths such as `node_modules/`, **When** the check runs, **Then** they
   are not checked; a `package.json` with `"license": "MIT"` at `vendor/other/package.json` or
   `packages/x/vendor/package.json` fails naming the file.
5. **Given** a `package.json` with `"license": "MIT"` added anywhere else, tracked or untracked, including under
   `gates/fixtures/` or `gates/plants/`, **When** the check runs, **Then** it fails naming the file.
6. **Given** the gate the check runs in, **When** the proof leg runs, **Then** a planted manifest with another licence
   is caught with a check-specific failure text.
7. **Given** `gates/dormant.json`, **When** read, **Then** the gate running the check is not listed there.

---

### User Story 2 - A newcomer can set up and contribute (Priority: P1)

A first-time contributor opens the repository. The README says what Mission Control is and what state it is in, and
links to how to run it; `CONTRIBUTING.md` tells them the toolchain pins, how to run the gates locally, the rules a
change must follow, and how commits must look.

**Why this priority**: The README still opens as the imported `kitty-mission-ui` package, which misdescribes the
repository.

**Independent Test**: A reader with no prior context follows `CONTRIBUTING.md` from clone to a green local hygiene and
Rust gate run.

**Acceptance Scenarios**:

1. **Given** the README, **When** read from the top, **Then** it states what Mission Control (Studio) is, its status
   (Phase 0/1, screens moving to Ocelle), how to run Storybook and the hosts (linking the existing sections), and links
   the epics (#1, #7, #18, #19, #32), without renaming any package.
2. **Given** `CONTRIBUTING.md`, **When** read, **Then** it names the Node, pnpm and Rust pins by pointing at their
   source files (`.nvmrc`, `packageManager`, `rust-toolchain.toml`) rather than copying versions that can drift; links
   `.specify/memory/constitution.md` as the governing document; states the screen rules of constitution principles I,
   V and VI (data in through properties, the view state in as a property, user intents out as `studio-*`
   CustomEvents, no I/O in screens, Ocelle elements instead of hand-written CSS) and notes that existing `sk-*` names
   change in the rename PR, not piecemeal; the gates and how to run them locally, pointing at the gate jobs in
   `.github/workflows/ci.yml` and at `gates/dormant.json` as the source of which gates are active rather than copying
   a list of active gates that can drift; the dependency age gate by pointing at `pnpm-workspace.yaml`
   (`minimumReleaseAge`) rather than quoting its value; conventional commits with DCO sign-off (`git commit -s`); and
   the Spec Kit flow (`/ocelle-run`, triage first).
3. **Given** a version, value or command in `CONTRIBUTING.md`, **When** compared with the repository, **Then** it
   matches (checked by the hygiene/docs review, and by a test wherever a version or setting value is quoted).
4. **Given** `CONTRIBUTING.md`, **When** read, **Then** it does not present the Spec Kitty charter or the `sk-*`
   prefix as the rule for new code.

---

### User Story 3 - Security reports and conduct have a route (Priority: P2)

A security researcher finds a vulnerability; a community member meets unacceptable behaviour. Each finds a written
route that does not require posting in public and does not expose a personal email address.

**Why this priority**: GitHub's community profile and #3 ask for both files; neither blocks contributors today.

**Independent Test**: The files exist; `SECURITY.md` links GitHub private vulnerability reporting and names the four
in-scope surfaces of scenario 1; `CODE_OF_CONDUCT.md` names Contributor Covenant version 2.1 and private
vulnerability reporting as its only enforcement route; a test that can fail finds no email address in either (see
FR-010; the hygiene gate's e-mail rule does not read the repository root or `.github/`, so it is not that test).

**Acceptance Scenarios**:

1. **Given** `SECURITY.md`, **When** read, **Then** it asks for reports through GitHub private vulnerability
   reporting, says what is in scope (the dashboard loopback proxy, the desktop webview and its CSP, the contract
   tooling's network path, CI and supply chain), states supported versions (the default branch only, pre-release),
   and contains no email address.
2. **Given** `CODE_OF_CONDUCT.md`, **When** read, **Then** it is the Contributor Covenant 2.1 text with its
   attribution, and its enforcement section points at GitHub private vulnerability reporting as the only route, with no
   email address and no moderators contact page.
3. **Given** private vulnerability reporting is still disabled when this lands, **When** the PR is opened, **Then** its
   description tells the operator to enable it (an operator-only setting).

---

### User Story 4 - Issues and pull requests arrive in a usable shape (Priority: P2)

A reporter opens a new issue and chooses bug, feature or epic; a contributor opens a pull request. The templates ask
for what triage and review need.

**Why this priority**: It improves the shape of incoming work; the repository works without it.

**Independent Test**: A test that can fail (FR-011) parses the three issue forms and `config.yml`, asserts the
issue-form shape (top-level `name`, `description` and `body`) and the fields of scenario 1 in each form, asserts a
`contact_links` entry in `config.yml` that points at `SECURITY.md`, and asserts that the PR template contains the six
prompts (linked issue, triage record, change class, test-first evidence, gates run, sign-off). The hygiene gate's
workflow and structure rules read only `.github/workflows/` and `.github/actions/`, so they are not that test.

**Acceptance Scenarios**:

1. **Given** `.github/ISSUE_TEMPLATE/`, **When** a user opens a new issue, **Then** they choose bug, feature or epic,
   each asking for the fields triage-tara reads (problem, evidence, acceptance, related issues), and a config entry
   points security reports to `SECURITY.md` instead of a public issue.
2. **Given** `.github/pull_request_template.md`, **When** a PR is opened, **Then** it asks for the linked issue and
   triage record, the change class, test-first evidence, the gates run, and sign-off.
3. **Given** an issue form that does not parse, lacks `name`, `description` or `body`, or lacks one of the fields of
   scenario 1, a `config.yml` without the `contact_links` entry for `SECURITY.md`, or a PR template missing one of the
   six prompts, **When** the template test runs, **Then** it fails naming the file and what is missing.

---

### Edge Cases

- A `package.json` with `"private": true` and no licence: still fails (every first-party manifest says Apache-2.0).
- A crate with `license-file` and no `license`: fails; `license = { workspace = true }` passes like
  `license.workspace = true`.
- An SPDX expression (`Apache-2.0 OR MIT`) in a first-party manifest: fails; only the exact `Apache-2.0` passes.
- New workspace members added later: the check discovers manifests by walking every file git does not ignore,
  outside `vendor/ocelle/` (see the scope under User Story 1), not from a fixed list.
- A manifest under a test or plant directory: checked like any other; the check's test manifests live only in a
  temporary directory at test time, so the committed tree never holds a non-Apache manifest.
- Documentation that quotes versions goes stale when a pin changes: avoided by pointing at the pin files. The same
  holds for the set of active gates, which changes as dormant gates return (#9-#14): avoided by pointing at
  `.github/workflows/ci.yml` and `gates/dormant.json`.
- CODEOWNERS is absent; the PR template must not claim code-owner review.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: An active CI gate MUST fail when any first-party `package.json` or `Cargo.toml` (every such file git
  does not ignore, tracked or untracked, outside `vendor/ocelle/`, matched as a path prefix from the repository root;
  no other exclusion) has a licence other than exactly
  `Apache-2.0`, or none, allowing a crate's workspace inheritance (`license.workspace = true` or
  `license = { workspace = true }`) when the workspace licence is `Apache-2.0`. `license-file` alone does not count
  as a licence. It MUST also fail on any first-party `package.yaml` or `package.json5` (same scope): only
  `package.json` manifests are allowed.
- **FR-002**: The check MUST have a plant that its gate's proof leg catches, with a failure text specific to the
  licence check.
- **FR-003**: The check MUST be introduced test-first (a failing test before the check exists) and run with no
  network access. Its non-Apache test manifests MUST be created in a temporary directory at test time and never
  committed under a manifest file name.
- **FR-004**: `CONTRIBUTING.md` MUST link `.specify/memory/constitution.md` as the governing document and cover
  setup pins (by reference to their files), the screen rules of constitution principles I, V and VI (with `studio-*`
  names for new elements and events, and a note that existing `sk-*` names change in the rename PR), the gates and
  their local commands (by reference to the gate jobs in `.github/workflows/ci.yml` and to `gates/dormant.json` for
  which gates are active, not a copied list of active gates), the dependency age gate (by reference to
  `pnpm-workspace.yaml`), conventional commits with sign-off, and the Spec Kit flow. It MUST NOT present the Spec
  Kitty charter as governing.
- **FR-005**: `SECURITY.md` MUST route reports to GitHub private vulnerability reporting and name the security
  surfaces; no email address (checked as FR-010 states).
- **FR-006**: `CODE_OF_CONDUCT.md` MUST be the Contributor Covenant 2.1 with enforcement through GitHub private
  vulnerability reporting as the only route; no email address (checked as FR-010 states) and no moderators contact
  page (operator decision, `human:MOES-Media`).
- **FR-007**: `.github/ISSUE_TEMPLATE/` MUST provide bug, feature and epic forms plus a config that routes security
  reports to `SECURITY.md`; `.github/pull_request_template.md` MUST ask for issue, triage record, class, test
  evidence, gates and sign-off.
- **FR-008**: The README opening MUST describe Mission Control, its status, how to run it and the epics, without
  renaming packages.
- **FR-009**: All new and changed files MUST pass the hygiene gate (no sandbox paths, private hosts, credential
  shapes or legacy references). The hygiene gate's e-mail rule does not read the repository root or `.github/`, so
  passing it says nothing about e-mail addresses in these files; FR-010 covers them.
- **FR-010**: `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, the three issue forms, the issue-template
  `config.yml` and `.github/pull_request_template.md` MUST contain no email address, checked by a test that can fail:
  it fails when an address is present in any of them. Whether this is a test over these files or an extension of the
  hygiene gate's e-mail scope to these paths with a plant that places an address in one of them is a plan decision.
- **FR-011**: The issue forms, `config.yml` and the PR template MUST be checked by a test that can fail (User Story 4,
  Independent Test and scenario 3): each form parses and has the issue-form shape and the fields of User Story 4
  scenario 1, `config.yml` parses and has the `contact_links` entry for `SECURITY.md`, and the PR template has the six
  prompts.

### Key Entities

- **First-party manifest**: a `package.json` or `Cargo.toml` that git does not ignore and whose path does not start
  with `vendor/ocelle/` (the vendored Ocelle packages pinned by `vendor/ocelle/VENDOR.json`). A manifest elsewhere
  under `vendor/` or in a nested `vendor/` directory is first-party for this check. A `package.yaml` or
  `package.json5` in the same scope is a first-party manifest too, and always fails the check (pnpm reads both as
  project manifests; only `package.json` manifests are allowed).
- **Community files**: the files GitHub's community profile looks for.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The licence check passes on the current tree and fails on each test variant (wrong licence, missing,
  non-string value, `"private": true` with no licence, SPDX expression, crate without workspace inheritance, crate
  with only `license-file`, a non-Apache manifest outside `vendor/ocelle/` under a test or plant directory, a
  non-Apache `vendor/other/package.json`, a non-Apache manifest in a nested `vendor/` directory such as
  `packages/x/vendor/package.json`, a first-party `package.yaml`, a first-party `package.json5`); both TOML forms of
  workspace inheritance pass, and a non-Apache manifest under `vendor/ocelle/` is not checked.
- **SC-002**: The files GitHub's community profile reads exist in the tree at the paths it reads them from (README,
  `LICENSE`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `.github/ISSUE_TEMPLATE/`,
  `.github/pull_request_template.md`). The live community profile, read after merge, is post-merge evidence for the
  operator; its remaining items are operator settings.
- **SC-003**: All active gates stay green.
- **SC-004**: The e-mail test of FR-010 and the template test of FR-011 pass on the new files and each fails on a
  variant of them: an e-mail address placed in one of the FR-010 files, an issue form that does not parse or lacks a
  field of User Story 4 scenario 1, a `config.yml` without the `SECURITY.md` contact link, and a PR template missing a
  prompt.

## Assumptions

- Out of scope (triage 010): CODEOWNERS (#4), the About screen (#20), enabling private vulnerability reporting and the
  repository description (operator settings), renaming `@moes-media/*` and `kitty-mission-ui` (not asked by #3).
- Already done and not repeated: `LICENSE`, `NOTICE`, every licence field, SPDX headers (none exist), the README
  licence section.
- #4 later adds the Cargo age policy to `CONTRIBUTING.md`; this mission creates the file.
- Which gate hosts the check (hygiene or manifest) is a plan decision; either must be active.
- PR 55 (hygiene) is merged on main; triage 011 also touches the hygiene gate. This branch merges main before it
  lands.
