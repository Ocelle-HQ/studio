---
triage: 013
issues: [25]
decision: op
class: docs-only
areas: [docs-hygiene]
target: "-"
in_scope: [25]
out_of_scope: [18, 22, 24, 51, 61]
semver: none
spec_prompt: "Research op for #25 (triage 013): write one committed Markdown report that settles, item by item, what #25's outcomes 4a and 4b, upstream dependencies, open decisions and split triggers still need against what open-kitty/spec-kitty and open-kitty/spec-kitty-events (pinned in contracts/spec-kitty/PIN.json) have done, moved or made obsolete, each verdict cited, ending in a draft rewrite of #25's body; no code, no re-pin, no GitHub edits."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-21T16:36:31Z
---
# Triage 013: What is still open in #25 (Phase 4 epic) after recent upstream Spec Kitty changes

## Issues read

- **#25** "Epic: Phase 4, mission from intent, fleet depth and learning" (open, label `epic`, no comments, no
  sub-issues, no linked pull requests; written 2026-11-26 and not updated since). It lists:
  - outcomes **4a** (fleet board from overview plus SSE, desktop notifications for `for_review` and `blocked`,
    decision-required notifications once served, a compatibility panel over every pin) and **4b** (intent composer
    over dry-run routing, `intake`, `specify` and `interview-record`; retrospective, mission-review report and
    acceptance-history viewers; cross-mission retrospect summary; new Lit screens);
  - **upstream dependencies**: spec-kitty #5529, #957, #5528 (decision signal), #4676, #5122, #706, #5782;
    background refs #3840, #2521;
  - **four open decisions** (mission-type recommendation, decision notifications, agent-session monitor placement,
    retrospective read path) and **three split triggers** (4a after #22, 4b after Phase 3a, decision notifications
    on their own).
- Operator note (2026-12-21): start a research effort to see what of #25 is really still there, because Spec Kitty
  changed a lot lately and some of the work may have moved or be done.
- Orchestrator context: the deliverable is research only, a committed report ending in a draft rewrite of #25's
  body; no product code, no contract re-pin, no edit to #25.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #18 | epic (open) | depends-on | #25 depends on the Phase 0 hosts; the report cites its state, does not change it. |
| #22 | issue (open, blocked) | split trigger | 4a splits once #22 has the real overview and events; the report checks whether that trigger is now met or nearer. |
| #24 | epic (open) | sibling | 4b reuses the Phase 3 design driver; the agent-session-monitor decision sits between #24 and #25. Read-only here. |
| #23 | epic (open) | sibling | The governance digest in the 4a compatibility panel comes from Phase 2. |
| #51 | issue (open) | adjacent | Contract re-pin cue and lane-weight pin; any re-pin the report finds necessary goes there or to a new issue, not to this op. |
| #49, #48 | PRs (merged) | evidence | Re-pinned the contract to `open-kitty/spec-kitty-events` tag `service-v0.1.0-rc.5` and pointed drift at `open-kitty/spec-kitty`; the report's baseline. |
| #61 | issue (open) | process | Triage numbering across parallel branches; this record uses number 013 as assigned by the orchestrator. |
| `contracts/spec-kitty/PIN.json` | vendored pin | evidence | Pin at `c4ae987…` (2026-12-17). The vendored tree already holds artifact listing and content paths, `ops/invocations` and `drift`; `paths/events.yaml` still says decision-point rows are not forwarded. |
| `kitty-specs/` | history | none | Pre-Spec-Kit missions; no Phase 4 work found there. No `specs/`, `ops/` or earlier `triage/` records exist on this branch. |

## Decision and class

**Decision: `op`, class `docs-only`, area `docs-hygiene`, semver `none`.**

- The deliverable is one Markdown report: no code, no configuration a tool reads, no contract change, no public
  surface. This matches `docs-only`, and `tdd-check.sh` can verify it mechanically (only `.md` or `docs/` files
  change).
- It is bounded: one issue, a fixed checklist (two outcomes, seven upstream dependencies, four open decisions, three
  split triggers, plus the "What changed" claims), one phase.
- There is no design question for the op itself. The open decisions of #25 are **reported with evidence and options**,
  not decided. The report does not settle them; they stay with the operator.
- The operator's note says "research mission". In this flow a mission is for new behaviour, public surface or a design
  question, and none of those is in scope here. That is why this record proposes an op. If the operator wants the
  report to settle #25's open decisions too, or to re-plan Phase 4, that is a design question, and the heavier route
  is `mission`/`architectural`. The operator can reject this record at the gate for that reason.

## Scope

In scope (#25), as one report, for example `docs/research/025-phase-4-upstream-status.md`:

1. For each item of #25 (each "What changed" claim, each 4a/4b outcome bullet, each upstream dependency, each open
   decision, each split trigger), a verdict: **still needed**, **done upstream**, **moved** (to where), **obsolete**,
   or **unknown**. Each verdict has a cited source: an upstream issue, PR, release, tag or commit in
   `open-kitty/spec-kitty` or `open-kitty/spec-kitty-events`, or a path in the vendored contract.
2. Every `spec-kitty/spec-kitty#N` reference mapped to its current `open-kitty/spec-kitty` location and state.
3. The newest upstream `service-v*` release compared with the pin. The report only *records* whether a re-pin would be
   needed for any #25 item.
4. For each open decision, what upstream now offers that changes the options, with the options restated. No choice is
   made.
5. A draft rewrite of #25's body, inside the report, for the operator to apply.

Out of scope: product code, screens and hosts; any change under `contracts/` (re-pin goes to #51 or a new issue);
editing, commenting on, labelling or splitting #25 or any other issue; the work of #18, #22, #24, #51 and #61.

## Risks and open questions

- **Upstream access.** This triage session could not read `open-kitty/spec-kitty` or `open-kitty/spec-kitty-events`
  (the API and web both returned 403), so no upstream state is confirmed in this record. The implementing session
  needs read access to both repositories. If it cannot get access, it must mark the affected items **unknown**, never
  guess, and report the blocker.
- **Renamed references.** The issue cites `spec-kitty/spec-kitty#N`. After the move to `open-kitty`, numbers may have
  been transferred or renumbered. The report must confirm each mapping and not assume it.
- **Moving target.** Upstream is changing quickly. The report states the upstream commit or date it was checked
  against, so that its verdicts can be re-checked later.
- **Drift toward decisions.** Restating options must not turn into choosing one. If the evidence makes an open decision
  moot, the report says so and leaves it to the operator to close it.
- **Report location.** Any path ending in `.md`, or under `docs/`, keeps the docs-only check green. The redactor must
  run over any quoted command output.
