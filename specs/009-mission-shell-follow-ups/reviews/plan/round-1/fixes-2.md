# Squad round 1: fixes 2

The unresolved row of verify-1 (commit 2e6001c). The verifier read the superseded field-only draft of triage 011
(92d12ef). The current triage 011 (revision at c8ca396 on its own branch, still at the spec stage, not on main) records
the operator's answer "Allow in flow records". The scope is decided by file path. The bare operator id is accepted in
markdown flow records: `triage/NNN-*.md`; `*.md` at the top level of `specs|ops/NNN-*/`; `*.md` under `reviews/` and
`checklists/` of those directories. An organisation or repository reference form of the id (followed by `/`, preceded
by `/`, or followed by `.` and a letter or digit) stays a finding everywhere.

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-DOCS-HYGIENE-1-001 | decided: (b) | plan.md Constitution Check VII (011's path scope and reference-form rule stated, the three findings named with their form, 011 still in flight), Risks "Hygiene dependency (triage 011)" (scope; re-check against the landed rule and plan the rewording of any finding it stops covering), Complexity Tracking. No record reworded |

## The three findings against triage 011's scope

`node scripts/check-hygiene.mjs` on this branch reports three `private-repo-ref` findings. Each path was matched
against 011's three path patterns and each occurrence against its reference-form rule.

| Finding | Path rule | Occurrence | Form | Covered |
|---------|-----------|------------|------|---------|
| `specs/009-mission-shell-follow-ups/approvals.md:7` | `*.md` at the top level of `specs/NNN-*/` | `human:<id>` in the Operator column, preceded by `:`, followed by a space and `\|` | bare | yes |
| `specs/009-mission-shell-follow-ups/reviews/spec/check-1-fixes.md:3` | `*.md` under `reviews/` of `specs/NNN-*/` | prose `operator <id>,`, preceded by a space, followed by `,` | bare | yes |
| `triage/009-mission-shell-follow-ups.md:13` | `triage/NNN-*.md` | `decided_by: "human:<id>"`, preceded by `:`, followed by `"` | bare | yes |

None of the three lines holds another match of the id or a former private repository name, and none uses a
reference form. So no rewording is planned. The verifier's objection to `check-1-fixes.md:3` came from the field-only
draft, which did not allow the id in prose. The current 011 allows it in fixes, review and check files and in spec
prose.

The feature's other mentions of the id are the package scope `@<id>/mission-shell` and `@<id>/mission-ui` (plan.md,
quickstart.md, contracts/shell-surface.md). The rule's look-behind excludes a match preceded by `@`, so the scanner
does not match these today and 011 does not change that.

Triage 011 is still in flight and may change before it lands. Row VII and Risks require a re-check of the three
findings against the landed rule, and a planned rewording of any finding that rule no longer covers, before this branch
lands.
