# Spec check 1 — fixes

Operator answer to SPEC-1-03 (operator id `human:MOES-Media`, relayed by the orchestrator on 2026-12-21), quoted:

> K1 / SPEC-1-03 (a), "Private reporting only (Recommended)": CODE_OF_CONDUCT.md is the Contributor Covenant 2.1, no
> email address, and GitHub private vulnerability reporting is the only enforcement route (no moderators page). The
> operator has been reminded to enable private vulnerability reporting.

`checklists/requirements.md` does not exist for this feature, so there was no checklist to update.

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-1-01 | fixed | spec.md US2 scenario 2 (constitution link, screen rules of principles I, V and VI, `studio-*` names, `sk-*` renamed in the rename PR), new US2 scenario 4, FR-004 |
| SPEC-1-02 | fixed | spec.md US1 "Scope of the check" (every manifest git does not ignore, tracked or untracked, outside `vendor/`; no other exclusion; test manifests in a temporary directory, plant under a non-manifest name), US1 Independent Test, US1 scenarios 4-5, Edge Cases, FR-001, FR-003, Key Entities, SC-001 |
| SPEC-1-03 | answered | spec.md operator decision paragraph (with `human:MOES-Media`), US3 scenario 2, US3 Independent Test, FR-006 |
| SPEC-1-04 | fixed | spec.md US3 and US4 Why this priority and Independent Test |
| SPEC-1-05 | fixed | spec.md SC-002 (files at the community-profile paths in the tree; live profile is post-merge operator evidence) |
| SPEC-1-06 | fixed | spec.md US2 scenarios 2-3, FR-004 (age gate by reference to `pnpm-workspace.yaml` `minimumReleaseAge`; scenario 3 covers quoted values) |
| SPEC-1-07 | fixed | spec.md SC-001, US1 scenario 3, Edge Cases, FR-001 (`license-file` alone fails; both TOML inheritance forms pass) |
