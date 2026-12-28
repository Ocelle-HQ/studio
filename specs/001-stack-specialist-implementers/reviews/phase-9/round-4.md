---
phase: 9
round: 4
reviewer: reviewer-renata
verdict: changes_requested
base: 99d23715339aa1bf912f8b728b71116a9fd668d7
head: 81cd34d7c0c27def5941cd52f6919fa91f4505e1
tdd_check: fail
lenses: [security, docs-hygiene, rust-host, lit]
---

# Phase 9 review, round 4

Phase 9's deliverable still holds at HEAD. Since round 3 (head d0506e5), no commit touches the constitution, `spec.md`
or `tasks.md`. The verdict is `changes_requested` for one reason only: `tdd-check.sh 9` now returns `fail`, and an
approval with `tdd_check: fail` is not allowed. Phase 9 is the last phase, so its window `base..HEAD` now includes all
the landing work done after round 3. That work is the origin/main merges and the phase 1, 2, 3, 5, 7 and 8 fix rounds.
None of it is phase 9 work, but the window now contains non-documentation files, so the `docs-only` exemption no longer
passes its mechanical check. The implementer cannot fix this in phase 9. It needs an operator decision at the gate.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R4-01 | blocking | red-first | security | specs/001-stack-specialist-implementers/reviews/phase-9/tdd-check.json | `tdd-check.sh 9` on 81cd34d returns `status: fail` with one problem: "kind docs-only, but files other than documentation changed". It lists 47 paths: `route.sh`, `Cargo.toml`/`Cargo.lock`, `crates/kitty-core/src/contract.rs`, package manifests, `pnpm-lock.yaml`, `scripts/**`, `tooling/speckit/bin/**` and `tooling/speckit/test/**`, plus the `ops/016` and `ops/017` review records. None of them comes from phase 9. `git diff --name-only 99d2371..d0506e5` covers phase 9's own work and lists only `.specify/memory/constitution.md`, `tasks.md` and `reviews/phase-9/*`. Among first-parent commits, only the origin/main merge b73181f touches the Rust, package, lockfile, `gates` and `scripts` paths. The `tooling/speckit` paths come from the fix rounds of phases 1, 2, 3, 5, 7 and 8 (for example 4f41e48, 01e5ac9, 8661580). No recorded operator acceptance covers this problem. `tdd-gap-merge-artifact-landing` covers "phases 1-8 ... base lane exit 2", and `tdd-gap-phase-1` and `tdd-gap-phases-2-8` cover the missing `yaml` dependency (`approvals.md`). | No code change. At the gate, the operator decides whether to accept phase 9 on this evidence. The failure comes from the last phase's window running to HEAD, which now holds landing work from other phases, not from phase 9's change. |

## Contract fidelity

`git log d0506e5..HEAD -- .specify/memory/constitution.md specs/001-stack-specialist-implementers/tasks.md specs/001-stack-specialist-implementers/spec.md`
is empty. The approved text and the requirements it is checked against are therefore the same as in round 3. I
re-checked them at HEAD anyway:

- **FR-031 / US9 s1** (`spec.md:422-424`, `spec.md:726-731`). Principle VI (`constitution.md:57-60`) keeps "existing
  names change in the rename PR, not piecemeal". It adds the screen-by-screen permission for the custom elements and
  events that #6 (ADR-0089) renames, during #9 to #14, and ends with "every other rename still happens in the rename
  PR". The text matches `reviews/phase-9/operator-round.md` word for word.
- **US9 s2** (`spec.md:425-426`). `git diff 99d2371..HEAD -- .specify/memory/constitution.md` still has exactly two
  hunks: principle VI and the version line.
- **US9 s3**. `constitution.md:124` reads `**Version**: 1.1.0`, `**Last Amended**: 2026-12-27`. 2026-12-27 is the UTC
  commit date of 44be970, the commit that changed the constitution.
- **Tasks.** T066-T069 under `## Phase 9:` are all ticked (`tasks.md`), and their work is in place.
- **Plan F-1a.** There is no `route.json`. This is an operator round, and `scope-check.sh` is unchanged by this phase.
- **Contract fold 81cd34d** changes only `contracts/route-cli.md` and `contracts/scorecard-cli.md`. It does not touch
  phase 9's deliverable.
- **Sign-off.** Every commit in `d0506e5..HEAD` without a `Signed-off-by` trailer (cdba416, a27d6ae, 19e364c, 31bdb84,
  ac2d978) is already on origin/main and came in through the merges. It is not branch work.

**Security lens.** Phase 9 loosens one naming rule, only for the #6 renames and only during #9 to #14, under a recorded
operator decision. After round 3, phase 9 changes no gate, workflow, pin or secret. The supply-chain and hygiene files
in the window come from origin/main or other phases' fix rounds. Those phases' own reviews and the landing reviews
cover them. Nothing new to report for phase 9.

**Docs-hygiene lens.** The constitution text and the phase 9 records contain no private references, sandbox paths or
personal data. `npm run hygiene` reports 0 findings.

**rust-host and lit lenses.** `review-plan.mjs phase 9` adds these lenses now because the window contains
`crates/kitty-core/src/contract.rs` and the package manifests. Both arrive only through the origin/main merge b73181f.
Phase 9 has no Rust or Lit change of its own. The Rust checks below pass on the candidate.

## Test quality

The `docs-only` exemption (`tdd-exempt.md`) is still justified on substance. Phase 9's own change is Markdown: the
constitution amendment, task ticks and review records. No test could fail for it. Phase 9 added, changed or removed no
test, and it has no `red-commits` file and no `scaffold.sha`. The mechanical check fails only because of files from
other work (R4-01).

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 9` (re-run: the committed `tdd-check.json` had head d0506e5) | 81cd34d7c0c27def5941cd52f6919fa91f4505e1 | `fail`, kind `docs-only`: files other than documentation changed (R4-01); `tdd-check.json` rewritten |
| `node --test tooling/speckit/test/constitution-ii.test.mjs` | 81cd34d7c0c27def5941cd52f6919fa91f4505e1 | pass, 9/9 |
| `npm run hygiene` (sync-check plus `scripts/check-hygiene.mjs`) | 81cd34d7c0c27def5941cd52f6919fa91f4505e1 | pass: in sync, 0 findings |
| `npm run test:scripts` | 81cd34d7c0c27def5941cd52f6919fa91f4505e1 | pass, 921/921 |
| `npm run lint` | 81cd34d7c0c27def5941cd52f6919fa91f4505e1 | pass, exit 0 |
| `cargo fmt --all --check` | 81cd34d7c0c27def5941cd52f6919fa91f4505e1 | pass, exit 0 |
| `cargo clippy --workspace --all-targets -- -D warnings` | 81cd34d7c0c27def5941cd52f6919fa91f4505e1 | pass, exit 0 |
| `cargo test --workspace` | 81cd34d7c0c27def5941cd52f6919fa91f4505e1 | pass, 241 passed, 0 failed |
| `tooling/speckit/bin/architecture-check.sh required` | 81cd34d7c0c27def5941cd52f6919fa91f4505e1 | `{"applicable":false}`: no Architect Andy receipt applies |

## Earlier findings

Round 3 had no findings, blocking or note. Round 2's note R2-01 (tick T069) stays resolved at `tasks.md`.
