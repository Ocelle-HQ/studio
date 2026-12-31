---
triage: 023
issues: []
decision: op
class: bounded-op
areas: [security, ci-perf]
target: "-"
in_scope: []
out_of_scope: [100, 141]
semver: none
spec_prompt: "Relax the op-001 regression guard in scripts/hygiene/dependabot-ignores.test.mjs so root package.json may pin any exact @types/node 22.x.y (22.x patches pass, 23+ and ranges are refused; minors per open question 2), test-first, as one op of class bounded-op (operator decision of 2026-12-27, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck; unblocks the npm group PR #100/#141; triage 023)"
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-27T21:29:00Z
---
# Triage 023: Allow @types/node 22.x patches in the op-001 guard

## Issues read

There is no GitHub issue. The request is an operator decision, relayed verbatim by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck. This session did not see the operator type it; it is cited as relayed:

> "Operator decision, typed in the orchestrator session on 2026-12-27 and relayed by orchestrator
> session_01PdRUzLLMTUsYhrGHpfXHck: relax the op-001 @types/node guard in scripts/hygiene/dependabot-ignores.test.mjs
> to major 22 only, so 22.x patches pass and 23+ is still refused. Run it as op triage number 023. The triage record
> should cite this decision."

Checked on this branch (base `bb93e87`):

- `scripts/hygiene/dependabot-ignores.test.mjs`, group 4 test "the pinned versions and the Playwright image are
  unchanged", asserts `dev['@types/node'] === '22.20.4'` on the root `package.json`. Root `package.json` is the only
  `package.json` in the tree that declares `@types/node` (`22.20.4`).
- The same file's group 3 test keeps the Dependabot ignore `@types/node` with
  `update-types: [version-update:semver-major]`; that ignore already stops 23+ from being proposed. The exact-version
  assertion is stricter than the ignore and than its documentation.
- `docs/ci.md` ("Dependabot") already says of `@types/node`: "semver-major updates only ... Minor and patch updates
  still come." The guard contradicts that documented intent; the decision brings the test in line with it.
- `ops/001-dependabot-ignores/op.md`, acceptance item 4, lists `@types/node` `22.20.4` among the unchanged pins kept
  as regression checks. That op is landed (run summary `d12628c`); this record does not reopen it, the new op
  narrows that one check.

Read while triaging: PR #100 and PR #141 (titles, body of #141, files changed), PR #59 (closed),
`.github/dependabot.yml`, `docs/ci.md`, `ops/001-dependabot-ignores/op.md`, `triage/015-test-entry-point-guard.md`,
`tooling/speckit/governance/classes.json` via `review-plan.mjs plan`.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #100 | open PR (Dependabot) | motivates, out of scope | npm group bump including `@types/node` 22.20.4 -> 22.20.7; fails `test:scripts` on the exact-pin assertion. Not edited. |
| #141 | open PR | motivates, out of scope | Replaces #100 with `@types/node` held at 22.20.4; its body names this guard as an operator decision. Not edited. |
| #59 | closed PR | origin | `@types/node` 22 -> 26 bump; closed because the runtime is Node 22.22.2. Source of the semver-major ignore, which stays. |
| `ops/001-dependabot-ignores` | op (landed) | origin, not a fold target | Added the guard. Landed; a new op changes one of its regression checks. |
| `triage/015-test-entry-point-guard.md` | triage | precedent | Same file family (`scripts/hygiene/**`) routed as `bounded-op` with areas security and ci-perf by operator decision. |
| `specs/`, `ops/`, `triage/` | records | none | No spec or op in progress covers this. |

## Decision and class

**op, class `bounded-op`.** One bounded change to one regression assertion in a hygiene test file; no product
behaviour, no public surface, no contract, no hygiene rule changes, no design question beyond the small one below. The
operator named the route ("run it as op"). The heavier reading, `governance-security`, was considered because the
file lives under `scripts/hygiene/**`; as in triage 015, the change touches a test, not a rule or a security
boundary, and the Dependabot ignore that refuses majors is untouched. No architectural impact: no responsibility
crosses the screen, shell, host or core boundary and no dependency direction between units changes.

Routing (`review-plan.mjs plan bounded-op --areas security,ci-perf`): operator gate, op setup by planner-pim,
operator gate on the op, one implement phase, `tdd-check.sh`, phase review with lenses security and ci-perf, operator
gate on the feature. TDD required; the red commit is a test showing that a 22.x.y other than 22.20.4 is accepted
(or that the check is a function rejecting 23.0.0 and ranges and accepting 22.20.7), failing on today's assertion.

Areas: `security` (`scripts/hygiene/**`, dependency-pin guard), `ci-perf` (the `test:scripts` signal in CI).
Semver `none`: test only.

## Scope

In scope, one pull request to main, test first:

1. Replace the exact `'22.20.4'` assertion for `@types/node` with a check that the root `package.json` value is an
   exact pin (no `^`, `~`, range or tag) whose major is 22, e.g. `22.20.4` and `22.20.7` pass, `23.0.0`, `^22.20.4`
   and `22` fail. Prove the check on those values, not only on the live `package.json`.
2. Keep every other guard unchanged: the semver-major ignore in `.github/dependabot.yml`, `@playwright/test` `1.62.1`,
   `postcss-lit` `1.4.1`, the Playwright image, cooldowns, `minimumReleaseAge`, `versioning-strategy`.
3. If wording in `docs/ci.md` or the test name refers to the exact `@types/node` pin, align it; `docs/ci.md` already
   describes the intended behaviour, so no change is expected there.

Out of scope: bumping `@types/node` itself, and editing, rebasing or closing #100 or #141 (once this lands Dependabot
or the #141 author can include 22.20.7); any change to the other pins; any change to op-001's record.

## Risks and open questions

1. **Source of the major.** (a) *Recommended, per the decision's wording:* a fixed major 22 in the test. (b) Derive
   the allowed major from `engines.node` in `package.json`, so moving the runtime moves the guard too. (b) goes beyond
   the decision as relayed; op setup should not adopt it without the operator.
2. **Minors.** The decision says "22.x patches"; `@types/node` uses 22.N.M, so in practice Dependabot proposes minors
   (22.21.0) as well. The relayed wording "major 22 only ... 23+ is still refused" reads as allowing any 22.x.y; op
   setup should confirm that reading at the op gate.
3. **Relayed decision.** This session did not observe the operator's message; the operator confirms it by approving
   this record.
