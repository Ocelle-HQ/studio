# Squad round 1: fixes 2

Pass 2 works the one `unresolved` row of verify-1.md (2354f76). Triage 011 was read at c8ca396 on
`origin/claude/op-hygiene-operator-id` (`triage/011-hygiene-operator-id-exception.md`;
`specs/011-hygiene-operator-id-exception/spec.md` FR-002, FR-003, FR-004, User Story 2). No markdown record was
reworded, and no code or test changed.

Operator-id findings on this branch after e32abef (the `PRIVATE_OWNER` pattern of `rules.mjs:168`, scanned over
`git ls-files -co --exclude-standard`; `node scripts/check-hygiene.mjs` could not run here because the `yaml` package
is not installed). Each is a bare occurrence (no reference form) in a path that 011 FR-002 allows; none is in a `.json`
file:

| File | Lines | 011 path rule |
|------|-------|---------------|
| `specs/010-community-files-and-licence-check/approvals.md` | 7 | top-level `*.md` of `specs/NNN-*/` |
| `specs/010-community-files-and-licence-check/spec.md` | 13, 196 | top-level `*.md` of `specs/NNN-*/` |
| `specs/010-community-files-and-licence-check/reviews/spec/check-1-fixes.md` | 3, 15 | `*.md` under `reviews/` |
| `specs/010-community-files-and-licence-check/reviews/spec/check-2.md` | 12 | `*.md` under `reviews/` |
| `triage/010-licence-readme-community-files.md` | 13 | `triage/NNN-*.md` |

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-CORRECTNESS-1-002 | fixed | plan.md Constitution Check row VII (011's real scope: the bare id only in markdown flow records by path, `triage/NNN-*.md`, top-level `*.md` of `specs\|ops/NNN-*/`, `*.md` under their `reviews/` and `checklists/`; JSON review evidence and every org or repository reference form stay findings everywhere; every current finding is inside that scope, none in `.json`; any finding outside it is a real failure); plan.md Risks (011 entry restated; new rule that JSON review evidence never quotes the operator id). The JSON finding is cleared by e32abef, which redacts the id in `reviews/plan/round-1/lens-correctness.json:33` to `<operator-id>`; the operator authorised that redaction, as relayed by the orchestrator on 2026-12-21. No digest covers `lens-*.json` (`evidence.mjs` hashes only the design files), so the round evidence stays valid. Complexity Tracking does not describe 011 and is unchanged. No record reworded |
