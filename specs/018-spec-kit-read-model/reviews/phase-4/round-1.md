---
phase: 4
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: bac036558b0e6db50cd7d021ce332b07469e7e6f
head: ac70c0a0fbceb47b8702b74ecac07a4513202200
tdd_check: fail
lenses: [contract, frontend, ci-perf, docs-hygiene, lit, svelte]
---

# Phase 4 review, round 1

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | blocking | red-first | svelte | specs/018-spec-kit-read-model/reviews/phase-4/tdd-check.json:1 | `tdd-check.sh 4` reports `status: fail`. Its one problem: "final tests on base: unusable red evidence (exit 2, expected assertion exit 1): mission-shell svelte_check: packages/mission-shell/test/logic/spec-kit/support.ts is not red on the scaffold (no failed assertion and no test-located diagnostic in it)". At base, svelte-check reports TS2307 in `test/logic/spec-kit/support.ts:7-8`, which imports `src/client/spec-kit/port` and `stub`. Those modules exist only from the scaffold on. `support.ts` is a helper with no assertions, so it cannot be red on the scaffold, and the FR-018 svelte_check rule in `tooling/speckit/bin/story-suites.mjs:394-398` refuses the base run. The red evidence itself is sound: the red commit db856df fails on assertions in all three spec-kit test files, in the `node` suite's `discriminator.test.mjs`, and in the final tests on the scaffold (exit 1). The gate still says `fail`, and the skill makes each listed problem blocking. | Either get the operator's written acceptance of this gap, or restructure the red evidence so that no non-test file under `packages/mission-shell/test/` imports a module that is missing at base (for example, `support.ts` typed structurally, without importing `port`/`stub`), as a fix with its reason. Then rerun `tdd-check.sh 4` until it reports `pass`. Changing the tdd-check rule is a tooling change outside this phase. |
| R1-02 | blocking | other | ci-perf | specs/018-spec-kit-read-model/tasks.md:613 | T051 is not ticked and its work is not present. `docs/ci.md` is unchanged since base, so the branch's contract gate step and proof-leg times for phase 4, with their growth against the plan budgets (gate step +20 s, proof leg +70 s), are not recorded. T051's `feat(shell): …` commit does not exist either. No CI run of phase 4's commits has been observed (the relayed run 53152912765 ran at bac0365, phase 3 code). Phase 4 adds a mission-shell gate-proof plant (about 48 s locally) and three logic test files, so the budgets cannot be judged yet. | Finish T051: run its checks, record the branch CI times for phase 4's code in `docs/ci.md` with their growth against the budgets (stopping for the operator if either is over), tick T051, and commit it signed off. |
| R1-03 | note | contract-fidelity | contract | packages/mission-shell/src/client/spec-kit/port.ts:123 | `specKitConnectionStateAfter` reaches the `.` entry through `export * from './port'` (pinned in `test/port-coverage.test.ts`, listed in `packages/mission-shell/README.md`). contracts/client-port.md § Where each piece lives lists only the port types, `checkEnvelope` and `createSeqTracker` for `port.ts`. It implements the ADR 0001 mapping that T046 asks for, so it is not a defect, but the contract table and the entry surface now differ. | Optional: name it in contracts/client-port.md, or keep it off the `.` entry. |

## Contract fidelity

- **Port (T046, FR-010, FR-013).** `port.ts` derives `SpecKitParams`, `SpecKitOk` and `SpecKitRefusal` from the generated
  `operations`. `SpecKitNotFoundOp` is derived, not listed. `SpecKitChange` is the generated `ChangeEvent` plus the
  port-only `failed`. Only `ConnectionState` is imported from `client/port.ts`. `checkEnvelope` follows § Envelope
  check: a non-object, or a missing or non-`<digits>.<digits>` `schemaVersion`, is `malformed` with a detail naming
  the field, and any other version than `SPEC_KIT_SCHEMA_VERSION` is `unsupported-version` with `received`.
  `createSeqTracker` answers `reread` on a `reset` and on a gap. The connection mapping matches the § Port table. A
  stream `failed` with reason `unavailable` maps to `reconnecting`, which the table leaves open.
- **Lists (T045, FR-011, R17).** `src/contract/spec-kit-port.ts` holds the six hand-written lists. The coverage test
  compares them with `spec-kit.routes.json` and the bundle's `ChangeEvent`/`ResourceRef` consts, and type tests pin
  them to their unions. The extra `SPEC_KIT_WORDS` and `SPEC_KIT_NOT_FOUND_TITLES` sit in the allow-listed contract
  directory and are not exported from `.`. The titles equal `examples/NotFound.{feature,document}.yaml`.
  `lint:data-driven` passes with no allow-list change.
- **Stub (T047, FR-012, FR-012a).** It imports the fixtures and changes JSON and has no timers. Every served document,
  refusal body and change event goes through `checkEnvelope`. `malformed` and `{ unsupportedVersion }` alter the
  document, never inject a result. `fail` takes a value or a function of the params, typed so that `'not-found'` exists
  only on `SpecKitNotFoundOp`. Unknown ids answer the § Errors resource (`feature`, or `document` for an unknown path of
  a known feature). Each subscription numbers its own sequence from the opening `reset` at 1. `hold`/`release`,
  `advance`/`drain`, `breakStream` and `skipSeq` behave as § Stub says. The fallback `transport` answer for a read
  without a 404 that is missing from the view (`stub.ts:158`) cannot be reached: every situation serves `getProject`,
  `listFeatures` and `listWorkflowRuns`, which I checked against the fixtures JSON. `stub.ts` is in the boundary block's
  `ignores` (`eslint.config.mjs:473`).
- **Boundary probes** (a disposable worktree at HEAD with a throwaway vitest file, removed afterwards, never
  committed): `"00.1"` and `"0.01"` give `unsupported-version`; `" 0.1"`, `"0.1\n"` and `null` give `malformed`
  naming the field; an unknown feature in `empty-project` answers the feature 404; a held read settles with its
  configured failure at release; `breakStream` before `subscribe` fails the later subscription; a repeated seq asks for
  a reread; `'malformed'` on a refusal body gives `malformed`. None of these disagrees with the contract.
- **T038a (FR-007, FR-010, R19).** `generate.mjs` builds an in-memory input with a `mapping` per discriminator. The
  schema YAML, the bundle, `check.mjs`, `TYPES_HEADER` and the cache key are unchanged. The regenerated types differ
  at exactly the 25 tag sites (50 changed lines), and the component references do not move.
  `pnpm contract:generate` leaves the tree clean.
- **Entries (T043, T048, FR-014).** `src/index.ts` and `src/testing.ts` each gain one line. The `.` entry exposes no
  stub, and `./testing` exposes exactly the five names T043 lists. `MissionStatusClient` and its tests are unchanged.
- **Plant (T050).** The mission-shell plant adds `plantExtraOperation` to the routes JSON. `gate-proof local --only
  mission-shell` reports the plant tripping (exit 1).
- **Lenses.** frontend/svelte/lit: no screen, element or Svelte component changed, the shell gains no I/O (no-I/O lint
  and selftest pass), and svelte-check is clean. No `mission-ui` source changed apart from the generated types file, and
  no Kiblet-rule surface is touched. docs-hygiene: both README edits are plain and accurate, with no private
  references or sandbox paths, and `pnpm hygiene` reports 0 findings. ci-perf: see R1-02.

## Test quality

- The tests added since base are `test/logic/spec-kit/{envelope,port-coverage,stub}.test.ts`, `support.ts`,
  `scripts/spec-kit-contract/discriminator.test.mjs`, and the two key lists in `test/port-coverage.test.ts`. None has
  changed since the red commit db856df (`git diff db856df..HEAD` over them is empty).
- `red-phase.log`: every spec-kit test failed on the scaffold for missing behaviour, with `not implemented` or
  assertions against the scaffold's `transport` answers. `discriminator.test.mjs` failed on assertions (exit 1), never
  on a load error. The only defect in the evidence is R1-01.
- The assertions are literal and able to fail. There is no skip/only and no conditional assertion. Type tests use
  `Expect<Equal<…>>` and `@ts-expect-error`, which svelte-check enforces. The seeded mutations (extra route, extra
  `ChangeEvent.kind`) assert the exact naming message.
- Every row of contracts/client-port.md § Tests has a test. So do US2 scenarios 1, 2 and 6 to 8, the error paths (each
  `fail` kind, unknown ids, envelope failures) and FR-012a.
- Scaffold f5d6e5d adds signatures with `throw new Error('not implemented')` bodies and the `transport` stub T039 asks
  for. It adds no test file, and the final tests fail against it (`final_tests_on_scaffold_exit: 1`).

## Checks run

All of them ran on candidate ac70c0a0fbceb47b8702b74ecac07a4513202200. Its code equals 3e92c13, because ac70c0a
adds only evidence files under `reviews/phase-4/`.

| Command | Result |
|---|---|
| `pnpm --filter @moes-media/mission-shell typecheck` | pass (svelte-check 0 errors, 0 warnings) |
| `pnpm --filter @moes-media/mission-shell test:logic` | pass (42 files, 1082 tests) |
| `pnpm lint` | pass |
| `pnpm lint:no-io` and `pnpm test:no-io` | pass |
| `pnpm lint:data-driven` | pass |
| `pnpm contract:generate`, then `git status` | pass (tree clean) |
| `pnpm contract:check` | pass |
| `pnpm test:contract` | pass (466 tests) |
| `pnpm hygiene` | pass (0 findings) |
| `pnpm test:scripts` | pass (1633 tests) |
| `pnpm test:terminology` | pass |
| `node scripts/gate-proof.mjs local --only mission-shell` | pass (plant trips, exit 1) |
| `.specify/extensions/story/scripts/tdd-check.sh 4` | not rerun. The committed `tdd-check.json` (head 3e92c13, the same code as the candidate) reports `fail`, and that is the status recorded here. Its failing rule is deterministic, so a rerun on identical code would give the same result. |
| `cargo fmt/clippy/test` | not run: phase 4 changes no Rust (the `rust-host` area is dropped by review-plan) |
| CI for phase 4's commits | not observed (R1-02) |

## Earlier findings

None: this is the first round of phase 4.
