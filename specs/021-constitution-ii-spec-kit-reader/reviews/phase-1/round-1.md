---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: d4d7df0733d60450a5dad853273d8a0be2f10f57
head: 763793c1cc86cb1cbb3139989f9364c2e18d5816
tdd_check: fail
lenses: [security, rust-host, docs-hygiene]
---

# Phase 1 review, round 1

Candidate: `763793c` (the phase diff `d4d7df0..763793c`: red commit `a701785`, implementer commit `02471e2`,
orchestrator constitution commit `3883a52` (T006), task ticks `b1579db`, check evidence `763793c`).

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | `specs/021-constitution-ii-spec-kit-reader/reviews/phase-1/tdd-check.json:1` | The recorded check was for `b1579db`, not HEAD, so I reran `tdd-check.sh 1` at `763793c`. It returns `status: fail` with `tests fail at HEAD (exit 1)`. The head lane fails on three tests that are not part of this phase: `cargo-pins` test 9 (`check-head.log:406`), `operator-id` test 6 (`check-head.log:648`) and `rust-toolchain` test 5 (`check-head.log:917`). They fail the same way in the base and red lanes (`check-final-tests-on-base.log` and `check-red-phase.log`, same lines). The check's temporary worktree has no npm dependencies (`check-head.log:2-16`, `needs npm install: yaml`). The `check-hygiene.mjs` subprocess these tests start prints nothing there, and `scripts/hygiene/hygiene.test.mjs` is skipped. In the main checkout, all three tests pass at the candidate (`pnpm test:scripts`: 320/320). This is the worktree gap tracked in #63. The phase's own guard behaves as planned in all three lanes (see "Test quality"). This feature has no written operator acceptance of the gap: `approvals.md` has only the spec, plan and tasks gate rows. The procedure says each problem of a `fail` is blocking, and `verdict.sh` rejects `approved` with `tdd_check: fail`. | The operator decides. One option is to fix the check's worktree setup (#63) so that `tdd-check.sh 1` passes. The other is to record acceptance of this gap for this phase in writing in this feature (for example through `record-gate.sh`) and decide at the phase gate. A reviewer cannot record `pass` for a check that fails. No change to the phase's code or text is required. |

No other blocking finding, and no notes.

## Contract fidelity

I checked each changed mechanism against its requirement myself. I did not rely only on the guard.

- **Constitution, principle II (FR-001 to FR-003, FR-005, FR-006, FR-009; plan P3; T006).**
  `.specify/memory/constitution.md:21-29`. I collapsed whitespace and extracted the D8 sentence from the spec's
  decision record (`spec.md`, blockquote after line 63) programmatically. It occurs exactly once in the constitution,
  right after the Spec Kitty sentence. The D7 sentence (`spec.md`, blockquote in the "Surrounding edits" list) is
  principle II's last sentence. Principle II at HEAD equals the base text with exactly these two insertions and no
  other change. The Spec Kitty sentence, the adapters sentence, the binding and Host/Origin sentence and the
  architectural-change sentence are unchanged.
- **Principle I (FR-004).** Byte-identical to the base (`git show d4d7df0:.specify/memory/constitution.md`
  compared with HEAD).
- **"What this replaces" (FR-007).** `.specify/memory/constitution.md:107-114`. With whitespace collapsed, the base
  paragraph with `(II, VII),` replaced by `(II, VII; II now also allows the Spec Kit reader),` equals the HEAD
  paragraph. The line diff is larger only because the paragraph was rewrapped. Every other part of the
  constitution is unchanged apart from the version line.
- **Version line (FR-007, D5).** `.specify/memory/constitution.md:122`: `**Version**: 1.0.0`, Last Amended
  `2026-12-22`, which is the commit date of `3883a52`. Ratified stays "pending operator approval".
- **Lens text (FR-008, D6, plan P2; T003).** `tooling/speckit/governance/classes.json:96`. It equals the plan.md P2
  code block exactly, and it is the base string followed by one space and the new clause. All other lenses and the
  rest of the file are unchanged.
- **`test:scripts` (T004).** `package.json:35` appends the guard after the other `tooling/speckit/test/*` files. No
  other script changed.
- **FR-011.** `git diff --stat d4d7df0..HEAD -- .kittify` is empty. The constitution still has ten principle
  headings.
- **Who wrote what (FR-009, research R1).** The constitution edit is its own commit, `3883a52`. Its message records
  it as the orchestrator's T006 commit with the operator-approved text. The implementer commit `02471e2` does not
  touch the constitution.
- **Citations (User Story 4, quickstart step 4).** I ran the exact search command at the candidate. It finds
  `.claude/skills/speckit-converge/SKILL.md:225` (a reference label), `.claude/skills/studio-issue-writing/SKILL.md:28,45`
  (a general pointer to "host boundaries"), the constitution itself, the lens and the guard, and `README.md:258`
  ("I/O is allowed only under `apps/*` and `crates/*`, never under `packages/*`"). `README.md:258` sits in the Rust
  workspace layout section and restates principle II's unchanged first sentence. The D7 sentence scopes only the read
  rules, so the README line does not disagree with it. None of these hits contradicts the amendment.
- **Edge cases (quickstart step 5, SC-001).** I checked each row of the spec's Edge Cases table against the amended
  text:
  - Reads, watches and `specify --json` status verbs are allowed by D8.
  - Writes are excluded by "read-only", and executing scripts by "never executes the project's content".
  - `workflow run` and `workflow resume` run project content, so "never executes" excludes them.
  - "Only the Spec Kit reader adapter" covers other adapters.
  - The Spec Kitty route and principle I are unchanged.
  - D7 puts the flow tooling outside the read rules only, so the binding and Host/Origin sentence still binds every
    host server, `crates/kitty-stub` included.
  - The marker check and the symlink limit are answered from the decision record and #34, as the spec states.

  Every answer matches the expected one.

**Lenses.**

- **security:** The amendment widens what a host may read only for one named adapter. It is read-only, with no
  execution, and the lens adds spawn-site checks (no `workflow run`/`resume`, no inherited `SPECIFY_INIT_DIR`). The
  loopback and Host/Origin rules are not narrowed by D7. The change touches no workflow, pin or secret.
  Governance-security landing (label, operator approval, operator merge) is a landing step, not part of this phase.
- **rust-host:** No Rust code changed. The phase's job is the lens text itself, which matches P2 and the amended
  principle II in substance: the Spec Kitty route, the reader-only allowance, read-only, no execution, and the
  marker check from D3 (ii).
- **docs-hygiene:** The phase diff and the committed logs have no machine paths: the logs use `<tmp>`, and a grep
  for home, temp and user paths finds nothing. The diff has no personal data and no private references. The
  constitution text cites no issue numbers. The wording is the operator's own and is wrapped at the file's width
  (117 columns at most, as at the base).

## Test quality

- **One test file:** `tooling/speckit/test/constitution-ii.test.mjs`, added in the tests-only red commit `a701785`
  (`red-commits`: `phase a701785`). `git diff a701785..HEAD -- tooling/speckit/test/` is empty, so nothing was
  weakened after red.
- **Red for the right reason:** `check-red-phase.log:1347-1490` and `check-final-tests-on-base.log` show G2, G3, G6,
  G7 and G8 failing on `ERR_ASSERTION` with their own messages, and G1, G4, G5 and G9 passing, as T002 and plan P1
  state. Nothing crashed. At the candidate, `check-head.log:1347-1395` shows G1 to G9 passing.
- **The literals are the decision record's:** D8 and D7 in the test match the spec's blockquotes (shown by the
  guard passing and the once-only occurrence check above). The lens literal equals plan P2. The principle I literal
  equals the base text.
- **The guard can fail:** I challenged it with mutations in a disposable worktree, committed nothing, and removed the
  worktree. Each mutation failed only the intended test:
  - a sentence inserted between the Spec Kitty and D8 sentences: G2;
  - "read-only," removed from D8: G2;
  - text after D7: G3;
  - D7 moved from principle II to principle III: G3;
  - "only" dropped from the binding sentence: G4;
  - one extra space in principle I: G5;
  - the old `(II, VII),` left beside the new parenthesis: G6;
  - Last Amended 2026-12-21: G7;
  - one character changed in the lens: G8.

  The unchanged file passed. There are no skips, no conditional assertions and no snapshot-only checks.
- **Coverage:** every acceptance scenario that the text can show (US1 to US4: the allowance, the Spec Kitty rule
  kept, principle I kept, the lens and "What this replaces") has a G-test. The version value (D5) and the
  citation search are manual checks by design (plan P1 G7, quickstart steps 3 and 4), and I did both above.
- **No `scaffold.sha`:** this phase has no scaffold commit.

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` (rerun, recorded `head` was `b1579db`) | `763793c` | `fail`: head exit 1 on the three worktree-only hygiene tests (R1-01); guard G1-G9 pass in the head lane |
| `node --test tooling/speckit/test/constitution-ii.test.mjs` (main checkout) | `763793c` | pass, 9/9 |
| `pnpm test:scripts` (main checkout) | `763793c` | pass, 320/320, exit 0 |
| `npm run hygiene` (sync-check and `check-hygiene.mjs`) | `763793c` | pass, `hygiene: 0 finding(s)` |
| `node tooling/speckit/bin/sync-check.mjs` | `763793c` | pass, in sync |
| User Story 4 search command (spec.md) | `763793c` | run, hits judged above, none disagrees |
| Guard mutation challenge (disposable worktree, removed) | `763793c` | every mutation caught by the intended test |
| `cargo fmt --check`, `cargo clippy -- -D warnings`, `cargo test` | — | not run: the phase changes no Rust code. The check's head lane ran the cargo lane (`story-test: cargo: pass`, end of `check-head.log`) |

## Earlier findings

None: this is round 1.
