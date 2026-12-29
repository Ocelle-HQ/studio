# Spec check 1: fixes

Operator answers (operator MOES-Media, relayed by orchestrator session session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-21),
quoted as given:

- SPEC-1-01 / FR-006 → B, "Linked entry (Recommended)": linked entries name the parent's advisory, are verified to be
  in the excepted version's lockfile closure, and follow the same exact-version and expiry rules.
- SPEC-1-02 / FR-009 → A, "Every CI run (Recommended)": with zero entries, no network call and an explicit "0
  entries"; otherwise query OSV and fail closed.
- SPEC-1-03 / FR-013 → A, and SPEC-1-04 → A, "Your merge; GHSA/CVE/RUSTSEC (Recommended)": approval is the PR that
  adds the entry, which only the operator merges; no approved_by field. The docs must say agents never merge a PR that
  adds or changes an exception entry. GHSA-, CVE- and RUSTSEC- ids are accepted, all resolved through OSV.
- Expired entry (FR-008 default) → A, "Fail every CI run (Recommended)".
- Also keep the verified pnpm 11.18 facts in the spec: exact name@version only, `name@a||b` for two versions of one
  package (first name match wins), exact exclusions do not exempt the version's dependencies.

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-1-01 | answered (B) | FR-002 (advisory and linked entry kinds), FR-003, FR-005, FR-006, FR-007; Story 1 scenario 5; Story 2 scenarios 9 ("no parent") and 10 ("not in closure"); Edge Cases (unused entry); SC-002 (10 defect kinds), SC-004. To verify "in the excepted version's lockfile closure" the linked entry records its parent (package and exact version of an advisory entry); linked entries are covered online through the parent's advisory (FR-009). |
| SPEC-1-02 | answered (A) | FR-009, FR-010 (always present, always reports a result); Story 1 scenario 4 ("0 entries"); SC-003 |
| SPEC-1-03 | answered (A) | FR-013; FR-012 and Story 4 (agents never merge a PR that adds or changes an entry) |
| SPEC-1-04 | answered (A) | FR-002; Story 2 scenario 1; Story 3 intro and scenario 4; Edge Cases (alias); Assumptions (RustSec through OSV) |
| FR-008 default (expired entry) | answered (A) | FR-008 |
| pnpm 11.18 facts | kept | Context, "Fact checked for pnpm 11.18.0" (unchanged) |
| SPEC-1-05 | fixed | Story 2 scenario 4: fails when the entry's advisory id is neither the evidence's OSV id nor one of its recorded aliases ("advisory mismatch"), matching the alias edge case |
| SPEC-1-06 | fixed | Context "Patched version" (one rule: no recorded range or listed version affects the version, and a recorded `fixed` event is at or below it or a `last_affected` event below it; `last_affected` and open ranges defined); used in Story 1 scenario 1, Story 2 scenarios 3 and 11, FR-002, FR-009, SC-001. The wider reading was chosen so a later patch (fix 1.2.3, version 1.2.5) qualifies when the first fix is itself unusable. |
| SPEC-1-07 | fixed | FR-002 (expiry is an RFC 3339 UTC timestamp, publish time + 14 × 24 h), FR-008 (expired when now ≥ expiry; tests control the boundary), Story 2 scenarios 6 and 7 |
| SPEC-1-08 | fixed | Assumptions: publish time is recorded at add time and not re-read online, with the reason (a later recorded time only extends an entry past the point where the version passes the age rule anyway; an earlier one only makes it expire sooner) |
| SPEC-1-09 | fixed | FR-002 evidence fields and Key Entities "Advisory evidence" list the same fields, including the withdrawn flag |
| SPEC-1-10 | fixed | Edge Cases (malformed or non-OSV response fails closed), FR-009, SC-003 |
| SPEC-1-11 | fixed | Context "Open for the plan's research": peer-suffixed snapshot matching carried to the plan, and the locked fetch must follow pnpm's rule |
| SPEC-1-12 | fixed | SC-005: measured on the feature's PR run against the recorded `hygiene` 25 s (run 50823081041), recorded with its run id in `docs/ci.md` "Performance budgets" |
| SPEC-1-13 | fixed | Story 1 intro (Dependabot PR stays red until a maintainer adds entry and exclusion), FR-012, Story 4 |
