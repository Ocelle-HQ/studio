# Squad round 1: fixes 1

Line anchors were refreshed to `origin/main` at 753b212. This pass did not merge main into the branch; plan Risks
records that the branch merges main before phase 1.

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-CORRECTNESS-1-001 | fixed | research.md R4 (ids `problem`, `evidence`, `acceptance`, `related` in every form, matched by `id`; form-specific items on top); data-model.md Templates; contracts/community-files.md; plan.md phase 3 red test |
| PLAN-CORRECTNESS-1-002 | fixed | plan.md Constitution Check rows VII (dependency on triage 011 landing on main and main merged in before landing; "not caused by this mission" removed) and VIII (known red recorded by file, never as a pass); plan.md Risks. No record reworded |
| PLAN-CORRECTNESS-1-003 | fixed | plan.md phase 1 Touches (`README.md` `## Licence`: first-party manifests outside `vendor/ocelle/`, enforced by `licence-field`); research.md R5 |
| PLAN-CORRECTNESS-1-004 | fixed | plan.md Project Structure and phase 1 Touches (`scripts/hygiene/cargo-pins.mjs`, export the TOML line helpers, no behaviour change); research.md R1 |
| PLAN-CORRECTNESS-1-006 | fixed | plan.md Scale/Scope (8 new repository files); quickstart.md (`node scripts/gate-proof.mjs local --only hygiene`, docs/ci.md "Running the gates locally", docs/hygiene.md "Plants") |
| PLAN-SECURITY-1-001 | fixed | research.md R1 (fail closed on multi-line string opener, repeated `[package]`/`[workspace.package]`, second `license` key, unplaceable `license` key); plan.md phase 1 red test (SC-001 variants) |
| PLAN-SECURITY-1-002 | decided: (a) | spec.md (operator decision note, US1 scope and scenarios 2 and 4, Edge Cases, FR-001, Key Entities, SC-001 variants `vendor/other/package.json` and `packages/x/vendor/package.json`); research.md R1 (`VENDOR_DIR` imported from `scripts/vendor/integrity.mjs`, root-anchored prefix); data-model.md; contracts/community-files.md; plan.md. Spec re-approval needed |
| PLAN-SECURITY-1-003 | fixed | research.md R1 (`package.yaml`, `package.json5` are findings); data-model.md; contracts/community-files.md; plan.md phase 1 red test (one variant each) |
| PLAN-SECURITY-1-004 | fixed | research.md R4 (security route is this repository's policy, advisory or `SECURITY.md` URL; foreign host or repository fails); contracts/community-files.md; plan.md phase 3 red test. The `SECURITY.md` route is the file's absolute URL in this repository, since a contact link needs an absolute URL |
| PLAN-SECURITY-1-006 | fixed | research.md R4 (`bug.yml` opens with a markdown item pointing vulnerability reports to `SECURITY.md`); data-model.md; contracts/community-files.md; plan.md phase 3 red test (variant without it) |
| PLAN-SECURITY-1-007 | fixed | research.md R1 (value JSON-encoded, non-printable-ASCII escaped, cut to 40 characters; one-line messages); data-model.md Finding; plan.md phase 1 red test (newline value) |
| PLAN-FRESH-1-002 | fixed | research.md R4 Form shape and `config.yml` (allowed top-level keys, known `type`, labels, unique well-formed ids, unique labels, a non-markdown item, `name`/`url`/`about` per contact link); contracts/community-files.md; plan.md phase 3 red test (one variant per rule class) |
| PLAN-FRESH-1-005 | fixed | plan.md phase 3 red test and Touches (`scripts/check-hygiene.mjs` gate-text pattern narrowed to `^\.github\/(?:workflows\|actions)\/`; test that an issue form naming a `.sh` file does not make it a gate script) |
| PLAN-DOCS-HYGIENE-1-002 | fixed | research.md R5 (issue references as `[studio#N](https://github.com/Ocelle-HQ/studio/issues/N)`); contracts/community-files.md (review checklist: no bare `#N`) |
| PLAN-DOCS-HYGIENE-1-003 | decided: (b) | spec.md unchanged for FR-010; research.md R3 ("settled" dropped; DCO example `Your Name <your-address>`; community files reject every address, reserved domains included); contracts/community-files.md; quickstart.md; plan.md Constraints and phase 2 red test (reserved-domain and noreply variants) |
| PLAN-DOCS-HYGIENE-1-004 | fixed | plan.md Project Structure and Touches of phases 1 and 2 (`docs/hygiene.md` `licence-field` and `email-address` rows; README `Gate: hygiene` row); research.md R5 |
| PLAN-DOCS-HYGIENE-1-005 | fixed | plan.md and research.md anchors refreshed to main (`check-hygiene.mjs:44-47`, `:181-222`, `:209`; `hygiene.test.mjs:715`, `:841-863`; `rules.mjs:235-242`); plan.md Risks (PR 55 merged, triage 011 the remaining overlap); spec.md Assumptions |
| PLAN-CI-PERF-1-001 | fixed | research.md R2 (`edits` overlay on `packages/mission-shell/package.json`, pattern `[licence-field] packages/mission-shell/package.json`; generator rejected) |
| PLAN-CI-PERF-1-002 | fixed | plan.md phases 1 and 2 Touches (`scripts/hygiene/hygiene.test.mjs`); Phase rules (append at the end, extend the ordered list); research.md R2 and R3 |
| PLAN-CI-PERF-1-003 | fixed | plan.md Phase rules (no hygiene expectFailPattern in new test titles or passing output) |
| PLAN-CI-PERF-1-004 | fixed | plan.md Technical Context Testing and phase 1 (test that `index.js` imports every `scripts/hygiene/*.test.mjs`; `gitattributes.test.mjs` imported) |
