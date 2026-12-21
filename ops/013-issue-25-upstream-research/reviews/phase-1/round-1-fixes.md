# Phase 1, round 1 fixes

Fix commit: `3063218` (tested candidate). Every finding is non-behavioural (wording and citations in a Markdown
report of a docs-only op), so no red test was written; the op is exempt from red/green (`docs-only`).

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | fixed | none: docs wording | `docs/research/025-phase-4-upstream-status.md` §8: the four refs in "Done, so no longer a dependency" are `open-kitty/spec-kitty#5529`, `#957`, `#706` and `#3840` in full; both `spec-kitty-events#157` in the open decisions and split triggers are `open-kitty/spec-kitty-events#157` |
| R1-02 | unresolved-pending-operator: outside the implementer's scope. The three `private-repo-ref` findings are in `op.md:7`, `approvals.md:7` and `triage/013-issue-25-upstream-research.md:13`, which this fix does not touch. It needs the triage 011 fix on this branch or the operator's written acceptance (review option a or b). | none | not changed |
| R1-03 | fixed | none: citation | Baseline, "Renamed references": cites `ev:docs/guides/service-cutover-runbook.md:434-449`, quotes the row at line 449, and replaces "two other rows" with the two independent sources (`brownfield-scout.md:124` for 6195 to #155, `service-release-assets.md:15` for #156 as the `command-cli` native build) |
| R1-04 | fixed | none: docs wording | Baseline gains an "Issue numbers" bullet (`spec-kitty#N`, `spec-kitty-events#N`, bare `#N` is studio). Every upstream number outside the draft is namespaced: §1 (3840, 4676, 7707, 5846, 5529, 957, 5533, 6164), §3 (5782), §4 (events 157, 158, 169; core 8039, 8241, 8219), §5 (events 157) |

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `npm run hygiene` | `3063218` | fail, only the 3 `private-repo-ref` findings of R1-02 (unchanged from round 1); no finding in the report |
| Citation check of R1-03 against the `ev` clone at `174aec19` (runbook 434-449, `brownfield-scout.md:124`, `service-release-assets.md:15`) | `3063218` | pass |
| Scan for remaining bare upstream numbers in the report | `3063218` | pass: the only bare upstream numbers left are the quoted runbook row (line 35), which the new bullet covers |
