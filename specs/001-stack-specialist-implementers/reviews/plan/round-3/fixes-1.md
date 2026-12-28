# Squad round 3: fixes 1

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-FRESH-3-001 | decided: (a) | spec.md FR-032 (head accepted when `git merge-tree --write-tree <squash>^ <head>` succeeds without conflicts and writes the squash tree); research.md R8; data-model.md landing record `head`; contracts/landing-record.md (exit 1 rule, why tree equality fails when `main` moved); quickstart.md § 7; plan.md phase 7 (landing-record.test.mjs: fixture where `main` advances before the squash records both SHAs, refusal fixture with an unrelated head; `/ocelle-land` § 5 makes the same check), project tree comment, § Fork decisions |
| PLAN-FRESH-3-002 | decided: (a) | spec.md FR-013 (`specs/**`, `ops/**` dropped from the changed files), edge case on feature-record paths, US4 s11 (new); research.md R5; quickstart.md § 5; plan.md phase 5 (review-plan.test.mjs case: areas `[docs-hygiene]`, `crates/**`-only phase plus its `tasks.md` tick and a review record, no `docs-hygiene`; review-plan.mjs drop), project tree comment, § Fork decisions |

The Constitution Check is unchanged: neither decision adds a gate, role, file kind or network access.
