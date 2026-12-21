# Implementation Plan: Community files and licence check

**Branch**: `claude/w1-design-c-community` | **Date**: 2026-12-21 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/010-community-files-and-licence-check/spec.md` (spec gate approved,
`approvals.md`; the FR-001 vendor exclusion was amended after plan squad round 1, fork PLAN-SECURITY-1-002 (a), and
needs a fresh spec approval). Triage: `triage/010-licence-readme-community-files.md` (class `governance-security`;
areas docs-hygiene, security, ci-perf). Issue studio#3.

## Summary

Add a licence-field rule to the active hygiene gate (every first-party `package.json` and `Cargo.toml`, outside
`vendor/ocelle/`, says exactly `Apache-2.0`, crates may inherit it from the workspace), with a plant. Widen the
hygiene e-mail rule to the community files, where no address passes at all, with a plant. Write `CONTRIBUTING.md`,
`SECURITY.md`, `CODE_OF_CONDUCT.md` (Contributor Covenant 2.1, GitHub private vulnerability reporting as the only
enforcement route), the README opening, three issue forms with a `config.yml`, and a PR template, the templates
checked by a test that parses them. Decisions: [research.md](research.md).

## Technical Context

Line anchors are those of `origin/main` at 753b212; this branch merges main before phase 1 (Risks).

**Language/Version**: Node 22.22.2 ESM (`scripts/hygiene/*.mjs`), Markdown, GitHub issue-form YAML

**Primary Dependencies**: Node built-ins; `yaml` (already fetched for the hygiene gate by
`.github/actions/node` with `fetch: yaml ajv`, and statically imported by `scripts/hygiene/hygiene.test.mjs:10`).
No new dependency.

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
| VII. Hygiene | Pass, with a known dependency | Both new rules strengthen the gate; every new file passes it. Known dependency: the `private-repo-ref` rule (`rules.mjs:168`) flags the bare operator id in this mission's flow records (`spec.md`, `approvals.md`, the triage 010 record, the spec check records); the records stay as they are. Triage 011 (at c8ca396; its spec FR-002, FR-003, FR-004 and User Story 2) allows the bare id only in markdown flow records, decided by path: `triage/NNN-*.md`, the top-level `*.md` of `specs/NNN-*/` and `ops/NNN-*/`, and `*.md` under their `reviews/` and `checklists/`. Every other file stays a finding, including JSON review evidence (`reviews/**/lens-*.json`, `tdd-check.json`), `contracts/` and the READMEs, and any org or repository reference form of the id (`<id>/<name>`, `github.com/<id>`, `<id>.<host>`) stays a finding everywhere, records included. Every current operator-id finding on this branch is a bare occurrence in an allowed markdown record; none is in a `.json` file (the one JSON occurrence, `reviews/plan/round-1/lens-correctness.json:33`, was redacted to `<operator-id>` in e32abef on the operator's authorisation). Triage 011 must land on main, and main must be merged into this branch, before this branch lands. Until then the hygiene gate is red on this branch for those records only; a finding outside 011's scope (a JSON file, another path, a reference form) is a real failure that this branch must clear itself. |
| VIII. Test-first | Pass | Phases 1–3 each start with a red test; README/prose ride along in the phase whose red test covers them. Until triage 011 is merged in, every phase's green evidence and the hygiene proof leg record the `private-repo-ref` findings on those flow records as a known red caused by the pending triage 011, listed by file, never as a pass; any other finding is a real failure. |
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
  branch merges main before phase 1; the anchors in this plan and in research.md are main's.
- **Triage 011 is the remaining hygiene overlap**: it changes `rules.mjs` (the `private-repo-ref` allowance for the
  bare operator id in markdown flow records only, by path; JSON evidence and reference forms stay findings) and may
  touch `plant.json`. It must land on main and main must be merged in before this branch lands
  (Constitution Check VII); any textual conflict is resolved in that merge.
- **Operator id in JSON review evidence**: triage 011 never allows the id in `.json` files. New JSON review evidence
  (`reviews/**/lens-*.json`, `tdd-check.json`) must never quote the operator id, not even inside a probe or a quoted
  pattern; it writes `<operator-id>` instead. A lens that needs the pattern cites `rules.mjs:168` (`PRIVATE_OWNER`).
- **Private vulnerability reporting is off**: SECURITY.md and the CoC point at it; the PR description must tell the
  operator to enable it.
- **Contributor Covenant text**: copied verbatim from version 2.1 (CC BY 4.0, attribution kept); its own example
  contact placeholder is replaced by the private reporting route, so the file holds no address.

## Complexity Tracking

No constitution violations.
