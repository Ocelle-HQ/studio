---
scope: landing
round: 1
reviewer: reviewer-renata
verdict: approved
base: d123ac7595d23cbde7030fde62013d961269ecfd
head: 5b4c0aa74b1b2b6452f44786ecec729176ef43af
tdd_check: fail
lenses: [security, docs-hygiene]
---

# Landing review, round 1

Change under review: the integrated diff `origin/main...HEAD`. `origin/main` is at d123ac7, which is also the merge
base, and HEAD is at 5b4c0aa. The merge b47fc8d brings `origin/main` into the branch. The commits after it are the
phase 2 round 3 fixes (ac92f52, f3576eb), a red/green check (890decf) and review evidence (f52ed5b, 5b4c0aa). Class
`governance-security`; lenses security and docs-hygiene (`review-plan.mjs current`). This is the single landing round
(`landing_rounds` 1), so a finding is blocking only for a broken requirement with a reproduction.

This is a fresh second opinion. I judged the change against spec.md, plan.md (with the 2026-12-22 D6 amendment),
contracts/cli.md, contracts/architecture-receipt.schema.json, data-model.md and the constitution. I read the
implementation, not only its tests: `architecture-evidence.mjs`, `architecture-check.sh`, `record-gate.sh
architecture` and the tasks gate, `verdict.sh`, `units.sh`, `summary.sh`, `common.sh`, `scope-check.sh`,
`fold-history.sh` (D12), `review-plan.mjs`, squad `evidence.mjs` and `round.sh`, the three `studio-*` workflows and the
Andy docs.

Architect Andy does not apply to this feature. `architecture-check.sh required` prints `{"applicable":false}` because
`specs/012-port-architect-andy` is in `architecture_legacy` (bootstrapping). So this round binds no receipt, and
there is no landing receipt to check.

On `tdd_check: fail`: the committed `tdd-check.json` of all four phases records `status: fail`. Phases 1, 3 and 4 fail
only on "tests fail at HEAD". Phase 2 also fails on "final tests on base: unusable red evidence". The earlier rounds
traced every failure to the environment: hygiene tests that need the npm package `yaml`, and a phase base from before
the operator-directed main merge. None of them traced to missing behaviour. The operator accepted each phase in writing
at its latest round (`reviews/phase-{1,2,3,4}/operator-accepted.md`). I did not rerun `tdd-check.sh`, because it writes
phase evidence outside the landing scope. At this candidate the full `npm run test:scripts` passes 701 of 701,
including the hygiene suites that failed before, so the accepted cause no longer shows up here.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| L1-01 | note | .claude/settings.json:9; specs/012-port-architect-andy/plan.md:291; specs/012-port-architect-andy/tasks.md:207 | The merge b47fc8d resolved `settings.json` to main's version. That drops T032's explicit allow rule `Bash(tooling/speckit/bin/architecture-check.sh:*)`. Main's bare `Bash` allow covers it, and `record-gate.sh` stays under `ask` (with its `bash`/`sh` variants), so the contract still holds. The plan and tasks still describe a rule that is no longer in the file. | Follow-up: reword plan.md:291 (and the T032 note) to say that main's broad `Bash` allow covers the entry point. No code change. |
| L1-02 | note | tooling/speckit/bin/architecture-evidence.mjs:238; tooling/speckit/extensions/story/scripts/verdict.sh:50; tooling/speckit/extensions/story/scripts/units.sh:31 | `verdict.sh` (and `units.sh` for an operator acceptance) now runs `required` for every feature, including legacy features and ops. The validator finds git only in four fixed system paths. On a machine where git is installed elsewhere, every feature's verdict becomes "cannot decide whether ... has Architect Andy". That fails closed, as it should, but it is a new environmental dependency for the legacy flows. CI and this sandbox have `/usr/bin/git`. | Follow-up only if a supported setup has git outside those paths. |
| L1-03 | note | tooling/speckit/extensions/story/scripts/common.sh:202-260 | `phase-status N --head <sha>` judges the phase's *latest* receipt, read from HEAD, against the judged commit, as contracts/cli.md says. So once a newer receipt is committed for a fix round, `verdict.sh N` on the previous round reports a binding mismatch until the next round is written. The `studio-story` order (tdd-check, Andy, status, review, verdict) never runs `verdict.sh` in that window, and the batch verdict runs before the next round's receipt. Not a broken requirement. | None; maybe add a sentence to architecture-review.md about the window. |
| L1-04 | note | tooling/speckit/bin/architecture-evidence.mjs:123 | A topic with assessment `checked` or `not-applicable` may name a `finding` id that does not exist in the receipt. Only its format is checked. The receipt schema does not require the reference to resolve either, and an `unknown` topic does need a real blocking finding (line 122), so this is not a gap against the contract. | Optional hardening: require a named `finding` to exist. |
| L1-05 | note | specs/012-port-architect-andy/reviews/phase-3/round-1.md:90 | Docs hygiene: a review round names the operator id in prose. `npm run hygiene` reports 0 findings at this candidate, so the gate accepts it. Earlier round files are append-only evidence, so it cannot be edited. | None for this PR; later rounds should say "the operator". |

No blocking finding.

## Contract fidelity

- **Validator (`architecture-evidence.mjs`)**:
  - Receipt structure matches the schema: canonical JSON, no duplicate keys, closed key sets, the six topics once each, `ARCH-NNN` ids, an operator route only on a blocking finding, and an unknown topic needing a blocking finding.
  - Freshness follows D2: the execution stage by the `tasks` digest, phases by content-equal head and base outside `<feature>/reviews` and the runs log, and landing by the exact included `origin/main`.
  - Status after decisions follows D11: an overrule clears that id for receipt K only, and remediate stays blocking. An undecided operator route exits 4 with JSON. A blocking receipt exits 2 with JSON. Every other refusal exits 2 with nothing on stdout.
  - The history checks follow D3: uncommitted, edited or deleted receipts and records are refused; each must be added alone; a decision record must carry record-gate's subject; additions inside merges are refused, with changes and deletions judged against every parent.
  - Applicability fails closed (`architectureApplies`). An unreadable `classes.json`, a malformed or duplicate legacy entry, a missing `triage.ref` or an unapproved class exits 2. It is never treated as not applicable.
- **D6 amendment.** `phase-status N` judges HEAD by default, and `--head` is accepted only for `phase-status`. I checked this with my own cases in a disposable repository (not committed):
  - a code commit after the receipt: exit 2, stale, at HEAD;
  - `--head <7-char prefix of the receipt's head>`: exit 0, printing the full SHA;
  - a branch named `abcdef0`: refused ("does not name a commit"), thanks to the `startsWith` check;
  - upper-case hex: refused;
  - a tree SHA: refused;
  - `--head` on `landing-status`: usage error, exit 2;
  - an extra argument: usage error, exit 2.

  `studio-story` and `/ocelle-run` call `phase-status` without `--head`. `verdict.sh` and `units.sh` pass the round's head.
- **Gates.**
  - `record-gate.sh tasks`: every choice except `reject` needs `execution-status` exit 0.
  - `record-gate.sh architecture`: validates its arguments and refuses an existing record and a note the redactor would change. It runs the validator's history and committed-receipt checks, then the format and pin check. It refuses a non-blocking or repeated id and an undecided operator route. It writes and commits the record alone under the contract subject. Its stdout JSON has no operator id.
  - `verdict.sh`, through `story_andy_round_problems`, enforces the binding: receipt file and digest equal what `phase-status --head <round head>` prints, there is one blocking row per blocking ARCH id that is not overruled, no approval goes over a blocking receipt, and an approved operator round needs exit 0.
  - `units.sh` keeps an operator-accepted Andy phase incomplete unless the receipt is clean for the accepted head.
  - `summary.sh` and the `verdict.sh` blocking count include `ARCH-` rows.
- **Scope roles.** Role `architecture` may write only the six receipt globs. Review, landing, planner and implement may not write a receipt. Every role is denied the decision-record glob, so only `record-gate.sh` creates one.
- **Fold (D12).** Receipt and decision-record commits are kept as groups of one with their parents. Their paths and subject are re-checked after the build, and a design fold whose range adds one is refused before anything is built.
- **Legacy and op flows are unchanged.**
  - `required` gives `{"applicable":false}` for every `specs/` and `ops/` directory on this branch.
  - Every legacy entry on every `origin/*` ref has a `triage.ref` that resolves to a committed triage record, so the new `required` call in `verdict.sh` cannot break them.
  - The 14 legacy entries match the plan-approval probe recorded in `architecture_legacy_comment`.
  - `review-plan.mjs` adds Andy's lens, steps and keys only when `architectureApplies` is true. Op classes (`architecture_review: false`) print what they printed before.
  - `round.sh` and `squadStatus` write and accept the old `input.json` shape for a feature without Andy.
- **Integration with main.** Only four files changed on both sides of b47fc8d: `.claude/settings.json`, `docs/development-workflow.md`, `package.json` and `classes.json`.
  - Every line main added to them is at HEAD.
  - `package.json` `test:scripts` is the union: main's `scripts/supply-chain` and `constitution-ii.test.mjs`, plus the branch's three new suites. No entry was lost.
  - `classes.json` keeps main's content. The legacy list was later extended with `specs/021-constitution-ii-spec-kit-reader` (OP-01).
  - `settings.json` is main's version (L1-01).
- **Studio adaptation.**
  - Workflows are named `studio-sdd`, `studio-story` and `studio-plan-squad`.
  - `architecture-review.md` names `crates/`, `apps/` hosts, `packages/mission-ui` (Lit), `packages/mission-shell` (Svelte), `contracts/` and `vendor/ocelle`.
  - Provenance 53196e3f0c44a02e12defddb05e8a98fc4751522 is recorded in the validator, the wrapper, the tests, the profile and the review guide.
  - Nothing in the diff writes to, pushes to or calls the upstream repository. It is named only as provenance and source.
- **Phase completeness.** `units.sh --require-all` prints `{"ok":true,"phases":[1,2,3,4],"problems":[]}`. `verdict.sh` 1 to 4 each print `"ok":true`.
  - Phases 2 and 4 show `fresh:false`. The phase 2 round 3 fixes landed after those rounds' heads, and an operator acceptance of the exact latest round covers both.
  - The code at phase 2 round 4's head (890decf) equals HEAD outside the review paths, so the post-merge code was reviewed.

## Test quality

- `tooling/speckit/test/architecture-evidence.test.mjs` and `architecture-gates.test.mjs` hold 113 named tests, each running the real CLI or script in a temporary git repository. Every FR-007 refusal has its own test, plus the merge bypasses (R1-01, R2-01), the `--head` boundaries, the gates, scope roles, folds, and legacy and fail-closed cases. `review-plan.test.mjs` and `sync-check.test.mjs` cover the plan keys and the installed copies.
- There is no `skip`, `only` or `todo` in the new or changed suites. The fixtures use a synthetic operator id.
- Since each red commit in `reviews/phase-*/red-commits`, the only assertion lines removed from test files are two in `sync-check.test.mjs` (phase 4 red to HEAD). One became stricter: the role-table row must now be indented as a list item. The other only allows line wraps (`\s+`) in the same sentence. Neither is a weakening of behaviour checks.
- The committed red logs of each phase show assertion failures for the missing behaviour, as the phase rounds recorded.

## Checks run

All on candidate 5b4c0aa74b1b2b6452f44786ecec729176ef43af, clean tree:

| Command | Result |
|---|---|
| `npm run test:scripts` | pass: 701 tests, 0 fail, 0 skipped |
| `node tooling/speckit/bin/sync-check.mjs` | pass: in sync |
| `node --test tooling/speckit/test/*.test.mjs` | pass: 180 tests, 0 fail |
| `npm run hygiene` | pass: sync-check in sync, `hygiene: 0 finding(s)` |
| `.specify/extensions/story/scripts/units.sh --require-all` | pass: ok, phases 1 to 4 |
| `.specify/extensions/story/scripts/verdict.sh 1` .. `4` | pass: each `"ok":true` |
| `tooling/speckit/bin/architecture-check.sh required` | `{"applicable":false}` (legacy, bootstrapping) |
| own `--head` and freshness probes in a disposable repository | as contracted (see Contract fidelity) |
| `.specify/extensions/story/scripts/tdd-check.sh` | not run: it writes phase evidence outside the landing scope. The committed results are `fail` (accepted by the operator, see above) |
| CI | not run here: the orchestrator checks CI on the final head |

## Earlier findings

There is no earlier landing round. The open phase blockers that the operator accepted were all environmental TDD-check
failures (phase 1 R3-01, phase 2 R4-01 and R4-02, phase 3 R2-01, phase 4 R2-01). At this candidate the suites they
named pass in full.
