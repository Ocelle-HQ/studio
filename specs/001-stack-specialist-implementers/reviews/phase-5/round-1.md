---
phase: 5
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 96e0a02a7329acd47a77723e25d2562fc8ec07ae
head: 9439ad4832e7f577a41cc8834a72dcdfe22173fb
tdd_check: fail
lenses: [security, docs-hygiene]
---

# Phase 5 review, round 1

I found no blocking finding in the code of this phase. `review-plan.mjs phase N` computes the lenses as FR-013 and
research R5 describe. `lit` and `svelte` are lenses and areas, `frontend` excludes their packages, and the class's
required frontend area is an any-of group. The review procedure now always applies the computed lenses. The verdict
is still `changes_requested` because the automatic red/green check is `fail`. It fails on the same three
environmental hygiene tests as in phases 1-4: the check worktree lacks the `yaml` package. The operator has accepted
this gap in writing for phases 2-8 (`approvals.md:12`, `tdd-gap-phases-2-8 accept`). The skill still makes a
tdd-check problem a blocking finding, and `verdict.sh:43` does not accept an approval with `tdd_check: fail`. The
implementer has nothing to change. The operator decides at the escalation gate.

The candidate is `9439ad4`. Its code is the code of `7593501`; `9439ad4` only adds the check evidence.

The lenses come from `node tooling/speckit/bin/review-plan.mjs phase 5` (exit 0): `[security, docs-hygiene]`, class
`governance-security`, `stack_lenses: []`, `dropped_areas: []`. The phase touches no stack path, so no stack lens
applies.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | specs/001-stack-specialist-implementers/reviews/phase-5/tdd-check.json | The recorded `head` was `7593501`, not HEAD, so I re-ran `tdd-check.sh 5` on `9439ad4`. It gives `status: fail`, "tests fail at HEAD (exit 1)". The red commit `ccaa559` exits 1, the final tests exit 1 on base, and `cargo test` passes. In `check-head.log` the only failures are `cargo-pins.test.mjs` test 9 (line 405), `operator-id.test.mjs` test 6 (line 647) and `rust-toolchain.test.mjs` test 5 (line 916). These are the same three tests as in phases 1-4, and they fail at base too (`check-final-tests-on-base.log`, same lines). Each one fails because the check worktree has no `yaml`. In the main checkout `npm run test:scripts` passes 433/433. The operator's written acceptance (`approvals.md:12`, `tdd-gap-phases-2-8 accept`) covers this gap for phase 5. | No code change. The operator decides at the escalation gate whether to accept the phase on the recorded gap acceptance. The environment fix belongs to mission 014 phase 1 (#63). |
| R1-02 | note | tooling/speckit/bin/lib/phase-paths.mjs:128-133 | A tasks path that names a directory without a trailing `/` or `/**` is read as a file. For example, `packages/mission-ui/src` gets no `lit` from the tasks half, and `packages/mission-shell` gets `frontend` from `suggestAreas` (both checked with my own inputs). This follows R2: a named directory is `a/b/` or `a/b/**`. The diff half still adds the stack lens once the phase changes a file there, so a stack lens is lost only for a phase that names a stack directory this way and changes no file in it. This is phase 1-2 matcher semantics, not new in phase 5. | None. Optional: name the trailing-slash convention for directories in the tasks template. |

## Contract fidelity

- **Tasks:** T027-T035 of `## Phase 5:` are ticked, and the work is present. T027/T028 are
  `tooling/speckit/test/review-plan.test.mjs`, T029 is `tooling/speckit/test/verdict.test.mjs` and T030 is
  `package.json:35`. T031 changes `tooling/speckit/governance/classes.json:2,71,96-97,106-110` and T032 changes
  `tooling/speckit/bin/review-plan.mjs:8-13,67-70,174-240,272-289`. T033 is
  `tooling/speckit/extensions/story/commands/speckit.story.review.md:17-25,62-63`. T034 changes
  `speckit.squad.lens.md:39-42` and `.claude/agents/triage-tara.md:30-34`. For T035 both `extension.yml` versions
  are bumped (story 2.2.0, squad 2.1.0). The re-rendered `.specify/extensions/**`, `.registry` and the two
  `.claude/skills` copies are committed, and `sync-check` reports them in sync. The re-render also changed the
  version line of the other squad and story skill copies, which is expected. Nothing else outside the phase
  changed. `route.json` shows the phase routed to `implementer-ivan` (`unmatched`).
- **FR-012 / R5 (classes.json):** each `lit` and `svelte` lens text starts with `frontend`'s full text and adds its
  stack's rules. `area_paths` gives `lit` `packages/mission-ui/**` and `svelte` `packages/mission-shell/**`.
  `frontend` keeps all five earlier patterns and adds the two `!` exclusions. `stack_lenses` is
  `["rust-host", "lit", "svelte"]`, names only, and each name has an `area_paths` entry. `cross-runtime-contract`
  requires `["contract", "rust-host", ["frontend", "lit", "svelte"]]`. `plan()` (`review-plan.mjs:67-70`) counts the
  group as met by any member, adds only the members the feature holds, and reports an unmet group as missing without
  adding any member. This matches PLAN-CORRECTNESS-1-007 option b. No other script reads `required_areas`, so no
  consumer breaks on the nested array.
- **FR-013 / R5 (`phase N`):** `phasePathSet` (`review-plan.mjs:216-240`) takes the union of the tasks paths of
  phase N (through `lib/phase-paths.mjs`, which already drops `specs/` and `ops/`) and
  `git diff --name-only --no-renames <base.sha>..HEAD` with `specs/` and `ops/` dropped. `phaseLenses`
  (`:207-213`) keeps the class `review_lenses` always. It keeps each approved area, required ones included, that has
  no `area_paths` or whose patterns match a path, and adds each stack lens whose patterns match a path. Stack lenses
  depend neither on `routing.json` nor on the routed profile. The `areas` and `phase` matching go through one
  matcher, `areaMatches` (`:183-190`, which applies R2's `!` rule). It fails closed: a missing or non-SHA `base.sha`,
  a base that is not a commit, a missing phase or tasks.md, and a missing required area each exit 1, and a bad phase
  argument exits 2.
- **Boundary challenge (my own inputs, run through the exported `plan`, `phaseLenses` and `suggestAreas`; nothing
  written to the repository):** `packages/mission-ui/` and `packages/mission-ui/**` give `lit`.
  `packages/mission-ui-extra/x.ts` suggests `frontend`, not `lit`. `packages/mission-ui/eslint.config.mjs` with
  approved area `frontend` gives `lit` and drops `frontend`, so the file-name fallback does not get past the
  exclusion. Areas `[frontend, lit]` on a mission-shell file give `svelte` only. `apps/desktop/src-tauri/` and a
  root `Cargo.toml` give `rust-host`. A `cross-runtime-contract` feature with `svelte` on a crates-only phase gives
  `contract, rust-host` and drops `svelte`. Each result matches FR-012/FR-013 as written. The bare-directory case is
  R1-02.
- **US4 s10 / PLAN-FRESH-2-003:** the canonical review command and its rendered skill always run `review-plan.mjs
  phase <N>`, stop when it exits non-zero, and let `lenses=` only add lenses. The `/ocelle-run` and `/ocelle-land`
  changes (pass no `lenses=`) are tasks T037/T038 of phase 6, not this phase.
- **FR-014:** `verdict.sh` already rejected a review by an implementer profile. T029 pins this for every entry of
  `routing.implementers`, with a `reviewer-renata` control.
- **Constitution:** VII: no home, temporary or sandbox path and no bare legacy issue number in the diff or the phase
  evidence (grep of the diff and of every file in `reviews/phase-5/`), and `npm run hygiene` is clean. VIII: the red
  commit `ccaa559` holds only the two test files. IX: the computed lenses do not depend on the implementing profile.
  X: all five phase commits are signed off with conventional subjects.
- **Lenses:** *security*: `phase N` validates its argument before building any path. It resolves `base.sha` through
  `inside()` (realpath confined to the repository) and checks it against `SHA_RE` and `cat-file -e` before passing
  it to git. It uses fixed git arguments without a shell. Feature-record dropping cannot hide a stack path, because
  no stack lives under `specs/` or `ops/`. *docs-hygiene*: the changed prose (triage-tara, squad lens, review
  command, classes.json texts) is plain, accurate and free of private references.

## Test quality

- The red log `red-phase.log` shows every new `review-plan.test.mjs` case failing on missing behaviour: the
  `phase` subcommand gives a usage error, `areas` suggests `frontend,a11y` for mission-ui, and the `classes.json`
  fields are absent. None fails on setup. `verdict.test.mjs` passes at red by design (regression, FR-007), as the
  red commit message says.
- `git diff ccaa559..HEAD -- tooling/speckit/test/` is empty, so no test changed after its red commit.
- Every case asserts exact output (`deepEqual` on lenses and paths, exit codes, `problems` text) on fixture
  repositories built from the committed scripts and governance. No case has a conditional assertion, a skip, a
  mock of the unit or a swallowed error (`parsed()` returns null, and the assertion then fails).
- Coverage: US4 s1, s2, s3, s5, s6, s7, s8, s9 and s11 each have a case. s4 is in `verdict.test.mjs`, and s10 is
  procedure text checked here. The area-without-paths case, the area-matched-by-diff case, the unmet any-of group
  and the fail-closed paths are covered, as are the T028 config cases.
- No `scaffold.sha`; none needed.

## Checks run

| Command | Candidate SHA | Result |
|---------|---------------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 5` | 9439ad4 | `fail`: 3 environmental hygiene tests at HEAD, the same 3 at base (R1-01) |
| `node --test tooling/speckit/test/review-plan.test.mjs tooling/speckit/test/verdict.test.mjs` | 9439ad4 | pass, 19/19 |
| `npm run test:scripts` | 9439ad4 | pass, 433/433 |
| `npm run hygiene` | 9439ad4 | pass, 0 findings |
| `node tooling/speckit/bin/sync-check.mjs` | 9439ad4 | pass, in sync |
| `cargo test` (inside tdd-check) | 9439ad4 | pass |
| `node tooling/speckit/bin/review-plan.mjs phase 5` | 9439ad4 | exit 0, lenses `[security, docs-hygiene]` |
| `cargo fmt --check`, `cargo clippy -- -D warnings` | - | not run: the phase changes no Rust file |

## Earlier findings

None: this is round 1 of phase 5.
