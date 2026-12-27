---
check: 2
verdict: issues
input_digest: sha256:d332daf93609ea0e5f9b0f103714bca57ba885db6aac4c9d80a24c719b95a9ab
---

# Spec check 2

The id is never spelled out here. "The id" is the string that the `private-repo-ref` organisation pattern matches.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-2-01 | blocking | spec.md SC-004 (line 210); FR-007, FR-013 | SC-004 says "A search of the diff for the id (case-insensitive) finds zero literal occurrences." The diff of this branch against main already holds one: `triage/011-hygiene-operator-id-exception.md` has `decided_by: "human:<id>"`. Later gate approvals (`approvals.md`, `operator-accepted.md`) will add more. Those records are exactly what this feature allows, and FR-013 forbids rewriting them. So SC-004 fails by construction. To meet it, someone would have to rewrite records. FR-007 already scopes the ban correctly ("source, tests, plants or docs"). | Scope SC-004 to match FR-007: the diff outside allowed record files (FR-002) holds zero literal occurrences. Or name the paths it covers: `scripts/`, `gates/`, `docs/`, the PR description. |
| SPEC-2-02 | note | spec.md FR-008, SC-005; `scripts/hygiene/hygiene.test.mjs` lines 193-196 and 870-875 | Two existing tests assert one entry. Line 194 (`ALLOW_LIST.length === 1`, titled "nothing else is exempt from the path rules") and line 874 (the `--list-allowed` line count). FR-008 says "the existing test" (singular), and SC-005 lists only "the `--list-allowed` count" as an allowed edit. If the plan adds the exception to `ALLOW_LIST`, the line-194 test must change too, which SC-005 does not list. If the plan keeps the exception out of `ALLOW_LIST`, `--list-allowed` must also print from a second source. | The plan picks one and states which existing tests change. If it uses `ALLOW_LIST`, it counts the line-194 test as part of the `--list-allowed` count edit that SC-005 allows. |
| SPEC-2-03 | note | spec.md User Story 4 scenario 2 (b), (c); FR-009; `scripts/gate-proof/lib.mjs` `applyPlant` / `restorePlant` | Plants (b) and (c) write into directories that do not exist (`ops/<n>-plant-hygiene/`, `.../contracts/`). A generator overlay does not create them, so the generator must. `restorePlant` removes only the target file, so the empty directories stay on disk. `git status --porcelain` stays clean, so the local leg passes. The plant-descriptor test at line 860 asserts `writeFileSync('<target>'` only for fixed slices. | The plan has the generators create their directory, decides whether to remove it, and extends the descriptor assertions to the new plants. |

## Earlier checks

All blocking and operator findings of check 1 are resolved as `check-1-fixes.md` says:

- SPEC-1-01 (blocking): resolved. User Story 4 scenario 2 makes `<n>` three or more digits, so the plant directory matches FR-002. Scenario 3 adds the control case (same path, bare id only, no finding). FR-009 and SC-003 carry it.
- SPEC-1-02 (blocking): resolved by option (a). The symlink edge case, FR-014 and the Assumptions now match the code: `readFileSync` follows links, and the `symlink` rule reads the index, where `SYMLINK_ALLOW_GLOBS` has no record path. The untracked-link case is stated as a local-only gap.
- SPEC-1-03 (operator): answered in Assumptions (neither secret contains the id).
- SPEC-1-04 (note): disputed with evidence, and the dispute holds. `git branch --show-current` is `claude/op-hygiene-operator-id`, matching the header.
- SPEC-1-05 (note): left to the plan; FR-004 allows added forms.
- SPEC-1-06 (note): resolved. The Edge Cases list is marked as examples, and FR-004 governs.

Also checked, no finding. Every path in User Stories 1 and 2 falls where FR-002 says. The scanner reads every listed file (`git ls-files -co --exclude-standard`, no extension filter), so the excluded paths are findings today, as SC-002 assumes. The finding line (`FINDING [private-repo-ref] <file>:<line>`) contains the plant pattern User Story 4 expects. `ops/<n>-plant-hygiene/` is not git-ignored. The exception follows the constitution's Governance section (scope, rationale and sunset in the PR, plus operator approval, FR-010 and FR-011). It does not conflict with VII or VIII.

## Operator questions

None.
