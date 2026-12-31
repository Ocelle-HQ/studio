---
triage: 026
issues: [149]
decision: mission
class: governance-security
areas: [security, ci-perf]
target: "gate-row-review-freshness"
in_scope: [149]
out_of_scope: []
semver: none
spec_prompt: "Mission per triage 026 for #149: story_same_code (story common.sh, both the tooling/speckit and .specify copies) and its port sameArchitectureContent (architecture-evidence.mjs, research R-5) treat <feature>/approvals.md gate rows as review-only evidence, so a gate row recorded after a phase's last approved round leaves that review (and its tdd-check.json and architecture receipt) fresh and units.sh --require-all passes in landing; test-first with fixtures where a feature or plan gate row keeps an approved phase fresh and where a code change, a change to any other feature file, and a non-gate edit of approvals.md still make it stale; the exclusion stays narrow (gate-only records, nothing else)."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-28T00:16:18Z
---
# Triage 026: Gate rows in approvals.md must not make an approved review stale

## Issues read

- **#149** (text from the operator brief; this session cannot reach `gh`/`gh api`, so comments, labels, parent,
  sub-issues and linked pull requests were not read): "`story_same_code` counts `<feature>/approvals.md` as code. A
  gate row recorded after a phase's last approved review round therefore makes that review stale, and
  `units.sh --require-all` fails in landing. Two lanes hit this in landing: op 017 (PR #147) and mission 014
  (PR #150). Fix test-first, with a fixture showing that a feature (or plan) gate row doesn't make an approved phase
  stale. Keep the exclusion narrow, gate-only records only; code changes must still make a review stale."
- Operator note: expects an op, but leaves the decision to triage.
- Read while triaging: `.specify/memory/constitution.md` (IX roles and gates: "The scripts catch ... a stale review";
  "Quality and security standards are not relaxed without explicit operator approval"; quality gates: the governance
  tooling passes `sync-check.mjs`); `tooling/speckit/governance/classes.json`;
  `tooling/speckit/extensions/story/scripts/common.sh` (`story_same_code`, lines 99-106) and its `.specify/` copy
  (identical); `units.sh` (freshness and `tdd-check.json` head checks); `verdict.sh` (lines 40 and 58);
  `tooling/speckit/bin/record-gate.sh` (the only writer of `approvals.md`; architecture decision records already go
  under `reviews/`); `tooling/speckit/bin/architecture-evidence.mjs` (`sameArchitectureContent`, line 155, a port of
  `story_same_code`); `specs/012-port-architect-andy/research.md` R-5; `ops/017-open-kitty-rename/` (approvals and
  review rounds); `specs/021-constitution-ii-spec-kit-reader/approvals.md`; triage records 015, 023 and 024.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| ops/017 (PR #147, merged as 0052619) | op | evidence | Phase 1 needed review round 2 only because commits landed after round 1; round 2 lists `ops/017-open-kitty-rename/approvals.md:8` (the feature-gate row) among the changes, with no content change. |
| mission 014 (PR #150) | mission | evidence | Named in #149 as the second lane that failed `units.sh --require-all` in landing. Not on this branch; not read. |
| `story_same_code` (`tooling/speckit/extensions/story/scripts/common.sh:101`, `.specify/` copy) | tooling | fix site | Excludes only `<feature>/reviews` and `<knowledge_dir>/runs`; `approvals.md` sits outside both and so counts as code. Used by `units.sh:82` and `verdict.sh:40,58`. |
| `sameArchitectureContent` (`tooling/speckit/bin/architecture-evidence.mjs:155`) | tooling | fix site (parity) | Documented as identical to `story_same_code` (R-5). Left unchanged, an Andy receipt goes stale on a gate row while the review stays fresh, and a mission with Andy still fails landing (`andy_acceptance`, landing architecture review). |
| specs/012 research R-5 | research | constraint | Defines the review-only paths shared by both implementations; the spec must update it or record the divergence. |
| triage 015, 023 | triage | precedent | Tooling changes routed to `bounded-op` by the operator on the grounds that they touched a test, not a rule. That ground does not hold here (see below). |

## Decision and class

**Decision: `mission`, class `governance-security`, areas `[security, ci-perf]`, semver `none`.**

The operator expected an op. This record proposes the heavier route, for these reasons:

- `classes.json` defines `governance-security` as a change to "the flow (tooling/speckit, .specify, .claude) ...
  or anything that decides what may merge". The fix changes what `units.sh --require-all` and `verdict.sh` treat as
  a fresh review. That is the rule that decides whether a phase may land, not a test of it.
- Triage 015 and 023 went to `bounded-op` because those changes touched a test and left every rule alone. Here the
  rule itself changes, and the change narrows what makes a review stale. The constitution says the scripts catch a
  stale review and that standards are not relaxed without explicit operator approval.
- Two implementations must change together (bash `story_same_code` in two install copies, and the node port
  `sameArchitectureContent` that Architect Andy's receipts depend on). Small design questions are open (below).

Nothing here is architectural in the FR-018 sense. No responsibility moves across the screen, shell, host or core
boundary, no dependency direction between units changes, and no `contracts/` file is touched.

Routing (`review-plan.mjs plan governance-security --areas security,ci-perf`): specify, spec check, squad round 1
(correctness, security, fresh, ci-perf, architecture), refute, tasks, analysis, Andy post-task review, one implement
phase with `tdd-check.sh`, Andy phase review, phase review (security, ci-perf), landing review and Andy landing review.
That is at least 15 agent calls for one phase. TDD is required, and the red commit is the fixture from #149.

Areas: `security` (the change decides what may merge), `ci-perf` (a stale review must never count as fresh).
Semver `none`: flow tooling only, no product or published surface.

**Lighter alternative for the operator:** `op`, class `bug-fix`, areas `[security, ci-perf]`: planner-pim op setup,
one phase, phase review with the same lenses, no Andy and no landing review. The expected behaviour is clear and a
red test reproduces it, so the change is small enough for this. If the operator picks it, this record becomes a new
record or an amended decision with the operator's answer, as triage 015 and 024 did.

## Scope

In scope (#149):

- `story_same_code` in `tooling/speckit/extensions/story/scripts/common.sh` and its `.specify/extensions/story/`
  copy (kept in sync, `sync-check.mjs` green): `<feature>/approvals.md` gate rows count as review-only evidence.
- `sameArchitectureContent` in `tooling/speckit/bin/architecture-evidence.mjs` gets the same rule, so the review, the
  `tdd-check.json` head check and the Andy receipt all agree on freshness. Update R-5 or record where the rule now
  lives.
- Test-first fixtures (story script tests and `tooling/speckit/test/architecture-evidence.test.mjs`):
  1. a feature gate row and a plan gate row appended after an approved round keep the phase fresh, and
     `units.sh --require-all` passes;
  2. a code change after the round still makes it stale;
  3. a change to any other file in the feature directory (`spec.md`, `plan.md`, `tasks.md`, `op.md`) still makes it
     stale;
  4. an edit to `approvals.md` that is not a gate row (see Q1) still makes it stale.
- The comment above `story_same_code` that lists the evidence paths.

Out of scope: any other path added to the exclusion; changes to `record-gate.sh`, the gate format or who may record a
gate; re-landing or editing op 017's or mission 014's records (mission 014 can re-run `units.sh` once the fix lands);
the run-summary staleness noted in ops/017 round 2.

## Risks and open questions

- **Q1 (spec): how narrow is "gate-only"?** (a) Exclude the single path `<feature>/approvals.md`. This is simplest,
  but any edit to the file, including rewriting an earlier row, leaves reviews fresh. (b) Exclude it only when the
  diff between the two commits appends rows that match the `record-gate.sh` row format (header and earlier rows
  unchanged). This matches "gate-only records only" and keeps tampering visible. Recommended: (b). `approvals.md` is
  not the reviewed deliverable, so neither option lets unreviewed code land. Option (b) also keeps a changed or
  deleted gate row from passing silently.
- **Q2 (spec): parity with the node port.** Recommended: change both, test both on the same fixture shapes. If only
  the bash side changes, missions with Andy still fail landing, and that was the mission 014 case.
- **Risk: weakening a gate.** The exclusion must not reach anything else in the feature directory or the repository.
  Fixtures 2 to 4 are the guard, and the security lens reviews them.
- **Risk: two install copies.** The `.specify/` copy must match `tooling/speckit/extensions/story/` exactly, or
  `sync-check.mjs` fails in the hygiene gate.
- Not verified: #149's comments, labels and links, and mission 014 / PR #150. GitHub cannot be reached from this
  session. Record 025 is reserved by another lane, so this record is 026.
