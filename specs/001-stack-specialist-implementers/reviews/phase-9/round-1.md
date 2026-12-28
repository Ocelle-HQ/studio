---
phase: 9
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 99d23715339aa1bf912f8b728b71116a9fd668d7
head: cc112f48b0454024cdaeb837d7b0240017951957
tdd_check: exempt
lenses: [security, docs-hygiene]
---

# Phase 9 review, round 1

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | blocking | scope | docs-hygiene | specs/001-stack-specialist-implementers/tasks.md:228-230 | T066, T067 and T068 are still unticked (`- [ ]`) at the candidate head, but their work is present: the operator round record (`reviews/phase-9/operator-round.md`, commit 4a7f59a), the constitution commit 44be970 and `reviews/phase-9/tdd-exempt.md` (commit 91fc974). The review procedure requires every task of `## Phase 9:` to be ticked. All tasks of phases 1-8 are ticked. | Tick T066, T067 and T068 in `tasks.md` in a signed-off `docs(tasks)` commit, then send the phase back for review. |
| R1-02 | note | other | docs-hygiene | specs/001-stack-specialist-implementers/tasks.md:231 | T069 is this review and cannot be ticked before a review approves the phase. It is not a finding against the implementation. | Tick T069 after the phase is accepted, as the workflow does for its other records. |
| R1-03 | note | contract-fidelity | docs-hygiene | .specify/memory/constitution.md:58-60 | The constitution does not repeat the spec's definition of "screen by screen" (spec.md:64-65: one change renames the elements and events of one screen and updates every consumer of those names in the same change). The approved wording, "each with the screen being migrated", allows the renames, as FR-031 requires. The consumer rule stays in the spec only. The operator approved this wording. | None for this phase. If #9-#14 need the consumer rule to bind them, an operator could add it in a later amendment. |

## Contract fidelity

The only constitution change is commit 44be970 (`git show --stat`: `.specify/memory/constitution.md` only, 4+/2-), a
commit of its own as T067 requires. I compared the applied text with FR-031 (spec.md:726-731) and US9 s1-s3
(spec.md:422-428):

- **FR-031 / US9 s1, permission.** Principle VI (constitution.md:58-60) now says that during the Ocelle migration
  (#9 to #14), the custom elements and events that issue #6 (ADR-0089) renames may be renamed screen by screen, each
  with the screen being migrated. This is word for word the wording recorded as operator-approved in
  `reviews/phase-9/operator-round.md` (lines 8-10), which also records the alternative the operator did not choose.
- **FR-031 / US9 s1, every other rename.** The original sentence "existing names change in the rename PR, not
  piecemeal" stays unchanged (constitution.md:57-58). The new sentence ends with "every other rename still happens in
  the rename PR", which keeps the rule for every other rename.
- **FR-031 / US9 s2, nothing else changes.** `git diff 99d2371..HEAD -- .specify/memory/constitution.md` has two hunks
  only: principle VI's last sentence (lines 55-60) and the version line (line 124). No other principle or section
  changes. "Ratified: pending operator approval" stays as it was.
- **FR-031 / US9 s3, version line.** `**Version**: 1.1.0` (was 1.0.0), and `**Last Amended**: 2026-12-27`, which is
  the author and commit date of 44be970 (2026-12-27 20:15:53 +0000).
- **Plan F-1a and A1 option a.** There is no `route.json`, as the plan says. The orchestrator applied the wording after
  the operator round, and the round was recorded (4a7f59a) before the constitution commit (44be970), so the wording was
  not fixed before phase 9. `scope-check.sh` is unchanged in this phase.
- **Out-of-phase changes.** The phase diff touches only the constitution and `reviews/phase-9/` records (base.sha,
  operator-round.md, tdd-exempt.md, tdd-check.json). Every phase commit is signed off.
- **Other citations.** No other Markdown file outside this feature quotes the principle VI rule ("piecemeal", "rename
  PR"), so no citation disagrees with the amended text. The `1.0.0` mentions in `specs/021-*` are historical records of
  that feature.

**Security lens.** This change affects what may merge, because it relaxes a naming rule for #9-#14. The relaxation is
limited to the elements and events of #6 and to the migration window. The orchestrator applied it under the recorded
operator decision, and it does not touch any gate, workflow, pin or secret. Nothing to report.

**Docs-hygiene lens.** The new text has no private references, sandbox paths or personal data. Its issue references
(#6, #9 to #14) follow the form already used in the constitution (principle VI heading, "issue #6"). `npm run hygiene`
reports 0 findings. R1-01 and R1-03 above are the docs findings.

## Test quality

The phase has a `docs-only` TDD exemption (`reviews/phase-9/tdd-exempt.md`). Every changed path is Markdown or a
review record, and the only behavioural surface is constitution prose. The constitution guard
(`tooling/speckit/test/constitution-ii.test.mjs`) does not pin the version on purpose (feature 021, PLAN-FRESH-1-005).
A test pinning 1.1.0 would break at the next amendment and would not test any behaviour. No test could have failed for
this phase, so the exemption is justified. No test was added, changed or removed since base, and there is no
`red-commits` or `scaffold.sha`.

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 9` (I reran it because the committed `tdd-check.json` recorded head 91fc974, not HEAD) | cc112f48b0454024cdaeb837d7b0240017951957 | `exempt`, kind `docs-only`, no problems; `tdd-check.json` rewritten with this head |
| `node --test tooling/speckit/test/constitution-ii.test.mjs` | cc112f48b0454024cdaeb837d7b0240017951957 | pass, 9/9 |
| `npm run hygiene` (sync-check plus `scripts/check-hygiene.mjs`) | cc112f48b0454024cdaeb837d7b0240017951957 | pass: sync-check in sync, 0 findings |
| `tooling/speckit/bin/architecture-check.sh required` | cc112f48b0454024cdaeb837d7b0240017951957 | `{"applicable":false}`: no Architect Andy receipt applies to this feature |
| Rust (`cargo fmt`, `clippy`, `test`) and other script suites | - | not run: no Rust or script file changed in this phase |

## Earlier findings

None. This is the first round of phase 9.
