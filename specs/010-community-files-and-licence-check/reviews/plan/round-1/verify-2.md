---
verify: 2
input_digest: sha256:577f70ca85c4cd2d7c257c05502fb63e6c2b7e99cb0cf38e340eb9de64e8fa30
---

# Squad round 1: verify 2

Checked against the artifacts at 3c3a3c0 (forks as decided in 09b72f2: SECURITY-1-002 = a, DOCS-HYGIENE-1-003 = b),
with line anchors read on `origin/main` at 753b212 (unchanged since verify 1). Since ce6f41d, the design files changed
only in plan.md Constitution Check row VII and Risks (3c3a3c0); e32abef changed only round evidence
(`reviews/plan/round-1/lens-correctness.json:33`). Every row was re-checked against the current design files.

Triage 011 was read on `origin/claude/op-hygiene-operator-id`, now at 0e8dd5b (spec approved), which descends from the
c8ca396 that plan.md cites. Between them, `specs/011-hygiene-operator-id-exception/spec.md` FR-001 to FR-006 and
User Story 2 are unchanged; the additions (FR-014 symlinks, plant numbering, SC-004 wording) do not touch the path rule.

Operator-id re-scan: the `PRIVATE_OWNER` pattern (`rules.mjs:168`, case-insensitive) over
`git ls-files -co --exclude-standard` finds 7 lines: `approvals.md:7`, `spec.md:13`, `spec.md:196`,
`reviews/spec/check-1-fixes.md:3`, `reviews/spec/check-1-fixes.md:15`, `reviews/spec/check-2.md:12` (all under
`specs/010-community-files-and-licence-check/`) and `triage/010-licence-readme-community-files.md:13`. Every one is
bare (no `/` before or after, no `.` plus a letter or digit after), every path matches one of the three 011 FR-002
patterns, and none is a `.json` file. The redacted `lens-correctness.json:33` no longer matches.

| ID | Status | Reason |
|----|--------|--------|
| PLAN-CORRECTNESS-1-001 | resolved | Unchanged since verify 1: research.md R4 Fields, data-model.md Templates and the contract give every form the ids `problem`, `evidence`, `acceptance`, `related`, matched by `id`; plan.md phase 3 red test fails on a missing id in each form. Matches spec US4 scenario 1 and FR-011. |
| PLAN-CORRECTNESS-1-002 | resolved | plan.md row VII now states 011's real scope as 011 FR-002/FR-003/FR-004 and User Story 2 define it: the bare id only in markdown flow records decided by path (`triage/NNN-*.md`, top-level `*.md` of `specs\|ops/NNN-*/`, `*.md` under their `reviews/` and `checklists/`); JSON review evidence, `contracts/`, the READMEs and every reference form stay findings. "Not caused by this mission" is gone. The JSON finding is cleared: e32abef redacts `lens-correctness.json:33`, and the re-scan above confirms every remaining finding is bare, inside 011's path scope and not in `.json`, so row VII's claim that the gate is red "for those records only" until 011 is merged in is true. Row VIII and Risks agree (Risks adds that new JSON evidence never quotes the id). The new Risks rule is a direct consequence of the finding, not a design change. |
| PLAN-CORRECTNESS-1-003 | resolved | Unchanged: plan.md phase 1 Touches rewords README `## Licence` (L665 on main) to first-party manifests outside `vendor/ocelle/`, enforced by `licence-field`; research.md R5 agrees. |
| PLAN-CORRECTNESS-1-004 | resolved | Unchanged: `scripts/hygiene/cargo-pins.mjs` is in Project Structure and phase 1 Touches (export the five TOML helpers, no behaviour change); anchors :14, :27, :68, :82, :109 match main. |
| PLAN-CORRECTNESS-1-006 | resolved | Unchanged: Scale/Scope says 8 new repository files, matching Project Structure; quickstart.md points at `node scripts/gate-proof.mjs local --only hygiene` and docs/ci.md "Running the gates locally", which exists. |
| PLAN-SECURITY-1-001 | resolved | Unchanged: research.md R1 fails closed on multi-line string openers, repeated `[package]`/`[workspace.package]`, a second `license` key and an unplaceable key; plan.md phase 1 has an SC-001 variant for each. |
| PLAN-SECURITY-1-002 | resolved | Fork (a), unchanged: spec.md FR-001, US1, Edge Cases, Key Entities and SC-001 use `vendor/ocelle/`; research.md R1 imports `VENDOR_DIR` as a root-anchored prefix; data-model.md, the contract and plan.md agree; plan.md Input records the re-approval need. |
| PLAN-SECURITY-1-003 | resolved | Unchanged: R1, data-model.md and the contract make `package.yaml` and `package.json5` outside `vendor/ocelle/` a `licence-field` finding, with one variant each in plan.md phase 1. |
| PLAN-SECURITY-1-004 | resolved | Unchanged: R4 and the contract accept only this repository's security policy, advisory or `SECURITY.md` URL; plan.md phase 3 has the foreign-host variant. |
| PLAN-SECURITY-1-006 | resolved | Unchanged: R4, data-model.md and the contract require `bug.yml` to open with a `type: markdown` item pointing to `SECURITY.md`; plan.md phase 3 has the variant without it. |
| PLAN-SECURITY-1-007 | resolved | Unchanged: R1 and data-model.md print the value JSON-encoded, escaped and cut to 40 characters; plan.md phase 1 has the newline-value test. |
| PLAN-FRESH-1-002 | resolved | Unchanged: R4 and the contract add the allowed keys, known `type`, string labels, unique and well-formed ids, unique labels, a non-markdown item and complete contact links; plan.md phase 3 lists one variant per rule class. |
| PLAN-FRESH-1-005 | resolved | Unchanged: plan.md phase 3 Touches narrows `check-hygiene.mjs` (:209 on main) to `.github/(workflows\|actions)/`, with the issue-form `.sh` red test; the real gate texts still match. |
| PLAN-DOCS-HYGIENE-1-002 | resolved | Unchanged: R5 and the contract require `[studio#N](https://github.com/Ocelle-HQ/studio/issues/N)` in the README opening, community files and templates, with a checklist line against bare `#N`. |
| PLAN-DOCS-HYGIENE-1-003 | resolved | Fork (b), unchanged: spec FR-010 stands; R3 drops "settled", the DCO example is `Your Name <your-address>`, and reserved-domain and noreply addresses are findings in the community files; plan.md, the contract and quickstart agree. |
| PLAN-DOCS-HYGIENE-1-004 | resolved | Unchanged: plan.md Project Structure and phases 1 and 2 Touches list `docs/hygiene.md` and the README `Gate: hygiene` row; R5 agrees. |
| PLAN-DOCS-HYGIENE-1-005 | resolved | Main is still 753b212, so verify 1's anchor check holds; the rewritten Risks entry still says PR 55 is merged and triage 011 is the remaining overlap, now with 011's scope stated correctly. |
| PLAN-CI-PERF-1-001 | resolved | Unchanged: R2 uses an `edits` overlay on tracked `packages/mission-shell/package.json` with pattern `[licence-field] packages/mission-shell/package.json`; quickstart phase 1 matches. |
| PLAN-CI-PERF-1-002 | resolved | Unchanged: `hygiene.test.mjs` is in the Touches of phases 1 and 2; plants are appended at indices 18 and 19 and the ordered list is extended in the same phase. |
| PLAN-CI-PERF-1-003 | resolved | Unchanged: plan.md Phase rules forbid any hygiene expectFailPattern in new test titles or passing output, naming the bare `email-address` and both new patterns. |
| PLAN-CI-PERF-1-004 | resolved | Unchanged: plan.md phase 1 adds the `index.js` import-completeness test and imports `gitattributes.test.mjs`; phase 3 adds `community-templates.test.mjs` to `index.js`. |
