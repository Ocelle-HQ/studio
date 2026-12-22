# Quickstart: validate the Architect Andy port

Run these from the repository root on the feature branch. Each step names the expected outcome.

## 1. Tests and governance checks

```bash
npm run test:scripts                         # includes architecture-evidence, architecture-gates, review-plan tests
node tooling/speckit/bin/sync-check.mjs      # exit 0: installed copies in sync, architect role registered
npm run hygiene                              # see below
```

Until triage 011 is on main, `npm run hygiene` reports only `private-repo-ref` findings on the operator id in this
feature's Markdown flow records (`approvals.md`, any decision record). Any other finding is a defect. Landing needs
triage 011 on main and `npm run hygiene` exit 0 on the final candidate (constitution VII).

## 2. Review depth per class

```bash
node tooling/speckit/bin/review-plan.mjs plan feature
node tooling/speckit/bin/review-plan.mjs plan bounded-op
```

- `feature`: the squad lenses include `architecture`, the steps list the post-task, per-phase and landing
  architecture reviews by `architect-andy`, the output has `architecture_review` and
  `landing_architecture_review`, and the minimum is 12 calls (today 8; plan, "Andy's calls per class").
- `bounded-op`: byte-identical to the output on `main`, without the new keys (SC-003).

## 3. Receipt refusals

The `architecture-evidence.test.mjs` cases build each FR-007 refusal in a temporary repository: a missing topic, a
duplicate key, the wrong reviewer, a stale head or digest, an uncommitted receipt, a receipt changed or deleted by a
later commit, a receipt added together with another file, an unredacted sandbox path, `human:` in a receipt, an
unknown topic without a blocking finding, an operator route marked as a note, and a gap in the receipt series.
Expected: each one fails with exit 2, and a clean, current, committed receipt passes. A stale post-task receipt is
followed by N+1 with exit 0, and only an unbound, stale phase receipt gives exit 3.

## 4. Gates

`architecture-gates.test.mjs` checks each gate in a temporary repository:

- `record-gate.sh tasks approve` and `tasks accept` refuse without a clean post-task receipt, and `reject` is
  recorded;
- `record-gate.sh architecture` writes a decision record alone; an overruled finding stops blocking that receipt
  only;
- `verdict.sh N` reports `invalid` for an approval without a bound, clean receipt, and for a round that leaves out
  an `ARCH` blocker. It accepts an operator round between two Andy-reviewed rounds, and a round 2 that binds a
  receipt written at HEAD after round 1 (`phase-status N` judges HEAD by default and the round's `head` with
  `--head <sha>`, plan D6 amendment);
- `units.sh --require-phase N` fails for an operator-accepted phase with a blocking receipt;
- `landing-status` refuses a receipt whose base is not the included `origin/main`, and a receipt followed by a later
  merge of main or a docs commit;
- `squadStatus` refuses an Andy feature's latest round without the marker or the lens;
- `scope-check.sh` lets only role `architecture` write a receipt, and no role write a decision record;
- `fold-history.sh` keeps receipt and decision-record commits by themselves through a phase or landing fold, so the
  gates give the same results after it, and refuses a design fold over them (plan D12).

## 5. Scope

```bash
git diff --stat origin/main...HEAD -- vendor packages apps crates contracts   # empty (FR-021)
```

FR-018 is checked by reading the re-triage rule in `.claude/agents/triage-tara.md`.

## 6. Legacy features

A feature listed in `architecture_legacy` in `tooling/speckit/governance/classes.json` gives
`architecture-check.sh required` → `{"applicable":false}`, and its gates behave as on `main`. The list holds
`specs/012-port-architect-andy`, plus every mission found past its plan gate by the probe in plan D1. An unlisted
`specs/` feature of an Andy class gives `{"applicable":true}`, whatever its squad rounds hold.

## 7. Landing order

In `/ocelle-land`, the landing receipt is taken in §4 after the last merge of `origin/main`, the redaction, the §3
docs commits and the retrospective. `landing-status` runs again at the CI wait, against the recorded PR head.
