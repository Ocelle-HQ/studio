---
scope: landing
round: 1
reviewer: reviewer-renata
verdict: approved
base: 512e97a339e92f2f70f9a579c51adce771ca3d60
head: 3869f96a865a3ecfd44b068fa0276245604168d9
tdd_check: fail
lenses: [security, rust-host, docs-hygiene]
---

# Landing review, round 1

Change under review: the integrated diff `origin/main...HEAD`, with `origin/main` at 512e97a and HEAD at 3869f96.
HEAD merges 512e97a into the branch. Class `governance-security`; lenses security, rust-host and docs-hygiene. This is
a fresh second opinion on correctness and fail-closed behaviour, contract compatibility, the three lenses and test
quality.

The substantive change is four files: `.specify/memory/constitution.md`, `tooling/speckit/governance/classes.json`
(the `rust-host` lens), `package.json` (`test:scripts`) and the new guard `tooling/speckit/test/constitution-ii.test.mjs`.
The rest is spec, plan, review and flow records.

About `tdd_check: fail`: the committed `reviews/phase-1/tdd-check.json` records `status: fail` at 763793c. The cause is
the environment. The red/green worktrees have no npm install, so three older hygiene tests (`cargo-pins` 9,
`operator-id` 6, `rust-toolchain` 5) fail in all three lanes. This was phase 1 round 1, R1-01. The operator accepted
that round in writing (`reviews/phase-1/operator-accepted.md`, and the `phase-1 accept` row in `approvals.md`,
2026-12-22). I reran `tdd-check.sh 1` at 3869f96 in a disposable worktree (see Checks run). The same three tests still
fail there, so the gap is not fixed on main yet. The phase's guard behaves as planned in every lane. This approval
rests on the operator's written acceptance plus that reproduction. It does not rest on a passing `tdd-check.sh`,
because there is none.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| L1-01 | note | `tooling/speckit/test/constitution-ii.test.mjs:95-100` (G4), `:91-93` (G3) | G4 checks that each kept sentence of principle II is still *present* (`includes`). G2 pins the adjacency of the Spec Kitty and D8 sentences, and G3 pins the last sentence. Nothing pins principle II as a whole, so a new sentence inserted between D8 and the binding sentence, or between the architectural-change sentence and D7, passes the guard. I tried two such mutations in a disposable worktree: "Development servers may bind any address." after D8, and "Any adapter may also parse `kitty-specs/`." before D7. Both gave 9/9 pass, even though both weaken principle II (FR-003, FR-005). The guard matches plan.md P1 G4 as approved ("present word for word"), so the implementation is faithful. The gap is in the planned rule. The current text is correct: I checked that principle II at HEAD is exactly the base text plus the two operator sentences (Contract fidelity). | None for this landing. Follow-up candidate: add a check that principle II's normalized body equals one literal (or that its sentence list is exactly G1, D8, the three G4 sentences and D7, in order). Then any later insertion has to come with a guard change in the same governance PR. |

There are no blocking findings.

## Contract fidelity

- **Principle II (FR-001 to FR-003, FR-005, FR-006, FR-009).** I took the two blockquotes from the spec's decision
  record (D8 and the D7 scoping sentence) programmatically and collapsed whitespace. Each occurs exactly once in the
  constitution at HEAD and not at all on `origin/main`. Principle II at HEAD equals main's principle II with D8
  inserted right after "…files, worktrees or logs." and D7 appended after "…says so in its plan.", with nothing else
  changed. The Spec Kitty sentence still forbids parsing another tool's files, so the Spec Kitty route is no weaker.
  D8 names `.specify/` and the feature folders only, and the spec's Terms section rules out `kitty-specs/`.
- **Whole constitution (FR-004, FR-007, FR-011).** With whitespace collapsed, the file at HEAD equals main's file plus
  three changes: the principle II change above, `(II, VII),` → `(II, VII; II now also allows the Spec Kit reader),`,
  and Last Amended 2026-12-21 → 2026-12-22. The last date is the commit date of the constitution commit 3883a52. The
  version stays `1.0.0` (D5), and Ratified stays pending. Principle I is unchanged, and the file has ten principle
  headings. The diff touches no `.kittify/` file. No line is longer than 117 columns.
- **Lens text (FR-008, D6, plan P2).** `classes.json:96` is main's `rust-host` text plus one space and the new clause.
  The new clause covers the Spec Kitty rule, the reader-only Spec Kit allowance (read-only, no execution), "no other
  adapter reads Spec Kit files", the marker-check ruling (D3 (ii)) and the spawn-site checks (only state-reporting
  `specify --json` verbs, never `workflow run`/`resume`, `SPECIFY_INIT_DIR` set or cleared, not inherited). G8 pins
  it character for character. No other lens or class changed.
- **Contract compatibility.** No Rust, OpenAPI or frontend contract changed. `classes.json` keeps its shape. Only one
  string value changed, and `review-plan.mjs current` still reads the class and lenses (it returns
  `governance-security` with `security, rust-host, docs-hygiene`). `sync-check` does not read `classes.json` and is
  in sync. The `test:scripts` change appends one file argument. The entry-point guard merged from main
  (`scripts/hygiene/entry-points.test.mjs`) applies only to directory arguments, and it passes in the merged suite.
- **Fail-closed behaviour.** The amendment widens what a host may read for one named adapter only. It is read-only,
  it never executes project content, and only documented `--json` verbs may be called. Everything not named stays
  forbidden, because the Spec Kitty sentence and "only the Spec Kit reader adapter" are both exclusive. D7 scopes only
  "the read rules", so the loopback and Host/Origin rules still bind every host server (spec Edge Cases,
  `crates/kitty-stub` row). No product code in `apps/` or `crates/` reads `.specify/`, `.kittify/`, `kitty-specs/` or
  `.git` files outside tests today (grep), so the amendment makes no existing code non-compliant.
- **Citations (User Story 4, SC-004).** I ran the exact search at 3869f96. Outside this mission it finds
  `.claude/skills/speckit-converge/SKILL.md:225` (a label example), `.claude/skills/studio-issue-writing/SKILL.md:28,45`
  (general "host boundaries" pointers), the constitution itself, `README.md:258` (it restates the unchanged first
  sentence of principle II), the lens, the guard and the new run summary, whose title cell names "Principle II
  amendment". None of them disagrees with the amendment. The merge from main added no new hit.
- **Integration with main.** The merge brings op 015 (#97), which adds an entry-point guard and hygiene index import.
  The merge resolved `package.json` without conflict, and `test:scripts` keeps both main's directory arguments and the
  new guard. The merged tree passes every check below.
- **Governance landing steps (FR-010).** The PR label, the PR description and the operator merge are outside this
  review. CI and GitHub state were not available to me. `approvals.md` holds operator rows for the spec, plan, tasks,
  phase-1 and feature gates.

## Lenses

- **security.** This is a governance change that loosens a boundary, and the loosening is narrow: one adapter, one
  tool, read-only, no execution of project content. The lens makes reviewers of #34 and #35 check the spawn site for
  the two concrete ways to run project content (`workflow run`/`resume`) and for an inherited `SPECIFY_INIT_DIR`. The
  Spec Kitty rule, loopback binding, Host/Origin checks and the webview rules are unchanged. No workflow, permission,
  secret, pin or dependency changed. L1-01 is a gap in the guard's protection against later edits, not in the
  current text.
- **rust-host.** No Rust changed. The lens text is the deliverable, and it agrees with the amended principle II and
  the decision record (D2, D3 (i) to (iii), D4). It makes the marker check explicitly allowed for any adapter. That
  keeps #35's marker detection compliant without widening reads.
- **docs-hygiene.** The added lines of the integrated diff contain no home, temporary or user paths (grep for
  `/home/`, `/root/`, `/tmp/`, `/Users/`, `/var/folders`). The committed logs use `<tmp>` and `<repo>`. The
  constitution cites no issue numbers. Operator identities appear only in the flow's operator records. `npm run
  hygiene` reports 0 findings on the merged tree. The wording is the operator's own (D7, D8), wrapped to the file's
  width.

## Test quality

- **Unchanged after red.** `git diff a701785..HEAD -- tooling/speckit/test/` is empty, so the guard is exactly as it
  was in its tests-only red commit (`red-commits`: `phase a701785`).
- **Red for the right reason.** In my disposable `tdd-check.sh 1` run at 3869f96, the guard fails G2, G3, G6, G7 and G8
  on assertions, and passes G1, G4, G5 and G9, in both the red lane (a701785) and the final-tests-on-base lane. In the
  head lane it passes G1 to G9. This matches plan P1 and T002. The committed logs show the same.
- **Literals.** The D7 and D8 literals in the guard equal the spec's blockquotes. The lens literal equals plan P2, and
  the principle I literal equals main's text. The guard never reads the spec at run time.
- **Assertions.** Each test asserts observable file content. None is conditional, skipped, marked `only`, snapshot-only
  or swallowing errors. The phase-1 review's mutation set showed that each G-test can fail. L1-01 records the one class
  of mutation the guard does not catch.
- **Coverage.** US1 to US4 are covered as far as text can show them. D5 (version `1.0.0`) and the citation search are
  manual checks by design (plan P1 G7, quickstart steps 3 and 4), and I did both above.

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `node --test tooling/speckit/test/constitution-ii.test.mjs` | 3869f96 | pass, 9/9 |
| `pnpm test:scripts` | 3869f96 | pass, 346/346, 0 skipped |
| `node --test tooling/speckit/test/*.test.mjs` | 3869f96 | pass, 43/43 |
| `npm run hygiene` (sync-check and `check-hygiene.mjs`) | 3869f96 | pass: in sync, `hygiene: 0 finding(s)` |
| `node tooling/speckit/bin/sync-check.mjs` | 3869f96 | pass, in sync |
| `node tooling/speckit/bin/review-plan.mjs current` | 3869f96 | ok: class `governance-security`, lenses security, rust-host, docs-hygiene |
| Programmatic diff of the constitution against `origin/main` (whitespace collapsed; D7/D8 taken from the spec) | 3869f96 | the only changes are the two inserted sentences, the parenthesis and the date |
| User Story 4 search command (spec.md) | 3869f96 | run; hits judged above, none disagrees |
| `.specify/extensions/story/scripts/tdd-check.sh 1`, in a disposable worktree (removed afterwards, nothing committed) | 3869f96 | `fail`: head exit 1. The three accepted worktree hygiene failures recur. The guard passes in head and fails as planned in red and base. In this run, `guard-commit` 6 and `tdd-check` 1-2 also failed, because I had set `SPECIFY_FEATURE_DIRECTORY` to make the check find the feature in a detached worktree and that variable leaked into those tests (log: "feature directory … is not specs/NNN-x"). Those three tests pass in the main checkout. The committed `tdd-check.json` (763793c, `fail`) is unchanged. |
| Guard mutation probes (disposable worktree, removed) | 3869f96 | two sentence insertions that weaken the rule were not caught (L1-01) |
| `cargo fmt --check`, `cargo clippy -- -D warnings`, `cargo test` | — | not run: the change touches no Rust |
| CI | — | not run: not available to this session; the orchestrator reads CI separately |

## Earlier findings

This is landing round 1. The only blocker of phase 1 round 1, R1-01, is not fixed in the tooling: the red/green
worktree has no npm install, and my rerun at 3869f96 shows the same three failures. The operator accepted that round in
writing (`reviews/phase-1/operator-accepted.md`, 2026-12-22T11:56:34Z; `approvals.md` row `phase-1 accept`). No code,
test or constitution text has changed since the phase-1 review candidate 763793c, apart from the merge of main (op 015),
which touches none of them. The phase-1 review recorded no notes.
