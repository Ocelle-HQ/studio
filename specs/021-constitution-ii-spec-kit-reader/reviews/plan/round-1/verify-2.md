---
verify: 2
input_digest: sha256:5d3023efda93d4cf21a3c4b89d7314b219cf21d7aca3fdfe8ea48c4d451b69a3
---

# Squad round 1: verify 2

| ID | Status | Reason |
|----|--------|--------|
| PLAN-CORRECTNESS-1-001 | resolved | Unchanged since verify 1: plan.md § Phasing step 1 makes the red commit only `tooling/speckit/test/constitution-ii.test.mjs` (inside `test_pathspec`); Summary item 4, Technical Context, Project Structure, Phasing step 2, data-model.md's `test:scripts` row and research.md R2 put the `test:scripts` entry in the implementer's green commit. |
| PLAN-CORRECTNESS-1-002 | resolved | Fork (b) as decided, unchanged since verify 1: plan.md § Phasing runs phase 1 by hand, the implementer stops with the guard red on the constitution checks only, the step 8 deviation goes into `tasks.md`, and the orchestrator's constitution commit precedes `tdd-check.sh 1` inside the phase review's `base..HEAD` diff. |
| PLAN-CORRECTNESS-1-003 | resolved | spec.md Assumptions (guard is the red commit, no `tdd-exempt.md`, G8 pins the lens, sync check does not read `classes.json`), FR-008 and US4 scenario 3 (still naming G8 and the sync check as a gate after the fixes-2 rewording) and research.md R2 agree. |
| PLAN-CORRECTNESS-1-004 | resolved | plan.md P1 collapses whitespace before G1 to G4 and G6, P3 wraps the inserted text with the same characters, and quickstart.md step 2 now reads the sentence from a quoted here-document after `tr -s '[:space:]' ' '`, so the D8 sentence's backticks and apostrophe stay literal (verify 1's note is addressed). |
| PLAN-CORRECTNESS-1-005 | resolved | spec.md SC-002 exempts the Spec Kitty sentence, the new allowance and the D7 scoping sentence and carries FR-005's clause; no constitution wording changed. |
| PLAN-CORRECTNESS-1-007 | resolved | spec.md Terms defines D8's "feature folders" as a Spec Kit project's `specs/<NNN-name>/`, never `kitty-specs/`; US2 scenario 2, research.md R5 and plan.md P4 point at it; D8 unchanged. |
| PLAN-DOCS-HYGIENE-1-001 | resolved | Unchanged since verify 1: one exact case-sensitive search in spec.md US4, reused by quickstart.md step 4 and research.md R4, with `vendor/` and `LICENSE` excluded and `README.md:258` named for judgement against the D7 sentence. |
| PLAN-FRESH-1-004 | resolved | spec.md Background is in the past tense ("Before this amendment ... would have broken principle II") and stays true after the amendment. |
| PLAN-FRESH-1-005 | resolved | plan.md G7 checks only the Last Amended date; D5's `1.0.0` is checked once in quickstart.md step 3 and the phase review; data-model.md's version row agrees. |
| PLAN-RUST-HOST-1-001 | resolved | Fork (b), option b1: the operator's sentence is verbatim in spec.md D7, FR-006, US3, Edge Cases, plan.md Summary, Constitution Check II, G3 and data-model.md sentence (6). FR-009 now states the scoping sentence is the operator's own text, leaving only the "What this replaces" paragraph and the version line as orchestrator drafts (verify 1's stale-wording note is addressed). |
| PLAN-RUST-HOST-1-002 | resolved | plan.md P2's exact lens string still carries the spawn-site checks (only state-reporting `specify --json` verbs, never `workflow run` or `workflow resume`; `SPECIFY_INIT_DIR` set or cleared, never inherited), and G8 asserts it character for character. |
| PLAN-SECURITY-1-001 | resolved | spec.md FR-001 allows only `--json` verbs that report state; Edge Cases give `workflow status` the "reports state only and loads no project code" reason and reject `workflow run` / `workflow resume`; D3 and D8 text unchanged. |
| PLAN-SECURITY-1-003 | resolved | plan.md P2's lens string now reads "no other adapter reads Spec Kit files; checking that a .specify/ or .kittify/ marker exists is not reading state, and any adapter may do it", so the restriction is limited to Spec Kit files and no longer narrows the first clause's Spec Kitty route (contracts and `--json` verbs); the marker clause matches D3 (ii) and FR-001a and the Edge Cases marker row. The string still covers "only the Spec Kit reader", read-only, no execution and the spawn-site checks; G8 asserts it exactly; spec.md US4 scenario 3 and data-model.md's lens row describe the same string. No new contradiction found, and the change stays within the finding (lens wording that D6 left to the plan; D7 and D8 untouched). |
