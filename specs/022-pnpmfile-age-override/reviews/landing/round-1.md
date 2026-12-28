---
scope: landing
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 85b82e7a1dd79f7d6c44b6e2609ed17954921c8f
head: fa8e368550dd7973b8ca63f795061ddc6d057a78
tdd_check: fail
lenses: [security, ci-perf, docs-hygiene]
---

# Landing review, round 1

The change under review is the integrated diff `origin/main...HEAD`. `origin/main` is at 85b82e7 (#156), which is
also the merge base. HEAD fa8e368 merges 85b82e7 into the branch head c024deb. Four files changed on both sides of
the merge: `scripts/check-hygiene.mjs`, `tooling/speckit/governance/classes.json`,
`tooling/speckit/test/review-plan.test.mjs` and `docs/development-workflow.md`. The class is `governance-security`,
and the lenses are security, ci-perf and docs-hygiene (`review-plan.mjs current`, which also reports
`landing_review: true`). This is a fresh second opinion on four things: correctness and fail-closed behaviour,
contract compatibility, the three lenses, and test quality.

The substantive change has five parts:

- three detectors in `scripts/supply-chain/workspace.mjs`: `checkPnpmfiles`, `checkWorkspaceHookKeys`, and the
  pnpmfile mention / R13 / R14 matchers with decoded-YAML matching inside `checkAgeOverrides(files, yaml)`;
- their wiring in `scripts/check-hygiene.mjs`, plus the `YAMLParseError` skip in `workflowFindings`;
- the node-first hygiene gate command in `.github/workflows/ci.yml` and in all 27 hygiene plants;
- the `.pnpmfile.*` security-area pattern;
- docs and tests.

Everything else is spec, plan, review and flow records.

**Verdict.** There are no blocking findings, and every check I ran passed. The verdict is still
`changes_requested`, because `tdd_check` is `fail` and the review procedure (step 7) allows `approved` only with
`pass` or a justified `exempt`. This is the same position as every phase round of this feature (phase 1 round 4,
phase 2 round 1, phase 3 round 1, phase 4 round 2). The operator accepted each of those rounds at the escalation
gate (`reviews/phase-N/operator-accepted.md`).

Why `tdd_check` is `fail`:

- The committed `tdd-check.json` of each phase records `fail` with the single problem "tests fail at HEAD (exit 1)".
- The cause is the three yaml-dependent hygiene end-to-end tests (#63). They fail in the tdd-check worktree because
  it has no `node_modules`.
- The operator accepted that gap in writing for phases 1-4 (approvals.md, row 2026-12-27T21:53:42Z,
  `tdd-gap-phases-1-4 accept`).

I re-ran `tdd-check.sh 4` at fa8e368 in a disposable worktree (L1-01). At HEAD, exactly those three tests fail and
nothing else.

Whether this round moves to acceptance is the operator's decision, as at each phase gate. There is nothing for the
implementer to change.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| L1-01 | note | red-first | ci-perf | `.specify/extensions/story/scripts/tdd-check.sh` (run at fa8e368) | My re-run of `tdd-check.sh 4` on the merged candidate (disposable worktree, not committed) reports two problems. (1) "tests fail at HEAD (exit 1)": only the three accepted #63 tests fail (cargo-pins 9, security-age end-to-end 6, rust-toolchain 5). (2) "final tests on base: unusable red evidence (exit 2, expected assertion exit 1)": HEAD's test set now holds #96's and #156's suites (`landing-record`, `guard-rails`, `profile-scorecard`, `same-content`, …). On phase 4's base 9862d96 they cannot load or they fail: 194 `not ok`, including `ERR_MODULE_NOT_FOUND` for `tooling/speckit/bin/landing-record.mjs`. The merge causes problem (2), not this PR, as in spec 026 landing L1-01. `units.sh --require-all` still prints `ok: true` at fa8e368, because it reads the committed `tdd-check.json` files. | None for this PR. When the landing fold is proved with `tdd-check.sh N` (`ocelle-land` §2 step 7), run it on the folded pre-merge history. Expect, and record, this exit-2 result for any re-run on a candidate that contains `main`. |
| L1-02 | note | scope | security | `specs/022-pnpmfile-age-override/reviews/landing/` | There is no `start.sha`. The merge fa8e368 and this review commit were made before `landing-record.mjs start`, although `ocelle-land` §0 says the landing record starts before any landing commit. If `start.sha` is written now, `landing-record.mjs write` puts the merge and this review into phase 4's bucket, not the landing bucket. | Orchestrator: settle the landing-record order before the fold and before `landing-record.mjs write`. That is an orchestrator step, not a reviewer's. |
| L1-03 | note | docs-hygiene | ci-perf | `docs/ci.md:179`, `:190-193` | ARCH-013 (phase 4) can now be closed. The budgets row still shows the local sandbox figure "243 s (27 plants; local, see below)". The paragraph says it stays until the `Gate: proof (hygiene)` time of this pull request's run replaces it. That time now exists: run 52222116959 on fa8e368 reports `hygiene proven (clean 0, planted 1, 336385 ms)`. My local leg on fa8e368 took 338892 ms. On main 85b82e7 (its latest CI run) the leg took 205263 ms for 23 plants. The prose is accurate as written (it is labelled local and pending), but it is now stale. | Landing docs step (`ocelle-land` §3): replace 243 s with 336 s from run 52222116959 and update the paragraph. Or record why the local figure stays. |
| L1-04 | note | other | ci-perf | `specs/022-pnpmfile-age-override/plan.md:106`; `.github/workflows/ci.yml` (hygiene proof leg) | The plan estimated that the leg would grow by about 20 s (4 planted runs × about 5 s). Measured on CI it grew by about 131 s, from 205 s on main to 336 s here, which is 56% of the 10-minute timeout. Most of the growth matches the larger `pnpm test:scripts`: in the `Gate: hygiene` job it went from 47.3 s / 1017 tests on main to 56.2 s / 1063 tests here. The cost is paid again by every planted run that reaches `pnpm test:scripts`. The four new plants stop at `node scripts/check-hygiene.mjs` (SC-004, phase 3 R1-02), so they add only one detector run each. The `Gate: hygiene` job itself took 86 s (04:10:35-04:12:01). No required check is skipped and `Gate: all` succeeded. | None blocking. Follow-up candidate: if the leg keeps growing, give the planted runs that only need the detectors a cheaper command, or record the budget in `docs/ci.md`. |
| L1-05 | note | security | security | `.github/actions/node/action.yml:24-28`; `docs/ci.md:362-366` | Phase 2 ARCH-010 and phase 3 ARCH-012 asked the landing review to confirm that `pnpm/action-setup` runs no pnpm command in the checkout before the hygiene gate step. The `Gate: hygiene` logs of runs 52221754082 (c024deb) and 52222116959 (fa8e368) show that action-setup does run pnpm before the gate step: an npm "self-installer" step, then "Checking for updates… Switching pnpm from v11.28.10 to v11.18.0…" (a `pnpm self-update`). The log does not print the working directory. Execution receipt 3 (`reviews/execution/architecture-3.json`) read the action source at 73e46992 and found both calls run with `cwd` = `dest` (`~/setup-pnpm`, outside the checkout). The log is consistent with that, and `docs/ci.md:363-366` states it with the re-confirm rule. I could not read the action source myself: the repository is not reachable from this session. One more fact the log shows, which is not this PR's change: the bootstrap pnpm 11.28.10 runs before the pinned 11.18.0. | None for this PR. The `docs/ci.md` re-confirm rule covers a pin bump. Optional follow-up: mention the bootstrap version in that paragraph. |
| L1-06 | note | security | security | `scripts/supply-chain/workspace.mjs:142` | Phase 1 ARCH-007 is still present at fa8e368. `PNPM_INSTALL` is quadratic in the number of words in one segment. A script of `pnpm ` repeated 5,000 / 10,000 / 20,000 times takes 163 / 648 / 2604 ms (my probe). A hostile committed line can slow the gate to its timeout, which fails closed (the job fails), so nothing passes unseen. | Follow-up candidate only (a linear word scan, test first), as Andy proposed. |
| L1-07 | note | security | security | `scripts/supply-chain/workspace.mjs:198` | Phase 1 ARCH-008 is still present at fa8e368. A workflow scalar with a non-string standard tag (`x: !!binary cG5wbWZpbGU=`) is matched as `String(node.value)` and gives no finding (my probe). It is a decoding form like those of the accepted residual (spec Out of scope, #153). | Follow-up candidate: add it to #153, or refuse tags other than `!!str`, `!!int`, `!!float`, `!!bool` and `!!null`, test first. |

There are no blocking findings.

## Contract fidelity

- **FR-001 (`checkPnpmfiles`).** Any path segment that starts with `.pnpmfile.` is a finding, in any case, outside
  `node_modules/`. The detector reads no content. My probe: `.PNPMFILE.CJS` and `a/.pnpmfile.cjs/index.js` are
  findings. `node_modules/.pnpmfile.cjs`, `pnpmfile.cjs`, `.pnpmfile` and `x/.pnpmfile-.cjs` are not. This matches
  the contract row and research R-01 (Node resolution of the default request).
- **FR-002 and R-03 (`checkWorkspaceHookKeys`).** The detector reads the top-level `pnpmfile`, `globalPnpmfile` and
  `configDependencies` keys, whatever their value. It runs on the root workspace file and on every listed nested
  `pnpm-workspace.yaml` outside `node_modules`. Both are parsed with `merge: true`, so a key behind `<<:` is caught
  (my probe). A nested file the parser rejects is a "not YAML" finding, which fails closed. A list or scalar document
  gives no keys and does not throw. Kebab-case keys are not matched; research R-01 found that pnpm 11.18.0 does not
  read them.
- **FR-003 (mention, R13, R14, decoded YAML).** I compared the code with each rule of
  `contracts/hygiene-findings.md` and probed it:
  - escaped flow keys (`"npm_config_pnpm\x66ile"`) give a finding;
  - folded and literal block scalars give findings, and a literal block names its own line (header + 1 + i);
  - an anchored node gives one finding where it is written, and the alias adds none;
  - a merge key in a workflow is handled;
  - a multi-document workflow is "not YAML";
  - a YAML comment gives no finding;
  - a raw `# pnpmfile` line in a non-YAML action file gives a finding (operator Q3 (a));
  - the case-sensitive ignore forms behave as specified (`IGNORE-PNPMFILE` is a mention; the exact forms give none);
  - `.npmrc` comment lines are dropped;
  - `PNPM_HOME=` gives no finding, and `export HOME` gives one;
  - a tab before `=` after `HOME` gives a finding;
  - `--config` counts only inside a `pnpm add` / `install` / `i` segment, so `eslint --config` gives no finding;
  - the same token twice on one line gives one finding.

  Every message starts with `age override: ` (FR-006) and names only the token, never a value.
- **FR-007 (no allowance).** Nothing in the new code reads an exceptions entry, an environment variable or a flag.
  `print()` filters no `security-age-exception` finding: `RULE_EXCEPTIONS` and `ALLOW_LIST` apply only to the content
  scan.
- **Fail closed, including the I1 deviation.** `workflowFindings` now skips a workflow or action file only on a
  `YAMLParseError` (`scripts/check-hygiene.mjs:140-158`). Any other error still rethrows and gives exit 2. The skip
  is safe only if the same file always yields the "not YAML" finding instead, so I checked that:
  - `workflowFindings`' file sets (`^\.github\/workflows\/[^/]+\.ya?ml$`, `^\.github\/actions\/[^/]+\/action\.ya?ml$`)
    are subsets of `WORKFLOW_FILE` / `ACTION_YAML_FILE` in `workspace.mjs`;
  - `configFindings` always reaches `securityAgeExceptionFindings` (no early return);
  - both parsers report the same errors (default schema; `parse` throws `doc.errors[0]`).

  So a rejected workflow exits 1 with that finding, never 0. A file that git lists but that cannot be read still
  throws ENOENT, which fails closed. `checkAgeOverrides` without its `yaml` argument throws `TypeError` on a
  workflow, which also fails closed. The only production caller (`check-hygiene.mjs:308`) passes it.
- **FR-013 (node first).** The `Gate: hygiene` step in `ci.yml` and all 27 hygiene plants run one command,
  `node tooling/speckit/bin/sync-check.mjs && node scripts/check-hygiene.mjs && pnpm test:scripts && pnpm test:terminology`.
  `gate-proof.mjs coverage` binds ci.yml to that value (`coverage ok`). For the setup steps before the gate step, see
  L1-05.
- **Merge resolution.** The three-dot diff of `scripts/check-hygiene.mjs` shows only this PR's hunks, so #96's and
  #156's changes are kept. `classes.json` parses, holds main's areas, profiles and routing, and carries
  `.pnpmfile.*` in the security area. No other governance file names `.pnpmfile.cjs`. `review-plan.test.mjs` adds
  only the T011 case, and `docs/development-workflow.md` adds only the gate-command sentence. In the full speckit
  suite at fa8e368, 494 of 494 tests pass.
- **Contract compatibility.** No Rust, frontend, `contracts/`, `vendor/ocelle` or spec-kitty pin file changed.
  `checkAgeOverrides` gained a required `yaml` parameter. Its only callers are the hygiene script and its own
  tests, and all of them pass it. Spec 003's `contracts/cli.md` and `data-model.md` record the amendment. The output
  format `FINDING [rule] file[:line]: message` is unchanged.

## Test quality

- `git diff origin/main...HEAD` for the four test files changes no existing assertion except the call signature
  (`checkAgeOverrides(files)` → `checkAgeOverrides(files, YAML)`) and the `repo` / `ruleLines` helpers, which gained
  `extra` and `env` parameters. Nothing is skipped, marked `only` or todo, and nothing asserts on mocks.
- The end-to-end tests run the real script on fixture git repositories and assert exact finding lines. Test titles
  and expected lines are built from parts, so the proof leg's clean run stays clean. `ruleLines` asserts that
  nothing fails closed.
- The phase rounds verified the red evidence of each phase (`red-commits`, `red-phase.log`, `check-*.log`). My
  re-run at fa8e368 is consistent with it: HEAD fails only the three #63 tests.
- The acceptance paths are covered:
  - root and nested pnpmfiles, Node-resolved names, and negative names;
  - every hook key, list and empty values, and a nested workspace that is not YAML;
  - workflow, action, `package.json` and `.npmrc` routes;
  - a workflow that is not YAML;
  - no allowance through entries or the environment (FR-007);
  - an unchanged finding next to a pnpmfile finding (FR-011);
  - the gate command prefix (`hygiene.test.mjs`);
  - security-area routing (`review-plan.test.mjs`).
- Phase 2 R1-01 (the gate-command test checks only the prefix) stays a note. FR-013 is the prefix property, and
  `gate-proof coverage` binds the full value.

## Checks run

All checks ran on candidate fa8e368 (base 85b82e7), with Node v22.24.0.

| Check | Result |
|---|---|
| `node tooling/speckit/bin/sync-check.mjs && node scripts/check-hygiene.mjs` | pass, exit 0: in sync, 0 findings |
| `pnpm test:scripts` | pass, exit 0: 1063 tests, 1063 pass, 0 fail, 0 skipped |
| `pnpm test:terminology` | pass, exit 0 |
| `node --test tooling/speckit/test/*.test.mjs` | pass, exit 0: 494 tests, 494 pass, 0 fail, 0 skipped |
| `node scripts/gate-proof.mjs coverage` | pass, `coverage ok` |
| `node scripts/gate-proof.mjs leg --gate hygiene` (disposable worktree, copied `node_modules`, `CI=true`, `pnpm_config_verify_deps_before_run=false`) | pass, exit 0: `hygiene proven (clean 0, planted 1, 338892 ms)` |
| `.specify/extensions/story/scripts/tdd-check.sh 4` (disposable worktree, not committed) | `fail`: head_exit 1 (only the 3 #63 tests), final_tests_on_base_exit 2 (see L1-01), red exit 1 |
| `.specify/extensions/story/scripts/units.sh --require-all`; `units.sh` | pass: `{"ok":true,"phases":[1,2,3,4],"problems":[]}`; `[]` |
| Boundary probes of `checkPnpmfiles`, `checkWorkspaceHookKeys` and `checkAgeOverrides` (scratch script outside the tree) | as described under Contract fidelity; L1-06 and L1-07 reproduced |
| `architecture-check.sh landing-status` | not applicable yet: no landing receipt (`reviews/landing/architecture-1.json` missing). Per `ocelle-land` §4 step 2, the receipt comes at hand-off, after the last merge and the docs commits. |
| CI run 52222116959 (`pull_request`, head fa8e368, base 85b82e7 = current `origin/main`) | success. All 24 jobs succeeded, including `Gate: hygiene` (1063/1063 tests, 0 findings), `Gate: proof (hygiene)` (336385 ms), `Gate: proof` and `Gate: all`. |
| CI run 52221754082 (head c024deb) | cancelled, superseded by the run above. Its `Gate: hygiene` succeeded, and `Gate: proof (hygiene)`, `(eslint)` and `(contract)` were cancelled. It is not counted for this candidate. |
| `pnpm/action-setup` source at 73e46992 | not run: the repository is not reachable from this session (see L1-05) |

## Earlier findings

This is the first landing round. The phase rounds' open notes are carried here as follows:

- ARCH-007 → L1-06;
- ARCH-008 → L1-07;
- ARCH-010 / ARCH-012 → L1-05;
- ARCH-011 / ARCH-013 → L1-03.

Phase 4 round 2 had no blocking finding. Its only issue, `tdd_check: fail`, is unchanged and explained above.
