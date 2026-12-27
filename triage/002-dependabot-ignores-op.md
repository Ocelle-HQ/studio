---
triage: 002
issues: [56, 59]
decision: op
class: bounded-op
areas: [security, docs-hygiene]
target: "dependabot-ignores"
in_scope: [56, 59]
out_of_scope: [57, 58, 46]
semver: none
spec_prompt: "Op per triage 002 (#56, #59): in the npm entry of .github/dependabot.yml ignore @types/node semver-major (runtime Node 22.22.2), ignore postcss-lit version 1.4.2 with a repro comment, ignore @playwright/test and add a hygiene guard that the ignore stays while the playwright-tag rule exists; document each ignore and the manual Playwright bump procedure in docs/ci.md; exact pins, the 14-day minimum release age and the cooldown unchanged; no Playwright bump; #56 itself untouched."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-21T15:42:26Z
---
# Triage 002: Dependabot npm ignores so the npm group PR can go green (re-triage as op)

This record replaces `triage/001-dependabot-ignores.md`, which the operator rejected (commit `d64bc21`).

## Issues read

- **#56** (open pull request, Dependabot, labels `dependencies`, `javascript`): "Bump the npm group with 12 updates".
  Red on `hygiene`, `stylelint`, their proof legs and `all`. Two causes:
  - `postcss-lit` 1.4.1 to 1.4.2. 1.4.1 depends on `@babel/parser` `^7.16.2`. 1.4.2 (published 2026-12-05) depends
    on `@babel/parser` `^8.0.7`, which resolves to 8.1.5 and breaks the stylelint gate with
    `SyntaxError: Unexpected token '>' (218:47)`.
  - `@playwright/test` 1.62.1 to 1.65.2. `scripts/visual.sh` keeps the image
    `mcr.microsoft.com/playwright:v1.62.1-noble@sha256:...`, and the hygiene rule `playwright-tag`
    (`scripts/hygiene/rules.mjs`, `checkPlaywrightTag`) requires the tag to equal the `@playwright/test` version.
    Dependabot cannot edit a shell script, so every Dependabot bump of `@playwright/test` is red by construction.
  The other ten updates in the group are not reported as failing.
- **#59** (closed pull request, Dependabot): "Bump @types/node from 22.20.4 to 26.6.11". Closed by the operator because
  the runtime is Node 22.22.2 and `@types/node` 26 declares APIs that Node 22 lacks. Code using them would typecheck
  and then fail at run time. The closing comment promises a semver-major ignore in a separate chore. Minor and patch
  updates within 22.x keep flowing.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| `triage/001-dependabot-ignores.md` | triage record (rejected) | superseded | Decided `mission`/`governance-security`; the operator rejected it and asked for a re-triage as a bounded op (see "Decision and class") |
| #4 | issue (open) | parent policy | "CI, main ruleset and supply-chain policy": decided on Dependabot, the 14-day cooldown and grouping; this op adds ignore entries within that policy |
| #43 | PR (merged) | origin | Introduced `.github/dependabot.yml`, the age gate and the Dependabot text in `docs/ci.md` |
| #8, #50 | issues | precedent | The existing `ignore: lit` entry and its rationale in `docs/ci.md`; the new ignores follow the same pattern |
| #57 | PR (open, Dependabot) | out of scope | eslint 9 to 10, a separate major, not one of #56's failures |
| #58 | PR (open, Dependabot) | out of scope | stylelint 16 to 17, a separate major, not one of #56's failures |
| #46 | PR (open, Dependabot) | out of scope | cargo `sha2` 0.10 to 0.11, another ecosystem |
| 43081j/postcss-lit#49 | upstream issue (2023) | related, not the cause | "Unexpected token" with lit + TypeScript + stylelint; older than 1.4.2. Upstream has no issue for the 1.4.2 regression |
| `specs/`, `ops/` | directories | none | No spec or op in progress to fold into |

## Decision and class

**Decision: `op`, class `bounded-op`.**

Operator answers, relayed by the orchestrator session (recorded in commit `d64bc21`):

- Triage: **"Re-triage as bounded op (Recommended)"**. The operator's reason: this is a small config change, so one
  implementer and one independent review with the security and docs-hygiene lenses is proportional.
- Playwright: **"Bump by hand, ignored by Dependabot (Recommended)"**. Dependabot ignores `@playwright/test`. It is
  bumped by hand in one pull request that moves `package.json`, the lockfile, and the `scripts/visual.sh` image tag
  and digest together. The npm version and the image must both be at least 14 days old. A hygiene guard keeps the
  ignore in place while the `playwright-tag` rule exists. This change does not bump Playwright.

These answers settle the design question that record 001 left open, so the op criteria hold. It is one bounded
configuration change with no new public surface, and it fits in one phase.

**Areas:** `security` (`.github/dependabot.yml`, plus the hygiene guard under `scripts/hygiene/`) and `docs-hygiene`
(`docs/ci.md`). It touches no product code, no contract and no workflow file.

**Review plan** (`review-plan.mjs plan bounded-op --areas security,docs-hygiene`): triage, op setup (planner-pim),
implement (implementer-ivan), `tdd-check.sh`, phase review (reviewer-renata, lenses security and docs-hygiene).
**Minimum 4 agent calls for one phase**, including this triage. TDD: required or a justified exemption. The hygiene
guard can serve as the red test.

**Semver: none.** No public surface, runtime or package output changes.

## Scope

In scope: #56 (unblock it by fixing the cause on `main`; #56 itself is not edited, commented on or closed, and
Dependabot rebases or recreates it) and #59 (the promised follow-up).

1. `.github/dependabot.yml`, npm entry: ignore `@types/node` for `version-update:semver-major`, with a comment that
   names the Node 22.22.2 runtime and #59.
2. `.github/dependabot.yml`, npm entry: ignore `postcss-lit` version `1.4.2` only, not the whole package. Add a comment
   with the repro: `@babel/parser` `^8.0.7` resolves to 8.1.5, and the stylelint gate fails with
   `Unexpected token '>' (218:47)`. Upstream has no issue for this. Later `postcss-lit` releases are proposed again.
3. `.github/dependabot.yml`, npm entry: ignore `@playwright/test`. Add a hygiene guard: while the `playwright-tag`
   rule exists, the npm `ignore` list must contain `@playwright/test`.
4. `docs/ci.md`, Dependabot section: the rationale for each ignore (`lit`, which exists already, plus `@types/node`
   major, `postcss-lit` 1.4.2 and `@playwright/test`), when each ignore can be lifted, and the manual Playwright bump
   procedure. The procedure is one pull request that moves `package.json`, the lockfile and the `scripts/visual.sh`
   image tag and digest together. The npm version and the image must both be at least 14 days old.
5. Exact pins, the 14-day `minimumReleaseAge` and the Dependabot cooldown stay unchanged. Every commit is signed off
   (DCO).

Out of scope: #57 and #58 (separate majors that need their own triage), #46 (cargo), any change to the
`playwright-tag` rule itself, a Playwright bump (the first use of the manual procedure is a separate pull request),
and any general ignore or override of `@babel/parser` 8.x.

## Risks and open questions

- **`@babel/parser` 8.x through another path.** Only `postcss-lit` 1.4.2 is known to bring in the broken parser. Do not
  widen the ignore to `@babel/parser` 8.x without evidence. The stylelint gate is the alarm if another package
  brings it in.
- **Indirect Playwright updates.** The peer range of `@vitest/browser-playwright` 4.1.11 is `playwright: '*'`, so it
  does not conflict with a hand-pinned Playwright. A later release that narrows the range would need a look then.
- **Ignore drift.** Version-specific and major ignores tend to stay forever. `docs/ci.md` states a lift condition for
  each one, for example a move of the Node runtime to 24 or later, or a fixed `postcss-lit` release.
- **Scope of the guard.** The hygiene guard adds a rule under `scripts/hygiene/`. It stays within the `security` area
  and must not change `checkPlaywrightTag`.
- **Verification of #56.** The op can show the cause is fixed on `main`, but #56 turns green only after Dependabot
  rebases or recreates it. That happens outside the op.
