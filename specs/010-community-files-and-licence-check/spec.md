# Feature Specification: Community files and licence check

**Feature Branch**: `claude/w1-design-c-community`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "Finish #3 per triage 010: CONTRIBUTING.md, SECURITY.md, CODE_OF_CONDUCT.md, issue and pull request templates, a README opening that says what Mission Control is, and an active CI check with a plant that fails on any licence field other than Apache-2.0. CODEOWNERS (#4), the About screen (#20) and operator-only GitHub settings are out of scope."

Triage record: `triage/010-licence-readme-community-files.md` (approved). Issue: #3.

Operator decision (2026-12-21, relayed by the orchestrator): the Code of Conduct is the Contributor Covenant 2.1,
with no email address; enforcement reports go through GitHub private vulnerability reporting or a moderators contact
page.

## User Scenarios & Testing *(mandatory)*

The users are a first-time contributor, a security researcher, an issue reporter, and the maintainer who relies on CI
to keep the licence consistent.

### User Story 1 - The licence cannot drift (Priority: P1)

A contributor adds a package or crate, or edits a manifest, with a licence other than Apache-2.0 (or none). CI fails
with a message naming the file and the field, before the change can merge.

**Why this priority**: It is the only acceptance criterion of #3 that is code, and it protects the relicensing
already done. It is an active-gate change, so it needs its plant.

**Independent Test**: Run the check on the current tree (passes) and on planted manifests (each fails); run the
gate proof leg.

**Acceptance Scenarios**:

1. **Given** the current tree, **When** the check runs, **Then** it passes.
2. **Given** a `package.json` outside `vendor/` with `"license": "MIT"`, with no `license` field, or with a non-string
   value, **When** the check runs, **Then** it fails naming the file.
3. **Given** a `Cargo.toml` member crate with its own `license` other than `Apache-2.0`, or with neither a `license`
   nor `license.workspace = true`, **When** the check runs, **Then** it fails naming the file; the workspace root's
   `[workspace.package] license` must be `Apache-2.0`.
4. **Given** files under `vendor/` (third-party code with its own licences) and `node_modules/`, **When** the check
   runs, **Then** they are not checked.
5. **Given** the gate the check runs in, **When** the proof leg runs, **Then** a planted manifest with another licence
   is caught with a check-specific failure text.
6. **Given** `gates/dormant.json`, **When** read, **Then** the gate running the check is not listed there.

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
   source files (`.nvmrc`, `packageManager`, `rust-toolchain.toml`) rather than copying versions that can drift; the
   screen charter; the active gates and how to run them locally; the 14-day dependency age gate; conventional commits
   with DCO sign-off (`git commit -s`); and the Spec Kit flow (`/ocelle-run`, triage first).
3. **Given** a version or command in `CONTRIBUTING.md`, **When** compared with the repository, **Then** it matches
   (checked by the hygiene/docs review, and by a test where a version is quoted).

---

### User Story 3 - Security reports and conduct have a route (Priority: P2)

A security researcher finds a vulnerability; a community member meets unacceptable behaviour. Each finds a written
route that does not require posting in public and does not expose a personal email address.

**Acceptance Scenarios**:

1. **Given** `SECURITY.md`, **When** read, **Then** it asks for reports through GitHub private vulnerability
   reporting, says what is in scope (the dashboard loopback proxy, the desktop webview and its CSP, the contract
   tooling's network path, CI and supply chain), states supported versions (the default branch only, pre-release),
   and contains no email address.
2. **Given** `CODE_OF_CONDUCT.md`, **When** read, **Then** it is the Contributor Covenant 2.1 text with its
   attribution, and its enforcement section points at GitHub private vulnerability reporting or a moderators contact
   page, with no email address.
3. **Given** private vulnerability reporting is still disabled when this lands, **When** the PR is opened, **Then** its
   description tells the operator to enable it (an operator-only setting).

---

### User Story 4 - Issues and pull requests arrive in a usable shape (Priority: P2)

A reporter opens a new issue and chooses bug, feature or epic; a contributor opens a pull request. The templates ask
for what triage and review need.

**Acceptance Scenarios**:

1. **Given** `.github/ISSUE_TEMPLATE/`, **When** a user opens a new issue, **Then** they choose bug, feature or epic,
   each asking for the fields triage-tara reads (problem, evidence, acceptance, related issues), and a config entry
   points security reports to `SECURITY.md` instead of a public issue.
2. **Given** `.github/pull_request_template.md`, **When** a PR is opened, **Then** it asks for the linked issue and
   triage record, the change class, test-first evidence, the gates run, and sign-off.
3. **Given** the templates are YAML or Markdown under `.github/`, **When** the hygiene gate's workflow and
   structure rules run, **Then** they pass.

---

### Edge Cases

- A `package.json` with `"private": true` and no licence: still fails (every first-party manifest says Apache-2.0).
- An SPDX expression (`Apache-2.0 OR MIT`) in a first-party manifest: fails; only the exact `Apache-2.0` passes.
- New workspace members added later: the check discovers manifests by walking the tree (excluding `vendor/`,
  `node_modules/`, `target/`), not from a fixed list.
- Documentation that quotes versions goes stale when a pin changes: avoided by pointing at the pin files.
- CODEOWNERS is absent; the PR template must not claim code-owner review.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: An active CI gate MUST fail when any first-party `package.json` or `Cargo.toml` (outside `vendor/`,
  `node_modules/` and build output) has a licence other than exactly `Apache-2.0`, or none, allowing a crate's
  `license.workspace = true` when the workspace licence is `Apache-2.0`.
- **FR-002**: The check MUST have a plant that its gate's proof leg catches, with a failure text specific to the
  licence check.
- **FR-003**: The check MUST be introduced test-first (a failing test before the check exists) and run with no
  network access.
- **FR-004**: `CONTRIBUTING.md` MUST cover setup pins (by reference to their files), the screen charter, the active
  gates and local commands, the dependency age gate, conventional commits with sign-off, and the Spec Kit flow.
- **FR-005**: `SECURITY.md` MUST route reports to GitHub private vulnerability reporting and name the security
  surfaces; no email address.
- **FR-006**: `CODE_OF_CONDUCT.md` MUST be the Contributor Covenant 2.1 with enforcement through GitHub private
  vulnerability reporting or a moderators contact page; no email address.
- **FR-007**: `.github/ISSUE_TEMPLATE/` MUST provide bug, feature and epic forms plus a config that routes security
  reports to `SECURITY.md`; `.github/pull_request_template.md` MUST ask for issue, triage record, class, test
  evidence, gates and sign-off.
- **FR-008**: The README opening MUST describe Mission Control, its status, how to run it and the epics, without
  renaming packages.
- **FR-009**: All new files MUST pass the hygiene gate (no sandbox paths, private hosts, emails, legacy references).

### Key Entities

- **First-party manifest**: a `package.json` or `Cargo.toml` that is not vendored third-party code.
- **Community files**: the files GitHub's community profile looks for.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The licence check passes on the current tree and fails on each planted variant (wrong licence, missing,
  SPDX expression, crate without workspace inheritance).
- **SC-002**: GitHub's community profile lists the README, licence, contributing guide, code of conduct, security
  policy, issue templates and pull request template as present; the remaining items are operator settings.
- **SC-003**: All active gates stay green.

## Assumptions

- Out of scope (triage 010): CODEOWNERS (#4), the About screen (#20), enabling private vulnerability reporting and the
  repository description (operator settings), renaming `@moes-media/*` and `kitty-mission-ui` (not asked by #3).
- Already done and not repeated: `LICENSE`, `NOTICE`, every licence field, SPDX headers (none exist), the README
  licence section.
- #4 later adds the Cargo age policy to `CONTRIBUTING.md`; this mission creates the file.
- Which gate hosts the check (hygiene or manifest) is a plan decision; either must be active.
- Open PR 55 also touches the hygiene gate; whichever lands second merges main.
