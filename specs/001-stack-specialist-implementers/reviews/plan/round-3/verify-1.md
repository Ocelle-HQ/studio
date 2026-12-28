---
verify: 1
input_digest: sha256:e7fd373489b50ca715dd52cee9c4fd6d8800fdc1e52c6989794644c05cd6e168
---

# Squad round 3: verify 1

| ID | Status | Reason |
|----|--------|--------|
| PLAN-FRESH-3-001 | resolved | Chosen option (a) is applied consistently: spec.md FR-032, research.md R8, data-model.md landing record `head`, contracts/landing-record.md (exit 1 rule) and quickstart.md § 7 now accept `<head>` when `git merge-tree --write-tree <sha>^ <head>` succeeds without conflicts and writes the squash commit's tree, and refuse an unrelated head (neither SHA recorded). plan.md phase 7 adds the landing-record.test.mjs fixture where `main` advances before the squash (both SHAs recorded) and the unrelated-head refusal fixture, and plans `/ocelle-land` § 5 to make the same check. No artifact still requires head tree == squash tree; the remaining "tree equality" mentions explain why it is not used. No up-to-date-branch rule was added, so no new gate or contradiction. |
| PLAN-FRESH-3-002 | resolved | Chosen option (a) is applied consistently: spec.md FR-013 drops `specs/**` and `ops/**` from the changed files, the feature-record edge case extends the drop to lens computation, new US4 s11 pins a `crates/`-only phase with its `tasks.md` tick and review records getting no `docs-hygiene`; research.md R5 drops them from the diff half of P for stack lenses and approved-area matching; quickstart.md § 5 says the same; plan.md phase 5 adds the review-plan.test.mjs case (areas `[docs-hygiene]`) and the review-plan.mjs drop. US4 s9 and the PLAN-FRESH-2-007 drop are unchanged and now hold for `docs-hygiene`; no contradiction with R3 or routing. |
