# Studio delivery waves

Drafted 2026-12-21 by the orchestrator from the open issues on that date. Each wave starts when its entry condition holds. The lanes inside a wave run in parallel as separate sub-sessions through `/ocelle-run` (once #47 lands), and each lane touches its own paths so they do not conflict.

**ETA basis.** Times are working days of agent time. They assume three to four lanes in parallel and operator merge go-aheads on the same day. Observed so far: an op-sized PR (#43, #48, #49) took about half a day including independent review; a governance-sized one (#47) about 1.5 days. Missions with a spec check and plan squad take longer than ops. Operator-bound steps (design review, settings) are marked and are not in the ETA.

## Wave 0: finish the foundation (in flight). ETA 1–2 days

| Lane | Issues | State |
|---|---|---|
| Governance | #41 (PR #47) | Review fixes in; adding `ocelle-run`/`ocelle-land`, then re-review and operator go-ahead |
| Vendoring | #8 (M8) | Vendoring ocelle-components `ca11119`; reactivates install-dependent gates |
| Repo setup | #4 (CODEOWNERS, then main ruleset after the flake fix), #5 | Operator: secret scanning and push protection (#5), creating the ruleset (#4) |

## Wave 1: the first governed changes (after #47). ETA 2–3 days

| Lane | Profile | Issues |
|---|---|---|
| Specialists | Ivan | #52: `rust-randy` first, then path routing and the scorecard |
| Rust | Randy (once in) | kitty-core flaky test, #31 kitty-core follow-ups, #27 workspace checks, the crate rename from #6 (`kitty-core` → `studio-core`, `kitty-stub` → `studio-stub`) before the hosts build on it |
| Contract | Ivan | #26 temp-dir leak, #51 contract follow-ups |
| Shell | Ivan (Sven later) | #28, #30 mission-shell tests and follow-ups (needs the mission-shell gates back from #8) |
| Docs | Ivan, docs-only class | #3 licence, README, CONTRIBUTING, SECURITY, CODE_OF_CONDUCT, templates |

## Wave 2: Ocelle foundation and hosts (after #8 and the crate rename). ETA 4–6 days

| Lane | Profile | Issues |
|---|---|---|
| Ocelle base | Lilly (#52 lands her first) | #9 tokens and no monospace, #10 element swaps, #13 gap swaps (pill tag, status indicator, metric now exist upstream) |
| Desktop host | Randy | #20 Tauri 2 app over studio-core |
| Dashboard host | Randy | #21 loopback axum proxy and same-origin bundle |
| Spec Kit core | Ivan / Randy | #33 read model, contract and client port, then #34 Rust reader and watcher, #35 project-kind detection in the shell |

## Wave 3: screens on Ocelle and Spec Kit screens (after #10, #20 and #21). ETA 6–9 days

| Lane | Profile | Issues |
|---|---|---|
| Data display | Lilly | #11 facts, empty state, progress, data table, event timeline; folds in #29 where it touches the same screens |
| Navigation | Lilly | #12 breadcrumbs, segmented choice, workflow board and lanes |
| Shell frame | Sven | #14 mission shell on the Ocelle app frame |
| Hosts on Ocelle | Randy | #15 tokens, fonts, CSP and engine minimums in both hosts |
| Spec Kit screens | Lilly | #36 features, #37 documents in the artifact viewer, #38 tasks board, #39 workflow runs and gates, #40 compatibility and fixtures (built on Ocelle directly) |
| Docs | docs-only | #16 charter, gates and docs for Ocelle |
| Real service (rc.5) | Randy | #22 rewritten (triage 025): hosts on mission-status read service rc.5, after 005 → 006 → 016 ∥ 017; closes #18 with it |

The `sk-` → `studio-` rename (#6) happens screen by screen inside these lanes. mission-ui gates come back screen by screen.

## Wave 4: finish Ocelle and Phase 1 (after wave 3). ETA 3–5 days, plus operator design review

| Lane | Issues |
|---|---|
| Quality | #17 visual baselines, accessibility, forced colours; every mission-ui gate active again |
| CI | Sonar moves to CI with Rust and TS coverage (SONAR_TOKEN is an org secret); CI performance report (median and p95) |
| Closures | #7 Ocelle epic, #19 Phase 1 (once screens run in both hosts against the stub), #32 Spec Kit epic, #1 setup epic |
| Phase 3a | #24 design-phase driver (unblocked part), split into missions |

## Parked: waits on upstream or a release

| Issue | Waits on |
|---|---|
| #22 v13 migration (new issue; rc.5 work moved to wave 3) | open-kitty/spec-kitty-events v13 release and Events 13 ledgers in Core |
| #23 Phase 2 governance awareness | upstream prerequisites (spec-kitty#5533 reference stale; re-check against open-kitty) |
| #24 Phase 3b WP loop and launcher | spec-kitty#5781 and #5815 |
| #25 Phase 4 | Phase 0 hosts and the Phase 3 driver |
| #50 vendored Ocelle → npm | `@ocelle/*` published |
| #6 publishing decision | release 2 planning (operator) |

## Total

Waves 0–4 take about 16–25 working days of agent time, plus the operator's design review in wave 4. Adding lanes speeds this up less than it seems: Lilly's lanes in wave 3 all touch mission-ui and share its visual baselines, so they cannot all merge at once.


**Update 2026-12-27.** Upstream moved to open-kitty/spec-kitty; the mission-status read service lives in open-kitty/spec-kitty-events (rc.5 pinned; v13 unreleased, EUPL-1.2 from 27 Dec). Operator split #22 (triage 025): rc.5 work in wave 3, v13 migration parked; licence review before any re-pin past rc.5.
