---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: approved
base: 46c092db131c774f6e43c9de56e8cd0e7673fccc
head: a0c1e224cba59f9a76f4fb866236c9796e69f311
tdd_check: exempt
lenses: [docs-hygiene]
---

# Phase 1 review, round 1

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | note | kitty-specs/LEGACY-REFERENCES.md:67-72 | The note states the move date (2026-12-15) and the carried-over numbers on the strength of `docs/research/025-phase-4-upstream-status.md:27`, which it links. That report in turn cites `core:pins/README.md:22`, confirmed in ops/013 round 1. The reviewer could not reach upstream from here to re-check it. The claim matches the cited source. | None. |

No blocking findings.

## Contract fidelity

The triage record `triage/024-open-kitty-rename.md` (option B, operator answers Q1 to Q3) asks for two things, and the change
(`git diff 46c092d..a0c1e22`) does both and nothing else:

- `kitty-specs/LEGACY-REFERENCES.md:11` now names `open-kitty/spec-kitty` as the upstream repository for `spec-kitty#N`,
  with "formerly `spec-kitty/spec-kitty`; issue numbers carried over". This matches the spec prompt word for word.
- One dated note (`kitty-specs/LEGACY-REFERENCES.md:67-72`, dated 2026-12-27) says that `spec-kitty/spec-kitty`
  references in older records now live at `open-kitty/spec-kitty` under the same number, that the records keep the old
  name, and that `spec-kitty/spec-kitty-design` has not moved. That last point agrees with the triage finding that
  `open-kitty/spec-kitty-design` does not resolve.

Things left alone, as required: line 12 (`spec-kitty/spec-kitty-design`), the namespace labels at lines 64-65 that
`legacy-refs.test.mjs` needs, every `kitty-specs/` mission record (constitution, "What this replaces"), `contracts/`,
`PIN.json`, `scripts/`, the "formerly" notes in `README.md`, `NOTICE` and `docs/ci.md`, and every `*.log`. The diff
touches only `kitty-specs/LEGACY-REFERENCES.md` and the op's own records (`tasks.md`, `reviews/phase-1/`). No new
hygiene rule (Q2). No bare `#N` was added: `legacy-refs.mjs` reports 0 unknown references and the gate's
`legacy-issue-ref` rule reports nothing.

Tasks: the only task of `## Phase 1:`, T001, is ticked (`ops/017-open-kitty-rename/tasks.md:5`), and its work is in place.

Lens docs-hygiene: the change contains no private references, sandbox paths, personal data or bare legacy numbers. The
wording is plain and accurate against the repository. The relative link `../docs/research/025-phase-4-upstream-status.md`
points to a file that exists. Constitution VII: the hygiene gate passes on the candidate.

## Test quality

Class `docs-only`; `tdd-check.json` reports `exempt`, kind `docs-only`. It was re-run on the candidate head
a0c1e22, because the committed copy recorded head 9d4faca. The exemption is justified: the phase changes prose only,
and no test could observe it. No test was added or changed since base. The existing
`scripts/hygiene/legacy-refs.test.mjs`, which reads this file, still passes.

## Checks run

All on candidate a0c1e224cba59f9a76f4fb866236c9796e69f311. The log is in `check-head.log`.

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` | exempt (docs-only), no problems |
| `npm run hygiene` | pass, 0 findings (exit 0) |
| `node scripts/hygiene/legacy-refs.mjs` (check mode) | pass, 0 files to rewrite, 0 unknown references |
| `node --test scripts/hygiene/legacy-refs.test.mjs` | pass, 11/11 |

Not run: Rust, frontend and contract suites. None of their inputs changed in this phase, which touches only Markdown.

## Earlier findings

None. This is round 1.
