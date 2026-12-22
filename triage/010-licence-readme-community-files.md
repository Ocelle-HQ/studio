---
triage: 010
issues: [3]
decision: mission
class: governance-security
areas: [docs-hygiene, security, ci-perf]
target: "community-files-and-licence-check"
in_scope: [3]
out_of_scope: [4, 20]
semver: none
spec_prompt: "Finish #3 per triage 010: add CONTRIBUTING.md (Node, pnpm and Rust pins, the screen charter, the gates and how to run them, the 14-day age gate, conventional commits with DCO sign-off), SECURITY.md (private vulnerability reporting, the dashboard proxy and the desktop webview CSP as the security surfaces), CODE_OF_CONDUCT.md, .github/ISSUE_TEMPLATE/ (bug, feature, epic) and .github/pull_request_template.md; rewrite the README opening as what Mission Control is, its status, how to run Storybook and the hosts, and links to the epics; and add a hygiene check with a plant that fails on any package.json or Cargo.toml licence other than Apache-2.0. LICENSE, NOTICE, the licence fields and the README licence section are already done; CODEOWNERS (#4), the About screen (#20) and the GitHub settings are left out, as the record says."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-21T15:40:51Z
---
# Triage 010: licence, README and community files

## Issues read

#3 (open, `documentation`, `setup`, part of epic #1), with no comments. Each item was checked against the current
tree (this branch has `origin/main` merged in) and, read-only, against the repository's GitHub community profile
(`GET repos/{owner}/{repo}/community/profile`: health 37 %, only `license` and `readme` present) and
`GET repos/{owner}/{repo}/private-vulnerability-reporting` (`enabled: false`).

### Decisions block

| Item | State | Evidence |
|---|---|---|
| Licence Apache-2.0 | **Done.** | `LICENSE` is the Apache License 2.0 text. |
| `license` fields | **Done.** | `package.json`, `packages/mission-ui`, `packages/mission-shell` and `apps/storybook` say `"Apache-2.0"`; no `package.json` outside `vendor/` lacks the field. `Cargo.toml` `[workspace.package]` says `license = "Apache-2.0"`, and all four member crates (`crates/kitty-core`, `crates/kitty-stub`, `apps/dashboard/server`, `apps/desktop/src-tauri`) use `license.workspace = true`. |
| SPDX headers | **Done (none to change).** | No `SPDX-License-Identifier` and no AGPL text in source outside `vendor/`. The remaining AGPL mentions are the README and charter notes that the code was relicensed, and two historical `kitty-specs/phase0-bootstrap-*` task files, which are records and stay. |
| README licence section | **Done.** | `README.md` `## Licence` states Apache-2.0, the relicensing from AGPL-3.0-or-later, and the vendored MIT contract and Ocelle parts. |
| About-screen source offer | **Nothing to drop; the About screen waits on #20.** | No About screen and no source offer exist in `apps/desktop` today. #20 already lists "The About screen shows the version, the Apache-2.0 licence and the third-party notices (#3)" and the native menu plus dialog design. |
| Commit sign-off | **Adopted and enforced; documentation open.** | Constitution principle X ("Signed-off, conventional commits"), `docs/ci.md` line 307. `CONTRIBUTING.md`, which must document it, does not exist. |

### Files block

| File | State | Evidence |
|---|---|---|
| `LICENSE` | **Done.** | Apache-2.0 text. |
| `NOTICE` / third-party notices | **Done.** | `NOTICE` lists the Spec Kitty contract (MIT), ocelle-components (Apache-2.0 with its NOTICE), Schibsted Grotesk (OFL 1.1, `vendor/ocelle/tokens/dist/fonts/OFL.txt`) and Lit (BSD-3-Clause, `vendor/ocelle/elements/licenses/lit-BSD-3-Clause.txt`). |
| `README.md` content | **Open.** | The licence section is done, but the opening is the imported one: `# kitty-mission-ui`, "The package is `@moes-media/mission-ui`". There is no statement of what Mission Control is, no status, and no links to the epics. Storybook and host run instructions exist (`## Run the workbench`, `## Host workspace`) and can be linked from the new opening. |
| `CONTRIBUTING.md` | **Open.** | Missing. Its inputs exist: `.nvmrc` (22.22.2), `packageManager` pnpm 11.18.0, `rust-toolchain.toml`, the charter rules in `README.md` `## The screen contract`, `## Gates`, `docs/ci.md`, the `minimumReleaseAge` age gate in `pnpm-workspace.yaml`, constitution principle X. |
| `SECURITY.md` | **Open.** | Missing. |
| `CODE_OF_CONDUCT.md` | **Open.** | Missing. |
| `.github/ISSUE_TEMPLATE/`, `.github/pull_request_template.md` | **Open.** | `.github/` holds only `actions/`, `scripts/`, `workflows/` and `dependabot.yml`. |
| `CODEOWNERS` | **Out of scope (operator decision queued under #4).** | Missing; left to #4 as the orchestrator directed. |

### Acceptance block

| Criterion | State |
|---|---|
| `LICENSE` is Apache-2.0 and every manifest says `Apache-2.0` | **Met.** |
| "A check fails on any other licence field" | **Open.** No check exists: `scripts/check-manifest.mjs` and `scripts/hygiene/*` do not read `license`. |
| The files exist and the community profile is complete | **Open in the repository; partly operator-only.** The files are repository work. The profile's `description` field and any remaining profile items are GitHub settings. |
| Private vulnerability reporting enabled | **Operator-only GitHub setting.** Currently `enabled: false`. |

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #1 | epic, open | parent | #3 is part of the repository-setup epic. |
| #2 | issue, closed | done prerequisite | The import that triggered the relicensing. |
| #4 | issue, open | adjacent, out of scope | CI, ruleset and supply chain. Holds the queued CODEOWNERS decision and asks for the Cargo age policy "in `CONTRIBUTING.md`"; this mission creates that file, so #4 adds to it rather than creating it. |
| #20 | issue, open | adjacent, out of scope | Owns the desktop About screen with the licence and notices. |
| #15 | issue, open | referenced | Owns the desktop CSP that `SECURITY.md` names as a surface; the file describes it, it does not change it. |
| #8, #50 | issues | referenced | Vendored Ocelle packages; `NOTICE` already covers them. |
| PR 43 | pull request, closed | done | Lean CI, Dependabot and the age gate (#4); CONTRIBUTING documents the result. |
| PR 47 | pull request, closed | context | Spec Kit governance flow; the sign-off guard lives there. |
| PR 55 | pull request, open | adjacent | Hygiene gate changes; a new licence rule in `scripts/hygiene/` may conflict textually with it. |
| `triage/008`, `triage/009` | triage records | unrelated | Contract remote hardening and mission-shell follow-ups. |

No spec in `specs/` and no op in `ops/` covers this.

## Decision and class

**mission, `governance-security`.** What is left is not one bounded change: several new community and policy files,
a README rewrite, and a new gate check. The check belongs in the hygiene gate (or the manifest gate) with a plant that
proves it fails, and the templates live in `.github/`; the class rules put hygiene, CI and `.github/` work in
`governance-security`. `SECURITY.md` names the security surfaces and the reporting route, a security boundary text.
The heavier class is chosen as the rules require when in doubt.

Areas: `docs-hygiene` (the files and README), `security` (`SECURITY.md`), `ci-perf` (the new licence check and its
plant in an active gate). Semver `none`: no package, contract or runtime surface changes.

## Scope

In scope (#3):

1. `CONTRIBUTING.md`: setup pins (Node, pnpm, Rust), the screen charter, the gates and how to run them locally, the
   dependency age gate, conventional commits and DCO sign-off.
2. `SECURITY.md`: private vulnerability reporting through GitHub; the dashboard proxy and the desktop webview CSP as
   the security-relevant surfaces.
3. `CODE_OF_CONDUCT.md`.
4. `.github/ISSUE_TEMPLATE/` (bug, feature, epic) and `.github/pull_request_template.md`.
5. README opening: what Mission Control is, its status, how to run Storybook and the hosts, links to the epics.
6. A licence-field check, active in CI, with a plant: any `package.json` (outside `vendor/`) or `Cargo.toml` whose
   licence is not `Apache-2.0` (or not inherited from the workspace) fails.

Already done, cited above: `LICENSE`, `NOTICE`, every licence field, SPDX headers (none), the README licence section.

Out of scope:

- `CODEOWNERS`: operator decision queued under #4.
- The About screen and its licence and notices: #20.
- Operator-only GitHub settings: enabling private vulnerability reporting, the repository description and any
  community-profile item that is a setting, not a file. The mission cannot reach the profile acceptance alone; the
  operator flips these after it lands.
- Renaming the `@moes-media/*` package names and the `kitty-mission-ui` root name: not asked by #3.

## Risks and open questions

- **Code of Conduct text.** #3 names no text. The spec must pick one (for example Contributor Covenant, or the text
  ocelle-components uses) and name the enforcement contact; the contact is the operator's to give.
- **Security contact.** `SECURITY.md` points at private vulnerability reporting, which is off. Until the operator
  enables it the file points at a disabled route; the landing note must say so.
- **README identity.** The README calls the repository `kitty-mission-ui` and the package `@moes-media/mission-ui`.
  The rewrite should describe Mission Control without renaming packages; if the operator wants the names changed,
  that is a separate issue.
- **Overlap with #4.** #4 adds the Cargo age policy to `CONTRIBUTING.md`; whichever lands second edits the file.
- **Overlap with PR 55.** Both touch the hygiene gate; rebase on whichever lands first.
- **Check placement.** Hygiene gate or manifest gate is a plan decision; either must be active (not in
  `gates/dormant.json`) and carry a plant.
