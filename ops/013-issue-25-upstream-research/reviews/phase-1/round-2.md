---
phase: 1
round: 2
reviewer: reviewer-renata
verdict: approved
base: fdf191a5c3c6c2bf2a29da64ba45e68d2c20ed38
head: 1ccba3e3ddca636b4bef2b6ad5420648740a337c
tdd_check: exempt
lenses: [docs-hygiene]
---

# Phase 1 review, round 2

Candidate: `58ec016`. The report fix is in `3063218`, and `58ec016` adds only the fix note. HEAD `1ccba3e` adds only
the refreshed `tdd-check.json`, so the code at the candidate and at HEAD is the same. Every check below ran on HEAD
`1ccba3e`.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R2-01 | note | ops/013-issue-25-upstream-research/op.md:7, ops/013-issue-25-upstream-research/approvals.md:7, triage/013-issue-25-upstream-research.md:13 | `npm run hygiene` still fails on `1ccba3e` with the same 3 `private-repo-ref` findings as in round 1 (R1-02). None of them is in a file this phase changed: all three lines were present at the base `fdf191a`, and `git diff fdf191a..HEAD` does not touch those files. The operator has accepted this gap in writing as a known dependency on triage 011. The acceptance reached this review through the calling agent, worded as "operator acceptance relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-21". The findings are expected to clear once triage 011 lands and the landing pass merges main. The acceptance is not recorded in this op's `approvals.md`. | Phase 1 needs no change. At landing, `npm run hygiene` must pass after main (with triage 011) is merged. If the landing pass still shows these findings, they are blocking there. If there is a gate for recording this acceptance in `approvals.md`, record it there. |

## Contract fidelity

The five deliverables of the triage record and T001 were confirmed in round 1 (`round-1.md`, "Contract fidelity").
Since round 1 the round-1 fix changed only `docs/research/025-phase-4-upstream-status.md` (`git diff e68517f..58ec016 -- docs/`),
and I reread every changed hunk:

- **Baseline, "Issue numbers" bullet (lines 19-21):** it defines `spec-kitty#N` and `spec-kitty-events#N` as the
  `open-kitty` trackers and says a bare `#N` is a studio issue. I listed every remaining bare `#N` in the report.
  Line 35 is the quoted runbook row, which the bullet covers. Every other bare number is a studio issue or PR: #18 and
  #20 to #25 as in round 1, #49 (the closed studio PR that re-pinned to `service-v0.1.0-rc.5`) and #51 (the open
  studio re-pin issue), both confirmed through the studio API.
- **Renamed references (lines 29-39):**
  - The citation `ev:docs/guides/service-cutover-runbook.md:434-449` now covers the mapping row, which is line 449 in
    the `ev` clone at `174aec19`.
  - The inaccurate "two other rows" sentence is gone. The two independent sources say what the report claims:
    `brownfield-scout.md:124` says the Java half of core 6195 "moved to events#155", and `service-release-assets.md:15`
    says `command-cli-<ver>-linux-x64` is the "GraalVM native executable of the write service (#156)".
  - The report cites these lines but does not quote them, so it adds no personal names.
- **§1, §3, §4, §5:** the changes only add namespaces. No status, evidence or effect changed. Each namespaced number
  matches the tracker that the round-1 spot-check placed it in.
- **§8 draft body:**
  - Line 199 now reads `open-kitty/spec-kitty#5529`, `#957`, `#706` and `#3840` in full. Lines 211 and 219 read
    `open-kitty/spec-kitty-events#157`.
  - No unqualified `spec-kitty#N` or `spec-kitty-events#N` is left in §8 (checked by grep over lines 161-220).
  - The remaining bare numbers in the draft (#18, #20 to #25) are studio issues, which is correct for a studio issue
    body.

**Scope:** `git diff fdf191a..HEAD --name-only` lists the report, `tasks.md` and the phase's review evidence only. It
changes no code, no `contracts/` file and no GitHub state.

**Docs-hygiene lens:**

- The report has no sandbox, home or temporary path (checked by grep).
- The report has no personal data.
- `check-hygiene.mjs` reports no finding in the report or in any file this phase changed.
- The bare-number problems of R1-01 and R1-04 are fixed.
- The wording is plain.

## Test quality

`tdd_check: exempt`, kind `docs-only`. The committed `tdd-check.json` was written for `58ec016`, not HEAD, so I reran
`.specify/extensions/story/scripts/tdd-check.sh 1` on HEAD `1ccba3e`. It returned `exempt` with `problems: []`, and
the refreshed file is committed with this review. The exemption is justified because the phase changes only Markdown,
and no test could observe a behaviour. No test was added or changed. The round-1 fixes are wording and citation
changes, so no `fix-1` red commit is needed.

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` | `1ccba3e` | `exempt`, `problems: []` |
| `npm run hygiene` (`sync-check.mjs` then `scripts/check-hygiene.mjs`) | `1ccba3e` | **fail, accepted by the operator (R2-01).** sync-check passes. check-hygiene reports exactly 3 `private-repo-ref` findings, at op.md:7, approvals.md:7 and triage/013…md:13. All three predate the base, none is in a file this phase changed, and none is in the report. |
| Citation check of R1-03 against the `ev` clone at `174aec19` (runbook 434-449, `brownfield-scout.md:124`, `service-release-assets.md:15`) | `1ccba3e` | pass |
| `service-v0.1.0-rc.5` peels to the pin (`contracts/spec-kitty/PIN.json` sha `c4ae9879…`) | `1ccba3e` | pass |
| Bare-number scan of the report: every bare `#N` classified, and no unqualified upstream ref in §8 | `1ccba3e` | pass |
| Studio API reads of #49 and #51 (state and title) | `1ccba3e` | pass: #49 is a closed PR that re-pinned to rc.5, and #51 is an open re-pin issue |
| Rust, TypeScript and script test suites | - | not run: nothing they cover changed (docs-only diff) |

## Earlier findings

- **R1-01 (blocking): resolved.**
  - Line 199 of the draft qualifies all four upstream refs as `open-kitty/spec-kitty#…`.
  - Lines 211 and 219 use `open-kitty/spec-kitty-events#157`.
  - A grep over §8 finds no unqualified upstream ref.
- **R1-02 (blocking): resolved by operator acceptance, not by a code change.**
  - The hygiene gate still fails with the same 3 findings, all outside this phase's diff.
  - The operator accepted the gap in writing as a dependency on triage 011 (relayed by the orchestrator, 2026-12-21).
  - This is option (b) of R1-02. It is carried as note R2-01, to be cleared at landing.
- **R1-03 (note): resolved.** The report now cites `:434-449`, quotes the line-449 row and gives the two independent
  sources. I confirmed both sources in the `ev` clone.
- **R1-04 (note): resolved.** The "Issue numbers" convention bullet was added, and the upstream numbers outside the
  draft are namespaced.
