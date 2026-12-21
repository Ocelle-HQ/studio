# Implementation Plan: Verified, time-boxed security exceptions to the 14-day release age

**Branch**: `claude/op-security-age-exception` | **Date**: 2026-12-21 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/003-security-age-exceptions/spec.md` (approved by the operator
2026-12-21, [approvals.md](approvals.md)); triage [003](../../triage/003-security-age-exceptions.md),
governance-security.

## Summary

One JSON file, `.github/security-age-exceptions.json`, lists every package version allowed to be younger than the
14-day minimum release age: an **advisory entry** for a patched version of a published advisory (GHSA, CVE or
RUSTSEC, with the OSV record's relevant part recorded as evidence), or a **linked entry** for a young transitive
dependency of such a fix. Each entry expires when its version turns 14 days old. One Node library
(`scripts/supply-chain/exceptions.mjs`, built-ins only) validates the file; three callers use it:

1. the **hygiene gate**: a new offline rule `security-age-exception` (shape, evidence, patched version, linked
   parent and lockfile closure, duplicates, unused entries, expiry, and agreement with `pnpm-workspace.yaml`
   `minimumReleaseAgeExclude`);
2. the **locked fetch**: accepts a young version only for a valid, unexpired npm entry for its exact name and
   version;
3. a new **`supply-chain` gate** (`scripts/supply-chain/check.mjs --online`, every pull request and push): re-checks
   each advisory entry against the live OSV record and the registry publish time (fail closed; differences that keep
   the entry supported are printed, not failed, per the operator's Q6 answer), and runs an automated **Cargo age
   check** of every locked crate through the crates.io sparse index (`pubtime`), honouring cargo entries.

pnpm itself enforces the exclusions natively: `minimumReleaseAge: 20160` stays, and the hand-written
`minimumReleaseAgeExclude` items (exact `name@v1||v2` only) are verified to match the file. Docs and comments state the
rule in the four places the spec names.

## Technical Context

**Language/Version**: Node 22.22.2 (ESM `.mjs`, built-ins only: the locked fetch and the new gate run before any
install); YAML parsing in the hygiene rule uses the `yaml` package the hygiene job already fetches.

**Primary Dependencies**: none new. External services: `api.osv.dev` (advisories), `registry.npmjs.org` (publish
time; already used by the locked fetch), `index.crates.io` (sparse index `pubtime`). All public, no credential.

**Storage**: the exceptions file (JSON, committed).

**Testing**: `node --test` (the `test:scripts` suite runs in the hygiene gate); gate-proof plants
(`gates/plants/hygiene/plant.json`, new `gates/plants/supply-chain/plant.json`).

**Target Platform**: GitHub-hosted `ubuntu-24.04` runners and local Linux/macOS.

**Project Type**: repository tooling and CI.

**Performance Goals**: hygiene job +< 15 s over 25 s; `supply-chain` job < 2 min (expected ~20 s); `all` < 8 min
(research R-10).

**Constraints**: fail closed everywhere; no new action, secret or credential; no change to `minimumReleaseAge`.

**Scale/Scope**: normally 0 entries, rarely a handful, each for ≤ 14 days; 63 locked crates; one lockfile.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I–VI (screens, hosts, contracts, a11y, design system, naming) | No product code touched. | n/a |
| VII Public-repo hygiene | New files hold package names, advisory ids and timestamps only. The new rule extends the hygiene gate; plants assemble their bad data at run time. | pass |
| VIII Test-first, evidence | Every behaviour (each defect code, the locked fetch, the online results, the cargo age check) starts with a red test; plants prove both gates; a check that did not run is never a pass ("0 entries" is an explicit result, not a skip). | pass |
| IX Independent review; operator decides | Relaxing the age rule is the operator's decision of 2026-12-21; the bound is this spec. Approval of each entry is the operator's merge (FR-013); the docs say agents never merge a PR that adds or changes an entry. | pass |
| X Signed-off commits | As usual. | pass |
| Quality gates | New gate `supply-chain` joins the active set with its plant, proof leg, `all.needs` and the proof record enum, as the gate-structure rule requires. | pass |

Post-design re-check: unchanged; no violation, so no Complexity Tracking.

## Decisions carried from the spec gate

- **Q6 (operator, 2026-12-21, B, "Pass, show the change")**: the online check prints the differences between the live
  OSV record and the recorded evidence and fails only when the live record no longer supports the entry
  (research R-06). This replaces spec Story 2 scenario 11's and FR-009's "or disagrees with the recorded evidence in
  a field the check uses".
- **Spec check 2 notes**, resolved here and applied to the spec by the squad fix:

| Note | Resolution |
|---|---|
| SPEC-2-02 multi-pair and `GIT` ranges | Interval reading and fail-closed `unsupported range` (research R-02). |
| SPEC-2-03 "vulnerable range" field | Field `fixes`, verified against the evidence (R-03, defect `fixes mismatch`). |
| SPEC-2-04 duplicate entries | Defect `duplicate` (data-model). |
| SPEC-2-05 "valid" for the locked fetch | Full offline validation except the pnpm-workspace agreement; an invalid entry grants nothing (R-07). |
| SPEC-2-06 SC-002 count | Tests per defect code (16 codes in data-model, each red first); plants: at least one per gate, including the online check. |
| SPEC-2-07 "always safe" removal | The publish time is copied from the registry by the add helper and re-checked online (R-04), so removal at expiry is safe; the Assumption "not re-read online" is replaced. |
| SPEC-2-08 cargo cost bound | Bound = inside the `supply-chain` job under 2 min, no credential; measured 341 ms for 63 crates, so the automated Cargo age check is added (R-05). |

## Project Structure

### Documentation (this feature)

```text
specs/003-security-age-exceptions/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── security-age-exceptions.schema.json
│   └── cli.md
└── tasks.md            # /speckit-tasks
```

### Source code (repository root)

```text
.github/security-age-exceptions.json          # new: {"version":1,"entries":[]}
.github/scripts/locked-fetch.mjs               # honours valid npm entries (exact name@version)
.github/workflows/ci.yml                        # new job supply-chain; proof-leg matrix; all.needs
.github/dependabot.yml                          # comment
pnpm-workspace.yaml                             # comment; minimumReleaseAgeExclude only when entries exist
Cargo.toml                                      # comment
scripts/supply-chain/
├── exceptions.mjs                              # new: parse, validate (offline), semver, patched version, closure, pnpm items
├── osv.mjs                                     # new: OSV, npm registry and crates index clients (injectable fetch)
├── check.mjs                                   # new: CLI (offline, --online, add, add-linked, prune)
├── index.js                                    # node --test entry
└── *.test.mjs                                  # red-first tests with fixtures
scripts/check-hygiene.mjs                       # calls the offline rule
scripts/gate-proof/locked-fetch.test.mjs        # new cases
gates/plants/hygiene/plant.json                 # + plant: an invalid entry
gates/plants/supply-chain/plant.json            # new: plants for the online gate
kitty-specs/storybook-scaffold-01M3SYDA/contracts/gate-proof-record.schema.json   # gate enum + supply-chain
package.json                                    # test:scripts includes scripts/supply-chain
docs/ci.md, README.md                           # rule, entry procedure, settings, budgets
```

**Structure Decision**: the library lives under `scripts/supply-chain/` (tested by `test:scripts` in the hygiene gate)
and is imported by `.github/scripts/locked-fetch.mjs` and `scripts/check-hygiene.mjs`; no new package.

## Phases (for /speckit-tasks)

1. **Offline policy** (US1, US2, US3 offline parts): the library, the empty file, the hygiene rule with every defect
   code red first, `pnpm-workspace.yaml` agreement, the locked fetch change (young excepted version accepted, its
   young unexcepted dependency refused), the hygiene plant.
2. **Online gate and docs** (US2 scenario 11, US3, US4, FR-011, FR-012, FR-014): `osv.mjs` and `check.mjs` (online,
   add, add-linked, prune) against a controlled source, the Cargo age check, the `supply-chain` job, its plants, proof
   leg, `all.needs` and schema enum, the docs and comments, the measured budgets.

## Risks

- **An OSV outage blocks every PR while an entry exists.** Accepted by the operator (Q2 A); entries live at most 14
  days and are normally absent.
- **A young crate on `main` turns the new gate red.** None today (checked); Dependabot PR #46 will be red until its
  crates are 14 days old, as the rule intends.
- **pnpm behaviour change on upgrade.** The exclusion grammar is pinned by research R-01 and a test of the derived
  items; a pnpm upgrade re-checks it.
- **Network in proof legs.** The `supply-chain` plants that prove the online path need api.osv.dev; their expected
  failure pattern names the specific defect, so a network error cannot satisfy them.

## Repository settings (operator)

Dependabot alerts and Dependabot security updates (requested 2026-12-21). Without them the manual path works and the
docs say so.

## Complexity Tracking

None.
