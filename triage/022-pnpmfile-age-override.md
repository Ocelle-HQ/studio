---
triage: 022
issues: [131]
decision: mission
class: governance-security
areas: [security, ci-perf, docs-hygiene]
target: "pnpmfile-age-override"
in_scope: [131]
out_of_scope: [132, 94, 90]
semver: none
spec_prompt: "Per triage 022 and #131 (landing note L1-01 of mission 003), extend the hygiene rule's 'age override' check, test-first, to refuse a tracked pnpmfile hook and the pnpm-workspace.yaml keys (and other config routes) that load one unless the operator allows it explicitly, with a hygiene proof-leg plant and the spec 003 FR-017 enumeration and docs/ci.md brought in line."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-27T20:17:24Z
---
# Triage 022: Treat pnpmfile hooks as an age override

## Issues read

- **#131** (open, label `governance-security`, no comments, no parent or sub-issues): follow-up from the landing
  review of #92 (mission 003, security age exceptions; landing note L1-01, security). The hygiene rule's
  "age override" check covers environment variables, `--config` flags, `.npmrc` keys, other `minimumReleaseAge`
  values and an empty or keyless `pnpm-workspace.yaml`. It does not cover a tracked `.pnpmfile.cjs` whose
  `updateConfig` hook sets `minimumReleaseAge` to 0, nor the `pnpmfile` or `configDependencies` keys of
  `pnpm-workspace.yaml`, which can load such a hook. Wanted: test-first, refuse a tracked pnpmfile hook (or the keys
  that load one) unless the operator allows it explicitly, and add a proof-leg plant. No pnpmfile is tracked today,
  so nothing is exposed now.
- **#92** (merged PR, mission 003): introduced the exceptions file, the `security-age-exception` hygiene rule and the
  "age override" check (spec 003 FR-017, research R-13).

Read while triaging: `specs/003-security-age-exceptions/spec.md` (US2 scenario 14, US4, FR-004, FR-012, FR-017),
`specs/003-security-age-exceptions/reviews/landing/round-1.md` (L1-01 to L1-04 and the security lens),
`scripts/supply-chain/workspace.mjs` (`checkAgeOverrides`, `AGE_SETTING`), `scripts/check-hygiene.mjs` (the
`scanned` filter), `gates/plants/hygiene/plant.json` (the existing age-override plant),
`tooling/speckit/governance/classes.json`, triage records 003 and 021, the open issue list.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #92 / spec 003 | merged mission | origin | L1-01 of its landing review. The mission has landed and its retrospective is written, so it cannot be a fold target; this is new work that amends its FR-017 enumeration. |
| L1-01 reproduction | landing note | evidence | With `.pnpmfile.cjs` setting `config.minimumReleaseAge = 0` in `hooks.updateConfig`, `pnpm config get minimumReleaseAge` prints `0` and `node scripts/check-hygiene.mjs` reports 0 findings (pnpm 11.18.0 loads `.pnpmfile.cjs` by default). |
| `scripts/supply-chain/workspace.mjs` `checkAgeOverrides` | hygiene code | to change | Scans workflows, composite actions, `package.json` scripts and `.npmrc` only, for the `minimum[-_]?release[-_]?age` pattern. |
| `scripts/check-hygiene.mjs` `scanned` filter | hygiene code | to change | Decides which tracked files reach `checkAgeOverrides`; pnpmfiles are not among them. |
| `gates/plants/hygiene/plant.json` | gate proof | to extend | Holds the existing `package.json: age override` plant; the new plant joins it. |
| `classes.json` security area patterns | flow config | already covers | Lists `.pnpmfile.cjs` and `pnpm-workspace.yaml` under `security`; may need `.pnpmfile.mjs` if the spec covers it (a flow file, inside this class). |
| #132 | open issue | sibling, out of scope | L1-02 to L1-04 of the same landing review (add helper, bare `v` requirement, docs install count). Different files and no security gap; can run as its own op. |
| #94 | open issue | adjacent, out of scope | Another hygiene rule hardening (operator id in flow records); same `scripts/hygiene/` area, no overlap in intent. Whichever lands second rebases. |
| #90 | open issue | unrelated | Narrowing generic runner allows in settings; not a supply-chain control. |
| `specs/`, `ops/` in progress | flow records | none | No mission or op in progress covers the age-override rule, so there is no fold target. |

## Decision and class

**Decision: mission. Class: governance-security.** The change edits a hygiene rule and supply-chain policy, which
`classes.json` places in `governance-security`, a mission class ("hygiene rules, supply-chain policy or anything
that decides what may merge"). It is small, but it is not an op: the class routes to a mission, and the issue holds
an open design question (how the operator "allows it explicitly", and how wide the set of hook-loading routes is),
which a spec must settle. When in doubt the heavier class applies.

It is not `architectural`: no responsibility moves across the screen, shell, host or core boundary, and no
dependency direction between Studio's units or contract changes.

The current branch is named `claude/op-022-...`; by this record the work is a mission, and the operator may rename
the branch or keep it.

**Areas:**

- `security`: `scripts/hygiene/**`-adjacent rule code, `pnpm-workspace.yaml`, a control on what may merge.
- `ci-perf`: a new hygiene plant and proof leg (`Gate: proof (hygiene)` ran 144 s against its 10-minute budget at
  the 003 landing); the gate set and `all` must stay unchanged.
- `docs-hygiene`: `docs/ci.md` "Supply chain" / "Security age exceptions", the `pnpm-workspace.yaml` comment, and
  the spec 003 FR-017 enumeration if the spec chooses to amend it by reference.

**Review depth** (`review-plan.mjs plan governance-security --areas security,ci-perf,docs-hygiene`): at least 16
agent calls for one phase (triage 1, spec check 1, squad round 1 with 6 lenses including architecture, refute 1,
analysis 1, architecture post-task 1, implement 1, architecture phase review 1, phase review 1, landing review 1,
architecture landing review 1), plus 3 per extra phase. TDD required.

**Semver: none.** Repository tooling and CI only; no product surface, host or contract.

**No constitution change.** Principle IX (standards not relaxed without operator approval) is served, not changed:
this closes a way past the 14-day floor.

## Scope

In scope (#131):

1. Test-first, extend "age override" so the hygiene gate fails on:
   - a tracked pnpmfile (`.pnpmfile.cjs` at least; the spec decides `.pnpmfile.mjs` and pnpmfiles in nested
     workspace packages);
   - the `pnpmfile` and `configDependencies` keys of `pnpm-workspace.yaml`;
   - unless the operator allows it explicitly (mechanism decided by the spec, see below).
2. A hygiene proof-leg plant in `gates/plants/hygiene/plant.json` that adds a pnpmfile hook (or the workspace key) and
   expects the age-override finding.
3. Docs: `docs/ci.md` sections on the supply chain and age exceptions, and any comment in `pnpm-workspace.yaml`
   that lists what the rule refuses.

Out of scope:

- #132 (L1-02, L1-03, L1-04).
- Changing the 14-day value, the exception file format, the online `supply-chain` gate or the locked fetch.
- Repository or organisation settings.
- Rewriting spec 003's records; the new spec references FR-017 and states what it adds.

## Risks and open questions

For the spec and the plan; none blocks scoping.

- **What "the operator allows it explicitly" means.** Options for the spec's operator round:
  - (a) no allowance at all: any tracked pnpmfile or hook-loading key fails, and adding one needs a later
    governance-security change to the rule (simplest, strictest);
  - (b) an allowance recorded in a tracked file (for example an entry naming the pnpmfile path and its content hash,
    so any edit to the hook invalidates it), with an operator id or approval reference;
  - (c) refuse only a pnpmfile whose text mentions the age setting (the landing note's weaker variant). Easy to
    evade (computed key names), so it fails open; it should be weighed against (a) and (b), not taken by default.
- **Which routes load a hook in pnpm 11.18.0.** Research must enumerate them against the bundled pnpm, not from
  memory: the default `.pnpmfile.cjs` (and whether `.pnpmfile.mjs` is loaded), the `pnpmfile` and
  `globalPnpmfile` settings in `pnpm-workspace.yaml` and `.npmrc`, `--pnpmfile` / `--global-pnpmfile` flags and
  `npm_config_pnpmfile` / `pnpm_config_pnpmfile` environment variables in workflows and `package.json` scripts,
  `configDependencies` (config packages can ship a pnpmfile or settings), and `--ignore-pnpmfile`. The current
  `AGE_SETTING` pattern does not match any of these names, so flags and env vars that load a hook pass the existing
  scan too. The spec decides how far the rule reaches; the heavier reading is all of them.
- **Global or user-level pnpmfiles** live outside the repository (CI runner home); hygiene can only see tracked files.
  The spec should state this limit, or decide whether CI sets `ignore-pnpmfile` / checks
  `pnpm config get minimumReleaseAge` at install time as a runtime backstop (that would touch `.github/**` and
  `ci-perf`).
- **False positives.** A future legitimate pnpmfile (for example to patch a broken dependency manifest) would be
  refused under option (a). The allowance mechanism decides how painful that is.
- **Plant cost.** The hygiene proof leg runs `pnpm hygiene && pnpm test:scripts && pnpm test:terminology`; one more
  plant adds a leg run. Check it stays within the proof budget recorded in `docs/ci.md`.
- **Concurrent edits.** #94 and #132 touch nearby hygiene and supply-chain files; whichever lands second rebases.
