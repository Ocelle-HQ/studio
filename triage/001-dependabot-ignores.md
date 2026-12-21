---
triage: 001
issues: [56, 59]
decision: mission
class: governance-security
areas: [security, docs-hygiene]
target: "dependabot-ignores"
in_scope: [56, 59]
out_of_scope: [57, 58, 46]
semver: none
spec_prompt: "Dependabot npm ignores per triage 001 (#56, #59): ignore @types/node semver-major (runtime Node 22.22.2), ignore postcss-lit 1.4.2 (its @babel/parser 8.1.5 breaks the stylelint gate), take @playwright/test out of Dependabot and bump it by hand with the scripts/visual.sh image tag and digest, document each ignore in docs/ci.md; exact pins and the 14-day release age unchanged; #56 itself untouched."
status: rejected
decided_by: "human:MOES-Media"
decided_at: 2026-12-21T15:39:27Z
---
# Triage 001: Dependabot npm ignores so the npm group PR can go green

## Issues read

- **#56** (open pull request, Dependabot, labels `dependencies`, `javascript`): "Bump the npm group with 12 updates".
  Red on `hygiene`, `stylelint`, their proof legs and `all`. Two causes, per the operator note:
  - `postcss-lit` 1.4.1 to 1.4.2 pulls in `@babel/parser` 8.1.5, which parses a TypeScript file as JSX and fails the
    stylelint gate with `SyntaxError: Unexpected token '>' (218:47)`.
  - `@playwright/test` 1.62.1 to 1.65.2, while `scripts/visual.sh` keeps the image
    `mcr.microsoft.com/playwright:v1.62.1-noble@sha256:...`. The hygiene rule `playwright-tag`
    (`scripts/hygiene/rules.mjs`, `checkPlaywrightTag`) requires the tag to equal the `@playwright/test` version, and
    Dependabot cannot edit a shell script, so every Dependabot bump of `@playwright/test` is red by construction.
  The other ten updates in the group are not reported as failing.
- **#59** (closed pull request, Dependabot): "Bump @types/node from 22.20.4 to 26.6.11". Closed by the operator:
  Studio's runtime is Node 22.22.2 (`package.json` `engines.node`, `.nvmrc`), and `@types/node` 26 declares APIs Node 22
  lacks, so code would typecheck and fail at run time. The closing comment promises a semver-major ignore in a separate
  chore; minor and patch updates within 22.x keep flowing.

The upstream `postcss-lit` repository could not be read from this session (no GitHub access to it), so no upstream
issue was found or confirmed.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #4 | issue (open) | parent policy | "CI, main ruleset and supply-chain policy": decided Dependabot for npm, cargo and actions, 14-day cooldown, grouping; this change amends that configuration |
| #43 | PR (merged) | origin | Introduced `.github/dependabot.yml`, the age gate and the Dependabot paragraph of `docs/ci.md` |
| #8, #50 | issues | precedent | The existing `ignore: lit` entry and its rationale in `docs/ci.md` ("Vendored packages"); the new ignores follow the same pattern |
| #57 | PR (open, Dependabot) | out of scope | eslint 9 to 10, a separate major; not part of #56's failures |
| #58 | PR (open, Dependabot) | out of scope | stylelint 16 to 17, a separate major; not part of #56's failures |
| #46 | PR (open, Dependabot) | out of scope | cargo `sha2` 0.10 to 0.11; other ecosystem |
| #54, #55, #60 | issue, PR, issue | none | Hygiene work on lockfile YAML, symlinks and the changed-files gate; touches `scripts/hygiene/` but not `playwright-tag` or Dependabot |
| `specs/`, `ops/` | directories | none | No spec or op exists yet; nothing in progress to fold into |
| `triage/` | directory | none | No earlier record |

## Decision and class

**Decision: `mission`, class `governance-security`.**

The work is small and bounded, and the operator expected an op. The class rules still place it in
`governance-security`:

- It changes `.github/dependabot.yml`, the configuration of the supply-chain policy decided in #4 and described in
  `docs/ci.md` ("Supply chain"). `classes.json` names "supply-chain policy" in that class, and the triage profile
  assigns changes to CI and security boundaries to it.
- Item 2b takes a direct dependency, `@playwright/test`, out of automatic updates. That changes which updates reach
  review at all.
- Item 2b was an open design question, and an op requires none. This record recommends an option (below), but the
  operator decides it at the spec gate.

If the operator judges that Dependabot ignore entries are routine configuration and not policy, the alternative is to
reject this record and re-triage as `op`, class `bounded-op`, areas `security, docs-hygiene` (minimum 4 agent calls).
That is the operator's call, not this record's.

**Areas:** `security` (`.github/dependabot.yml`, and `scripts/hygiene/**` if the spec adds a guard),
`docs-hygiene` (`docs/ci.md`). No product code, no contract, no workflow file.

**Review plan** (`review-plan.mjs plan governance-security --areas security,docs-hygiene`): spec check, round-1
squad lenses correctness, security, fresh and docs-hygiene, refuter, analysis, implementer, phase review (lenses
security, docs-hygiene), landing review. **Minimum 11 agent calls for one phase**, including this triage.

**Semver: none.** No public surface, runtime or package output changes.

## Scope

In scope (#56's causes on `main`, #59's follow-up):

1. `.github/dependabot.yml`, npm entry: ignore `@types/node` for `version-update:semver-major`, with a comment
   naming the Node 22.22.2 runtime and #59. Minor and patch updates of `@types/node` 22.x continue.
2. `.github/dependabot.yml`, npm entry: ignore `postcss-lit` version `1.4.2` only (not the whole package), with a
   comment giving the repro (`@babel/parser` 8.1.5, stylelint gate, `Unexpected token '>' (218:47)`) and an upstream
   issue link if one exists. Later `postcss-lit` releases are proposed again.
3. `@playwright/test` and the image tag. Recommended option **(i)**: ignore `@playwright/test` in Dependabot and bump it
   by hand. One pull request moves `package.json`, the lockfile and the `scripts/visual.sh` image tag **and digest**
   together, and documents the steps. Reasons: under option (ii), every Playwright release turns the whole npm group
   red. That blocks the other updates in the group until someone hand-edits a Dependabot branch, which the operator
   ruled out for #56. Option (i) keeps the group green, and the `playwright-tag` rule still guards the manual bump.
   The manual bump keeps the 14-day minimum release age for the npm version and for the image.
4. `docs/ci.md`, Dependabot section: the rationale for each ignore (`lit`, which already exists, plus `@types/node`
   major, `postcss-lit` 1.4.2 and `@playwright/test`), when each ignore should be lifted, and the manual Playwright
   bump procedure.
5. Verify that a Dependabot re-run on `main` can produce a green npm group. #56 is not edited, commented on or closed
   by the flow: Dependabot recreates or rebases it.

Out of scope: #57 and #58 (separate majors, which need their own triage), #46 (cargo), any change to exact pins, to
`minimumReleaseAge` (20160) or to the 14-day cooldown, any change to the `playwright-tag` rule itself, and bumping
Playwright in this change (that is the first use of the new manual procedure, a separate pull request unless the
operator folds it in).

## Risks and open questions

- **Upstream reference for postcss-lit 1.4.2.** No upstream issue could be confirmed from this session. The spec must
  either link one or record a minimal repro in the `dependabot.yml` comment and `docs/ci.md`.
- **Is `@babel/parser` 8.1.5 the right target?** Ignoring `postcss-lit` 1.4.2 avoids this path to the broken parser.
  Another package could pull in the same parser later. The spec should say whether the stylelint gate is enough as
  the alarm, or whether an `@babel/parser` ignore or override is wanted. An override would change the lockfile and
  needs the release-age rule.
- **TDD.** The class requires a red test first. A Dependabot config has no runtime test. The spec should choose
  between a hygiene or tooling check (for example, `@playwright/test` must be in the npm `ignore` list while
  `playwright-tag` exists, and every `ignore` entry must have a rationale in `docs/ci.md`) and a justified exemption.
  A new hygiene rule widens the scope to `scripts/hygiene/**`, which stays within the `security` area.
- **Indirect Playwright updates.** `@vitest/browser-playwright` is updated by Dependabot. If its Playwright peer range
  moves ahead of the hand-pinned `@playwright/test`, a group PR could still fail. The spec should check this.
- **Ignore drift.** Version-specific and major ignores tend to stay forever. `docs/ci.md` should state a lift
  condition for each (for example, Node runtime moves to 24 or later; a fixed `postcss-lit` release).
- **Class disagreement.** The operator expected an op. See "Decision and class" for the re-triage alternative.
