---
verify: 2
input_digest: sha256:50c4442a4f3fd5551ca3c0910f8aefca794fbfad3e85e2b73c5c454ae61d9022
---

# Squad round 2: verify 2

Re-verified against the artifacts after the later amendments (ARCH-001/FR-019 and D12 bound, ARCH-007, ARCH-008,
analysis C1, E10, L10). Those amendments add a bounded browser tool run, a tool `cause` (`timeout`) and the real-tree
limit; none of them reverts or contradicts a round-2 fix.

| ID | Status | Reason |
|----|--------|--------|
| PLAN-ARCHITECTURE-2-001 | resolved | plan.md D11 (:419-423) still has `countBase` judge a suite with files and tools in parts (files under `<suite>` when any gave 2, each 2-tool under `<suite>.<tool>`, counted only when every part that gave 2 is accepted) with the four recorded-result cases, kept in Phasing 2 (:676); data-model.md (:69) and contracts/exit-mapping.md "tdd-check base run" (:37) match. The new refusal of a `timeout` tool record (D7, D12) only adds a refused case; `gates` is not bounded, so the parts rule is unaffected. |
| PLAN-ARCHITECTURE-2-002 | resolved | Option (a) holds: spec.md FR-018 (:590) covers the gate self-tests (the `gates/**/*.selftest.ts` files the config includes, importer relative to the repository root); plan.md D7 (:304-310) lists `node.gates` with its test files and no browser condition, and the new "no tool `cause`" condition is stated for browser tools only; contracts/exit-mapping.md (:32-33) and Phasing 3 (:690-692) match. |
| PLAN-ARCHITECTURE-2-003 | resolved | plan.md D4 "Common invocation" (:239-246) still gives every vitest tool the JSON report, the story reporter as second `--reporter` and `STORY_VITEST_UNHANDLED`, with a missing record 2 and per-tool recorded cases; D2 (:156-159), D11 (:409) and contracts/story-suites.md (:16) refer to it. The added D12 bound wraps the browser tools' invocation without dropping any part of it; a timed-out or interrupted tool's record is not read and the tool is 2 (D12, data-model.md), consistent with the missing-record rule. |
| PLAN-ARCHITECTURE-2-004 | resolved | Option (a) holds: plan.md D5 "Suites a caller adds" and "No tool ran" (:272-282), the runner check accepting `STORY_TEST_REQUIRED` or `STORY_TEST_SUITES` (contracts/story-suites.md :82-88, data-model.md :19-28, spec SC-003 :660), and `STORY_TEST_NODE_FILES` never running `gates` with a log line (data-model.md :28, D2). A timed-out tool counts as a tool that ran and is 2, so the no-tool-ran rule and D12 do not conflict. |
| PLAN-FRESH-2-002 | resolved | Option (a) holds: plan.md D2 "Hand runs" (:166-167) runs mission-shell `unit` only when `STORY_TEST_ONLY` or `STORY_TEST_SUITES` names `mission-shell`, logged otherwise, so the msCase cases keep 0 and 1; D10 "`browser-shell-pkg/` while #203 is open" (:393) keeps the fixture's own config with no svelte plugin and its red start test; contracts/story-suites.md (:20-21), data-model.md (:27) and quickstart step 2 match. |
| PLAN-FRESH-2-003 | resolved | plan.md D3 rule 1 (:198) still says `mission-ui` is in `suites` exactly when `browser["mission-ui"]` is non-empty, as the contract says; Phasing 2 (:669) has US5 scenario 9 assert it. |
| PLAN-FRESH-2-005 | resolved | plan.md § Effect on other lanes (:523-530) still states that every node-suite flow run in any lane needs `STORY_BROWSER_CACHE` or `PLAYWRIGHT_BROWSERS_PATH`, that without one the real-browser fixture tests fail and the node suite is not green, and the per-worktree cost from each phase's `test:story-flow` time (N + 3 per `tdd-check`); the D9 known-limitation bullet (:355-360) and quickstart (:21-22) say the same. |
