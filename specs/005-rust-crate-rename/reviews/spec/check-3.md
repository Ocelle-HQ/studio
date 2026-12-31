---
check: 3
verdict: clean
input_digest: sha256:eca8db8eb6b28640457d95fa6420d3a3ccdda4bf4c9f6eb5fb027a4b867bd569
---

# Spec check 3

Earlier check: the findings of check 2 are resolved as `check-2-fixes.md` says. SPEC-2-01: FR-010 items 2 and 7
exclude the Spec Kit records (`specs/`, `ops/`, `triage/`) and the FR-012 check's own definition, tests and plant leg,
and FR-009 no longer applies to excluded files. SPEC-2-02: FR-012 is a closed list (groups A to C) with case,
separators and the "Spec Kitty" exception stated, and FR-010 is a closed, numbered list. SPEC-2-03: US1 scenario 3
and FR-007 agree that no compile-fail test is added. SPEC-2-04: the Assumptions record the op 004 precondition.

The operator decisions Q2, Q3, Q4, SPEC-1-04 (a) and SPEC-1-07 (a) are applied in Input, FR-002, FR-009, FR-010
and Assumptions, and are not reopened here. No constitution conflict was found. VI: all four Rust packages and the
names they own are renamed in this one change. The screen renames are outside this mission (Q4, #52). VII: SC-006
and US3 scenario 3 require the hygiene gate to pass before merge, with no exception. VIII: SC-002 and FR-007 keep
every base test and add the tests for the changed names.

The group A to C patterns of FR-012 were run against the tracked files of this branch, outside the FR-010 exclusions.
Every match is one of these: a name that FR-001 to FR-009 renames (crates, workspace, `Cargo.lock`, the gate plants,
the `CODE_FILES` list in `scripts/hygiene/legacy-refs.mjs`, the README, `docs/ci.md`, `.gitattributes`,
`scripts/contract/generate.mjs`, `packages/mission-shell/src/client/fixture.ts`, the placeholder hosts), an FR-013
form, the "Spec Kitty core" exception (`scripts/contract/common.mjs:33`, `scripts/contract/verify-remote.mjs:75`),
or an item of FR-010 items 3 to 6. The only exception is the `docs/ci.md` "Known flake" paragraph, which the op 004
precondition covers. No camel-case form such as `KittyCore` was found, and no name is wrapped across a comment prefix.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-3-01 | note | spec.md FR-013 (b), FR-012 group A | Group A matches case-insensitively, but FR-013 does not say whether the allowed phrase "the kitty-core mission" is matched case-sensitively. If it is, a sentence that starts "The kitty-core mission ..." is rejected. No such line exists outside the exclusions today (`README.md:293`, `crates/kitty-core/src/discovery.rs:19`, `crates/kitty-stub/src/lib.rs:2` and `packages/mission-shell/README.md:186` all use lowercase "the"). Either reading gives a deterministic check. | The plan can fix the case rule of the FR-013 forms in the check and its tests. No spec change is needed. |
| SPEC-3-02 | note | spec.md Assumptions (op 004 precondition) | This is still open from SPEC-2-04. On `origin/main` (`753b212`) and on the head of op 004's branch (`b8de577`, "op approve by the operator"), `docs/ci.md:199` still has the "Known flake" paragraph that names `kitty-core`. Triage 011 is not on `origin/main` either. The spec handles both cases: implementation does not start, and the mission does not merge. The orchestrator should know this before planning. | None in the spec. Before op 004 merges, make sure it removes the paragraph, or take the case back to the operator as the Assumptions say. |
