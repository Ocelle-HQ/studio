# Squad round 1: fixes 1

Applied to spec.md, plan.md, research.md, data-model.md, contracts/cli.md, contracts/security-age-exceptions.schema.json
and quickstart.md. Fork decisions as recorded in refute.md (operator, 2026-12-21).

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-CI-PERF-1-001 | fixed | research R-06 "Plants" (named plants, run-time generator `gates/plants/supply-chain/generate-entry.mjs` with `--now` for its ageing test, online-only patterns `fix available`, `publish time mismatch`, `not in index`; hygiene plants with stable patterns), R-05/R-06 every result printed (no short-circuit); plan § Source code, § Risks; quickstart § 3 |
| PLAN-CI-PERF-1-002 | decided: (a) | spec US1 scenario 4, FR-009, FR-011, SC-005, Edge Cases (outage), Assumptions; research R-05; plan § Decisions from squad plan round 1, § Risks; quickstart § 1 |
| PLAN-CI-PERF-1-003 | fixed | research R-05 "Bounds" (pool of 8, 30 s per request, 90 s overall deadline, exit 2, job `timeout-minutes: 3`, proof-leg `timeout: 8`, stalled-fetch test); contracts/cli.md § Network and § ci.yml job; spec FR-014; plan Performance Goals |
| PLAN-CI-PERF-1-004 | fixed | research R-10 "Test cost" (injected clients, timeouts and clock; no real waits or non-localhost sockets; under 3 s; hygiene proof-leg growth about 63 s against 10 min; measured on the PR run); contracts/cli.md § Network; quickstart § 2 |
| PLAN-CORRECTNESS-1-001 | fixed | research R-06 "Library split", R-07, R-08 "Editing pnpm-workspace.yaml without a YAML library"; contracts/cli.md § Library, `check.mjs` forms, `editExclusions`; data-model § Defects column "Where"; plan Technical Context, § Source code (`workspace.mjs`) |
| PLAN-CORRECTNESS-1-002 | fixed | duplicate of PLAN-CI-PERF-1-002, resolved by its decision (a) |
| PLAN-CORRECTNESS-1-003 | fixed | spec Assumptions (publish time: sparse-index `pubtime`, re-read online, mismatch fails), US2 scenario 11 and FR-009 (spec gate "Q6 Pass, show the change": differences printed, not failed), FR-002 (`fixes` named), SC-002 (restated against the data-model offline defect codes) |
| PLAN-CORRECTNESS-1-004 | fixed | duplicate of PLAN-CI-PERF-1-001 |
| PLAN-CORRECTNESS-1-005 | fixed | contracts/cli.md exit codes (2 for network, service, malformed response and deadline, as locked-fetch.mjs; 1 for a rule refusal) and locked-fetch path `<--root>/.github/security-age-exceptions.json`; data-model § Online check results; research R-07 |
| PLAN-CORRECTNESS-1-006 | fixed | spec Edge Cases (first `@` after the scope's leading `@`, research R-01) |
| PLAN-DOCS-HYGIENE-1-001 | decided: (b) | no record changed here: the scoped relaxation is the separate approved triage 011; plan Constitution Check VII records the dependency, plan § Decisions from squad plan round 1 |
| PLAN-DOCS-HYGIENE-1-002 | fixed | plan § Source code (docs/ci.md § Lean gate set, § Locked fetch, § Run budget per change, § Performance budgets, § Supply chain; README install note and § Gates; header comments of locked-fetch.mjs, ci.yml, action.yml); spec FR-012, SC-006, US4 independent test and scenario 2 |
| PLAN-DOCS-HYGIENE-1-003 | fixed | data-model § Entry `advisory` (GitHub alphabet `23456789cfghjmpqrvwx`, the schema pattern) |
| PLAN-DOCS-HYGIENE-1-004 | fixed | duplicate of PLAN-CORRECTNESS-1-006 |
| PLAN-DOCS-HYGIENE-1-005 | fixed | plan § Summary, § Decisions carried from the spec gate, § Risks; research R-06 (SPEC-1-02 → A in reviews/spec/check-1-fixes.md; spec gate "Q6 Pass, show the change" in approvals.md) |
| PLAN-DOCS-HYGIENE-1-006 | fixed | spec Context table (Cargo rule only in docs/ci.md; the `Cargo.toml` comment records pin choice), US3 scenario 3, FR-011 (new comment above `[workspace.dependencies]`); plan § Source code (`Cargo.toml` new comment, existing line 11 stays) |
| PLAN-FRESH-1-001 | decided: (b) | spec FR-008, US2 scenario 7, Edge Cases; research R-14; data-model "Effective expiry", `expired`; contracts/cli.md `prune` |
| PLAN-FRESH-1-002 | fixed | duplicate of PLAN-CORRECTNESS-1-001 |
| PLAN-FRESH-1-003 | fixed | spec Context (sorted events, `limit` fails closed); research R-02, R-03; data-model `fixes`, `evidence.affected`, `unsupported range`; quickstart § 2 (unsorted and `limit` tests) |
| PLAN-FRESH-1-004 | fixed | duplicate of PLAN-CI-PERF-1-001 |
| PLAN-SECURITY-1-001 | decided: (a) | spec Context "Necessity", US2 scenario 12, FR-002, FR-009, FR-015, § Risks in plan; research R-08, R-11; data-model advisory entry, online results `fix available`; contracts/cli.md `add`, `--online`; quickstart § 4 |
| PLAN-SECURITY-1-002 | decided: (a) | spec Context "Necessity", US2 scenario 13, FR-009, FR-016, Edge Cases (two levels down); research R-08, R-12; data-model linked entry, online results `not required`; contracts/cli.md `add-linked`, `--online` |
| PLAN-SECURITY-1-003 | decided: (a) | spec US2 scenario 14, FR-007, FR-017; research R-13; data-model `age override`; contracts/cli.md `checkAgeOverrides`; plan § Source code (hygiene plant) |
| PLAN-SECURITY-1-004 | decided: (a) | spec US4 scenario 1, FR-012, FR-018; research R-15; contracts/cli.md `--online` step 1; plan Constitution Check IX, § Source code (CODEOWNERS out of scope, separate queued change) |
| PLAN-SECURITY-1-005 | fixed | contracts/security-age-exceptions.schema.json (`evidence.osv_id` pattern); data-model `evidence.osv_id`, `malformed`, online result `osv id mismatch`; contracts/cli.md (`encodeURIComponent`, live `id` check); spec FR-002, US2 scenario 11 |

## Open question for the operator

- **Necessity reference time** (PLAN-SECURITY-1-001 and -002, both (a)). The design evaluates necessity at the
  entry's `added` date (00:00 UTC), in `add` and again online (research R-11, R-12), so an entry stays valid for its
  14 days. The alternative is to evaluate at the current time on every run: then an older patched version (or an
  older satisfying transitive) that turns 14 days old during the entry's life makes the gate red, and the maintainer
  must move to it or remove the entry. The first is applied; please confirm or choose the second.
