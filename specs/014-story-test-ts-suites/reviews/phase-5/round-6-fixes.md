# Phase 5 review round 6: fixes

Review: `round-6.md` (changes_requested, operator round at landing for landing review round 1, L1-01 and L1-04).
OP-01 is a behaviour defect in `tooling/speckit/bin/fold-history.sh`, so it is fixed test-first. OP-02 is a comment in
`tooling/speckit/bin/story-setup.sh`, so it gets no red commit (docs only, fix procedure step 3).

Red commit: `14b7d27` (`test(014-story-test-ts-suites): phase 5 review round 6 red`), tests only. It adds two cases
to `tooling/speckit/test/fold-history.test.mjs`. Each builds a phase (base.sha, a source commit, the red commit, the
red-commits commit, the green commit), folds it with label `phase-1`, and asserts four things: the red commit and its
parent are commits of the folded history, the kept red commit sits on its kept parent, `red-commits` holds exactly
the remapped line, and `history-map.txt` maps the old red SHA to the new one. One case uses a three-field
`phase <sha> tooling=<tree>` line and expects the `tooling=` field to be kept. The other uses a two-field `phase <sha>`
line. No existing test covered `red-commits` in a fold before this (`fold-history.test.mjs` and
`architecture-gates.test.mjs` have no red-commits fixture), so the two-field case is the control that keeps the old
form covered.

`red.sh 5 fix-6` recorded it as `fix-6` in `red-commits`: `"tests_only":true`, `"red":true`, `"recorded":true`,
`"exit_code":1`, `"tooling_tree":"0a6376927fbc114c498b30bebcdfb4b1602be877"`. Log: `red-fix-6.log`. The red is an
assertion failure, not a module or usage error. The only failing file is
`tooling/speckit/test/fold-history.test.mjs exit 1 (assertion failures)`, and in it only the three-field case fails,
on `the red commit is kept as a commit of the folded history`. The two-field control passes, as do the node,
contract, cargo and mission-shell suites (svelte-check and logic).

Fix commits:
- `76f1901` (`fix(speckit): fold-history reads three-field red-commits lines`). The keep step reads
  `read -r _ s _`. The remap step reads `read -r l s rest` and writes `echo "$l $(remap "$s")${rest:+ $rest}"`, so a
  two-field line is written back with two fields and a three-field line keeps its `tooling=` field. The header now
  says the remap keeps the fields after the SHA. The same commit adds `--ignore-pnpmfile` to the install command in
  `story-setup.sh`'s header step 2 (OP-02).
- `92dd8c7` (`docs(speckit): name the pnpmfile forms in story-setup's header`). The header's `--ignore-pnpmfile`
  sentence now names the pnpmfile forms the way `contracts/exit-mapping.md` (R1-05) does. This commit also carries the
  `fix-6` line that `red.sh` appended to `red-commits`, because the commit was made with `git commit -a`. It is
  evidence of this round and would otherwise have gone into the note commit.

Tested candidate: `92dd8c7`. On it:
- `npm run -s test:scripts` passes, exit 0 (1329 tests, 1329 pass, 0 fail, 0 skipped, 0 todo).
- `node tooling/speckit/bin/sync-check.mjs` reports in sync. `fold-history.sh` has no installed copy: it lives only in
  `tooling/speckit/bin`, which sync-check does not mirror, so there was nothing to sync.
- `npm run -s hygiene` reports 0 findings (run after this note was written).

Environment steps (R5-03): none. The red run's per-suite setup (`story-setup.sh`, offline install from the shared pnpm
store) succeeded as it was. I did not fill the pnpm store, change the toolchain or set any environment variable. The
red run took about 11 minutes.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| OP-01 | fixed: the keep step reads the SHA as the second field (`read -r _ s _`); the remap step keeps the rest of the line (`read -r l s rest`, `${rest:+ $rest}`); two-field lines are unchanged | `14b7d27`: `a phase fold keeps the red commit and its parent of a three-field (tooling=<tree>) red-commits line and remaps its SHA`, with the two-field control (`red-fix-6.log`) | `tooling/speckit/bin/fold-history.sh` (`76f1901`), `tooling/speckit/test/fold-history.test.mjs` (`14b7d27`) |
| OP-02 | fixed: header step 2 lists `--ignore-pnpmfile` and says what it skips; comment only, no red (docs finding) | none (non-behavioural) | `tooling/speckit/bin/story-setup.sh` header (`76f1901`, `92dd8c7`) |
