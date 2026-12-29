---
verify: 3
input_digest: sha256:8868a17f3466192edb3a9a9dbf5ec07b13a31f56a4214aff484008142ab7159d
---

# Squad round 1: verify 3

Checked against the design files at 73bcf00 (forks as decided in 09b72f2: SECURITY-1-002 = a, DOCS-HYGIENE-1-003 =
b), with line anchors read on `origin/main`, still at 753b212 and still not an ancestor of HEAD. Since verify 2 judged
3c3a3c0, c3850c8 and 73bcf00 changed spec.md (the PLAN-SECURITY-1-003 amendment and the spec-gate citation),
plan.md (Input, Technical Context, Constitution Check rows VII and VIII, the Post-design re-check and Risks),
research.md (opening line) and data-model.md (First-party manifest). contracts/ and quickstart.md are unchanged.
Every row was re-checked against the current files, not against fixes-3.md.

Spec amendment against PLAN-SECURITY-1-003: spec.md now says a first-party `package.yaml` or `package.json5` (same
scope as FR-001, outside `vendor/ocelle/`) always fails, in the amendment note, User Story 1 scope, FR-001, Key
Entities and SC-001. This is the same rule as research.md R1, data-model.md, the contract row and the plan.md phase 1
red test (one variant for each name), with the same scope and message, so it adds no contradiction and does not go
beyond the finding. The amendment is dated after the spec gate at 3384d07 (HEAD 0a11d47), and plan.md Input says it
is reported to the operator. Whether it needs another spec approval is a gate question, not a squad finding.

Operator-id re-scan for PLAN-CORRECTNESS-1-002: the `PRIVATE_OWNER` pattern (`rules.mjs:168`, case-insensitive) over
`git ls-files -co --exclude-standard` finds 10 matches: `approvals.md:7` (two), `approvals.md:8`, `approvals.md:9`,
`spec.md:13`, `spec.md:203`, `reviews/spec/check-1-fixes.md:3`, `reviews/spec/check-1-fixes.md:15` and
`reviews/spec/check-2.md:12` (all under `specs/010-community-files-and-licence-check/`), and
`triage/010-licence-readme-community-files.md:13`. Every match is bare: the character before it is a space or a
`human:` prefix, and the character after it is a space, `|`, `,`, a backtick or `"`. Every path matches a 011 FR-002
pattern, and none is a `.json` file. They are also bare under the stricter neighbour list on the current
`origin/claude/op-hygiene-operator-id` (def3169), which leaves the FR-002 path patterns unchanged. The FR-002 to
FR-004 lines plan.md cites are identical at c8ca396 and 0e8dd5b, as row VII now says.

| ID | Status | Reason |
|----|--------|--------|
| PLAN-CORRECTNESS-1-001 | resolved | Unchanged: R4 Fields, data-model.md Templates and the contract give every form the ids `problem`, `evidence`, `acceptance`, `related`, matched by `id`; the plan.md phase 3 red test fails when any form is missing one. Matches spec US4 scenario 1 and FR-011. |
| PLAN-CORRECTNESS-1-002 | resolved | Row VII still names triage 011 as a known dependency with its real path scope. "Not caused by this mission" stays gone. The re-scan above confirms that every finding is a bare match in an allowed markdown record. Row VIII still records those findings as a known red, listed by file, never as a pass. The new text, that the second merge of main is `/ocelle-land` step 7's own merge after the landing fold, still happens before this branch lands, so it agrees with "Triage 011 must land on main, and main must be merged into this branch, before this branch lands". |
| PLAN-CORRECTNESS-1-003 | resolved | Unchanged: plan.md phase 1 Touches rewords README `## Licence` to every first-party manifest outside `vendor/ocelle/`, enforced by `licence-field`; R5 agrees. The spec amendment does not change the claim. |
| PLAN-CORRECTNESS-1-004 | resolved | Unchanged: `scripts/hygiene/cargo-pins.mjs` is in Project Structure and phase 1 Touches (export the five TOML helpers, no behaviour change). |
| PLAN-CORRECTNESS-1-006 | resolved | Unchanged: Scale/Scope (plan.md:53-54) says 8 new repository files, matching Project Structure; quickstart.md:12-13 points at `node scripts/gate-proof.mjs local --only hygiene` and docs/ci.md "Running the gates locally". |
| PLAN-SECURITY-1-001 | resolved | Unchanged: R1 fails closed on each unreadable construct; plan.md phase 1 lists a variant for each. |
| PLAN-SECURITY-1-002 | resolved | Fork (a): the spec still uses `vendor/ocelle/` (FR-001, US1, Edge Cases, Key Entities, SC-001), now cited as approved at 3384d07. R1 imports `VENDOR_DIR` as a root-anchored prefix. data-model.md, the contract and the phase 1 variants (`vendor/other/package.json`, `packages/x/vendor/package.json`) agree. |
| PLAN-SECURITY-1-003 | resolved | R1, data-model.md (now citing spec FR-001 and Key Entities), the contract and the phase 1 red test (`package.yaml` and `package.json5` each fail) agree. The new spec text states the same rule in the same scope: FR-001, US1 scope, Key Entities and two SC-001 variants. No contradiction (see above). |
| PLAN-SECURITY-1-004 | resolved | Unchanged: R4 and the contract accept only this repository's security policy, advisory or `SECURITY.md` URL; phase 3 has the foreign-host variant. |
| PLAN-SECURITY-1-006 | resolved | Unchanged: R4, data-model.md and the contract require `bug.yml` to open with a `type: markdown` item pointing to `SECURITY.md`; phase 3 has the variant without it. |
| PLAN-SECURITY-1-007 | resolved | Unchanged: R1 and data-model.md print the value JSON-encoded, escaped and cut to 40 characters; phase 1 has the newline-value test. |
| PLAN-FRESH-1-002 | resolved | Unchanged: R4 and the contract carry all the form and contact-link structure checks; phase 3 lists one variant per rule class. |
| PLAN-FRESH-1-005 | resolved | Unchanged: phase 3 Touches narrows the `check-hygiene.mjs` gate-text pattern to `.github/(workflows\|actions)/`, with the issue-form `.sh` red test. |
| PLAN-DOCS-HYGIENE-1-002 | resolved | Unchanged: R5 and the contract require `[studio#N](https://github.com/Ocelle-HQ/studio/issues/N)` links and a checklist line against bare `#N`. The new plan text writes `studio#63`, which is not a community file or template. |
| PLAN-DOCS-HYGIENE-1-003 | resolved | Fork (b): spec FR-010 is not amended. R3 does not call the placeholder "settled", and the DCO example is `Your Name <your-address>`. Reserved-domain and noreply addresses stay findings. The new Contributor Covenant Risks entry still replaces the covenant's contact placeholder so that the file holds no address. |
| PLAN-DOCS-HYGIENE-1-004 | resolved | Unchanged: Project Structure and the Touches of phases 1 and 2 list `docs/hygiene.md` and the README `Gate: hygiene` row. |
| PLAN-DOCS-HYGIENE-1-005 | resolved | Main is still 753b212, so the anchors still hold. Risks "Main has moved" still says PR 55 is merged and now adds that T002 checks the anchors on the merged tree. The Triage 011 overlap entry remains. |
| PLAN-CI-PERF-1-001 | resolved | Unchanged: R2 uses an `edits` overlay on the tracked `packages/mission-shell/package.json`, with pattern `[licence-field] packages/mission-shell/package.json`; quickstart phase 1 matches. |
| PLAN-CI-PERF-1-002 | resolved | Unchanged: `hygiene.test.mjs` is in the Touches of phases 1 and 2; plants are appended and the ordered list is extended in the same phase. |
| PLAN-CI-PERF-1-003 | resolved | Unchanged: the Phase rules forbid any hygiene expectFailPattern in new test titles or passing output. |
| PLAN-CI-PERF-1-004 | resolved | Unchanged: phase 1 adds the `index.js` import-completeness test and imports `gitattributes.test.mjs`. Phase 3 adds `community-templates.test.mjs`, which keeps the real-files case (E3), to `index.js`. |
