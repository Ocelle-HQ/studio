# Tasks: Treat pnpmfile hooks as an age override

**Input**: Design documents from `specs/022-pnpmfile-age-override/` (spec.md, plan.md, research.md, data-model.md,
contracts/hygiene-findings.md, quickstart.md). Spec and plan approved (`approvals.md`, 2026-12-27T21:01:02Z).

**Tests**: required (class governance-security, constitution VIII). Each phase opens with its red tests, committed
alone (`test(...)`, signed off) and proven with `.specify/extensions/story/scripts/red.sh <N> phase`, then green.
Run `.specify/extensions/story/scripts/base.sh <N>` before the phase's first task; `red.sh <N>` needs the
`reviews/phase-<N>/base.sha` it records.

**Known tooling gap**: `tdd-check.sh` worktrees have no `node_modules`, so tests that need `yaml`
(`security-age-exception.test.mjs`, `check-hygiene.mjs`) fail there for that reason alone (#63, standing accept:
approvals.md row 2026-12-27T21:53:42Z, `tdd-gap-phases-1-4`). Report it as that gap. From T019 on,
`scripts/supply-chain/workspace.test.mjs` imports `yaml` too, so it fails to load in those worktrees (and in the
`red.sh` worktree) for the same reason.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an open task)
- **[Story]**: US1–US4 of spec.md; a task that serves several stories carries one label per story

Rules for every test written here: test titles and passing-test output never quote a rule message or a plant
pattern (the proof leg fails when a pattern appears in the clean run, `scripts/gate-proof/lib.mjs`); assemble such
strings from parts. Fixtures use temp dirs made at run time and relative paths only (constitution VII).

---

## Phase 1: The rule (User Stories 1–3; plan Design 1–5, 9)

**Goal**: the `security-age-exception` rule refuses every hook route R1–R14 as "age override", with no allowance.

**Independent test**: `node --test scripts/supply-chain/workspace.test.mjs scripts/hygiene/security-age-exception.test.mjs`
passes; `node scripts/check-hygiene.mjs` on today's tree reports no new finding.

**Amended 2026-12-27 at the phase 1 gate** (operator option 2 "Drop the rm exemption", relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck, amending SPEC-2-02 (a); ARCH-004 per operator R1-03 decision, applied by the same
orchestrator): contract R13 has no `rm` exemption, so every `.pnpmfile.` path in the scanned text is a finding,
`rm -f .pnpmfile.cjs` included; contract R12 also matches config options between `config` and `set`
(`pnpm config --location project set pnpmfile y`), the `pnpm c` alias and a quoted option value with spaces
(`pnpm -C "a b" config set pnpmfile y`). T001–T006 stay checked; the rework (red cases in
`scripts/supply-chain/workspace.test.mjs` first, then `scripts/supply-chain/workspace.mjs`) goes through the phase 1
review fix, which supersedes the open R13 exemption findings (ARCH-005, R3-01, ARCH-006).

### Red (one tests-only commit, then `red.sh 1 phase`)

- [X] T001 [P] [US1] [US2] [US3] In `scripts/supply-chain/workspace.test.mjs` add unit cases for the new exports and
  matchers of `contracts/hygiene-findings.md` (Library table and message forms), against data-model.md "Hook route"
  groups and "Age-override finding" (`file`, `line`, `message`; message never holds a setting's value):
  `checkPnpmfiles` (R1/R2: `.pnpmfile.cjs`, `.pnpmfile.mjs`, `.pnpmfile.cjs.js`, a file under `.pnpmfile.cjs/`, any
  case, nested paths; no finding under `node_modules/`, for `.pnpmfile-plant.cjs`, or for `pnpmfile.cjs` without the
  dot); `checkWorkspaceHookKeys` (R3–R5: each key with string, list, map, null and empty values; kebab spellings give
  none; `null`, a scalar and a list document give none and do not throw); `checkAgeOverrides` with every R6–R14 form
  of research R-02 in a workflow, a composite action, a `package.json` script and an `.npmrc` (one finding per
  route, matched token in the message, line where known), plus the no-finding cases: `--ignore-pnpmfile`,
  `ignore-pnpmfile=`, `npm_config_ignore_pnpmfile`, comments, `$HOME` / `PNPM_HOME` / `JAVA_HOME`, other tools'
  `--config <file>` (the existing `vitest` / `cem` scripts), and an age setting plus a hook route on one line giving
  one finding of each kind. Since the phase 1 gate amendment (above) `rm -f .pnpmfile.cjs` alone is a finding, not a no-finding case, and the
  widened R12 forms are findings.
  Add the pnpm pin tripwire (plan Design 9): the part of root `package.json` `packageManager` before the first `+`
  equals `pnpm@11.18.0`, with a failure message pointing to research R-01.
- [X] T002 [P] [US1] [US2] [US3] In `scripts/hygiene/security-age-exception.test.mjs` add fixture-repository cases
  through the real script: a tracked root `.pnpmfile.cjs` lowering `minimumReleaseAge` to 0 (SC-002) and a
  `.pnpmfile.mjs` in a package directory → one finding each on that path; `pnpmfile`, `globalPnpmfile`,
  `configDependencies` in the root `pnpm-workspace.yaml` → one finding per key; a nested tracked
  `pnpm-workspace.yaml` with a key → a finding on the nested path, and a nested one that is not YAML → the
  "is not YAML, so its hook keys cannot be read" finding; a missing / empty / comments-only root workspace keeps
  exactly its existing findings (FR-011); FR-007: an entry in `.github/security-age-exceptions.json` and any
  environment variable passed to the script do not silence a pnpmfile finding; today-like fixture with
  `--ignore-pnpmfile` in a script → no finding.
- [X] T003 Commit T001–T002 alone (`test(hygiene): …`, signed off) and run `.specify/extensions/story/scripts/red.sh 1 phase`:
  `red: true` with assertion failures (missing exports count as failures of the new cases only); the pin tripwire
  passes already.

### Green

- [X] T004 [US1] [US2] [US3] In `scripts/supply-chain/workspace.mjs` add `checkPnpmfiles(paths)` (plan Design 1) and
  `checkWorkspaceHookKeys(parsed, file)` (Design 2, plain objects only, never throws), and extend
  `checkAgeOverrides` with the research R-02 matchers (Design 3), messages exactly as `contracts/hygiene-findings.md`
  (Design 4), each finding per data-model.md "Age-override finding": `line` is 0 when unknown, and `message` holds
  the matched token only, never a setting's value. Node built-ins only; no allowance path (Design 5).
- [X] T005 [US1] [US2] In `scripts/check-hygiene.mjs` `securityAgeExceptionFindings`: pass the file list to
  `checkPnpmfiles`; call `checkWorkspaceHookKeys` for the parsed root workspace (skipped when its parse failed) and
  for every other listed `pnpm-workspace.yaml` outside `node_modules/`, parsed the same way (`parseDocument`, merge
  keys), reporting "is not YAML" on failure (research R-03).
- [X] T006 Run `pnpm test:scripts` and `node scripts/check-hygiene.mjs` (0 findings on today's tree); commit T004–T005
  (`feat(hygiene): …`, signed off).

### Analysis C3 amendment (rework of the rule; red first)

**Amended 2026-12-27 after analysis C3** (`analysis-report.md` at 47e5d3e; operator answer (a) "refuse it", typed in
the orchestrator session and relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck): contract R11 matches
`pnpmfile=` / `global-pnpmfile=` text in any spelling anywhere in a scanned line or script, and contract R12 also
matches `npm config set`. T001–T006 stay checked; T016–T017 rework the rule, test-first, before phase 2. The red
tests live in a `node:test` file, so no `tdd-exempt.md` is needed.

- [X] T016 [US3] Prerequisites: T006. Modifies `scripts/supply-chain/workspace.test.mjs` only. Add `checkAgeOverrides`
  cases per contract R11 and R12 (as amended) and data-model.md "Age-override finding" (`line` where known, `message`
  holds the matched token only, never the value): findings (one each, pnpmfile hook route message) for the workflow
  lines `run: echo "pnpmfile=tools/hook.cjs" >> ~/.npmrc && pnpm install` (token `pnpmfile`) and
  `run: printf "global-pnpmfile=x\n" > "$HOME/.npmrc"` (token `global-pnpmfile`), a `package.json` script holding
  `global_pnpmfile = x`, and `npm config set pnpmfile tools/hook.cjs`, `npm c set pnpmfile y`, `npm config set --location project global-pnpmfile y` in a workflow and in a script (token
  the whole command span); `pnpm config set --location project pnpmfile y` (contract R12 `[flags]`, analysis I3) gives
  one finding. No finding: `ignore-pnpmfile=true` in a workflow line and a script, `npm config get pnpmfile`,
  `# pnpmfile=x` as a YAML comment. Overlaps stay one finding with the longer token: `--pnpmfile=x` (`--pnpmfile`),
  `--config.pnpmfile=x` (`--config.pnpmfile`), `npm_config_pnpmfile=x` (`npm_config_pnpmfile`). Titles never quote a
  rule message. Commit alone (`test(hygiene): …`, signed off) and run
  `.specify/extensions/story/scripts/red.sh 1 fix-4`: `red: true`, failures on the new R11 and `npm config set`
  cases only.
- [X] T017 [US3] Prerequisites: T016. Modifies `scripts/supply-chain/workspace.mjs` only. In `checkAgeOverrides`, match
  the R11 key followed by optional spaces and `=` in every scanned place, anywhere in the line or script (contract
  R11; not only `.npmrc` at the start of a line), and let the R12 matcher accept `npm` as well as `pnpm` (contract
  R12); messages and the longer-token rule unchanged. Run `pnpm test:scripts` and `node scripts/check-hygiene.mjs`
  (0 findings on today's tree, FR-011); commit (`fix(hygiene): …`, signed off).

### Analysis C4/C5 amendment (the pnpmfile mention rule; red first)

**Amended 2026-12-28 after analysis C4 and C5** (`analysis-report.md` at 0b1990d; per operator C4/C5 decision (b),
relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28): in the scanned places any occurrence of the
word `pnpmfile` (any case, any separator, `globalPnpmfile` and `.pnpmfile.` paths included) is a finding naming the
matched token; the only exceptions are `ignore-pnpmfile`, `ignorePnpmfile`, `ignore_pnpmfile` and
`--ignore-pnpmfile` (spec FR-003, FR-004; contract "Pnpmfile mention"; research R-02). R13's `configDependencies` and
bare `--config` forms, R14, FR-001 and FR-002 are unchanged. T001–T006, T016 and T017 stay checked; T018 reworks the
rule, test-first, before phase 2. Two existing no-finding cases of `workspace.test.mjs` become findings (`echo
pnpmfile` and `node .pnpmfile-plant.cjs` in the "ignore forms, comments …" test), and R12 findings now name the token
`pnpmfile` / `global-pnpmfile` / `globalPnpmfile`, not the whole command span. The red tests live in a `node:test`
file, so no `tdd-exempt.md` is needed.

- [X] T018 [US3] Prerequisites: T017. Modifies `scripts/supply-chain/workspace.test.mjs` (red commit), then
  `scripts/supply-chain/workspace.mjs` (green commit); no other path. Implements the pnpmfile mention rule (analysis
  C4, C5), test-first, in two commits:
  1. Red: in `workspace.test.mjs` add `checkAgeOverrides` cases per contract "Pnpmfile mention" and data-model.md
     "Age-override finding" (`line` where known, `message` holds the matched token only): one pnpmfile hook route
     finding each, in a workflow line and in a `package.json` script, for `pnpm set --location project pnpmfile y`
     and `npm set pnpmfile y` (C4; token `pnpmfile`), `echo '"pnpmfile"=x' >> ~/.npmrc` and
     `echo "pnpmfile[]=x" >> ~/.npmrc` (C5; token `pnpmfile`), `PNPMFILE=x` (token `PNPMFILE`), `echo pnpmfile`
     (token `pnpmfile`) and `node .pnpmfile-plant.cjs` (token `.pnpmfile-plant.cjs`); in an `.npmrc`,
     `"pnpmfile"=hook.cjs`, `'pnpmfile' = hook.cjs` and `pnpmfile[]=hook.cjs` (C5) each give one finding on their
     line. Two tokens on one line (`pnpm install --pnpmfile .pnpmfile.cjs`) give two findings; the same token twice
     gives one. Change the existing expectations the amendment changes: move `echo pnpmfile` and
     `node .pnpmfile-plant.cjs` out of the no-finding list into findings, and make the R12 cases expect the key token
     instead of the command span. No finding: `--ignore-pnpmfile`, `ignore-pnpmfile=true`, `ignorePnpmfile: true`,
     `npm_config_ignore_pnpmfile=true`, and a bare `pnpmfile` inside a YAML or `.npmrc` comment. The R13
     `configDependencies` / bare `--config` and R14 cases stay as they are. Titles never quote a rule message.
     Commit alone (`test(hygiene): pnpmfile mention red cases (022 analysis C4/C5)`, signed off) and run
     `.specify/extensions/story/scripts/red.sh 1 fix-5`: `red: true`, failures on the new and changed mention cases
     only.
  2. Green: in `checkAgeOverrides` (plan Design 3) replace the R6–R10 flag and variable matchers, the R11 key
     matcher, `r12Matches` and R13's `globalPnpmfile`, `pnpmfile:` and `.pnpmfile.` path matchers with the one
     mention matcher of the contract (case-insensitive `pnpmfile`, an occurrence directly preceded by `ignore-`,
     `ignore_`, or `ignore` before `Pnpmfile` skipped; token the run of letters, digits, `-`, `_` and `.` around
     it); keep R13's bare `--config` and `configDependencies` matchers, R14, comment rules, messages and the
     longer-token rule. Run `pnpm test:scripts` and `node scripts/check-hygiene.mjs` (0 findings on today's tree,
     FR-011); commit (`fix(hygiene): pnpmfile mention rule (022 analysis C4/C5)`, signed off).

### Analysis C6/C7 amendment (decoded YAML for workflows and actions; red first)

**Amended 2026-12-28 after analysis C6 and C7** (`analysis-report.md` at a95fd5e; per operator C6/C7 decision (a),
relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28): workflow and action files are matched on their
decoded YAML, parsed with the `yaml` package `scripts/check-hygiene.mjs` already uses, with line numbers from the node
ranges, and a workflow or action file that is not valid YAML is a finding (spec FR-003, FR-005, FR-006, US3 scenario
12; contract "Decoded YAML" and its 2026-12-28 C6/C7 note; research R-02; plan Design 3). The mention rule's three
earlier choices and the implementer's extra cases (`npm config get pnpmfile`, `pnpm c get pnpmfile`,
`xnpm config set pnpmfile y`, `pnpm run c set pnpmfile y`, `… && echo set pnpmfile`: one finding each) are
operator-confirmed and stay as they are. T001–T006 and T016–T018 stay checked; T019 reworks the rule, test-first,
before phase 2. The red tests live in `node:test` files, so no `tdd-exempt.md` is needed. `workspace.test.mjs` now
imports `yaml`, so in the `red.sh` and tdd-check worktrees it fails to load (#63, standing accept, approvals.md row
2026-12-27T21:53:42Z).

**Amended 2026-12-28 at the spec re-approval (2fc4186)**, per operator Q1 (a) / Q2 (a), relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28: only `*.yml` / `*.yaml` workflow and action files are decoded and can
give the "is not YAML" finding; every other file under `.github/actions/` keeps the raw-text scan (spec US3
scenario 13, FR-003, FR-005; contract "Decoded YAML" and its Q1/Q2 note; research R-02; plan Design 3). T019 gains
two cases for it. Shell-quoting obfuscation (`--pnpm''file`, `$'\x70npmfile'`) is out of scope
(#153): no task and no test asserts it either way.

**Amended 2026-12-28**, per operator Q3 (a), relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28: in
those other files under `.github/actions/` every line counts, with no `#` comment rule, and `yamlCode` is removed
entirely (spec US3 scenario 13, FR-005; contract Q3 note; research R-02; plan Design 3). T019 gains two red cases for
it; T013's spec 003 note covers the FR-017 comment-rule change.

**Amended 2026-12-28 after analysis U1, U2 and I1** (`analysis-report.md` at 6cff874), per operator U1 (a), relayed
by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28: GitHub expressions (`--pnpm${{ '' }}file`,
`H${{ '' }}OME=`) and a shell line continuation inside a word (`--pnpm\` then `file` on the next line) are out of
scope (#153), with the Q2 (a) shell-quoting forms: no task and no test asserts them either way. T019's text now
records the `workflowFindings` skip of its green commit (analysis I1; plan Design 3); T019 stays checked and no code
changes.

- [X] T019 [US3] Prerequisites: T018. Modifies `scripts/supply-chain/workspace.test.mjs` and
  `scripts/hygiene/security-age-exception.test.mjs` (red commit), then `scripts/supply-chain/workspace.mjs` and
  `scripts/check-hygiene.mjs` (green commit); no other path. Implements decoded-YAML matching for workflow and action
  files (analysis C6, C7), test-first, in two commits:
  1. Red: in `workspace.test.mjs` import `yaml` and pass it as the second argument of every `checkAgeOverrides` call
     (the `scan` and `overrides` helpers and the direct calls). Add cases per contract "Decoded YAML" and data-model.md
     "Age-override finding" (`line` from the node range, `message` holds the matched token only): one pnpmfile hook
     route finding each, with its decoded token and line, for the C6 probe forms (`- run: "echo \" #\"; pnpm install
     --pnpmfile tools/hook.cjs"`, token `--pnpmfile`; in a `run: |` block, `echo x\ # ; echo "pnpmfile=tools/hook.cjs"
     >> ~/.npmrc` and `echo "a\" #" && pnpm config set pnpmfile tools/hook.cjs`, token `pnpmfile`, each on its own
     block line) and for `echo ok # pnpmfile` in a `run: |` block (token `pnpmfile`); for the C7 probe forms
     (`- run: "pnpm install --pnpm\x66ile tools/hook.cjs"`, token `--pnpmfile`; `- run: "echo \u0070npmfile=tools/hook.cjs
     >> ~/.npmrc"`, token `pnpmfile`; a double-quoted `run` whose `"pnpm install --pnpm\` ends one line and whose
     `file tools/hook.cjs"` starts the next, token `--pnpmfile` on the scalar's first line; an `env` key
     `"npm_config_pnpm\x66ile": tools/hook.cjs`, token `npm_config_pnpmfile`), each in a workflow and at least one in
     an action. Also: an age setting spelled with an escape (`- run: "pnpm i --config.minimum-release-\x61ge=0"`) gives
     the age-setting finding, and `- run: "\x48OME=tools/cfg pnpm i"` the R14 finding (token `HOME`); an anchored
     scalar holding `--pnpmfile` reused through an alias gives one finding, on the anchor's line; a workflow and an
     action that are not valid YAML (an unclosed flow sequence; a duplicate key) give exactly the one "is not YAML"
     finding of the contract, line 0; an `env` key `HOME: tools/cfg` still gives its R14 finding (key read as
     `HOME:`). No finding: `# pnpmfile=x` as a YAML comment on its own line and after a plain scalar
     (`- run: echo hi # pnpmfile=x`). Per operator Q1 (a), two raw-text cases for a file under `.github/actions/` that
     is not named `*.yml` / `*.yaml`: a non-YAML helper file (`.github/actions/x/setup.sh` holding
     `pnpm install --pnpmfile tools/hook.cjs` on its second line) gives the one pnpmfile hook route finding, token
     `--pnpmfile`, on raw line 2; and a non-YAML file whose text is not YAML (`.github/actions/x/notes.txt` holding
     `key: [unclosed`, no route) gives no finding at all, in particular no "is not YAML" one. Per operator Q3 (a), two
     no-comment-rule cases in such a file (for example `.github/actions/x/run.sh`): a line
     `echo "\" #"; pnpm install --pnpmfile x` gives exactly one pnpmfile hook route finding, token `--pnpmfile`, on
     its raw line; and a comment line `# pnpmfile` gives exactly one pnpmfile hook route finding, token `pnpmfile`, on
     its raw line. Existing workflow and
     action fixtures that the parser rejects (for example a plain `run` value holding `: `) are rewritten into valid
     YAML that decodes to the same command (a quoted or block scalar), keeping their expectations; an expectation
     changes only where this amendment changes it (a hit in a quoted, plain or folded multi-line scalar now names the
     scalar's first line), and the red commit body lists each changed expectation. In
     `security-age-exception.test.mjs` add one fixture case through the real script: a tracked workflow that is not
     YAML gives the `security-age-exception` "is not YAML" finding on that path. `package.json` and `.npmrc` cases
     stay as they are. Titles never quote a rule message. Commit alone
     (`test(hygiene): decoded YAML red cases (022 analysis C6/C7)`, signed off) and run
     `.specify/extensions/story/scripts/red.sh 1 fix-6`: `red: true`. Because the `red.sh` worktree has no `yaml`
     (#63), `workspace.test.mjs` fails there at import as well; confirm in a checkout with dependencies that the
     new and changed cases fail by assertion (missing finding or wrong line) and every other case passes, and record
     that in the red commit body or the phase's fix notes, as `reviews/phase-1/round-3-fixes.md` did.
  2. Green: per plan Design 3 "Decoded YAML", `checkAgeOverrides(files, yaml)` decodes each workflow and action file
     with `yaml.parseDocument`, reports the "is not YAML" finding on a parse error, otherwise visits every scalar node
     (keys as `<key>:`, string values decoded, other scalars as their source text, aliases not followed), splits each
     at newlines and runs the existing per-line matchers on each decoded line, with lines from the node ranges (a
     literal block's own line), keeping one finding per file, line and message. Only files named `*.yml` / `*.yaml`
     take this path; any other file under `.github/actions/` is scanned line by line on its raw lines with no comment
     rule, every line counting (operator Q1 (a), Q3 (a)); remove the raw-line YAML comment stripper (`yamlCode`)
     entirely. `workspace.mjs` imports no package. In `scripts/check-hygiene.mjs` `securityAgeExceptionFindings`, pass
     the loaded `yaml` module to `checkAgeOverrides`; in `workflowFindings`, skip a workflow or composite action file
     only when the parser throws a `YAMLParseError`, so the "is not YAML" finding prints (a non-YAML workflow makes the
     run exit 1 with that finding instead of failing closed with exit 2; any other error still fails closed; plan
     Design 3, analysis I1, a documented deviation, not operator-accepted, for the phase review to judge). Messages, `.npmrc` and `package.json` handling unchanged. Run
     `pnpm test:scripts` and `node scripts/check-hygiene.mjs` (0 findings on today's tree, FR-011); commit
     (`fix(hygiene): decoded YAML for workflows and actions (022 analysis C6/C7)`, signed off).

**Checkpoint**: every R1–R14 form yields a finding in tests (SC-001), and so do the C4 and C5 forms, a bare mention
and the C6 and C7 decoded-YAML forms; a `*.yml` / `*.yaml` workflow or action that is not YAML is a finding, a
non-YAML helper file under `.github/actions/` is scanned as raw text with every line counting (a `#` comment line
included), and a non-YAML file gives no "is not YAML" finding; the four ignore forms and YAML comments in `*.yml` /
`*.yaml` files give none; today's tree passes (SC-003).

---

## Phase 2: Gate checks run before pnpm (User Story 4; plan Design 8; FR-013)

**Goal**: the hygiene gate runs its detectors with `node` before any `pnpm` call, so a hook cannot run first.

**Independent test**: `scripts/hygiene/hygiene.test.mjs` passes; `node scripts/gate-proof.mjs coverage` passes.

### Red

- [X] T007 [US4] In `scripts/hygiene/hygiene.test.mjs`, next to its single-`ciCommand` assertion, assert the hygiene
  `ciCommand` starts with `node tooling/speckit/bin/sync-check.mjs && node scripts/check-hygiene.mjs` before any
  `pnpm` (research R-06). Commit alone (`test(hygiene): …`, signed off) and run `red.sh 2 phase`: `red: true`.

### Green

- [X] T008 [US4] In one commit (`ci(hygiene): …`, signed off), change the hygiene step `run` in
  `.github/workflows/ci.yml` and the `ciCommand` of every hygiene entry in `gates/plants/hygiene/plant.json` to
  `node tooling/speckit/bin/sync-check.mjs && node scripts/check-hygiene.mjs && pnpm test:scripts && pnpm test:terminology`
  (data-model.md `Hygiene plant.ciCommand`: exactly this command, for every plant); update the ci.yml header comment and `docs/ci.md` § Running the gates locally to the same command. Run
  `pnpm test:scripts` and `node scripts/gate-proof.mjs coverage`. Record in the commit body that the other jobs'
  `pnpm install` residual is #139 (out of this mission).

---

## Phase 3: Plants (User Story 4; plan Design 6; FR-009)

**Goal**: the proof leg proves each refusal group: tracked pnpmfile (self-deleting), workspace key, flag, variable.

**Independent test**: `node scripts/gate-proof.mjs leg --gate hygiene` passes: clean tree green, each plant fails with
its pattern.

### Red

- [X] T009 [US4] In `scripts/hygiene/hygiene.test.mjs` append the four P1–P4 patterns of
  `contracts/hygiene-findings.md` (assembled from parts) to the deep-equal pattern list, and assert P1's generator
  writes exactly `.pnpmfile.cjs` holding the self-delete, and P2–P4 have one edit each (data-model.md "Hygiene
  plant": `gate`, `ciCommand`, `expectFailPattern`, `overlays`). Commit alone (`test(hygiene): …`) and run
  `red.sh 3 phase`: `red: true`.

### Green

- [X] T010 [US4] Append P1–P4 to `gates/plants/hygiene/plant.json` with overlays as research R-04 and patterns as
  `contracts/hygiene-findings.md` (P4 the message part alone, no line numbers; data-model.md
  `Hygiene plant.expectFailPattern`), `ciCommand` as T008 (data-model.md `Hygiene plant.ciCommand`). Run
  `pnpm test:scripts` and `node scripts/gate-proof.mjs leg --gate hygiene`; record the leg's wall time. Commit
  (`test(gates): hygiene plants for pnpmfile hook routes`, signed off).

---

## Phase 4: Docs and routing (User Story 4; plan Design 6 timing, 7, 10; FR-010)

**Goal**: spec 003, `docs/ci.md` and review routing say what counts as an age override now.
`README.md` and `docs/development-workflow.md` describe the node-first hygiene gate command (FR-013).

**Amended 2026-12-28 after the phase 2 architecture review** (note ARCH-009, `reviews/phase-2/architecture-1.json`), per
operator answer (a), typed in orchestrator session session_01PdRUzLLMTUsYhrGHpfXHck and relayed, 2026-12-28: T014
also corrects the two live descriptions of the hygiene gate that still say it goes through pnpm first, the
`Gate: hygiene` row of `README.md` and § Hygiene gate integration of `docs/development-workflow.md` (plan Design 7,
FR-013). No code or test changes.

**Independent test**: quickstart.md step 5; `pnpm hygiene`, `node tooling/speckit/bin/sync-check.mjs` and
`pnpm test:scripts` pass.

### Red

- [X] T011 [US4] Add to `tooling/speckit/test/review-plan.test.mjs` (or the test that already covers the security
  area patterns of `tooling/speckit/governance/classes.json`) a case that a changed `.pnpmfile.mjs`, a nested
  `packages/x/.pnpmfile.cjs.js` and a root `.pnpmfile.cjs` each route to the `security` area (plan Design 10). Commit alone (`test(governance): …`) and run `red.sh 4 phase`: `red: true`.

### Green

- [X] T012 [P] [US4] In the security area patterns of `tooling/speckit/governance/classes.json`, replace
  `.pnpmfile.cjs` with `.pnpmfile.*` (plan Design 10: `review-plan.mjs` matches patterns against basenames too, so
  this covers every lower-case FR-001 name except files under a `.pnpmfile.cjs/` directory; those and upper- or
  mixed-case names such as `.PNPMFILE.CJS` are not routed, since matching is case-sensitive, and fail hygiene;
  analysis I4).
- [X] T013 [P] [US4] Amend spec 003 with the same dated note pointing to this spec and its route table: under FR-017
  and US2 scenario 14 of `specs/003-security-age-exceptions/spec.md`, on the `age override` row of
  `specs/003-security-age-exceptions/data-model.md`, and a one-line pointer from the `checkAgeOverrides` row of
  `specs/003-security-age-exceptions/contracts/cli.md` to `contracts/hygiene-findings.md` (plan Design 7). The note
  also says that `*.yml` / `*.yaml` workflow and action files are matched on their decoded YAML and every other file
  under `.github/actions/` on all its raw lines with no comment rule, so FR-017's YAML `#` comment rule no longer
  applies to any workflow or action file, age settings included (analysis C6/C7 amendment; per operator Q3 (a),
  relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28), and the pointer names the
  `checkAgeOverrides(files, yaml)` signature.
- [X] T014 [P] [US4] Prerequisites: T010 (measured leg time), T011. Modifies `docs/ci.md`, `README.md` and
  `docs/development-workflow.md`; no other path. In `docs/ci.md`: the "age override" paragraph lists the hook routes
  (or points to this spec's table) and says no allowance exists; § Performance budgets: the `hygiene` row gets the
  leg time measured in T010 and 27 plants (plan Design 6). Mention #139 where the paragraph notes the gate runs its
  checks before pnpm. In `README.md`, the `Gate: hygiene` row of the gate table (its command cell, today
  `pnpm hygiene` and `pnpm test:scripts`): give the gate's CI command, the two node detectors
  `node tooling/speckit/bin/sync-check.mjs` and `node scripts/check-hygiene.mjs` before `pnpm test:scripts` and
  `pnpm test:terminology`, as in `.github/workflows/ci.yml` (or say the detectors run with node before any pnpm
  command), and keep the row's description of what it checks. In `docs/development-workflow.md` § Hygiene gate
  integration: replace "The gate's CI command is unchanged" with a sentence that the gate's CI command now calls the
  two detectors with node before `pnpm test:scripts` and `pnpm test:terminology`, so a refused pnpmfile hook is
  reported before pnpm runs (FR-013; this spec). ARCH-009 amendment (above).
- [X] T015 Run `pnpm hygiene`, `node tooling/speckit/bin/sync-check.mjs` and `pnpm test:scripts`; commit T012–T014
  (`docs(hygiene): …`, signed off).

---

## Dependencies & execution order

- Phase 1 (T001–T006, then T016 → T017 → T018 → T019) → Phase 2 → Phase 3 → Phase 4. Phase 3's plants need Phase 1's findings and Phase 2's command; Phase 4's
  timing row needs Phase 3's measured leg.
- Within a phase: red commit and `red.sh` first, then green.

## Parallel example

- Phase 1 red: T001 and T002 (different files).
- Phase 4 green: T012, T013, T014 (different files).

## Implementation strategy

MVP is Phase 1 (US1–US3): the rule alone closes L1-01 and every route in tests. Phase 2 closes the "hook runs before
the check" hole in CI; Phase 3 proves the refusals in the proof leg; Phase 4 documents and routes. Residual risk
outside this mission: other jobs' `pnpm install` (#139); security-area widening for the rule's own code (landing
follow-up).
