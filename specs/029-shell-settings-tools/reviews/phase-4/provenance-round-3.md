# Phase 4, round 3: provenance of the findings

Written by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck at the operator's instruction, 2026-12-31.

- OP-01 and OP-02 (test duplication) are the operator's choice: "Refactor tests" over a SonarCloud duplication exclusion.
- OP-03 (the hygiene CI failure: scripts/manifest-rules.mjs imports `typescript`, which the hygiene job does not install) was found by the orchestrator on CI run 53048957861. The operator sends it to remediation in this round ("Include OP-03"), so it is in scope for the fix. The agreed fix moves scripts/check-manifest.test.mjs out of `test:scripts` and onto the end of `manifest:check` (package.json only, no ci.yml change).

This file is separate from round-3.md so that round stays unmodified after its commit. A first version of this note was added to round-3.md itself (3c2808bc on claude/029-shell-settings-tools), which the review-integrity check rejects. That branch is superseded by claude/029-shell-settings-tools-2, cut from eb365ded.
