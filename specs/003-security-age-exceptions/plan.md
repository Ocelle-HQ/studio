# Implementation Plan: Verified, time-boxed security exceptions to the 14-day release age

**Branch**: `claude/op-security-age-exception` | **Date**: 2026-12-21 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/003-security-age-exceptions/spec.md` (approved by the operator
2026-12-21, [approvals.md](approvals.md)); triage [003](../../triage/003-security-age-exceptions.md),
governance-security.

## Summary

One JSON file, `.github/security-age-exceptions.json`, lists every package version allowed to be younger than the
14-day minimum release age: an **advisory entry** for a patched version of a published advisory (GHSA, CVE or
RUSTSEC, with the OSV record's relevant part recorded as evidence), or a **linked entry** for a young transitive
dependency of such a fix. Each entry expires when its version turns 14 days old (an advisory entry not before its
linked entries). An exception is allowed only when it is necessary: no patched version at least 14 days old on the
same compatible line, and for a linked entry a direct dependency the parent cannot satisfy with an older version. One
Node library (`scripts/supply-chain/`, built-ins only, no `yaml`) validates the file; three callers use it:

1. the **hygiene gate**: a new offline rule `security-age-exception` (shape, evidence, patched version, linked
   parent and lockfile closure, duplicates, unused entries, effective expiry, agreement with `pnpm-workspace.yaml`
   `minimumReleaseAgeExclude`, and no age setting anywhere else);
2. the **locked fetch**: accepts a young version only for a valid, unexpired npm entry for its exact name and
   version;
3. a new **`supply-chain` gate** (`scripts/supply-chain/check.mjs --online`, every pull request and push): lists every
   entry in the job summary and as a warning annotation, re-checks each entry against the live OSV record and the
   registry (publish time, necessity; fail closed; differences that keep the entry supported are printed, not
   failed, per the operator's spec-gate answer "Q6 Pass, show the change"), and runs an automated **Cargo age check**
   of every locked crate through the crates.io sparse index (`pubtime`), honouring cargo entries, on every run.

pnpm itself enforces the exclusions natively: `minimumReleaseAge: 20160` stays, and the hand-written
`minimumReleaseAgeExclude` items (exact `name@v1||v2` only) are verified to match the file. Docs and comments state the
rule in the four places the spec names.

## Technical Context

**Language/Version**: Node 22.22.2 (ESM `.mjs`, built-ins only: the locked fetch and the new gate run before any
install). YAML parsing happens only in the hygiene rule (`scripts/check-hygiene.mjs`), with the `yaml` package the
hygiene job already fetches; it passes the parsed workspace to the library, which never imports `yaml` (research
R-06). `add` and `prune` edit `pnpm-workspace.yaml` with a line editor for its fixed shape (research R-08).

**Primary Dependencies**: none new. External services: `api.osv.dev` (advisories), `registry.npmjs.org` (publish
time; already used by the locked fetch), `index.crates.io` (sparse index `pubtime`). All public, no credential.

**Storage**: the exceptions file (JSON, committed).

**Testing**: `node --test` (the `test:scripts` suite runs in the hygiene gate); gate-proof plants
(`gates/plants/hygiene/plant.json`, new `gates/plants/supply-chain/plant.json`).

**Target Platform**: GitHub-hosted `ubuntu-24.04` runners and local Linux/macOS.

**Project Type**: repository tooling and CI.

**Performance Goals**: hygiene job +< 15 s over 25 s, new tests under 3 s; `supply-chain` job < 2 min (expected
~20 s; online step deadline 90 s, at most 8 concurrent requests, job `timeout-minutes: 3`, proof-leg `timeout: 8`);
`all` < 8 min (research R-05, R-10).

**Constraints**: fail closed everywhere; no new action, secret or credential; no change to `minimumReleaseAge`.

**Scale/Scope**: normally 0 entries, rarely a handful, each for ≤ 14 days; 63 locked crates; one lockfile.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I–VI (screens, hosts, contracts, a11y, design system, naming) | No product code touched. | n/a |
| VII Public-repo hygiene | New files hold package names, advisory ids and timestamps only. The new rule extends the hygiene gate; plants assemble their bad data at run time. The recorded operator id in this feature's gate records is flagged by the private-owner rule today (PLAN-DOCS-HYGIENE-1-001); the operator chose (b), a scoped relaxation (the operator id allowed in flow records under `specs/`, `ops/` and `triage/`), which is built and landed by a separate lane, triage 011, not this feature; it is on neither this branch nor `main` yet. This feature changes neither those records nor the hygiene rules for them. Until triage 011 is on `main` and `main` is merged into this branch, the hygiene gate on this branch stays red on those records (`private-repo-ref` at approvals.md:7, triage/003-security-age-exceptions.md:13, reviews/spec/check-1-fixes.md:3). | blocked on triage 011 (red until it is on `main` and merged in) |
| VIII Test-first, evidence | Every behaviour (each defect code, the locked fetch, the online results, necessity, the cargo age check, the deadline, the entry listing) starts with a red test; plants prove both gates and reach the online path on the real clock (research R-06); a check that did not run is never a pass ("0 entries" is an explicit result, not a skip). Decisions cite their recorded ids. | pass |
| IX Independent review; operator decides | Relaxing the age rule is the operator's decision of 2026-12-21; the bound is this spec, narrowed by the necessity rule and the age-override check (squad plan round 1). Approval of each entry is the operator's merge (FR-013), made visible by the gate's summary and warning per entry (FR-018); the docs say agents never merge a PR that adds or changes an entry. | pass |
| X Signed-off commits | As usual. | pass |
| Quality gates | New gate `supply-chain` joins the active set with its plants, proof leg, `all.needs` and the proof record enum, as the gate-structure rule requires, with a job `timeout-minutes` and a proof-leg `timeout` like every other gate. | pass |

Post-design re-check (after squad plan round 1, fixes 2): VII is not a pass; it is blocked on triage 011, a separate
lane, and the hygiene gate stays red on the recorded operator id until that lands on `main` and `main` is merged in.
This feature adds no violation of its own, so no Complexity Tracking.

## Decisions carried from the spec gate

- **Spec gate, Q6 (operator, 2026-12-21, "Q6 Pass, show the change", recorded in [approvals.md](approvals.md))**:
  the online check prints the differences between the live OSV record and the recorded evidence and fails only when
  the live record no longer supports the entry (research R-06). Applied to spec Story 2 scenario 11 and FR-009.
- **SPEC-1-02 → A ("Every CI run", [reviews/spec/check-1-fixes.md](reviews/spec/check-1-fixes.md))**: the online
  check runs on every pull request and push, never path-filtered.
- **Spec check 2 notes**, resolved here and applied to the spec by the squad fix (round 1):

| Note | Resolution |
|---|---|
| SPEC-2-02 multi-pair and `GIT` ranges | Interval reading and fail-closed `unsupported range` (research R-02). |
| SPEC-2-03 "vulnerable range" field | Field `fixes`, verified against the evidence (R-03, defect `fixes mismatch`). |
| SPEC-2-04 duplicate entries | Defect `duplicate` (data-model). |
| SPEC-2-05 "valid" for the locked fetch | Full offline validation except the pnpm-workspace agreement; an invalid entry grants nothing (R-07). |
| SPEC-2-06 SC-002 count | Tests per defect code (18 codes in data-model § Defects, including `age override` and `added date`, each red first); plants: at least one per gate, including the online check. |
| SPEC-2-07 "always safe" removal | The publish time is copied from the registry by the add helper and re-checked online (R-04), so removal at expiry is safe; the Assumption "not re-read online" is replaced. |
| SPEC-2-08 cargo cost bound | Bound = inside the `supply-chain` job under 2 min, no credential; measured 341 ms for 63 crates, so the automated Cargo age check is added (R-05). |

## Deviation Q8: where the plant generator lives

Operator answer (a) to Q8, relayed by the orchestrator on 2026-12-21. The plant generator and its evidence do not
live under `gates/plants/supply-chain/`: the existing hygiene rules `plant-lintable` (no lintable payload under
`gates/plants/` except `plant.json`) and `gate-coverage` (a `gates/plants/<gate>/` directory requires its gate job,
which only arrives in Phase 2) forbid it. No hygiene rule changes.

| Was | Now |
|---|---|
| `gates/plants/supply-chain/generate-entry.mjs` | `scripts/supply-chain/plant-entry.mjs` |
| `gates/plants/supply-chain/generate-entry.test.mjs` | `scripts/supply-chain/plant-entry.test.mjs` |
| `gates/plants/supply-chain/semver-evidence.json` | `scripts/supply-chain/fixtures/semver-evidence.json` |

Plant overlays (`gates/plants/hygiene/plant.json`, `gates/plants/supply-chain/plant.json`) run
`node scripts/supply-chain/plant-entry.mjs …`. `gates/plants/supply-chain/` holds only `plant.json` and is created in
Phase 2 together with the job (T031). Approved with it: the proof library matches `expectFailPattern` as a literal
substring (`output.includes` in `scripts/gate-proof/lib.mjs`), not a regex, so the patterns of research R-06 are
literal strings.

## Decisions from squad plan round 1

Recorded in [reviews/plan/round-1/refute.md](reviews/plan/round-1/refute.md) (operator fork decisions, 2026-12-21);
applied to the spec and design by squad fix 1.

| Finding | Operator choice | Where |
|---|---|---|
| PLAN-CI-PERF-1-002 | (a) "Always on": the Cargo age check runs on every run; "no advisory lookup" with zero entries; index.crates.io outage accepted as a risk | spec FR-009, FR-011, US1 scenario 4, SC-005, Assumptions; R-05; § Risks |
| PLAN-DOCS-HYGIENE-1-001 | (b) scoped relaxation for the recorded operator id, built and landed by a separate lane (triage 011, not yet on `main`); this feature changes no record and no hygiene rule for them | Constitution Check VII (blocked until triage 011 is on `main` and merged in); § Risks |
| PLAN-FRESH-1-001 | (b) "Parent lives as long": an advisory entry's effective expiry is the latest among itself and its linked entries | spec FR-008, US2 scenario 7, Edge Cases; R-14; data-model |
| PLAN-SECURITY-1-001 | (a) "Necessity rule": `fix available`; Q7 (a) "At the added date": judged at `added`, bounded by the offline defect `added date` | spec Context, US2 scenarios 12 and 15, FR-002, FR-015; R-11; data-model `added`, `added date` |
| PLAN-SECURITY-1-002 | (a) "Necessity check": `not required`; Q7 (a) as above, a linked entry's `added` also not before its parent's | spec Context, US2 scenarios 13 and 15, FR-016, Edge Cases; R-12; data-model `added date` |
| PLAN-SECURITY-1-003 | (a) "Fix in this op": `age override` | spec US2 scenario 14, FR-017; R-13 |
| PLAN-SECURITY-1-004 | (a) "CI summary + warning"; a `.github/CODEOWNERS` entry for the exceptions file and `pnpm-workspace.yaml` is a separate, already queued change, not this feature | spec FR-012, FR-018, US4; R-15 |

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
.github/scripts/locked-fetch.mjs               # honours valid npm entries (exact name@version); header comment (lines 11-12)
.github/workflows/ci.yml                        # new job supply-chain (timeout-minutes 3); proof-leg entry (timeout 8); all.needs; header comment (line 24)
.github/actions/node/action.yml                 # comment at line 48 (the age rule now has verified exceptions)
.github/dependabot.yml                          # comment
pnpm-workspace.yaml                             # comment; minimumReleaseAgeExclude only when entries exist
Cargo.toml                                      # new comment above the [workspace.dependencies] header (line 10): a crate younger than 14 days needs an
                                                #   entry in .github/security-age-exceptions.json and is checked by the supply-chain gate
                                                #   (the existing pin comment at line 11 stays)
scripts/supply-chain/
├── exceptions.mjs                              # new: parse, validateEntries (offline), semver and range matcher, patched version, closure, effective expiry, pnpm items
├── workspace.mjs                               # new: checkWorkspaceAgreement, checkAgeOverrides, editExclusions (line editor); no yaml import
├── osv.mjs                                     # new: OSV, npm registry and crates index clients (injected fetch, timeouts, deadline, clock; pool of 8)
├── check.mjs                                   # new: CLI (offline, --online, add, add-linked, prune); summary and ::warning listing
├── index.js                                    # node --test entry
└── *.test.mjs                                  # red-first tests with fixtures
scripts/check-hygiene.mjs                       # calls the offline rule (parses pnpm-workspace.yaml, passes it on)
scripts/gate-proof/locked-fetch.test.mjs        # new cases
gates/plants/hygiene/plant.json                 # + plants: an invalid entry (generated), an age override (package.json edit)
gates/plants/supply-chain/plant.json            # new in Phase 2 with the job: fix available, publish time mismatch, not in index
                                                #   (research R-06); the only file in that directory (Q8)
scripts/supply-chain/plant-entry.mjs            # new: plant generator, writes a semver@7.8.5 entry with run-time timestamps
                                                #   (--now for its test; Q8)
scripts/supply-chain/plant-entry.test.mjs       # new: the generator's ageing test (registered in scripts/supply-chain/index.js)
scripts/supply-chain/fixtures/semver-evidence.json  # new: the recorded OSV evidence of GHSA-c2qf-rxjj-qqgw for semver
kitty-specs/storybook-scaffold-01M3SYDA/contracts/gate-proof-record.schema.json   # gate enum + supply-chain
docs/ci.md                                      # § Lean gate set (table row), § Locked fetch (lines 70-73), § Run budget per change
                                                #   (jobs per run), § Performance budgets (measured), § Supply chain (npm and Cargo
                                                #   bullets, entry procedure, necessity, summary/warning, settings)
README.md                                       # install note (line 24), § Gates active list and table row
```

Not in this feature: `.github/CODEOWNERS` (separate queued change, PLAN-SECURITY-1-004); the operator-id hygiene
relaxation (triage 011, PLAN-DOCS-HYGIENE-1-001).

**Structure Decision**: the library lives under `scripts/supply-chain/` (tested by `test:scripts` in the hygiene gate)
and is imported by `.github/scripts/locked-fetch.mjs` and `scripts/check-hygiene.mjs`; no new package.

## Phases (for /speckit-tasks)

All tests are Node `node --test` files under `scripts/supply-chain/` and `scripts/gate-proof/`; no Rust code changes,
so no Rust tests.

1. **Offline policy** (US1, US2 scenarios 1–10, 14 and 15, US3 offline parts, FR-007, FR-008, FR-017): the library split
   (`exceptions.mjs`, `workspace.mjs`), sorted-event evaluation and `limit`, effective expiry, the empty file, the
   hygiene rule with every offline defect code red first (including `age override`, `added date` and a malformed
   `osv_id`),
   `pnpm-workspace.yaml` agreement, the locked fetch change (young excepted version accepted, its young unexcepted
   dependency refused; reads `<--root>/.github/`), the plant generator `scripts/supply-chain/plant-entry.mjs` with its
   evidence fixture and test (Q8), the two hygiene plants.
2. **Online gate and docs** (US2 scenarios 11–13, US3, US4, FR-009, FR-011, FR-012, FR-014 to FR-016, FR-018):
   `osv.mjs` and `check.mjs` (online, add, add-linked, prune, the line editor) against a controlled source, necessity
   (R-11, R-12), the Cargo age check, the deadline, the entry listing, the `supply-chain` job with its timeouts, its
   plants (`gates/plants/supply-chain/plant.json`, created with the job, Q8), proof leg, `all.needs` and schema enum, the docs and comments in every place listed above,
   the measured budgets.

## Risks

- **An OSV outage blocks every PR while an entry exists.** Accepted by the operator (SPEC-1-02 → A,
  reviews/spec/check-1-fixes.md); entries live at most 14 days and are normally absent.
- **An index.crates.io outage blocks every PR, entries or not.** The Cargo age check always runs and fails closed.
  Accepted by the operator (PLAN-CI-PERF-1-002 → a, "Always on").
- **Necessity can refuse a legitimate fix.** A fix whose only usable release is young while an older patched release
  exists on the same line is refused (`fix available`); so is a young transitive more than one level down (`not
  required`). The maintainer waits or pins differently; the docs say so. Chosen by the operator (PLAN-SECURITY-1-001,
  -002 → a).
- **A young crate on `main` turns the new gate red.** None today (checked); Dependabot PR #46 will be red until its
  crates are 14 days old, as the rule intends.
- **The hygiene gate on this branch is red on the recorded operator id** (`private-repo-ref` in approvals.md,
  triage/003-security-age-exceptions.md and reviews/spec/check-1-fixes.md) until triage 011, a separate lane, is on
  `main` and `main` is merged into this branch (PLAN-DOCS-HYGIENE-1-001 → b). This feature does not work around it.
- **pnpm behaviour change on upgrade.** The exclusion grammar is pinned by research R-01 and a test of the derived
  items; a pnpm upgrade re-checks it.
- **Network in proof legs.** The `supply-chain` plants that prove the online path need api.osv.dev,
  registry.npmjs.org and index.crates.io; their expected failure pattern names a defect only the online path prints
  (research R-06), so a network error or an offline defect cannot satisfy them, and their timestamps are generated at
  run time, so they do not age into `expired`.

## Repository settings (operator)

Dependabot alerts and Dependabot security updates (requested 2026-12-21). Without them the manual path works and the
docs say so.

## Complexity Tracking

None.
