# Quickstart: validate the Architect Andy port

Run these from the repository root on the feature branch. Each step names the expected outcome.

## 1. Tests and governance checks

```bash
npm run test:scripts                         # includes architecture-evidence, architecture-gates, review-plan tests
node tooling/speckit/bin/sync-check.mjs      # exit 0: installed copies in sync, architect role registered
npm run hygiene                              # exit 0 (operator-id finding expected until triage 011 lands)
```

## 2. Review depth per class

```bash
node tooling/speckit/bin/review-plan.mjs plan feature
node tooling/speckit/bin/review-plan.mjs plan bounded-op
```

- `feature`: the squad lenses include `architecture`, the steps list the post-task, per-phase and landing
  architecture reviews by `architect-andy`, and the minimum is 12 calls (plan, "Andy's calls per class").
- `bounded-op`: the same output as on `main` (SC-003).

## 3. Receipt refusals

The `architecture-evidence.test.mjs` cases build each FR-007 refusal in a temporary repository: a missing topic, a
duplicate key, the wrong reviewer, a stale head or digest, an uncommitted receipt, an unknown topic without a
blocking finding, an operator route marked as a note, and a round gap. Expected: each one fails with exit 2, and a
clean, current, committed receipt passes.

## 4. Gates

`architecture-gates.test.mjs` checks each gate in a temporary repository:

- `record-gate.sh tasks approve` refuses without a clean post-task receipt and records `reject`;
- `verdict.sh N` reports `invalid` for an approval without a bound, clean receipt;
- `units.sh --require-phase N` fails for an operator-accepted phase with a blocking receipt;
- `landing-status` refuses a receipt whose base is not the included `origin/main`.

## 5. Scope

```bash
git diff --stat origin/main...HEAD -- vendor packages apps crates contracts   # empty (FR-021)
```

## 6. Legacy features

A feature whose `reviews/plan/round-1/input.json` has no `architecture_review` key gives
`architecture-check.sh required` → `{"applicable":false}`. Its gates behave as on `main`.
