# Implementation Plan: Community files and licence check

**Branch**: `claude/w1-design-c-community` | **Date**: 2026-12-21 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/010-community-files-and-licence-check/spec.md` (spec gate approved,
`approvals.md`). Triage: `triage/010-licence-readme-community-files.md` (class `governance-security`; areas
docs-hygiene, security, ci-perf). Issue #3.

## Summary

Add a licence-field rule to the active hygiene gate (every first-party `package.json` and `Cargo.toml` says exactly
`Apache-2.0`, crates may inherit it from the workspace), with a plant. Widen the hygiene e-mail rule to the community
files, with a plant. Write `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md` (Contributor Covenant 2.1, GitHub
private vulnerability reporting as the only enforcement route), the README opening, three issue forms with a
`config.yml`, and a PR template, the templates checked by a test that parses them. Decisions:
[research.md](research.md).

## Technical Context

**Language/Version**: Node 22.22.2 ESM (`scripts/hygiene/*.mjs`), Markdown, GitHub issue-form YAML

**Primary Dependencies**: Node built-ins; `yaml` (already fetched for the hygiene gate by
`.github/actions/node` with `fetch: yaml ajv`, and statically imported by `scripts/hygiene/hygiene.test.mjs:10`).
No new dependency.

**Storage**: N/A

**Testing**: `node --test` through `pnpm test:scripts` (directory `scripts/hygiene`, loaded via
`scripts/hygiene/index.js`: new test files MUST be added there, `gitattributes.test.mjs` shows what happens if not).
Gate: `hygiene` job (`ci.yml:47-70`: `pnpm hygiene && pnpm test:scripts && pnpm test:terminology`) and its proof leg
(`gates/plants/hygiene/plant.json`).

**Target Platform**: CI and contributor machines; GitHub's issue and PR UI for the templates.

**Project Type**: repository governance files plus one hygiene rule.

**Performance Goals**: the hygiene gate stays within its current budget (the licence rule reads ~9 small files).

**Constraints**: the rule reads `git ls-files -co --exclude-standard` (the list check-hygiene already builds,
`check-hygiene.mjs:39-44`), outside `vendor/`; no network; no committed non-Apache manifest under a manifest file name;
no email address in community files other than the reserved placeholder domains the hygiene rule already allows.

**Scale/Scope**: 2 new hygiene modules, 3 test files, 2 plant entries, 7 new repository files, README opening.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Note |
|---|---|---|
| I, V, VI | Pass | `CONTRIBUTING.md` describes the screen rules of I, V, VI and links the constitution (spec FR-004). |
| II, III, IV | Pass | No runtime or contract change. |
| VII. Hygiene | Pass | Both new rules strengthen the gate; every new file passes it. Known dependency: gate records that name the operator id fail `private-repo-ref` until triage 011 lands on main (orchestrator, 2026-12-21); not caused by this mission. |
| VIII. Test-first | Pass | Phases 1–3 each start with a red test; README/prose ride along in the phase whose red test covers them. |
| IX. Independent review | Pass | governance-security: phase reviews with security, docs-hygiene, ci-perf lenses; landing review. |
| X. Signed-off commits | Pass | `CONTRIBUTING.md` documents it. |

Post-design re-check: unchanged.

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
├── rules.mjs                   # e-mail scope: + COMMUNITY_FILES (strict)
├── public-repo.test.mjs        # + community paths flagged, README/LICENSE still not
├── community-templates.mjs     # NEW: templateProblems({ forms, config, prTemplate })
├── community-templates.test.mjs# NEW: real files pass; each variant fails
└── index.js                    # + the two new test files
scripts/check-hygiene.mjs       # configFindings calls checkLicences
gates/plants/hygiene/plant.json # + licence plant, + community e-mail plant
CONTRIBUTING.md, SECURITY.md, CODE_OF_CONDUCT.md            # NEW
.github/ISSUE_TEMPLATE/{bug,feature,epic}.yml, config.yml  # NEW
.github/pull_request_template.md                            # NEW
README.md                                                   # opening (lines 1-4) rewritten
```

**Structure Decision**: both checks live in the hygiene gate (active, no install, already reads every unignored
file); not the manifest gate (it needs a full install and checks mission-ui only).

## Phases

| Phase | Requirements | Red test first | Touches |
|---|---|---|---|
| 1. Licence rule | FR-001, FR-002, FR-003 | `licence.test.mjs`: every SC-001 variant in a temporary git repo (helper pattern `hygiene.test.mjs:692-704`) fails; the current-tree shape passes; both TOML inheritance forms pass | licence.mjs, check-hygiene.mjs, index.js, plant.json, README `## Licence` (one sentence: the rule enforces it) |
| 2. Security, conduct, contributing, README | FR-004, FR-005, FR-006, FR-008, FR-009, FR-010 | `public-repo.test.mjs`: an address in `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `.github/ISSUE_TEMPLATE/*`, `.github/pull_request_template.md` is flagged (fails today: those paths are out of scope) | rules.mjs, public-repo.test.mjs, plant.json, CONTRIBUTING.md, SECURITY.md, CODE_OF_CONDUCT.md, README.md |
| 3. Issue and PR templates | FR-007, FR-011 | `community-templates.test.mjs`: the real files pass (fails today: missing); each SC-004 variant fails | community-templates.mjs, index.js, .github/ISSUE_TEMPLATE/*, .github/pull_request_template.md |

## Risks

- **#4 adds to CONTRIBUTING.md later** (Cargo age policy): this mission creates the file with a section for supply
  chain that #4 extends.
- **PR 55 and triage 011 touch hygiene**: `rules.mjs` and `plant.json` may conflict textually; whichever lands second
  merges main.
- **Private vulnerability reporting is off**: SECURITY.md and the CoC point at it; the PR description must tell the
  operator to enable it.
- **Contributor Covenant text**: copied verbatim from version 2.1 (CC BY 4.0, attribution kept); its own example
  contact placeholder is replaced by the private reporting route, so the file holds no address.

## Complexity Tracking

No constitution violations.
