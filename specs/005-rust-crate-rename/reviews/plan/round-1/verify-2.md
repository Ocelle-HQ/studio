---
verify: 2
input_digest: sha256:9b5889f154ff6a8c46f68cf12840c2b6fdf384c780bf6d495f85966f1f118373
---

# Squad round 1: verify 2

Judged against the artifacts at 8b206fe (spec.md, plan.md, research.md, data-model.md, contracts/names.md,
quickstart.md), not against fixes-1.md. verify-1 is stale: 685d192 changed contracts/names.md §2, the data-model
consistency rule, plan.md (precondition 4, Constitution Check VIII, source tree, phases 1 to 4, Risks), quickstart.md
§1 and §3, and research.md R5 and R8. spec.md, research R4, R6 and R7 and contracts/names.md §1 are unchanged since
verify-1, so the rows that rest only on them keep their verify-1 basis. Each row below was re-read against the current
text. Forks are judged against the recorded choice: PLAN-CORRECTNESS-1-003 (b), PLAN-CORRECTNESS-1-006 (b),
PLAN-SECURITY-1-003 (a).

Edits since verify-1 that touch a finding:

- Phase 3 now opens with a scaffold commit that adds the `index.js` import and a no-behaviour `crate-names.mjs`
  (PLAN-CI-PERF-1-002, PLAN-FRONTEND-1-001).
- The R5 mode wording now covers default mode with `--record`, and the runner tests changed (PLAN-FRONTEND-1-001,
  PLAN-CI-PERF-1-003).
- The data-model consistency rule now spreads the fake-service rename over scaffold, red and green
  (PLAN-CORRECTNESS-1-007).
- The phase 4 red is kept, with tdd-check check 2 accepted by the operator (PLAN-FRESH-1-002).

Repository facts checked for the new wording:

- `scripts/check-hygiene.mjs` `main` branches on `opts.staticDir`, which `--scan-dir` and `--storybook-static` both
  set. The `else` branch runs `listFiles(root)`. `--record` files are scanned afterwards in either branch, by
  `scanText` only.
- The only callers of the process-name needle (`live_fakes_of`, `wait_no_fakes`, `kill_fakes_of`) are
  `tests/common/mod.rs`, `supervision.rs`, `status_mapping.rs` and `host_exit.rs`. Each of those three test files
  defines `FAKE` with `env!("CARGO_BIN_EXE_kitty-fake-service")`, so they stop compiling once the `[[bin]]` name
  changes.
- `kitty-fake-service.rs:83-84` exits with "no readable scenario file" when the scenario file is missing.
- `package.json` `test:scripts` passes the directory `scripts/hygiene`, which runs `index.js`.
- The ci.yml hygiene job (`fetch: yaml ajv`, line 62) runs `pnpm hygiene && pnpm test:scripts`.

| ID | Status | Reason |
|----|--------|--------|
| PLAN-CI-PERF-1-002 | resolved | The `index.js` import moved from the red commit to the phase 3 scaffold commit, because a red commit may hold test files only. The finding still does not hold: the import exists before the red commit, so the red `pnpm test:scripts` run executes the crate-names tests and they fail. plan phase 3 acceptance is still "`pnpm test:scripts` output names the crate-names tests, failing on the red commit and passing on the green". quickstart §5 still greps the output for `crate-names`. R5 explains the move. On the scaffold commit alone the suite reports the missing test file. The plan states this and accepts it as an intermediate commit. It is not a silent skip. |
| PLAN-CI-PERF-1-003 | resolved | R4 and R5 and the plan source tree still say both new modules import Node built-ins only. plan Risks still names the hygiene job with no `node_modules`. quickstart §5 still runs the hygiene commands as CI does. The new default-mode runner case starts `check-hygiene.mjs` as a child process, and the child imports `yaml`. It is not an import in the test file. The child resolves `yaml` from the locked fetch in the CI hygiene job (which runs `pnpm test:scripts`) and from mission 014's offline install in the story worktree (precondition 4). Running `yaml` through the runner is how the runner works today, not a new workspace import. The new quickstart §3 Node test-count comparison also runs "as in §5". |
| PLAN-CI-PERF-1-006 | resolved | Unchanged: quickstart §5 and plan phase 4 record the proof with `gate-proof.mjs local --only hygiene` / `--only rust` (a throwaway worktree of HEAD). `leg` is described only as what CI runs, with the warning not to run it in the checkout. |
| PLAN-CORRECTNESS-1-001 | resolved | R6 US2-4 is unchanged: a child-process re-exec test with `env_clear()` and an absolute PATH with no candidate. Case 1 resolves the new variable and case 2 sets the old variable alone and expects `NotFound` from the PATH step. Both cases are red on base. plan phase 2 (red) and the source tree (`tests/discovery.rs`) still carry it, as does quickstart §4. The new phase 2 scaffold renames only `[[bin]]` names and does not touch discovery. |
| PLAN-CORRECTNESS-1-003 | resolved | Fork (b) still holds. plan precondition 3, the phases preamble, Constitution Check VII, research R8 and quickstart §1 still allow implementation before triage 011. Each phase head may add no finding beyond the base operator-id findings and no `[old-crate-name]` finding. Full green is required before merge (SC-006). The new precondition 4 (mission 014) is a separate prerequisite and does not change this criterion. |
| PLAN-CORRECTNESS-1-004 | resolved | Unchanged: R4 `EXCLUDED` item 4 covers only the four anchored allow-list and test lines, and item 7 covers only the FR-012 leg object in `gates/plants/hygiene/plant.json`. Matcher cases plant a name elsewhere in those files. data-model "Exclusion and allowed form" agrees. |
| PLAN-CORRECTNESS-1-005 | resolved | Unchanged: R4 returns `{ rule: 'old-crate-name', file, line, message }` with the withheld message. R5, data-model "Finding" and contracts §2 print `FINDING [old-crate-name] <path>:<line>: <message>`. The 685d192 edit to contracts §2 changed only the "Runs in" item, and the output line is intact. |
| PLAN-CORRECTNESS-1-006 | resolved | Fork (b) still holds. spec.md (Input note, US4, SC-005) is unchanged. contracts §1 still makes the host line prose. plan phases 3 and 4 and quickstart §7 still define the placeholder substitutions, bounded `curl` reads and the SIGTERM stop, and record the host line as not run until #20, with the variable proved by the US2-4 test. |
| PLAN-CORRECTNESS-1-007 | resolved | The data-model rows for scenario and count files, needle, argv0 match, usage text, stderr prefixes and temp dirs are unchanged, and plan phase 2 still assigns them. Phase 2 now also lists `upstream_flags.rs`, which verify-1 noted was missing from phase 2; the data-model rows still omit it. The consistency rule changed from "same green commit" to scaffold, red, green. The finding's hazard (needle and binary name diverging, so `wait_no_fakes` passes vacuously) is still excluded. At the scaffold commit every test that uses the needle stops compiling, because it reads `env!("CARGO_BIN_EXE_kitty-fake-service")`. From the red commit on, the needle and the binary name agree. Between red and green the fake service exits at once on the missing scenario file, which is an assertion failure, not a vacuous pass. These are repository facts checked above. The new order serves the test-first rule, not a different design. The finding's requirement holds. |
| PLAN-DOCS-HYGIENE-1-001 | resolved | contracts §1 is unchanged since verify-1, including the exact README note text, so the verify-1 probe still applies: no FR-012 match. R4 still has the matcher case, and plan phase 3 still cites the exact text. |
| PLAN-DOCS-HYGIENE-1-002 | resolved | Unchanged: plan phase 4, Constitution Check VII and quickstart §8 run `tooling/speckit/bin/redact-sandbox-paths.sh --in-place` over every evidence file before commit. The evidence commit's acceptance is a hygiene run with no new finding and no `[old-crate-name]` finding. |
| PLAN-DOCS-HYGIENE-1-003 | resolved | Unchanged: plan phase 3 adds the docs/hygiene.md `old-crate-name` entry (rejects, whole-text scan, `spec` exception, FR-013 forms, pointer to `EXCLUDED`, default scan only). It makes the docs/ci.md hygiene row name the check and records the docs/ci.md rename edit as a no-op. |
| PLAN-FRESH-1-002 | resolved | The phase 4 red is kept (analysis Q3 (a)). In hygiene.test.mjs, `[old-crate-name] plant-hygiene-crate-name.txt` is appended to the expected list and index 18 is covered in the generated-plant loop. R7 and data-model still append the leg at the end of `plant.json`. hygiene.test.mjs is in the source tree. tdd-check check 2 cannot see this red, so the edit records an operator acceptance for it. That is a process note that leaves the red commit in place, so it does not undo the fix. |
| PLAN-FRESH-1-006 | resolved | Unchanged: R4 mask (b) has no letter or digit before `the` or after `mission`, with negative cases for the plural and for a letter before `the`. data-model agrees. |
| PLAN-FRONTEND-1-001 | resolved | R5 and contracts §2 now say: the check runs in default mode only (no `--scan-dir`) over `listFiles(root)`. It does not run in `scanFiles`/`scanText`, over `DEFAULT_STATIC`, for `--storybook-static` or in `--scan-dir` mode, and it is never applied to `--record` files. A default-mode run with `--record` checks `listFiles(root)` only. This matches check-hygiene.mjs: `--record` files go only through `scanText` after either branch. Gate-proof's re-scan (`--scan-dir <dir> --record <file>`) and the Storybook bundle stay outside the check, which is the finding's requirement. The runner tests cover `--scan-dir` and gate-proof's `--scan-dir --record` form (no finding), plus a default-mode positive case. "Any run without `--scan-dir`" does not literally cover `--storybook-static`, which also sets `staticDir`. Both texts exclude `--storybook-static` explicitly, so there is no contradiction. |
| PLAN-RUST-HOST-1-003 | resolved | R6 US2-2 is unchanged: old-header values that differ from the route default, plus a positive control with the new header and the same value. plan phase 2 (`tests/select.rs`) and quickstart §4 still carry it. |
| PLAN-SECURITY-1-001 | resolved | Unchanged: R4 mask (a) matches the record path alone, or followed by `/` and segments that are not `..`, ending at a non-path character. Negative cases cover `-`, `_` and `.` suffixes and a `..` segment. data-model agrees. |
| PLAN-SECURITY-1-003 | resolved | Fork (a) still holds. contracts §1 still lists the old variable as "ignored: discovery goes on to the PATH search", with the fixed README note. The data-model state rule cites the decision. The plan source tree and phase 2 green still have the `discovery.rs` module doc. spec FR-004 and US2-4 are unchanged. |
| PLAN-SECURITY-1-005 | resolved | Unchanged: R4 uses `\r?\n` as the line break in the group A/C separator and in mask (b), with CRLF matcher cases. data-model agrees. |

Counts: 19 confirmed findings, 19 resolved, 0 unresolved.
