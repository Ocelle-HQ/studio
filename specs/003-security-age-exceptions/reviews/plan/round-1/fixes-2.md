# Squad round 1: fixes 2

Resolves the five rows that verify-1.md reports unresolved. Applied to spec.md, plan.md, research.md, data-model.md,
contracts/cli.md and quickstart.md.

Operator answer to the open question of fixes-1.md (Q7, necessity reference time), 2026-12-21: **(a) "At the added
date"**. The necessity checks (`fix available`, `not required`) are judged at the entry's `added` date, 00:00 UTC.
Recorded in spec Context "Necessity", FR-015, FR-016; research R-11, R-12; data-model `added`; plan § Decisions from
squad plan round 1.

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-DOCS-HYGIENE-1-001 | decided: (b) | plan Constitution Check VII now "blocked on triage 011": the relaxation is built and landed by a separate lane (triage 011, on neither this branch nor `main`); this feature changes neither the flow records nor their hygiene rules; the hygiene gate on this branch stays red (`private-repo-ref` at approvals.md:7, triage/003-security-age-exceptions.md:13, reviews/spec/check-1-fixes.md:3) until triage 011 is on `main` and `main` is merged in; plan post-design re-check, § Decisions from squad plan round 1, § Risks; quickstart § 1 |
| PLAN-DOCS-HYGIENE-1-006 | fixed | spec Context table (the existing age comment is `Cargo.toml` line 11, directly below the `[workspace.dependencies]` header); US3 scenario 3 and FR-011 (the new comment goes above the header, the line-11 comment stays); plan § Source code (`Cargo.toml` line) |
| PLAN-SECURITY-1-001 | decided: (a) | Q7 (a) "At the added date" applied, and `added` bounded from below: new offline defect `added date` (`added` after today, before the UTC date of `published`, or for a linked entry before its parent's `added`), so `added` lies inside the entry's 14-day life (`published` re-read online, `expires` = `published` + 14 days). spec Context "Necessity", US2 scenario 15, FR-002, FR-007, FR-015, SC-002; research R-11 "Bound on `added`" with red tests and the verify example; data-model `added`, § Defects (`added date`; `expiry` no longer covers `added`); contracts/cli.md `add`; plan § Decisions, Phase 1; quickstart § 2 |
| PLAN-SECURITY-1-002 | decided: (a) | same Q7 (a) and `added date` bound; a linked entry's `added` is also not before its parent's `added`. spec Context "Necessity", US2 scenario 15, FR-016; research R-12; data-model `added date`; plan § Decisions |
| PLAN-SECURITY-1-003 | fixed | plan § Decisions carried from the spec gate, row SPEC-2-06: "18 codes in data-model § Defects, including `age override` and `added date`" (17 after `age override`, 18 with `added date` from this pass) |
