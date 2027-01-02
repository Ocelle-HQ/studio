# Op 019 phase 1: SonarCloud evidence (external)

Status: **the pull request's quality gate passes; op.md acceptance 9 is pending verification on main after the
merge.**

op.md acceptance 9, spec.md acceptance scenario 6 and plan.md "Test approach", step 4. This is external evidence,
not a local test result. Recording it changed no GitHub or SonarCloud state.

Source: the facts below are as the orchestrator session relayed them to the implementer. They were not re-checked by
the implementer, which reads neither GitHub nor SonarCloud for this task.

## Pull request and CI

- Pull request: <https://github.com/Ocelle-HQ/studio/pull/239>
- Analysed head: `326fa3c6`
- CI run `53168488239`: conclusion success, 24 of 24 jobs green.

## SonarCloud pull request analysis

- Analysis: <https://sonarcloud.io/summary/new_code?id=Ocelle-HQ_mission-control&pullRequest=239>
- Quality gate: OK.
- New-code duplication: 0.0%.
- All ratings: A.

`packages/mission-ui/src/contract/types.generated.ts`, `packages/mission-ui/src/contract/fixtures.generated.ts` and
`packages/mission-shell/src/generated/elements.d.ts` do not appear in the pull request analysis. **This is not
evidence of the exclusion:** a pull request analysis lists only changed files, and a hand-written control file,
`packages/mission-ui/src/contract/bulk.ts`, is "not found" there as well.

## Main's analysis (before the merge)

- `types.generated.ts`: listed, 937 ncloc.
- `fixtures.generated.ts`: listed, 13048 ncloc.
- `elements.d.ts`: already absent, because Sonar does not analyse `.d.ts` files as code.

## Verdict

- The pull request's quality gate passes.
- Acceptance 9 ("no longer lists the generated files"): **pending, not passed.** It can be verified only on main's
  analysis after the merge, when both `.generated.ts` files should disappear. The orchestrator will check that after
  the operator merges and post the result on #237.
