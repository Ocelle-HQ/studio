---
triage: 035
issues: [237]
decision: op
class: bounded-op
areas: [security, ci-perf]
target: "sonar-generated-exclusions"
in_scope: [237]
out_of_scope: [183, 126]
semver: none
spec_prompt: "Exclude generated files from SonarCloud analysis as the operator decided in #237: add sonar.exclusions for **/*.generated.ts and **/src/generated/** to .sonarcloud.properties with a comment naming the reason and the gates that check those files instead (contract:check byte-compares types.generated.ts and fixtures.generated.ts; manifest:check runs typings.mjs --check for elements.d.ts), keep the sonar.cpd.exclusions entry of 006 D3 unchanged, and add a hygiene test, red first, that the patterns match every generated file in the tree (including the two files mission 018 adds) and no hand-written file; record the PR's SonarCloud analysis as evidence; the operator merges; one op of class bounded-op (operator routing decision, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck; #237; triage 035)"
status: approved
decided_by: "human:MOES-Media"
decided_at: 2027-01-01T12:55:13Z
---
# Triage 035: SonarCloud, exclude generated files from analysis

## Issues read

- **#237** (open; no labels, no comments, no parent or sub-issues, no linked pull request). The operator decided on
  2027-01-01 that SonarCloud analyses no generated file: no bugs, smells, duplication or coverage on generated code.
  The issue names the change (`sonar.exclusions` with `**/*.generated.ts` and `**/src/generated/**` in
  `.sonarcloud.properties`, with a comment), keeps `sonar.cpd.exclusions` (006 D3) as it is, asks for a test or
  hygiene check that the patterns match every generated file and nothing hand-written, and says the operator merges.

Also read: `.sonarcloud.properties` (one entry, `sonar.cpd.exclusions=crates/studio-core/examples/support/**`);
`scripts/typings.mjs` (writes `packages/mission-shell/src/generated/elements.d.ts`, the only file in that directory;
`--check` refuses stale or foreign files there); `scripts/contract/check.mjs` (regenerates and byte-compares
`types.generated.ts` and `fixtures.generated.ts`); `package.json` (`manifest:check`, `contract:check`);
`classes.json` and its `area_paths`; `review-plan.mjs plan governance-security --areas security,ci-perf`; triage
records 002, 015, 023, 026 to 028 and 034; the constitution.

Generated files on this branch: `packages/mission-ui/src/contract/types.generated.ts`,
`packages/mission-ui/src/contract/fixtures.generated.ts`, `packages/mission-shell/src/generated/elements.d.ts`, as
the issue says.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #183 | open issue | constraint, out of scope | Main quality gate red since the import. It says no analysis exclusion is loosened without an operator decision recorded in #183, and it rules out "excluding source paths from analysis to hide findings". #237 is an operator decision, and it covers generated files only. See the risks section. |
| #126 / mission 018 | open design PR | future files | It adds `spec-kit.types.generated.ts` (mission-ui) and `spec-kit.generated.ts` (mission-shell). Both match `**/*.generated.ts`. Neither is on main, so the check must cover them when they land, not now. |
| `specs/006-studio-core-follow-ups` D3 | landed decision | kept | The `sonar.cpd.exclusions` entry stays as it is. |
| triage 015, 023, 002 | earlier records | route precedent | Each was first read as governance-security, and the operator chose `bounded-op` for a small config or test change with no open question. The operator cites 015 and 023 for this re-route. |
| triage 026 to 028 | earlier records | class precedent | Changes to what decides a merge were governance-security missions with areas security and ci-perf. |

No open or closed pull request or spec already does this. Nothing in progress should absorb it, so this is not a fold.

## Decision and class

**op, class `bounded-op`, by operator routing decision.** This record first proposed a `governance-security` mission.
The operator re-routed it. The decision is relayed verbatim by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck. This
session did not see the operator type it, so it is cited as relayed:

> "Operator re-routes 035 to bounded-op (areas security, ci-perf): one config line plus a hygiene test, content
> decided in #237 (operator: 'Small op now'); precedent 015/023; relayed by orchestrator
> session_01PdRUzLLMTUsYhrGHpfXHck."

The change is one config line in `.sonarcloud.properties` and one hygiene test. The operator decided the content in
#237, so no design question is open, and it fits in one phase. The heavier reading, `governance-security`, was
considered because SonarCloud's quality gate is a merge condition and this narrows what it analyses. The operator
chose the op route, as in 015 and 023. The areas stay the same, so the security and ci-perf lenses still review the
phase. This record cites the operator's choice and does not make it.

No architectural impact: no responsibility crosses the screen, shell, host or core boundary, no dependency direction
between units changes, and no contract changes (the contract files are only left out of Sonar's analysis). It is not
`decision-needed`: the operator has decided both the content and the route.

Routing (`review-plan.mjs plan bounded-op --areas security,ci-perf`): operator gate on this record, op setup by
planner-pim, operator gate on the op, one implement phase, `tdd-check.sh`, phase review with lenses security and
ci-perf, operator gate on the feature. TDD required: the red commit is the hygiene test, failing because
`.sonarcloud.properties` has no `sonar.exclusions` yet.

Areas: `security` (the hygiene test under `scripts/hygiene/**`, and a narrower merge gate), `ci-perf` (the signal of
a required check). `.sonarcloud.properties` matches no area path. Add `docs-hygiene` only if the spec decides to
document Sonar scope in `docs/`. Semver `none`: no package, contract or product surface changes.

## Scope

In scope (#237):
- `sonar.exclusions=**/*.generated.ts,**/src/generated/**` in `.sonarcloud.properties`, with a comment giving the
  reason and naming the gates that check those files instead (`contract:check`, `manifest:check`/`typings.mjs --check`).
- `sonar.cpd.exclusions` stays byte-for-byte unchanged.
- A test, red first, that reads the patterns from `.sonarcloud.properties` and asserts two things: every generated
  file in the tree matches them, and no tracked hand-written file matches them. Generated files are identified by an
  independent source, such as the generators' output lists or the `GENERATED` header, and not by the patterns
  themselves.
- Evidence: the PR's SonarCloud analysis no longer lists the generated files.

Out of scope: #183 (main new-code period and its vulnerability classification); #126 (mission 018 adds its files and
only has to keep the check green); any quality-gate condition, threshold or quality-profile change; excluding any
hand-written path.

## Risks and open questions

- **#183's guard.** #183 requires an operator decision recorded in #183 for any loosened exclusion. #237 records the
  decision, but in #237. Whether to cross-reference it in #183 is for the operator. Agents touch no GitHub state.
- **Pattern width.** `**/src/generated/**` would also exclude any future hand-written file under a `src/generated/`
  directory. Today `typings.mjs --check` refuses foreign files in the mission-shell one only. The hygiene test must
  fail on any match outside the generated set, in any package.
- **Precedence.** If `sonar.exclusions` is also set in the SonarCloud project UI, the UI setting and the file
  interact. Checking the project settings is a SonarCloud setting, so the operator does it, not an agent.
- **Proof of effect.** Only a SonarCloud analysis on the PR shows the files are gone. That evidence is external, and it
  is recorded as such, not as a local test result.
- **Coverage.** Excluding the files also removes them from coverage. The operator asked for this; the spec should say
  it so the reviewers do not read it as a side effect.
