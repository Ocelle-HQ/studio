---
triage: 001
issues: [52]
decision: mission
class: governance-security
areas: [security, docs-hygiene]
target: "stack-specialist-implementers"
in_scope: [52]
out_of_scope: [31, 30, 9, 10, 11, 12, 13, 14]
semver: none
spec_prompt: "Stack-specialist implementer profiles (rust-randy, lit-lilly, svelte-sven) next to implementer-ivan, with test-first path-based routing in route-implementer.mjs, a sync-checked shared test-first contract, a review lens per stack, and a script-generated profile scorecard with a recurring-finding amendment rule and its guard rails, per #52 (body and operator comment) and triage 001"
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-21T15:39:16Z
---
# Triage 001: Stack-specialist implementer profiles with path-based routing

## Issues read

- **#52** "Governance: stack-specialist implementer profiles with path-based routing" (open, label `setup`, no parent,
  no sub-issues, no linked pull request). Operator decision of 2026-12-21, follow-up to #41 and PR #47. The body asks
  for three implementer profiles next to `implementer-ivan` (the default): `rust-randy` (`crates/**`,
  `apps/desktop/src-tauri/**`, `apps/dashboard/server/**`), `lit-lilly` (`packages/mission-ui/**`) and `svelte-sven`
  (`packages/mission-shell/**`). Rules: routing is a script chosen from the paths a phase's tasks touch (one
  specialist's paths only: that specialist; mixed or unmatched: Ivan); Ivan's test-first contract is carried verbatim
  by every specialist and sync-check fails on drift; `reviewer-renata` stays the only reviewer, each stack gets a
  review lens, no implementer approves its own work; delivered through `/ocelle-run` once PR #47 lands.
- **#52, operator comment (2026-12-21)** widens the scope: a script that measures each implemented phase from the
  flow's own records (profile, review rounds to approval, findings by lens and category, red-first failures, commit
  count, post-merge signals such as reverts, follow-up fixes, CI reruns or flaky tests); a regenerated, never
  hand-edited `docs/governance/profile-scorecard.md` comparing each specialist with Ivan's baseline, with sample
  sizes; a rule that a finding category recurring for one profile in two or more phases makes the orchestrator open a
  reviewed governance change to that profile's stack section; and guard rails (metrics never relax a gate, lens or
  bound; reviewers do not see the scorecard while reviewing; a profile is judged only on phases routed to it; the
  shared contract changes only for all profiles at once).

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #41 | issue (open) | parent context | Installs the Spec Kit flow, the eight profiles and `/ocelle-run`; #52 extends that machinery. |
| PR #47 | pull request (open) | prerequisite | Carries the flow, `classes.json`, `sync-check.mjs` and `route-implementer.mjs`; #52 says it runs once #47 lands. |
| `ad59d2b` | commit (on #47's branch) | extended by this mission | Adds `tooling/speckit/bin/route-implementer.mjs`, the single routing point, which today always returns `implementer-ivan` and names #52 as its replacement; `sync-check.mjs` `PROFILE_ROLES` notes a stack-specialist role is added with #52. |
| `tooling/speckit/governance/classes.json` | file | extended | Has `frontend` (Lit and Svelte together) and `rust-host` lenses; #52 asks for a lens per stack. |
| #31 | issue (open) | related, out of scope | kitty-core follow-ups including test hygiene; the flaky `supervisor::tests::a_child_that_has_exited_beats_a_ready_future` (in `crates/kitty-core/src/supervisor/mod.rs`) is not named there. |
| #30 | issue (open) | related, out of scope | mission-shell follow-ups; a likely first `svelte-sven` phase. |
| #9 to #14 | issues (open) | sequencing only | The Ocelle migration; #52 asks that `lit-lilly` lands before it. Their work stays in their own triages. |
| `specs/`, `ops/`, `triage/` | directories | none | No spec, op or earlier triage record exists, so nothing to fold into. |

## Decision and class

**Decision: `mission`.** The issue and its comment hold several user stories (profiles and routing; the shared
contract and its drift check; per-stack review lenses; measurement and scorecard; the recurring-finding amendment
rule), add new surface to the flow (three profiles, a routing rule, a metrics script, a generated document) and carry
open design questions (below). That exceeds an op; no feature or op in progress covers it, so `fold` does not apply.

**Class: `governance-security`.** Every change lands in `.claude/agents/`, `.claude/skills/ocelle-run`,
`tooling/speckit/` (routing, sync-check, `classes.json`, a new metrics script), the installed `.specify/` copies and
governance docs: the flow itself and what decides who implements and how work is reviewed. The constitution (section
IX and Governance) routes such changes through a governance-security pull request with operator approval.

**Areas:** `security` (required by the class; `.claude/**`, `tooling/speckit/**`, `.specify/**`) and `docs-hygiene`
(profile prose, `docs/development-workflow.md`, `docs/governance/profile-scorecard.md`). No product runtime, contract
or workflow file is touched; `ci-perf` is not proposed because the metrics script reads CI history but changes no
workflow or gate. The operator may add it when approving.

**Semver: `none`.** Governance tooling only; no released package, contract or user-visible behaviour changes.

## Scope

In scope (#52 body and comment):

1. Profiles `rust-randy`, `lit-lilly`, `svelte-sven` in `.claude/agents/`, each with its stack section and Ivan's
   test-first contract verbatim; `implementer-ivan` stays the default.
2. `route-implementer.mjs` routing on the paths a phase's tasks touch, test-first with cases per specialist, mixed
   paths and unmatched paths; `/ocelle-run` and `/ocelle-land` keep delegating to it.
3. `sync-check.mjs` failing on drift of the shared contract section, proven by a plant; the profile-name rule
   (`PROFILE_ROLES`) admitting the specialists.
4. A review lens per stack in `classes.json` and `review-plan.mjs`; `reviewer-renata` stays the only reviewer, and
   no implementer profile approves its own work.
5. The measurement script, the regenerated `docs/governance/profile-scorecard.md` with sample sizes, the
   recurring-finding rule (two or more phases, one profile, one category) and the four guard rails.
6. Governance docs and `/ocelle-run` naming the routing.

Out of scope:

- The flaky kitty-core test fix: a separate `bug-fix` op that #52 routes to `rust-randy` once it exists. It has no
  issue of its own; #31 is the nearest. It needs its own issue and triage.
- #30, #9 to #14: their own work; #52 only fixes the order in which specialists become available.
- Any change to the constitution (see risks).

## Risks and open questions

1. **Prerequisite.** PR #47 is open and the constitution's ratification is pending its approval. This mission should
   not start before #47 lands; until it does, its own phases route to `implementer-ivan` (the specialists do not yet
   exist), which matches the routing rule.
2. **Size.** The comment roughly doubles the issue. One mission with prioritised stories (routing and profiles first,
   metrics and the amendment rule after) is proposed; the operator may instead split the measurement, scorecard and
   amendment rule into a second mission that depends on this one. Either way the scorecard has no specialist samples
   until specialists have run phases.
3. **Profile naming.** Profiles are `<role>-<name>` and `sync-check.mjs` checks the role. `rust-randy`, `lit-lilly`
   and `svelte-sven` put the stack in the role slot; the spec must say whether the role is the stack or a shared
   `implementer` role, without renaming the profiles the operator chose.
4. **Per-stack lenses.** The existing `frontend` lens covers Lit and Svelte together. The spec must decide whether to
   split it (`lit`, `svelte`) or keep it and add stack-specific checklists, and how `review-plan.mjs` and the
   `area_paths` follow.
5. **Guard rails that are procedural.** Constitution IX says the role separation is procedural, not a sandbox.
   "Reviewers do not see the scorecard while they review" and "no implementer approves its own work" can be enforced
   by what the orchestrator passes to the reviewer and by checks on review files, not by file access. The spec must
   state what is checked by a script and what rests on procedure and the operator.
6. **Post-merge signals.** Tracing a revert, follow-up fix, CI rerun or flaky test back to a phase needs a stable
   link from commits and pull requests to phases; reading CI history needs `gh` access and must not change GitHub
   state. The spec must define the attribution rule and what counts as "unknown".
7. **Opening a governance change.** The recurring-finding rule has the orchestrator open a governance change. That
   change must go through triage, review and operator approval like any other, and must never be self-approved; the
   spec must keep the metrics from relaxing any gate, lens or bound (the comment's first guard rail).
8. **Shared contract changes.** "The shared test-first contract changes only for all profiles at once" must be
   enforced by the same sync-check drift rule, so an amendment that edits one profile's copy fails.
