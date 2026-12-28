---
phase: 6
round: 1
reviewer: reviewer-renata
verdict: approved
base: e3f3675f2854e1be57c00a4aef48d4460155d6b9
head: eb81fa25267b5b9c83d720dc53732d67d27ced9b
tdd_check: exempt
lenses: [security, docs-hygiene]
---

# Phase 6 review, round 1

Scope: `git diff e3f3675..eb81fa2`. It changes `docs/development-workflow.md`, `.claude/skills/ocelle-run/SKILL.md`,
`.claude/skills/ocelle-land/SKILL.md`, the T036-T039 ticks in `tasks.md` and the phase-6 records (`base.sha`,
`route.json`, `tdd-exempt.md`, `tdd-check.json`). Lenses come from `review-plan.mjs phase 6` (class
`governance-security`, areas `security` and `docs-hygiene`, no stack lens, nothing dropped).

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | note | docs/development-workflow.md:55, :60 | The new sentence calls the "Phase review lenses" column "the class's part", but the `cross-runtime-contract` row lists `rust-host` and frontend/lit/svelte there. Those are required *areas*. `review-plan.mjs phase N` drops them for a phase whose paths they do not match (`phaseLenses`, review-plan.mjs:207-212), so they are not a fixed class part. The column follows `review-plan.mjs plan` (class review lenses plus areas, review-plan.mjs:72), and the "Lenses and areas" list states the per-phase rule correctly. | Optional: say "the class's part, with its required areas" or move rust-host/frontend into "+ areas" wording. |
| R1-02 | note | docs/development-workflow.md:151 | "backticked tokens" is broader than the code. A backticked token counts as a path only when it contains `/` or is a listed root file (`isPath`, tooling/speckit/bin/lib/phase-paths.mjs:80-85). | Optional: add "that contain `/` or are a root file". |

No blocking findings.

## Contract fidelity

I checked each described mechanism against its implementation at HEAD:

- **Profile table and routing rule (US6 s1, FR-015).** The table matches `tooling/speckit/governance/routing.json`: the default is `implementer-ivan`, the implementers are `implementer-ivan` and `rust-randy`, and the `rust-randy` patterns are listed verbatim. The rules `stack:<p>`, `unmatched` and `mixed` match route-implementer.mjs:207-219. `lit-lilly` and `svelte-sven` are marked "no (planned)". That is right: they are in `IMPLEMENTERS` (route-implementer.mjs:32) but have no routing entry and no agent file, so their paths fall through to the default.
- **Refusal list.** It matches route-implementer.mjs steps 1-9: invalid config, a non-implementer anywhere, a duplicate specialist, a path matched twice, `..` or a normalisation change, a missing agent file, a missing feature or phase, and an existing record that is unreadable, names a non-implementer or names a different profile. The router's own two extra refusals (a missing git, a symlinked record path) are not listed. They are internal hardening, not a gap in the described contract.
- **Routing record (FR-027).** `route.sh` runs the router with `--record` and commits only the record (`chore(phase-N): routing record`, pathspec commit). When a record already exists it commits nothing and prints the line, which matches both skills and the doc. `--record` refuses while the agent file differs from HEAD (route-implementer.mjs:241-244), as documented. The record keys (`paths`, `phase`, `profile`, `profile_section`, `rule`) match.
- **Engine route step.** `.specify/workflows/studio-story/workflow.yml` runs `base`, then `route` (route.sh), then `implement`. It passes `profile={{ steps.route.output.data.profile }}` to `implement` and `fix`. `speckit.story.implement.md:20-22` and `speckit.story.fix.md:18-20` refuse a `profile=` that differs from `route.json`. The doc's claim holds.
- **Scope anchor.** `tooling/speckit/bin/scope-check.sh:14` includes `*/reviews/phase-*/route.json` in `anchors`, which both `implement` and `review` deny. This matches the doc and the roles table.
- **Fix rounds and landing (US6 s2, T037/T038).** `/ocelle-run` § 4.2 sends fixes to the profile in `route.json` and says never to re-run the router. `/ocelle-land` rule 4 and step 5 take the profile from `route.json` for a recorded phase. They run the router without `--record` only for an unrecorded phase and treat a non-zero exit as a refusal. Both review steps pass no `lenses=`. This is consistent with FR-013 and PLAN-FRESH-2-003.
- **Operator rounds (T037, analysis I4).** `/ocelle-run` § 4.1 says an operator-round phase is not routed, gets no `route.json` and does not run through `studio-story`. The orchestrator applies it with operator approval and `reviewer-renata` reviews it. This matches tasks.md Phase 9 (T066) and the tasks preamble ("Phase 9 is not routed (F-1a)").
- **Lenses and areas (FR-013, FR-015).** `classes.json` confirms several doc claims. The `frontend` patterns exclude `packages/mission-ui/**` and `packages/mission-shell/**`. The `lit` and `svelte` lens texts both contain the full `frontend` text. `cross-runtime-contract.required_areas` has the any-of group `["frontend","lit","svelte"]`. `review-plan.mjs` excludes `specs/` and `ops/` (`FEATURE_RECORDS`, review-plan.mjs:30) and never reads `routing.json`, so "lenses never depend on routing.json" is true. `lit` and `svelte` are named in the lens list.
- **Removed wording (US6 s2).** "#52 adds stack routing", "today always implementer-ivan" and "today `implementer-ivan`" no longer appear in the three files (grep, no match).
- **Landed names only (US6 s3).** The skills name only `implementer-ivan` and `rust-randy`, and both have agent files. Each skill points to `docs/development-workflow.md` ("Implementer routing") for the planned profiles. I challenged sync-check check 9 in a disposable worktree outside the repository, never committed: adding `lit-lilly` to `/ocelle-run` made `sync-check.mjs` exit 1 with "ocelle-run names profile lit-lilly, which has no .claude/agents/lit-lilly.md". The gate enforces the rule.
- The landing record (also in FR-015) belongs to T055/T056 (Phase 7). It is not missing from this phase.

**Security lens.** No change to permissions, hooks, workflows, secrets or pins. The skills keep "never pick an implementer yourself" and "a non-zero exit is a refusal, so stop". This change does not weaken any merge rule. **Docs-hygiene lens.** I scanned the added lines for sandbox or home paths, session ids, handles and personal data and found none. No bare legacy issue number was added (the one `#52` match is pre-existing task text in tasks.md). `npm run hygiene` reports 0 findings.

**Tasks.** T036-T039 are ticked and their work is present. Nothing outside the phase's paths and feature records changed.

## Test quality

`tdd-check.json` is `exempt`, kind `docs-only`. The phase adds or changes no test. The exemption is justified. Every changed file is Markdown, which `tdd-check.sh` verifies mechanically, and FR-015 / the US6 independent test say the described text is verified by review. The one mechanically testable part (US6 s3, only landed profiles named) is already covered by sync-check check 9 and its T020 tests from phase 3. I confirmed that check by hand (see above). No test could have failed for this phase's changes.

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 6` (re-run: the committed `tdd-check.json` had `head` 9ed5b9e, not HEAD) | eb81fa2 | exempt (docs-only), problems [] |
| `node tooling/speckit/bin/sync-check.mjs` | eb81fa2 | pass (in sync) |
| `npm run hygiene` | eb81fa2 | pass (0 findings) |
| `node --test tooling/speckit/test/*.test.mjs` | eb81fa2 | pass (170/170) |
| sync-check check 9 boundary (disposable worktree, an unlanded profile named in `/ocelle-run`) | eb81fa2 + uncommitted probe | fails as expected (exit 1) |
| Rust `cargo fmt/clippy/test`, frontend gates | - | not run: no Rust or frontend file changed in this phase |

## Earlier findings

None. This is the first round of phase 6.
