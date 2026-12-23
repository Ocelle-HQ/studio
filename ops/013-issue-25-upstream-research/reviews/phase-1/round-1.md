---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: fdf191a5c3c6c2bf2a29da64ba45e68d2c20ed38
head: 93adb7b6cd006efe213beff787efbbe0865e4bc7
tdd_check: exempt
lenses: [docs-hygiene]
---

# Phase 1 review, round 1

Candidate: `ce67367` (the report), HEAD `93adb7b` (adds only `tdd-check.json`). The code at both is the same; every
check below ran on HEAD `93adb7b`.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | docs/research/025-phase-4-upstream-status.md:190 | The draft rewrite of #25's body is meant to be pasted into a studio issue as written, but it names upstream issues with bare numbers: "#5529 (overview and events), the artifact half of #957, #706 (`intake --clear`) and #3840 (dry-run)". In a studio issue body a bare `#N` means studio issue N, so these links would point at the wrong tracker, now or once studio reaches those numbers. The current #25 body qualifies every upstream issue (`spec-kitty/spec-kitty#N`), and the rest of the draft does too (lines 186-189). This breaks the docs-hygiene lens ("no ... bare legacy issue numbers"; plain, accurate wording) and the repository's rule that a bare `#N` taken from another tracker must carry a namespace (`scripts/hygiene/rules.mjs:130-138`). | Qualify the four refs as `open-kitty/spec-kitty#5529`, `#957`, `#706` and `#3840` in full. Also write `spec-kitty-events#157` at lines 202 and 210 as `open-kitty/spec-kitty-events#157`, which GitHub links, as line 186 already does. |
| R1-02 | blocking | ops/013-issue-25-upstream-research/op.md:7, ops/013-issue-25-upstream-research/approvals.md:7, triage/013-issue-25-upstream-research.md:13 | The `npm run hygiene` gate fails on HEAD `93adb7b` with 3 `private-repo-ref` findings. None of them is in a file this phase changed: `git diff fdf191a..HEAD` touches none of the three lines, and all three were already present at the base. The caller says these are a known dependency that clears when triage 011 lands on main. That statement came from an agent, and no written acceptance from the operator is on record in this op. The skill says a failing check is blocking, so it is recorded here. The phase's implementer cannot fix it. | One of these: (a) land the triage 011 fix (or rebase onto it) so that `npm run hygiene` passes, or (b) have the operator accept this gap in writing for this op (for example as a row in `approvals.md`), so that the next round can record the check as failing for an accepted reason. Do not change the report for this finding. |
| R1-03 | note | docs/research/025-phase-4-upstream-status.md:27-30 | The citation `ev:docs/guides/service-cutover-runbook.md:434-448` stops one line short. The row that maps 5528 and 957 to events #157 and #158 (`6195, 6676, 5528, 957, 6609 (split) \| #155, #156, #157, #158, #159`) is line 449. Line 30's "Two other rows confirm the order: 6195 maps to #155 and 6676 to #156" is inaccurate, because those are the same row. Independent confirmation does exist: `ev:kitty-specs/write-service-cutover-readiness-01M70THX/research/brownfield-scout.md:124` (6195 Java half to events#155) and `ev:kitty-specs/events-domain-services-home-01M64MSB/contracts/service-release-assets.md:15` (#156 is the command-cli native build, which matches 6676). | Cite `:434-449` and either drop the "two other rows" sentence or cite the independent sources. |
| R1-04 | note | docs/research/025-phase-4-upstream-status.md:37, 40, 44, 50, 79, 85 (and others) | Outside the draft, the evidence columns mix bare upstream numbers (`#3840`, `#5846`, `#5533`, `#6164`, `#8039`, `#8241`, `#8219`) with bare studio numbers (`#18`, `#20`-`#24`, `#49`, `#51`), and nothing tells the reader which is which. The baseline section defines `spec-kitty#N` for the dependency table only. In a repository Markdown file nothing is linked wrongly, but a reader cannot tell the trackers apart. | Namespace the upstream numbers (`spec-kitty#N`, `spec-kitty-events#N`), or add one sentence to the baseline section saying that a bare number inside a `CL:` or `core:`/`ev:` citation is upstream's. |

## Contract fidelity

The triage record (`triage/013-issue-25-upstream-research.md:66-82`) and T001 ask for five things. All five are present:

1. **A verdict and citation for each item of #25.** I compared the report with the live body of #25 (`gh api repos/Ocelle-HQ/studio/issues/25`, state open, last updated 2026-11-26). Every "What changed" claim (§1, 13 rows), every 4a and 4b outcome bullet (§2 and §3), the seven dependencies plus the background refs #3840 and #2521 (§4), the four open decisions (§5) and the three split triggers (§6) has a status, evidence and an effect.
2. **Mapping of renamed references.** The `spec-kitty/spec-kitty#N` to `open-kitty/spec-kitty#N` mapping is argued from `core:pins/README.md:22` (confirmed: the organisation moved on 2026-12-15) and from an upstream citation of `open-kitty/spec-kitty#8366` (confirmed in `ev:docs/changelog/unreleased-service/361-readme-core-resolution.md:8`). The split of 5528 and 957 into events #157 and #158 is confirmed at runbook line 449 (see R1-03).
3. **Newest `service-v*` release against the pin.** `git ls-remote --tags` on spec-kitty-events lists `service-v0.1.0-rc.1` to `rc.5` only. `rc.5` peels to `c4ae9879…`, which matches `contracts/spec-kitty/PIN.json`. `git diff service-v0.1.0-rc.5..174aec19 -- contracts` is empty, as the report claims. The report says no re-pin is needed and points any future re-pin at #51. Nothing under `contracts/` changed.
4. **Options for each open decision, without a choice.** §5 restates the options and makes no decision. The claim that "drop it" is no longer possible rests on `design_phase.py:173` (`--mission-type` is `typer.Option(...)`, required), which I confirmed. It is stated as a constraint, not a ruling.
5. **A draft rewrite of #25's body.** §8 exists. R1-01 applies to it.

**Spot-checked citations.** I checked these against the upstream clones at `eacde182` (core) and `174aec19` (ev), and against the studio tree. All matched what the report says unless noted.

- **Core code:**
  - `executor.py:720-741` (dry run writes nothing), `:257-275` (payload fields), `:115-116` (advisory model-routing recommendation);
  - `router.py:194-197`; `intake.py:240-252`; `design_context.py:16-53` (`--policy` is enforced at runtime with `POLICY_METADATA_REQUIRED`, not by Typer, but the report's "required" holds);
  - `orchestrator_api/commands.py:426, 636-640, 646`; `envelope.py:321-325` (2.0.0); `context_contract.py:40` (1.4.0);
  - `retrospective/writer.py:129-133, 160-181`; `review/_report.py:30`; `retrospective/cli.py:55-62, 186-190`;
  - `mission_type.py:1810-1818`; `mission_metadata.py:114, 1132`; `acceptance/__init__.py:1792`; `consolidation/drivers.py:19-20, 328`; `consolidation.py:1184-1300` (no git call found);
  - `decision.py:919-930`; `cli/commands/agent/__init__.py:31`; `decisions/store.py:75-83`.
- **Core documents:**
  - `pins/README.md:22, 35-38`; `pins/read-service.source.yaml:10-25` (rc.5 has a macos-arm64 native and no macOS x64);
  - ADR 2026-10-29-1 lines 129-133; `route-inventory.md:12`; the Charter guide, lines 15-18 and 104-106.
- **Core changelog (`CL`):**
  - the section boundaries in the baseline (rc9 25-549, rc8 550-959, rc7 960-1070, rc6 1071-1220, 3.2.6 1848-2978) and the empty Unreleased section;
  - lines 39, 42, 113, 127, 133, 344, 372, 375, 607, 918, 1067, 1085, 1086 and 1898 (1898 names #3840 and the `--dry-run` WP01).
- **Upstream tracker index:**
  - `16-tracker-triage.md:10` (1,307 issues);
  - CSV row 350 (4676, "stale or unclear", PR #7707, repro-needed);
  - membership by number: 957, 5528, 4676, 5122, 706, 2521 and 5782 are in the index; 5529 and 3840 are not, as the report says.
- **Events repository (`ev`):**
  - `service/README.md:5, 9-26, 173, 186`; `running-the-service.md:32-36, 171-172`; `CHANGELOG.md:13`;
  - the changelog fragments 341, 352, 361 and 8177;
  - `ArtifactNameRule.java:15` (I read the whole rule: no dot segments, an allowed extension, and no credential stem. `retrospective.yaml`, `mission-review-report.md`, `meta.json` and `decisions/index.json` all pass, which supports the report's inferences, labelled as untested);
  - `StatusRecordNames.java:11`; `OutOfScopeRoutesTest.java:19-23`, unchanged since `rc.5`.
- **Studio:**
  - `contracts/spec-kitty/mission-status/paths/events.yaml:27-39, 65-66`; `openapi.yaml:4`; `schemas/MissionHead.yaml:158-166`, `Project.yaml:15`, `ArtifactKind.yaml:4-10`, `StatusTransitionEvent.yaml:18-19`;
  - `crates/kitty-core/src/discovery.rs:57-58`; `supervisor/process.rs:73-77`.
- **Studio issue states:** through the API, #18 is open with 7 sub-issues; #22 is open with the labels `blocked` and `hosts`, no comments and no sub-issues; #24 is open with no sub-issues. These match §4 and §6.

The upstream issue states are honestly limited to the 2026-11-28 index, and the report says the GitHub API for `open-kitty`
could not be reached. That matches the triage's instruction ("mark unknown, never guess").

**Scope:** the diff since the base touches only `docs/research/025-phase-4-upstream-status.md`, `tasks.md` (T001 ticked)
and the phase's review evidence. It changes no code, `contracts/` or GitHub state.

**Docs-hygiene lens:**

- No sandbox, home or temporary path appears in the report.
- No personal data appears. The former repository name is paraphrased at line 134 ("by the repository's former name").
- Wording is plain.
- Bare numbers: R1-01 and R1-04.

## Test quality

`tdd_check: exempt`, kind `docs-only`. `tdd-check.json` was written for `ce67367`, not HEAD, so I reran
`.specify/extensions/story/scripts/tdd-check.sh 1` on HEAD `93adb7b`. It returned `exempt` with no problems. The
exemption is justified: the phase adds one Markdown report and the op's records, and no test could observe a
behaviour. The phase adds or changes no test.

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` | `93adb7b` | `exempt`, `problems: []` |
| `npm run hygiene` (`sync-check.mjs` then `scripts/check-hygiene.mjs`) | `93adb7b` | **fail**: sync-check passes; check-hygiene reports 3 `private-repo-ref` findings, at op.md:7, approvals.md:7 and triage/013…md:13, none in a file of this phase (R1-02) |
| Citation spot-check against the upstream clones (core `eacde182`, ev `174aec19`, tag `service-v0.1.0-rc.5`) and the studio tree | `93adb7b` | pass, except R1-03 |
| Coverage check against the live #25 body (`gh api repos/Ocelle-HQ/studio/issues/25`) | `93adb7b` | pass |
| Rust, TypeScript and script test suites | - | not run: nothing they cover changed (docs-only diff) |

## Earlier findings

None. This is round 1.
