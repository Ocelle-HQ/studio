# Spec Kit flow diary

Newest date first. One fact per entry, with its evidence (feature, phase, round, commit or run link) and a
`Candidate:` when there is a fix to make. Written by the retrospective of `/ocelle-land`; run metrics come from
`summary.sh`, never by hand.

## 2027-01-02

- 018's plan probe PLAN-CONTRACT-1-001 checked only a boolean discriminator, so the generated TypeScript types gave
  all 8 unions (25 branches) the schema name as their tag instead of the wire `const`; phases 1–3 passed with it and
  the phase-4 implementer found it when the port would not type-check. Evidence: specs/018-spec-kit-read-model
  research R19, T038a, fix 4ea88ac. Candidate: the contract gate asserts that every generated discriminator literal
  equals its branch const (now `discriminator.test.mjs`); plan probes of a generator cover each discriminator shape
  the contract uses.
- Editing an implementer's fix note after an operator answer invalidated an approved review, because
  `story_review_integrity` matched `round-[0-9]*.md`; neither an operator acceptance nor a new round could recover it,
  only a tooling op. Evidence: 018 phase 4, 3c6b638 then a33f499 refused; fixed by #241/#248. Candidate: commit a fix
  note once, after every operator answer of the round.
- Two mid-run merges of `main` (PR #126 went dirty on a package.json conflict) each staled the latest phase's review
  and left the open phase's base before the merge; each needed a drift-main row, an operator acceptance under the
  standing pre-approval, and a re-taken `base.sh`. Evidence: 018 6a34ce4 (phase 3 accepted bac0365, phase 4 base
  re-taken), 5bbc038 (phase 4 accepted 93bcfeb). Candidate: `units.sh` could treat a merge commit whose only phase-path
  changes come from `main` as not staling the review.
- A test helper under `test/` that imports a module missing at the phase base failed the tdd-check rule (a helper has
  no assertions, so it cannot be red on the scaffold). Evidence: 018 phase 4 round 1 R1-01, tdd-check.json at
  ac70c0a; fixed in 8c78a4f by typing the helper from modules present at base. Candidate: the implementer profile
  notes that shared test helpers import only what exists at the phase base.
- The `contract` step ran 232–253 s on three CI runs of 018 phase-4 code against 161–174 s for phase 3, with no cause
  in the change: per-test durations grew ×1.5 uniformly, mostly in vendored tests the phase does not touch; the
  generator and the local 2-core suite were unchanged (107 s vs 105 s); the runners were in different Azure regions.
  The operator accepted it as runner variance. Evidence: docs/ci.md (run 53152912765 and the phase-4 comparison);
  approvals.md budget option-a. Candidate: #233 (budgets against a rolling baseline, not one run).
- Cargo's shared `target/` let the red/green worktrees and local builds overwrite each other's binaries: one invalid
  red log in 018 phase 2, and a `studio-stub` test that fails until `cargo clean -p studio-stub` because the stub bakes
  a deleted worktree path in at compile time (seen in four reviews). Evidence: 018 phase 2 report and round 1 R1-04,
  landing round 1 L1-04. Candidate: the worktree runner uses its own `CARGO_TARGET_DIR`.
- 018's C-009 terminology conflict (Spec Kit's upstream word "feature" in generated and wire paths) was not found in
  design; it surfaced as 44 findings mid-phase-1 and needed an operator exception (R18) and a new task T015a.
  Evidence: specs/018-spec-kit-read-model research R18, approvals c009-exception. Candidate: the plan squad's
  docs-hygiene lens runs `pnpm test:terminology` against the planned paths.
- no-copy's contract assumed the stock Spec Kit checklist is unticked; generated checklists are ticked, and the corpus
  passed only because the implementer annotated every item. Evidence: 018 phase 3 round 1 R1-02, operator answer A
  (checkbox normalisation, 8291c4c). Candidate: none beyond the follow-up to list the step in contracts/no-copy.md.
- Pushing while a CI run was in progress cancelled that run several times during 018 phases 3 and 4, losing figures
  that budget tasks (T016, T051) needed and forcing reruns. Evidence: the PR #126 run list (cancelled runs). Candidate: hold pushes while a run a budget task waits on is in
  progress, unless the new head has the same production code and its run replaces it.

- Merging main early in a landing made `red.sh` record exit 2 for a landing fix: `red.sh` and `tdd-check.sh` select
  suites from `base.sha` to the commit, that range then held main's mission-shell changes, so main's dormant
  mission-shell browser suite ran, and the runner does not read main's `gates/dormant.json`. The merge and the fix
  had to be reverted and redone. Evidence: 032-mission-ui-story-suite landing, `red-fix-3.log` (fa29e93e), reverts
  e160d33c and beacefdd, restore 84e14baa. Candidate: `red.sh` refuses a range that contains a merge commit, and
  suite selection honours `gates/dormant.json` at the commit under test.
- `verdict.sh` defines a phase's end as the next phase's `base.sha`, so a landing fix to an earlier phase can never
  read as fresh, however many rounds approve it; phases 1 and 2 needed operator acceptances. Evidence:
  032-mission-ui-story-suite phase 1 round 5 and phase 2 round 4 (`fresh:false`), acceptances 52a0ac6e and
  76582450. Candidate: #250.
- The last phase's end is HEAD, so every landing code commit, the merge of main included, makes its review stale:
  phase 4 needed an hour-long `tdd-check.sh`, a new architecture receipt and a round 3 only to reflect phase 1 and 2
  fixes, and went stale again at the merge. Evidence: 032-mission-ui-story-suite phase 4, 120a7ffd, 9a15c1d7,
  e1dfae33; `units.sh --require-all` fails at c11b64a2. Candidate: #250.
- A measurement script an implementer ran set `git config user.name` and `user.email` inside a linked worktree;
  a linked worktree shares `.git/config`, so 25 pushed commits carry a placeholder identity. Evidence:
  032-mission-ui-story-suite b4c0ab80..d66ba4d6. Candidate: #240.
- Moving 032's tests into main's split test file during the merge left four unused imports that only `npm run lint`
  on the merged tree caught; the test suites, hygiene and sync-check all passed. Evidence:
  032-mission-ui-story-suite 828bbb96. Candidate: `/ocelle-land` step 2.4 lists `npm run lint` for governance
  changes, run after every merge of main.
- An operator round whose done condition is an external check (SonarCloud's PR gate) cannot be verified until the
  fix is pushed, so the first review round after the fix was `changes_requested` on that alone. Evidence:
  032-mission-ui-story-suite phase 1 round 4 R4-01, cleared in round 5 after the push of 9a10fc62. Candidate:
  `/ocelle-land` pushes the fix before the review round when an operator round names an external check.
- `tdd-check.sh` runs took 40 to 60 minutes or more each, and a combined phase 1 and 2 run hit the 2-hour
  background limit mid-run and left a worktree to remove by hand. Evidence: 032-mission-ui-story-suite landing,
  881941cd and f6bf67a8 (phase 2 rerun alone). Candidate: as in the 2027-01-01 entry, run only the suites whose
  paths the phase touches.
- Phase 4's R1-01 fix was first landed test-after and had to be re-landed red-first. Evidence:
  032-mission-ui-story-suite phase 4, 3413bfc9 (revert), 336a60f1 (red), a8b15d72 (restore). Candidate: none
  beyond the implementer profile's shared contract, which already requires red first.
- The first narrowing of `story_review_integrity` filtered `git status --porcelain` lines on the destination path
  only, so a staged `git mv round-2.md round-2-old.md` hid a `changes_requested` round (`verdict.sh` gave
  `approved`); the implementer's own scenarios did not cover renames, and the reviewer's throwaway-repository probe
  against base caught it. Evidence: ops/019-review-integrity-round-glob phase 1 round 1 (R1-01), fixed red-first in
  f17030e and cc997e0, approved in round 2 (7d45086).
- `tdd-check.sh` re-runs every suite, a cold cargo build included, for a phase that touches only a shell script and a
  node test: each run took 15 to 45 minutes, a reviewer's re-run hit the 30-minute background limit and was stopped,
  and the check ran four times for a 40-line change. Evidence: ops/019-review-integrity-round-glob phase 1
  (`reviews/phase-1/tdd-check.json`, rounds 1 and 2). Candidate: `tdd-check.sh` selects suites by the phase's changed
  paths, as `red.sh`'s selection could.
- `red.sh` failed in setup (exit 2, `ERR_PNPM_NO_OFFLINE_TARBALL`) because the shared pnpm store was missing packages;
  `pnpm fetch --ignore-scripts` filled it and the re-run passed. Evidence: ops/019-review-integrity-round-glob phase 1
  red commit e4e8d2b. Candidate: the red/green worktree setup runs `pnpm fetch` when the offline install misses.
- `base.sh` writes `reviews/phase-N/base.sha` but does not commit it, so the tree is dirty right before the implement
  delegation that `/ocelle-run` requires to start clean; the file is in the implement role's scope and the implementer
  committed it (b551285). Candidate: `base.sh` commits `base.sha` alone, as `route.sh` does with `route.json`.
- Two lanes running in parallel each created an op numbered 019 (ops/019-review-integrity-round-glob,
  ops/019-sonar-generated-exclusions); `op-new.sh` numbers from the branch's own `ops/` directory. No script keys a
  feature by number alone (every `FEATURE_RE` and the scorecard sort use the full path), and `main` already holds two
  `specs/029-*`, so nothing breaks. Candidate: none needed; `op-new.sh` could warn when `origin/main` or open branches
  already use the number.

## 2027-01-01

- A full `tdd-check.sh` run takes about an hour on a `scripts/**`-only op, because each red commit, the base and the
  head run the whole script suite. The first run hit a 30-minute background limit, was stopped and left its
  temporary worktree behind, and it had to be removed by hand. Evidence: op 019-sonar-generated-exclusions phase 1
  (the rerun passed at 9628b3c, `reviews/phase-1/tdd-check.json`). Candidate: `tdd-check.sh` removes its worktree
  when it is interrupted, and runs only the suites whose paths the phase touches.
- `base.sh` writes `reviews/phase-N/base.sha` but leaves it untracked, so the orchestrator has to commit it by hand
  before the clean-tree check that precedes delegation. Evidence: op 019-sonar-generated-exclusions, f0bb05a
  (`chore(phase-1): base record`). Candidate: `base.sh` commits `base.sha` alone, as `route.sh` does for
  `route.json`.
- When only evidence commits follow a `tdd-check.json`, reviewers handled it inconsistently: round 2 accepted the
  check from the previous head without rerunning it (a departure the skill does not allow), while round 3 needed a
  fresh hour-long run. Evidence: op 019-sonar-generated-exclusions phase 1 `round-2.md` ("Checks run"), 6c6f0f7.
  Candidate: `tdd-check.sh` or `verdict.sh` accepts a check whose head differs from HEAD only by files under
  `reviews/`, `evidence/` and `tasks.md`.
- A review's read-only `gh api` GET calls were denied by permissions, so external evidence relayed by the
  orchestrator (PR CI and SonarCloud) could not be verified inside the lane. That cost a full review batch and an
  operator acceptance (R3-01). Evidence: op 019-sonar-generated-exclusions phase 1 `round-3.md`, acceptance 139ad8b.
  Candidate: the orchestrator commits relayed external evidence with its own provenance, or reviewers get read-only
  GitHub access.
- A PR-time SonarCloud analysis cannot show that `sonar.exclusions` works, because it lists only changed files (a
  hand-written control file was "not found" too). Exclusion evidence exists only on main's analysis after the merge.
  Evidence: op 019-sonar-generated-exclusions `evidence/sonarcloud.md` (7803b05), PR #239. Candidate: op templates
  for Sonar scope changes plan the check on main's post-merge analysis from the start.
- Adversarial probing in review found a real bypass: the test's properties reader missed whitespace-separated and
  escaped keys, so the exclusions could be widened without failing the test. It was fixed red first. Evidence: op
  019-sonar-generated-exclusions phase 1 round 1 (R1-01), red a506853, fix 22b6643.

## 2026-12-31

- After the landing merge of `main`, `tdd-check.sh` counts `main`'s own new tests among the phase's final tests and
  runs them on the phase base and scaffold, where `main`'s code is missing: the cargo suite fails to build (exit 2) and
  the check fails although the phase's own red and green hold. A landing fix round therefore cannot reach `pass`.
  Evidence: 029-shell-settings-tools phase 4 round 4 (R4-01; `crates/studio-core/tests/retry_drain.rs` from 36397b68,
  E0432/E0599), operator acceptance cbbc9c54; the same check passed before the merge at 0d898dd3. Candidate:
  `tdd-check.sh` leaves out test files that reach the range only through merges of `origin/main`.
- An operator round edited after its commit invalidates the whole phase (`story_review_integrity` counts every
  modification, a revert included), and the only way back is a history without that commit. Evidence:
  029-shell-settings-tools 3c2808bc on `round-3.md`; #230 was closed and the work moved to branch `-2` and #234.
  Candidate: `record-gate.sh` or a helper writes operator rounds and their provenance in one commit, and the integrity
  check names the fix.
- `units.sh --require-all` fails after the landing merge of `main`: `verdict.sh` judges the last phase's freshness at
  HEAD, so `main`'s code makes phase 4's approved round stale, although `/ocelle-land` says `--require-all` judges the
  branch before `main` is merged. Evidence: 029-shell-settings-tools at 79fa2ded ("phase 4: code changed after review
  round 2"); it passed at 77477b39. Candidate: `verdict.sh` ends the last phase at `reviews/landing/start.sha` when it
  exists.
- Review findings that are test gaps in code that already behaves correctly cannot have a red commit, so the fixes were
  shown red by mutation and logged by hand. Evidence: 029-shell-settings-tools phase 3 round 1 (R1-01, R1-02), cabf2a73,
  `reviews/phase-3/mutation-fix-1.log`; phase 4 ffdca1f5. Candidate: a scripted mutation-evidence record that
  `tdd-check.sh` can verify.
- The approved design artifacts disagreed on focus for a section switch (research R5 and the squad fix: content; T017
  and `handoff-14.md` item 15: none), and the conflict reached code and needed an operator decision in phase 2.
  Evidence: 029-shell-settings-tools `reviews/phase-2/architecture-1.json` ARCH-001, decision 16a2fa11. Candidate: the
  analysis step cross-checks each task's behaviour clauses against the research decisions.
- `tdd-check.sh` runs about 40 to 45 minutes per phase, mostly the node suite, so it outlives a 30-minute background
  limit: the lane and the reviewer each lost runs to it, and one to a container restart. Evidence:
  029-shell-settings-tools phases 2 to 4 (phase 2 round 1, phase 4 rounds 1 and 2). Candidate: `tdd-check.sh` runs only
  the suites the phase touches, or caches the base and scaffold runs.
- A scope check on the implement step with the phase base record as its base flags the coordinator's own `route.json`
  commit as the implementer's. Evidence: 029-shell-settings-tools phase 3 (`scope-check.sh implement 5d7d5ef6` named
  `reviews/phase-3/route.json`; base 7ac95394 passed). Candidate: `/ocelle-run` step 4.1 names HEAD after `route.sh` as
  the base of the implement scope check.

- 034's spec check, squad and first phase review used Kiblet's issues only through a paraphrase, and missed that a
  correction has two texts and that separating also undoes what the owner joined. A comparison with the exact words after
  the pull request was opened found it, so the operator approved the text a second time. Evidence: 034 phase 1 round 2,
  commit 98746bcc. Candidate: a decision that rests on another repository's issues quotes their exact words before the
  spec gate, or says at each gate that it could not.
- Committing the red/green check outputs moved HEAD again, so the reviewer of 034 repeated the check of about 33 minutes in
  phase 1 rounds 1 and 3 with only review records changed. Evidence: 034 `tdd-check.json` at eba2b602, round 3.
  Candidate: as for op 018 below, a later commit that only adds check outputs counts as the same candidate.
- The hook against pushes to `main` blocked commands that pushed only the feature branch and named `main` elsewhere, for
  example in a fetch. Splitting the command worked. Evidence: 034 feature gate and landing pass. Candidate: the hook
  reads the arguments of the push, not the whole command.
- One red run of 034 had an unrelated failure in `scripts/terminology.test.mjs` (a planted file was missing), and the next
  run passed; its log replaced the first one. The cause is not known; a race with `scripts/manifest-screen.test.mjs` is
  possible. Evidence: 034 phase 1, red commit bec5205a. Candidate: `red.sh` keeps the log of an earlier run.
- 034's run summary was written before the feature gate and was out of date after the landing changes. Evidence: 034 phase 1
  round 3 R3-03, landing round 1 L1-04. Candidate: `/ocelle-land` makes the summary again after its last review round.
- 018's svelte drift came from Dependabot PR #100: it bumped root and apps/storybook to 5.60.2 but not mission-shell's
  peer pin. The check that would have caught it (`test/package.test.ts`) runs only in the browser `unit` project, which
  no CI job runs. Evidence: triage 033, op 018 red commit f1d5d0ad. Candidate: Dependabot groups every workspace svelte
  pin into one update, so peer pins move with the root.
- A pnpm-lock.yaml change is a shared input, so `tdd-check.sh 1` selected every suite, the cargo suite included, for a
  one-line peer pin. Each worktree run took about 14 minutes; the first check hit the 30-minute background limit and
  the rerun took about 40 minutes. Evidence: op 018 phase 1 `check-*.log`, `tdd-check.json`. Candidate: a lockfile
  change selects the suites of the importers whose entries changed, not every suite.
- `base.sh 1` records the base before `route.sh 1` commits the routing record, so `scope-check.sh implement` against
  `base.sha` lists `reviews/phase-1/route.json` as outside scope. The check against the pre-delegation HEAD passed.
  Evidence: op 018 phase 1, base 71ef4bde, routing commit ecd1e417. Candidate: the implement scope allows the phase's
  own `route.json`, or the flow routes before it records the base.
- The commit of the red/green check outputs moved HEAD, so the committed `tdd-check.json` named 03fd66cf, not the review
  candidate, and the reviewer re-ran the full check (about 40 more minutes). Evidence: op 018 phase 1 commits 526f93c1
  and d92878bf. Candidate: `tdd-check.json` treats a later commit that only adds check outputs as the same candidate.
- mission-shell's whole `unit` project stalled locally after the files failing on stale `@spec-kitty/*` imports, while
  each file finished on its own, and Chromium needed a symlink from build 1234 to the cached 1243. Evidence: op 018
  phase 1 `evidence.md`, round 1 R1-02. Candidate: #69.
- A merge of `main` into the branch during the run (5ba8b7a0) made 028 phase 1's approved round 2 stale, and a third
  review round was needed. Evidence: 028 phase 1 rounds 2 and 3. Candidate: `base.sh` and `verdict.sh` warn when the
  branch gained a merge commit after the phase base.
- The phase reviews of 028 ran no `pnpm lint` until ARCH-003, and T029 did not list it (ARCH-005), so an eslint
  failure reached CI first. Evidence: 028 phase 2 architecture-2, fix e08269f1. Candidate: the review procedure and
  the tasks template run `pnpm lint` on every candidate.
- The SonarCloud quality gate failed on 028 after two approving rounds; no review step reads it. Evidence: 028 phase 2
  round 4 R4-01, fix 85cc09f7. Candidate: the review procedure checks the Sonar gate of the candidate's CI run.
- In 028 an evidence record was committed between Architect Andy's phase receipt 4 and the review round that binds it.
  `architecture-check.sh` counts `evidence/` as a non-review path, so this made a stale partial round (exit 3), and
  the operator recovered it with a plain revert (2d11a5fc). This conflicts with operator ruling 6ca361cf, under which
  record-only commits do not move the final head. Evidence: 028 phase 2 commits 1dc32589 and 2d11a5fc, rounds 5 and 6.
  Candidate: `/ocelle-run` forbids commits between a phase receipt and its review round, and `evidence/` of the
  feature counts as review-only.
- `review-plan.mjs phase 2` dropped the `ci-perf` lens for 028's phase 2, although the class lists it and the phase
  exists to shorten CI time. The operator had to decide it (ef8cd2bf). Evidence: 028 phase 2 rounds 1 to 6.
  Candidate: a phase whose spec criteria measure CI time selects `ci-perf`.
- A test helper added in a green commit could not load at the phase base, so `tdd-check.sh 1` refused the red
  evidence (exit 2), and the fixer replaced it with a caught dynamic import. Evidence: 028 phase 1 fix 44656ff0.
  Candidate: the implement procedure says a test file must load at the base, or have its imports guarded.
- 028's equivalence test reads its expected output from the feature's own `evidence/baseline.json`, and
  `docs/hygiene.md` gives no re-record procedure, so a later rule change fails that test (it fails closed) and forces
  an edit to 028's evidence. Evidence: 028 ARCH-002, landing round 1 L1-01. Candidate: #215.
- Under operator decision 95e8d6a7, 028 records `diff_check.ok: false`, although data-model.md requires true, and no
  script validates the record. Evidence: 028 phase 2 round 6 R6-01, landing round 1 L1-03. Candidate: none; recorded
  so a later reader does not mistake it for a defect.
- After a landing merged `origin/main`, `tdd-check.sh` failed a phase whose code was unchanged: it takes every test
  file changed since `base.sha` as the phase's final tests (`tdd-check.sh:151`, `story_test_changes`), so 030's
  merged-in settings tests ran against 006's pre-phase base and scaffold and could not build (exit 2). The operator
  accepted phase 4 at round 7. Evidence: 006 phase 4 round 5 (base exit 1) and round 7 R7-01, R7-02 (base and
  scaffold exit 2), `operator-accepted.md` (0a317c42). Candidate: #220.
- Two missions met only in the merged tree: 030's `mission_status_health` matches `DegradedReason` with no wildcard
  by design, and 006 added `SupervisorPanicked`, so the landing merge of `origin/main` did not compile and needed an
  operator round. Evidence: 006 phase 4 round 6 OP-05 (22b585e9), FR-019, fix a2abdc73. Candidate: the landing pass
  builds `git merge-tree` of `origin/main` before its last review round, not only checks it for text conflicts.

## 2026-12-30

- 029's spec checks 1 and 2 found issues; check 3, the last one the cap allows, was clean with seven notes. Applying a
  note would have made the clean check stale with no check left, so the notes went into the fixes of squad round 1.
  Evidence: 029 `reviews/spec/check-1.md` to `check-3.md`, plan.md P4. Candidate: the spec-check step says that notes
  of a clean last check go to the squad fix.
- `review-plan.mjs phase 1` dropped the `rust-host` lens in 029, although the phase rewrote that lens and the Rust
  profile: no path of the phase is a Rust path. The brief for the review had to name them. Evidence: 029 ARCH-003,
  phase 1 round 1. Candidate: a change to a lens in `classes.json` or to a profile selects the lens it belongs to.
- Ticking the task boxes changed the digest of `tasks.md`, so `analysis-status.sh` and `architecture-check.sh
  execution-status` reported stale during phase 1 with no other change. Evidence: 029 commits c810ae08 to ce3d33d9,
  phase 1 architecture receipt 1. Candidate: the tasks digest ignores the state of the check boxes.
- A governance-text phase runs all four suites, cargo and mission-shell included, because `tooling/speckit/` is a shared
  input of `story-suites.mjs`. In 029 `red.sh` took about 11 minutes and `tdd-check.sh` about 33 in a hosted session.
  Evidence: 029 commits f8c7fea1 to c810ae08 and ce3d33d9 to 971038e4. Candidate: `classes.json`, the profiles and
  `architecture-review.md` do not count as a shared input for cargo and mission-shell.
- `tdd-check.sh` refuses base-red evidence when the red test reaches its missing target through a workspace-package
  import: `story-test.sh` labels `@moes-media/mission-ui/src/contract/settings/index`, missing on base, as
  missing-package, not module-not-found, although the plan (D6, T018) requires that import. Evidence: 030 phase 3
  `tdd-check.json` (fail, "unusable red evidence (exit 2)"), round 1 R1-01, `operator-accepted.md` (8e08cc7e).
  Candidate: #194.
- A phase's `tdd-check.sh` run took about 50 minutes in 030 phase 3: it runs the full Rust and TypeScript suites four
  times, and a shared cargo target left stale `studio-stub` binaries that bake in the paths of deleted worktrees. Two
  background runs hit their time limits and left `/tmp` worktrees behind. Phase 4 took under a minute. Evidence: 030
  phase 2 and 3 `evidence.md` (stale-binary note), phase 3 tdd-check runs. Candidate: give `tdd-check.sh` its own
  cargo target and remove its worktree on exit.
- Implementers named the wrong base in their evidence: the commit that records `base.sha` rather than the SHA it
  holds. Evidence: 030 phase 2 R1-02 and R2-02, phase 3 R1-02 (fixed in 07725683). Candidate: the evidence template
  takes the base from `base.sha`.
- `scope-check.sh implement <base.sha>` always flags `reviews/phase-N/route.json`, because the routing commit comes
  after the base the phase records. Each implementer reported it as noise. Evidence: 030 phases 1 to 4 implementer
  reports. Candidate: scope-check allows the phase's own routing record in the implement role.
- An operator decision relayed mid-phase (pin ARCH-010/011 with fixtures in phase 3) reached the implementer as a
  message only, so Architect Andy's phase receipt could not verify it and routed it to the operator as blocking
  (ARCH-012), costing a gate. Evidence: 030 phase 3 `architecture-1.json`, decision 3816f734. Candidate: record a
  relayed operator decision that widens a phase's scope (an operator round or a decision record) before the
  implementer acts on it.
- A test-only fix for a "test cannot fail" review finding cannot have a red commit: the code is already correct.
  The fixer replaced it with mutation evidence, and the next round accepted that. Evidence: 030 phase 2 R1-01,
  `fix-1-mutations.log`, round 2 R2-01. Candidate: the fix procedure names mutation evidence as the accepted proof
  for a finding about test strength.
- Implementer subagents twice wrote a stray file at the filesystem root when a shell variable expanded empty, and the
  built-in removal check then refused the cleanup to the agents and to the lane. Evidence: 006 phase 1
  (`/evidence-panic_status.log`) and phase 4 implement (`/conc-b.out`). Candidate: the implementer profiles say that
  scratch files go only under the session scratchpad and that a variable is checked before it is used in a path.
- Reusing `red.sh`'s `STORY_CARGO_TARGET_DIR` for later gate runs gave false failures: the `studio-stub` binary kept
  the fixtures path of `red.sh`'s temporary checkout compiled in, and cargo did not rebuild it. Evidence: 006 phase 4
  `reviews/phase-4/round-2-fixes.md` (fix round 2). Candidate: `red.sh` and `tdd-check.sh` use a private target dir,
  or the story skills say never to share it.
- `tdd-check.sh` took about 85 minutes on a Rust phase, past the one-hour limit of a background tool call, so it had
  to be rerun with a two-hour limit. Evidence: 006 phase 3 fix round 2 and review round 3. Candidate: the story-fix
  and story-review skills name the limit, or the base and scaffold overlay runs get faster.
- Operator-round finding IDs repeat across phases: OP-01 and OP-02 named decisions in phase 2 round 2 and again in
  phase 4 round 2, and the analysis had to qualify every reference. Evidence: 006 analysis I28 (61e495b4), fixed in
  0a23d834. Candidate: phase-qualified IDs in the operator-round template (P4-OP-01).
- `summary.sh` counts the blocking findings of an operator round as 0: phase 4 round 2 had two (OP-01, OP-02), and
  the summary shows "1, 0, 0". Evidence: 006 run summary b52b8af4, `reviews/phase-4/round-2.md`. Candidate: count the
  blocking rows of operator rounds.
- The bounded-parse design took nine analysis passes on a hand-written YAML scanner before it moved to libyaml's own
  scanner and events. Evidence: 006 phase 3 decision and analysis commits 14de386f to 610e79fb. Candidate: a security
  bound on a parser starts from the parser's own primitives.
- `scope-check.sh implement` fails once the lane's `chore(phase-N)` check-outputs commit sits on top, because
  `tdd-check.json` is outside the implement role; it passes at the implementer's last commit. Evidence: 006 phase 3,
  1b741e10 on top of 889aa31c. Candidate: allow the phase's `tdd-check.json` and `check-*.log` in the implement role,
  or document running the scope check before the outputs commit.

## 2026-12-29

- 027 estimated the pooled hygiene leg's CI time from a serial CI/local ratio (336/282, about 1.19). That predicted
  about 252-268 s. CI took 328-342 s, a ratio of about 1.7: under the pool, each `check-hygiene.mjs` run competes with
  two internally parallel `test:scripts` runs on 4 vCPU and goes from about 7 s to 17-40 s. Plan D8's trigger fired.
  Evidence: 027 research.md § R2; jobs 162068801653 and 162092014520. Candidate: ci-perf plans size a pooled target
  from summed CPU / runner cores, or from a CI run of the pool, not from a serial ratio.
- After the amendment, 027's SC-001 bound ("at most 480 s") equals the leg's own `--deadline-ms`, so a proven leg meets
  it by definition: only "proven" can fail. Evidence: 027 spec check 3 SPEC-3-02, analysis U3, execution receipt 3.
  Candidate: the spec check flags a speed criterion that is no stricter than a fail-closed limit of the same run.
- Amending the subject of a committed architecture decision record (9ec28e9) made `architecture-check.sh` refuse it, and
  the lane restarted on `claude/op-027-proof-leg-time-r2` from 1cedd9a. Evidence: 027 phase 2 decision, re-recorded
  as 620b65a. Candidate: `record-gate.sh` or the docs warn that decision-record commits are bound by their message and
  are never amended.
- Auto mode refused to push the agent-written SC-001 amendment (152defd8) as "undermining oversight". It refused again
  after the orchestrator relayed the operator's approval. Only a permission grant in the lane session let it through,
  about 1.5 hours later. Evidence: 027 landing, push of 152defd8 and 19eab2d5. Candidate: when an operator decision
  relaxes an acceptance criterion, the orchestrator records the decision first (an `approvals.md` row naming it), so
  the lane's amendment follows a recorded decision and does not precede it.
- One amendment to an approved criterion took 7 agent calls and 3 gates before landing could go on: planner, spec
  check, verify, analysis twice, tasks fix, Andy receipt. Every approved artifact goes stale on any edit.
  Evidence: 027 commits 152defd8 to 704509d7. Candidate: none proposed; measure in CI before the spec fixes a number.
- `verdict.sh` takes only a phase number, so it cannot validate a landing round. 027's landing round 1 was checked
  only by `scope-check.sh`. Evidence: 027 `reviews/landing/round-1.md` (c6be3a78). Candidate: `verdict.sh` accepts
  `landing`.
- In 027's landing review, `pkill -f "story/scripts/tdd-check.sh 2"` also killed a `tdd-check.sh` process the reviewer
  had not started. Evidence: 027 landing round 1 report. Candidate: profiles stop only the processes they started,
  by pid.
- A `tdd-check.sh` worktree with the checkout's `node_modules` symlinked in let `pnpm install --frozen-lockfile` write
  through into the checkout's ignored `node_modules`. Evidence: 027 landing round 1 report; related #63. Candidate:
  `tdd-check.sh` refuses a symlinked `node_modules`, or installs into a real directory.
- Worked: 027's per-run log lines (worker, start, ms, stage) made the CI miss diagnosable from the log alone. Critical
  path, worker load and the CPU floor were all visible without a re-run. Evidence: jobs 162068801653 and
  162092014520.
- Worked: 027 matched SC-002 by plant id and exact pattern. `email-address` is a substring of four plant patterns, one
  of them added since the base measurement, so a loose match would have paired the wrong runs. Evidence: 027
  execution receipt 3 (ARCH-008), `research/sc002-compare.mjs`.
- 027's phase 2 had two operator rounds in a row (round 2 for SonarCloud, round 3 for a flaky test). Andy's phase
  receipt 2 was written for round 2's fix, then its blocker was remediated in the plan, so no Renata round ever bound
  it. `phase-input 2` then refused with exit 3 ("stale partial architecture round"). The only recovery the validator
  accepts is a Renata round that binds the stale receipt: round 4 reviewed the old candidate 3a49885 and copied
  findings already fixed at HEAD, ivan wrote a no-change fix note, and only round 5 decided the phase. That is one
  extra Renata call and one extra implementer call, plus about 5 hours waiting for the operator. Evidence: 027
  `reviews/phase-2/architecture-2.json` (79449c7), round-4.md (e788dd7), round-4-fixes.md (e25a713), round-5.md
  (40b223d). Candidate: when a phase receipt is blocking and the next round is an operator round, the orchestrator
  runs a Renata round first to bind the receipt; or `architecture-check.sh` accepts an operator round
  (`reviewer: human:`) that names the receipt as binding it.
- A race in 027's phase 2 pool test (plant 0 waited for a file plant 1 wrote before its process exited) passed every
  phase round and failed only in landing, in 1 of 4 local `pnpm test:scripts` runs after a merge of main. It mattered
  because `test:scripts` runs inside the hygiene gate and both proof-leg runs that reach it. Evidence: 027
  round-3.md OP-03 (b707ce7), fix 9d3a536; the reproduction with a 1 s delay is in round-3-fixes.md (2c78fa4).
  Candidate: the review procedure runs a phase's new concurrency tests several times (for example 5 isolated runs)
  and flags any ordering assertion that waits on a signal sent before the process it orders has exited.
- Main grew the hygiene plant set (29 to 30, specs/005) after 027's phase 2 was approved. This made the earlier CI logs
  fail the SC-002 script, which compared every log with the current `plant.json`. It also staled phase 2 for a third
  main-merge accept. Evidence: 027 merge 4adeba5, sc002-compare.mjs fix 7bb778c, accept 09f346b. Candidate:
  evidence scripts read the plant set at each log's commit from the start; and units.sh does not count a merge of
  main that leaves the phase's own paths unchanged as making the phase stale (#63).
- Phase 3's implementer checked only `pnpm test:contract`. Its new `cli.test.mjs` spawn helper dropped `NODE_OPTIONS`,
  which the spawn guard in `test:scripts` refuses, so the failure surfaced first in the orchestrator's `tdd-check.sh 3`
  and cost a review round. Evidence: 008 phase 3 tdd-check 0846cd7 (`head_exit 1`), round 1 R1-01 (363c6d6), fix
  1999c4b. Candidate: the implement procedure runs `pnpm run test:scripts` (or the phase's story-test selection)
  before handing off.
- A lane `tdd-check.sh` takes 15 to 36 minutes (three full runs), past the 30-minute default limit of a background
  Bash call. The first phase 3 run was stopped mid head run and left its worktree under the system temp directory.
  Evidence: 008 phase 3, run stopped after the base and red runs; worktree removed by hand before the rerun. Candidate:
  `tdd-check.sh` removes its worktrees on exit or signal (trap), and the run skill gives tdd-check a longer limit.
- Every review round re-ran `tdd-check.sh` (15 to 36 minutes) because the committed `tdd-check.json` names the head
  before the orchestrator's `chore(phase-N): red/green check` commit, never HEAD. Evidence: 008 phases 1-5 round
  files and the landing round, all "re-ran because the recorded head was not HEAD". Candidate: the review accepts a
  recorded head whose descendants up to HEAD touch only `reviews/phase-N/`.
- Merging main at a phase boundary, as the orchestrator asked, made the just-approved phase stale and needed an
  operator accept. With T000's merge it also made a full landing fold impossible, because `fold-history.sh` refuses a
  range holding a merge. Evidence: 008 merge 2a9dbff, accept 71e9fdb, fold skip 1f3de32. Candidate: `verdict.sh`
  treats a first-parent merge of `origin/main` that touches no file of the phase as no change to the phase, or the
  lane merges main only at landing step 7.
- An implementer started `gate-proof.mjs leg --gate contract` with its work uncommitted. The proof restores each
  plant's target with `git checkout HEAD`, which overwrote the uncommitted `check.mjs`. The edit was redone and the
  proof passed on the committed tree. Evidence: 008 phase 2 implement report, green 7ab83ae. Candidate: `gate-proof.mjs`
  refuses a dirty tree.
- A test title that contained a plant's `expectFailPattern` ("pin provenance") failed the contract proof, because
  node:test prints titles in the clean run. Evidence: 008 phase 2, title renamed in 7ab83ae. Candidate: a note in the
  implementer profile's general notes, or the proof matches problem lines, not the whole output.
- These earlier findings recurred in 008, with no new candidate:
  - the guard-commit fallback for a fresh lane with no `.specify/feature.json` (merge 11a748c);
  - false scope failures on `route.json` when implementers check from `base.sha` (phases 2, 3 and 5 reports);
  - `summary.sh` dropping the landing-fold base on regeneration (regenerated at landing, not committed; section kept
    at a09dbca and e51e5a9).

- Merging `main` at each phase boundary (the orchestrator's rule) puts merge commits in the range that the landing fold
  needs, so `fold-history.sh` refuses it ("history has merge commits; fold before merging main"). The tasks planned a
  landing fold from phase 1's `base.sha` (analysis I4) that could no longer run. Evidence: 005-rust-crate-rename merges
  4019ae03, 5877839d and 0dad7002; operator gate `fold-landing skip` (f7dfb248). Candidate: `/ocelle-run` either folds
  each phase before its boundary merge or states that the boundary merges rule out a landing fold, and the tasks
  template stops planning one in that case.
- A boundary merge of `main` made after a phase's approval makes that phase stale ("code changed after review round 1"),
  and each one needed an operator acceptance. Evidence: 005-rust-crate-rename phase 2 accept 8bc265a (merge 5877839d)
  and phase 3 accept 46c0b8c (merge 0dad7002 plus a tasks-only fix). Candidate: `story_same_code` treats a merge of
  `main` whose diff from the reviewed head equals `main`'s own change as the same code, or a scripted "main-merge"
  acceptance.
- If the implementer runs `tdd-check.sh` before committing evidence and task ticks, `units.sh` refuses the phase ("did not
  check the reviewed code"), because `story_same_code` counts `evidence/` and `tasks.md` as code. The re-run took about
  an hour. Evidence: 005-rust-crate-rename phase 3, tdd-check head 0d653136 against reviewed head 670a91ef; re-run
  committed at db370f36. Candidate: the implement skill runs `tdd-check.sh` last, after the evidence commit, or the
  freshness diff excludes the feature's `evidence/` and checkbox-only `tasks.md` changes.
- An exported `SPECIFY_FEATURE_DIRECTORY` leaks into the tooling fixture tests that `tdd-check.sh` runs at head, which
  makes the head result invalid. Evidence: 005-rust-crate-rename phase 3 review round 1, "What I could not do". Candidate:
  `tdd-check.sh` and `red.sh` unset it for the test run.
- `accept.sh` writes the fixed text "not approved" into every acceptance file, including acceptances of phases whose
  round was approved and only went stale. Evidence: 005-rust-crate-rename `reviews/phase-2/operator-accepted.md` and
  `reviews/phase-3/operator-accepted.md`; landing review L1-05. Candidate: `accept.sh` words the reason from the
  verdict (approved but stale, or changes requested).
- Plans that name a shared plant leg by its index go stale when another mission appends legs. Evidence:
  005-rust-crate-rename "index 18", which became 29 after missions 009/010; tasks-only fix 2f7419dd and re-approval
  750a4c0. Candidate: plans and tasks name plant legs by `expectFailPattern` and say "append at the end".

## 2026-12-28

- A landing fix to an earlier phase can never be fresh again: `verdict.sh` ends phase 3's window at phase 4's
  `base.sha`, and the last phase's window runs to HEAD. The operator's `tdd-gap-landing-window` row in `approvals.md`
  does not help, because `units.sh` reads only `operator-accepted.md`, so `--require-all` stays false.
  Evidence: 009 phase 3 round 3 (fc7b832), gate c5190e3, landing L1-04. Candidate: `units.sh` honours an operator gate
  row naming the phases, or landing commits after `start.sha` fall outside every phase window.
- The story scripts write `SPECIFY_FEATURE_DIRECTORY` into `.specify/feature.json`. A read-only `units.sh` run against
  001, made to check a precedent, repointed the 009 checkout, and the landing reviewer caught it. Evidence: 009 landing
  L1-02. Candidate: read-only scripts (`units.sh`, `verdict.sh`) do not persist the feature.
- A fresh lane checkout has no `.specify/feature.json`, which is gitignored, so `guard-commit.sh` refused the T000
  merge commit until the file was written. Writing it in the same Bash call did not help, because the hook runs first.
  Evidence: 009 merge 36d1f6e. Candidate: `guard-commit.sh` falls back to the branch's single `specs/*/triage.ref`.
- `base.sh` writes `base.sha` without committing it, while `route.sh` commits its routing record after the base. An
  implementer running `scope-check.sh implement <base.sha>` therefore sees the orchestrator's `route.json` as outside
  its scope. In phases 2, 3 and 4 the implementers reported false scope failures; each check passed from the
  pre-delegation HEAD. Evidence: 009 phases 2-4 implement reports, routing commits e9e36fc, bb6c5b7, baf4866.
  Candidate: the implement procedure names the pre-delegation HEAD as the scope base, or `base.sh` commits with the
  routing record.
- `summary.sh --commit` regenerates the run summary from scratch, which drops the landing-fold base that 009's tasks
  (strategy step 5) require there. Evidence: 009 d9802b5, regenerated at 886cfb6, re-added 2f8153f. Candidate: the
  summary takes the fold base from `reviews/landing/start.sha` or `landing.json`.
- The hygiene proof leg hit its 10-minute timeout on 009's c5190e3, and on main's dffa390 and 58a9e14 too; locally it
  took 624 s. #168 raised it to 15 minutes, and 009 has that change through the merge 95f16c7. Evidence: 009 landing
  L1-01. Candidate: #164.
- `tdd-check.sh 3` at landing ran more than 10 minutes in the lane, and the reviewer's runs stopped at 280 s and
  1500 s inside the speckit fixture suites. In phases 1-3 it took a few minutes. Evidence: 009 landing round 1 (Not
  run), lane background run after bd17a0f. Candidate: #164 family (check worktree cost).
- 022's analysis ran 7 times and each re-analysis found a new spelling bypass (C3 to C7, U1) until the rule became
  "any pnpmfile mention" plus decoded YAML. Evidence: 022-pnpmfile-age-override `analysis-report.md` history, operator
  decisions C4/C5 (b) and C6/C7 (a). Candidate: lens guidance for security text rules to start from decoded input and
  a mention rule, not enumerated spellings.
- `analysis-status.sh --final` exited 0 (`ok:true`) with `critical:1`. Evidence: 022 at 6822eb0. Candidate: `--final`
  fails on critical > 0.
- `scope-check.sh` refuses a branch name as its base ("base must be a commit sha"). Evidence: 022, the first squad
  round. Candidate: resolve refs, or say so in the usage.
- One lane commit carries the orchestrator's `Claude-Session` trailer instead of the lane's. Evidence: 022 c48fc18.
  Candidate: lanes take the trailer only from their own reminder.
- #63 again: all 4 phases of 022 ended on operator accepts; each red was shown in a checkout with dependencies
  (`red-*-local.log`). Evidence: 022 `reviews/phase-1` to `phase-4`. Candidate: #63.
- The local hygiene proof leg (243 s) was about twice the plan's estimate, and in CI (336 s) it grew 131 s over
  `main`, mostly from the larger `test:scripts` each planted run repeats; the operator accepted the growth for this
  landing. Evidence: 022 phase 3 review R1-02, landing L1-04, run 52222116959. Candidate: #164 (cut per-plant time); plan
  estimates for plants count the per-plant `test:scripts` time.
- As in 026, a landing begun before the #96 merge had no `start.sha` step; 022's `start.sha` was generated against
  the pre-landing head c024deb. Evidence: 022 990fbe0. Candidate: the 026 entry above.
- The feature-gate row made phase 5's approved review stale (#149): `units.sh` counted `approvals.md` as code, and
  the landing rounds had to carry the phase until `main`'s 85b82e7 fix arrived by merge. Evidence:
  014-story-test-ts-suites feature gate 5e0677e, second `main` merge 1eb1b49.
- Each `main` merge left a base-lane artifact: after 1c365c7 and 1eb1b49, `tdd-check.sh` phase 5's final-tests-on-base
  run exits 2 because landing-record, profile-scorecard and sync-check tests need `main`'s code. Phases 4 and 5 ended
  on operator acceptances. Evidence: 014 `reviews/phase-5/operator-accepted.md` (96075f9, 9b18837), landing L1-02.
  Candidate: run only the phase's own tests on the base (#63's base-lane remainder).
- `fold-history.sh` read `red-commits` lines as two fields after 014 phase 1 added a third (`tooling=<tree>`), so a
  fold would have dropped the red commits it must keep and left their SHAs unremapped. Found only by the landing
  review. Evidence: 014 `reviews/landing/round-1.md` (L1-01), fix 76f1901, red 14b7d27. Candidate: one shared parser
  for evidence records, with a test that pins producer and consumer to the same format.
- `main`'s new test-list rule (#156, sync-check.test.mjs) clashed with 014's second list `test:story-flow`; the merge
  needed an operator decision and a fix round. Evidence: 014 phase 5 round 4 (OP-01), dc8dd8d.
- pnpm 11 reinstalls before `pnpm exec` when `node_modules` and the restored manifests disagree, so D3 base runs are
  nondeterministic whenever a range changes dependency versions. Fails closed (exit 2). Evidence: 014 phase 5 round 5
  (R5-02). Candidate: #160.
- An implementer filled the shared offline pnpm store with `pnpm fetch` and the fix note did not say so. Evidence: 014
  phase 5 round 5 (R5-03). Candidate: record environment preparation, with the lockfile commit, in the fix note or
  `measurements.md`.
- `start.sha` was recorded late (3c788aa, after the first landing round) because `landing-record.mjs start` arrived
  with a `main` merge mid-landing, as in 026. Evidence: 014 `reviews/landing/start.sha`.
- The landing review's suggestion to put follow-up issue numbers in the triage record's `followed_up` does not fit
  the schema (`<feature-dir>/phase-<N>` only), so this mission's follow-ups (#123, #151, #152, #160, #161) live only in
  reviews and the PR body. Evidence: 014 `reviews/landing/round-1.md` (L1-03), 48b3700. Candidate: a `follow_up_issues`
  field in the landing record.
- The gate-row fix proved itself on its own records: after the feature-gate row (8fd0c1a) `units.sh --require-all`
  stayed ok and the phase verdict stayed fresh, with no refresh round (contrast op 013 round 3, op 017 round 2).
  Evidence: 026-gate-row-review-freshness `reviews/landing/round-1.md` (2ec8d0a).
- The plan squad caught a one-way-comparison bug before any code: landing's `tdd-check.sh` re-run would still have
  failed #149 on `units.sh:82`'s argument order. Evidence: 026 `reviews/plan/round-1/refute.md` (PLAN-FRESH-1-001,
  operator fork a).
- `check-prerequisites.sh` and `setup-plan.sh` print `BRANCH` as the feature directory name, which led a lens to a
  false branch-header finding. Evidence: 026 PLAN-CORRECTNESS-1-010, disputed in `reviews/plan/round-1/fixes-1.md`.
  Candidate: print the git branch, or rename the field.
- A `main` merge mid-run can change `/ocelle-land` itself (#96 added `landing-record.mjs start`); a landing begun on
  the old skill merged `main` before `start.sha`, so the landing-review commit is counted in phase 1. Evidence: 026
  `reviews/landing.json`, `start.sha` bb1f7ce after 74e702d and 2ec8d0a. Candidate: `/ocelle-land` re-reads its skill
  after the merge-tree check, or `landing-record.mjs start` takes an explicit commit.
- #63 again: phase 1 ended on an operator acceptance, and after the `main` merge `tdd-check.sh`'s base lane exits 2.
  Evidence: 026 `reviews/phase-1/operator-accepted.md` (8e42d58), landing L1-01. Candidate: #63.
- `tdd-check.sh`'s worktree has no npm install, so three hygiene tests (cargo-pins, operator-id, rust-toolchain) fail
  at HEAD in every phase of 001; every code phase ended on an operator acceptance. Evidence:
  001-stack-specialist-implementers `approvals.md` rows `tdd-gap-phase-1` and `tdd-gap-phases-2-8`. Candidate: #63.
- The base lane exits 2 once later phases or `main` add test files whose modules do not exist at a phase's base; the
  count grew from 11 to 13 files during the landing fixes. Evidence: 001 `tdd-gap-merge-artifact-landing`, phase 1
  round 6 (R6-01, 596cfca). Candidate: #63 (run only the phase's own tests on the base).
- The last phase's review window runs to HEAD, so every landing commit makes it stale and breaks its docs-only
  exemption. Evidence: 001 phase 9 round 4 (R4-01, 4a03063), `tdd-gap-last-phase-landing-window` (4e59cf3).
  Candidate: end the last phase's window at the landing `start.sha`.
- `tdd-check.sh`'s worktree shares `target/`, leaving a stub binary (now `studio-stub`) built with the deleted worktree's
  `CARGO_MANIFEST_DIR`; three openapi tests then fail in the checkout until the stub crate is cleaned (`cargo clean -p studio-stub` today). Evidence: 001
  phase 5 round 5 (R5-02, a5f03d7). Candidate: #63 (own `CARGO_TARGET_DIR` for the check worktree).
- A dev-dependency bump on `main` (`@eslint/js` 10.0.1, `no-useless-assignment`) turned already-accepted phases red in
  CI after a main merge, so three phases needed fix rounds at landing. Evidence: 001 phase 2 round 5 (R5-03, a9115fc),
  operator rounds 8a7013b and 75beee0.
- Fail-closed branches an implementer adds beyond the research notes reach review untested: phase 1 of 010 needed two
  fix rounds because the reviewer's mutations removed branches with every test green (10 in round 1, 2 more in round
  2, including a multi-line string that hides the only `license` line). Evidence: 010-community-files-and-licence-check
  `reviews/phase-1/round-1.md` (R1-02), `round-2.md` (R2-02), `mutation-fix-1.log`, `mutation-fix-2.log`. Candidate:
  the implement skill asks for a mutation probe of every fail-closed branch before the phase goes to review.
- The lane commits `tdd-check.sh`'s outputs after running it, so the recorded `head` is never HEAD and the reviewer
  reruns the check in every round. Evidence: 010 phase 1 rounds 1-3, phase 2 round 1, phase 3 round 1 (each review
  notes the head mismatch and reruns). Candidate: `tdd-check.sh` judges HEAD minus its own output commit, or commits
  its outputs itself.
- A relayed operator decision that overrides an approved plan step (implement before mission 014, against T029's
  stop-and-ask) lived only in session messages until the phase 3 reviewer flagged it. Evidence: 010 phase 3 round 1
  (R1-03); gate row `implement-before-014` recorded afterwards. Candidate: the orchestrator records a relayed
  decision as a gate row when it relays it.
- `redact-sandbox-paths.sh --verify` accepts only commits that are pure redactions, so implementers and reviewers
  cannot use it to show that new evidence holds no sandbox paths and fall back to grep. Evidence: 010 phase 1 round 2
  fix and phase 3 round 1 reports. Candidate: a `--scan` mode that checks added lines for sandbox paths.
- In a lane session `gh api` reads of the PR and its check runs were refused, so `/ocelle-land` steps 0, 2.3 and 4.1
  (read the PR, classify red checks, match CI to the candidate) fell to the orchestrator. Evidence: 010 landing.
  Candidate: `/ocelle-land` names the orchestrator as the CI reader for lane sessions.
- The fold question was asked in both the lane and the orchestrator, and the two answers crossed (operator: fold and
  force-push; orchestrator default: keep unfolded). Evidence: 010 landing, fold 32 to 9 commits, archive
  `archive/claude/w1-design-c-community-prefold`. Candidate: a gate question goes to one place, and the lane waits
  for that answer.
- `landing-record.mjs start` writes only HEAD, so a landing that began before the tool reached its branch (via a
  `main` merge mid-landing) cannot record its true start; 010's `start.sha` was generated at a checkout of the last
  phase-3 commit, as 022 and 026 did. Evidence: 010-community-files-and-licence-check `reviews/landing/start.sha`
  (0fefc33, start b9a20bd, tool arrived with main merge 4bbe1f2). Candidate: `landing-record.mjs start --at <sha>`,
  refusing a SHA off the first-parent line.

## 2026-12-27

- `tdd-check.sh`'s worktree still has no npm install: op 016's only test file (`dependabot-ignores.test.mjs`, needs
  `yaml`) was SKIPPED in the red, base and head lanes, so the phase could not reach `pass` and was operator-accepted
  on direct runs. Evidence: op-016-types-node-major-guard phase 1 `reviews/phase-1/tdd-check.json`, round 1 (R1-01),
  operator acceptance 782312d. Candidate: #63.
- `red.sh` reported `red: true` for op 016 although it skipped the phase's own test file; the exit 1 came from three
  unrelated worktree failures (cargo-pins 9, operator-id 6, rust-toolchain 5). Evidence:
  op-016-types-node-major-guard `reviews/phase-1/red-phase.log` (a601172). Candidate: `red.sh` fails closed when a red
  commit's test files are skipped.
- In lane sessions under auto mode, `gh api` reads of pull requests and check logs are denied, so lanes reproduce
  gates locally and need CI results relayed; pushes with piped extras were denied where a bare `git push` passed.
  Evidence: the Dependabot lane (#140 to #143) and the op 016 landing (#145). Candidate: `/ocelle-land` and the lane
  brief say the orchestrator supplies CI results.
- `op-new.sh` numbers ops on their own sequence: triage 023 became op 016. Evidence: 1127a79. No fix needed; noted so
  the records are not misread.
- `op-new.sh` reads op numbers from `main` only, so it handed out 016 a second time while
  `ops/016-types-node-major-guard` was still open on PR #145; the open-kitty op was renumbered to 017 by hand.
  Evidence: op-017-open-kitty-rename scaffold 6cdc54e, renumber ce0f522. Candidate: #61 (number ops across open
  branches, or reserve the number at triage approval).
- `base.sh` writes `reviews/phase-N/base.sha` and leaves it untracked, so the tree is dirty before the first
  delegation and the flow does not say who commits it; the orchestrator committed it alone. Evidence:
  op-017-open-kitty-rename 7058b48. Candidate: `base.sh` commits `base.sha` itself, or `/ocelle-run` step 4.1 says
  the orchestrator commits it.
- `tdd-check.sh` runs up to three times per round: the implementer generates `tdd-check.json` and must delete it as
  outside its role, the orchestrator runs it for the round, and the reviewer re-runs it to bind the candidate head.
  Evidence: op-017-open-kitty-rename phase 1, a0c1e22 and the re-run in review round 1 (d82b657). Candidate: one
  owner for `tdd-check.json` per round, bound to the head the reviewer reviews.
- The hygiene gate needs `pnpm install` first: triage 024 could not run `scripts/check-hygiene.mjs` because `yaml`
  was missing in a fresh lane container. Evidence: triage/024-open-kitty-rename.md (759b13d), implement report for
  op-017 phase 1. Candidate: the lane brief or a session setup step installs dependencies before the first gate.

## 2026-12-23

- After an operator-directed merge of `origin/main` into a mission branch, `tdd-check.sh` judges the "final tests on
  base" lane on every test file changed in `base..HEAD`, so main's own new tests join the set and crash against the
  pre-merge base (exit 2, "unusable red evidence") although the phase's own tests fail there with assertions.
  Evidence: 012-port-architect-andy phase 2 `check-final-tests-on-base.log` (f52ed5b): the 10
  `scripts/supply-chain/*.test.mjs` files from feature 003 via merge b47fc8d; review round 4 R4-02; re-acceptance
  5b4c0aa. Candidate: have `story_test_changes` use only the test changes of the branch's own (non-merge,
  first-parent) commits since the phase base.
- The approved receipt contract had `phase-status N` judge the receipt against the head of the latest review round,
  while `/ocelle-run` runs it before Renata writes that round, so every receipt from round 2 on would have been
  stale. The implementer of phase 1 caught it; it took a plan amendment (option a: HEAD by default, `--head` for
  round heads) and a plan re-approval. Evidence: 012-port-architect-andy phase 1 implementer report, amendment
  0c662a1, re-approval e76f488. Candidate: in the plan squad's correctness lens, check every status check against the
  order in which the orchestrator calls it.
- The plan squad and analysis missed that the workflows' new agent steps had no scope check, although FR-017 required
  one; Renata caught it in phase 4. Evidence: 012-port-architect-andy phase 4 round 1 R1-03 (1efd04e), fix 1b2114f.
  Candidate: have `/speckit-squad-analyze` map each FR that names a workflow to a task that edits that workflow.
- Three real defects in the new gates were caught by phase review before landing: a merge commit dropping the other
  parent's receipt (phase 1 R2-01, fix 2e6ba0c), `record-gate.sh architecture` committing a decision record bound to
  a receipt that breaks the history rules (phase 3 R1-02, fix 2e3b9b3), and the missing FR-017 scope checks above.
  Evidence: 012-port-architect-andy review rounds a1d8d18, 8c40395, 1efd04e.
- Installed copies updated by hand can drift silently: a hand-updated `SKILL.md` kept a final newline that
  `install.sh` does not render, and `sync-check.mjs` compares trimmed bodies, so only a reviewer re-running
  `install.sh` saw it. Evidence: 012-port-architect-andy phase 2 round 1 R1-02 (605dfb8), fix a07f3e2. Candidate:
  always re-render with `install.sh`; optionally make `sync-check.mjs` byte-exact for rendered copies.
- A reviewer quoted the operator id in a review round while reporting where it occurs, adding a hygiene finding to an
  append-only record. Evidence: 012-port-architect-andy phase 3 round 1 line 90 (8c40395). Candidate: say in the
  review command that a review writes "the operator" and gives hygiene findings as file:line only.
- The auto-mode classifier refused the landing session's read-only `gh api` calls for PR #136 and its check runs, so
  CI on the final candidate had to be checked by the orchestrator. Evidence: 012-port-architect-andy landing,
  2026-12-23. Candidate: an allow rule or documented route for read-only PR and check-run queries in landing.
- `red.sh` refuses to record a red commit that also touches a test entry point: adding a new test file needs its
  `void import(...)` line in the directory's `index.js` (or `entry-points.test.mjs` fails), and `index.js` is outside
  `test_pathspec`, so the commit counts as not tests-only. The red evidence was taken from the reviewer's
  reproduction and accepted by the operator. Evidence: 003-security-age-exceptions phase 2, red commit 044706d
  (`red.sh 2 fix-5`: red true, recorded false), review round 6 R6-02 (9bc3c68), acceptance f977a5c. Candidate: let
  `red.sh` treat an `index.js` whose change is only `void import('./*.test.mjs')` lines as test wiring.
- The `tdd-check.sh` scaffold lane becomes unusable red evidence (exit 2) when a later green commit adds an export
  that the final tests import: here `lockfileClosure`, added in green 361e742, is missing from scaffold e41c9fc.
  Evidence: 003-security-age-exceptions phase 2 `check-final-tests-on-scaffold.log` (00bde13), review round 6
  R6-03, acceptance f977a5c. Candidate: have the scaffold step stub every export the final tests import, or let
  `tdd-check.sh` fall back to the red commits when the scaffold cannot load them.
- The #63 worktree gap also hid this op's own tests: in the `red.sh` and `tdd-check.sh` worktrees, test files that
  import `yaml` are skipped, so two fix rounds' red runs were red only through unrelated `yaml` failures and the
  right-reason red had to be run by hand in the installed checkout. Evidence: 003-security-age-exceptions phase 2
  `red-fix-4.log` and `red-fix-4-checkout.log` (a754fc4), `red-fix-5-checkout.log` (3f0d999), review round 5
  R5-N1. Candidate: #63 / mission 014.
- A pull request with a merge conflict gets no `pull_request` CI run, and a review round read only SonarCloud's
  checks as current: two pushed candidates had no Gate jobs at all until `main` was merged again. Evidence: PR #92,
  review round 7 R7-01 (07bce60); conflict in `package.json` from #129, resolved by merge 4f17c09; run 51080259725
  green. Candidate: before each review round, check that the candidate merges cleanly with `main` and has a CI run
  for its head SHA.

## 2026-12-22

- The #63 worktree gap recurred: in the `tdd-check.sh` worktree the spawn-based hygiene tests (cargo-pins #9,
  operator-id #6, rust-toolchain #5) fail with empty output because `check-hygiene.mjs` cannot load `yaml`. It cost a
  fix round and a second review round that could not clear it before the operator accepted the phase. Evidence:
  op-015-test-entry-point-guard phase 1, review rounds 4b95032 and 8b3e6a3, fix 0d6d5be, acceptance ca874d6;
  cargo-pins #9 also fails at base c62825c. Candidate: #63; until then, take a failure that reproduces at the
  phase base straight to the phase gate instead of a fix round.
- `op-new.sh` still numbers a new op from `ops/` alone, so op 015 (triage 015) was created by hand and
  `.specify/feature.json` pointed at it manually. Evidence: op-015-test-entry-point-guard setup e54c3ac. Candidate:
  #61.
- The op-setup procedure copies the triage record's `decided_by` into `op.md`'s `accountable`, which writes the
  operator id into a record a lane must keep free of it. op 015 wrote a pointer to the triage record instead.
  Evidence: `ops/015-test-entry-point-guard/op.md` at e54c3ac. Candidate: have the procedure write a pointer to the
  triage record's `decided_by` instead of its value.
- `redact-sandbox-paths.sh --verify A..B` proves that each commit only redacts, so it exits 1 on regenerated
  tdd-check logs and new review files that hold no sandbox path. Evidence: op-015-test-entry-point-guard,
  `--verify 36ff4da..HEAD` in review round 2 (8b3e6a3); `pnpm hygiene` 0 findings on 425e862. Candidate: a scan-only
  mode that reports paths without requiring a redaction-only diff.
- The operator moved a triage at its gate from a governance-security mission to bounded-op, so the triage step ran
  twice. Evidence: triage/015-test-entry-point-guard.md, d6e3107 (mission), ee1f854 (op), approved at 926780b.

- A constitution edit cannot run through the story flow: `scope-check.sh` denies `.specify/memory/constitution.md`
  to the implementer, and `studio-story` goes from implement straight to `tdd-check`, so the phase was run by hand
  with an orchestrator commit between them. Evidence: 021-constitution-ii-spec-kit-reader,
  `reviews/plan/round-1/refute.md` (PLAN-CORRECTNESS-1-002, operator option b), constitution commit 3883a52.
  Candidate: an optional orchestrator-commit step in `studio-story` between implement and `tdd-check`.
- `tdd-check.sh` still fails at HEAD on the three hygiene tests that spawn `check-hygiene.mjs` (cargo-pins,
  operator-id, rust-toolchain) because its worktree has no `yaml`; the phase was accepted by the operator.
  Evidence: 021-constitution-ii-spec-kit-reader `reviews/phase-1/check-head.log` and `tdd-check.json` (763793c),
  review round 1 R1-01 (3708278), acceptance 8809b48. Candidate: #63 / mission 014.
- `record-gate.sh` refuses a gate name with a space, so the phase gate suggested as "phase 1" was recorded as
  `phase-1`. Evidence: 021-constitution-ii-spec-kit-reader `approvals.md`, 1d491bb. Candidate: `/ocelle-run` names
  phase gates `phase-N`, or the script accepts spaces.
- The plan squad caught two weakenings before any code: the first scoping sentence put dev and test servers outside
  the 127.0.0.1 and Host/Origin rules, and documented `specify workflow run/resume --json` verbs execute project
  steps. Evidence: 021-constitution-ii-spec-kit-reader `reviews/plan/round-1/lens-rust-host.json`,
  `lens-security.json`, `refute.md` (PLAN-RUST-HOST-1-001, PLAN-SECURITY-1-001).
- A guard that pins kept sentences but not the whole principle passes an inserted sentence that weakens the rule.
  Evidence: 021-constitution-ii-spec-kit-reader `reviews/landing/round-1.md` (L1-01, c3bfe04). Candidate: the
  follow-up issue the operator asked for (pin principle II's full normalized text).

## 2026-12-21

- A gate record makes the approved phase review stale: `story_same_code` (`.specify/extensions/story/scripts/common.sh:105`)
  excludes `reviews/` and the knowledge `runs/` but not `approvals.md`, so the feature-gate row counts as a code
  change and `units.sh --require-all` fails at landing. Evidence: op-013-issue-25-upstream-research, round 2 fresh at
  5ff95f2, stale after the feature gate 97183c4; review round 3 (eccaf14) was run only to refresh it. Candidate:
  exclude the feature's `approvals.md` from the freshness diff.
- `op-new.sh` numbers a new op from `ops/` alone, so an op whose triage number is fixed (013) got 001 unless an empty
  `ops/012-*` directory was seeded for the run. Evidence: op-013-issue-25-upstream-research scaffold 445887a.
  Candidate: #61 (number the op from its triage record).
- An operator acceptance relayed by the orchestrator closes a blocking finding without any record the summary can
  see: the run summary says "Accepted by operator: 0" although R1-02 was closed by acceptance. Evidence:
  op-013-issue-25-upstream-research `reviews/phase-1/round-2.md` (R2-01), `round-3.md` (R3-02), run summary 5ff95f2.
  Candidate: a scripted record for an operator acceptance of a single finding.

- `tdd-check.sh` and `red.sh` run the tests in fresh worktrees without npm dependencies (`setup_command` runs only
  `cargo fetch`), so suites that import `yaml` are SKIPPED, and tests that spawn `check-hygiene.mjs` fail with empty
  output because `story-test.sh` treats "Cannot find package" as skipped only in the suite's own output, not a child
  process's. No phase that ships such tests can reach `pass`. Evidence: 011-hygiene-operator-id-exception phase 1,
  `reviews/phase-1/tdd-check.json` at 2f8edf3, review round 1 (R1-01, R1-02), operator acceptance 335f02b; the same
  cargo-pins and rust-toolchain failures at base b1fb604. Candidate: #63 / mission 014 (worktree install, child-output
  skip detection).
- A squad fix or an operator amendment that edits `spec.md` after the last allowed spec check makes that check stale,
  and the flow has no scripted way back: there is no spec acceptance, and `spec-status.sh` accepts a check beyond the
  cap without recording the exception. Evidence: 011-hygiene-operator-id-exception, `reviews/spec/check-3.md` stale
  after squad round 1 fixes (def3169) and amendment 1 (dfcf3a8); check 4 ran over the cap by operator exception,
  recorded only in the spec gate Note (8e4db85). Candidate: a spec re-check rule for post-cap spec edits, with the
  exception recorded by script.
- Lane sessions cannot open pull requests (GitHub writes are denied by the session rule from #64), but `/ocelle-land`
  step 3 and 4 assume the landing session opens and edits the PR. Evidence: 011-hygiene-operator-id-exception landing;
  the orchestrator opened draft PR #93 at 781d2da. Candidate: `/ocelle-land` states that the orchestrator opens and
  edits the PR from the lane's title, body and head.
