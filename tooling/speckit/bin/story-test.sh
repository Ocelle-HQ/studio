#!/usr/bin/env bash
# Studio's test command for the story extension (story-config.yml test_command). Runs from the repository root of the
# worktree it is started in and normalises exit codes to the red/green contract (specs/014 contracts/exit-mapping.md):
#   0  every suite in the run set passed
#   1  at least one test failed on an assertion, and no suite was unusable
#   2  unusable: no evidence (a compile or syntax error, a missing package or module, a skipped file, zero tests, a
#      tool that could not start, a suite whose root is absent, an uncovered test file, an empty selection), or a
#      variable combination the runner refuses (below). Unusable outranks failed; the worst suite decides (2 > 1 > 0).
# Suites (ids as specs/014 data-model.md "Suite"):
#   node      every tracked *.test.mjs outside scripts/contract/ and packages/studio-rules/; root: at least one
#             such file. When selected (specs/032
#             plan D11) it also runs the gates tool after its files: vitest run --config gates/vitest.config.ts from
#             the repository root (every gate self-test that config includes), with the common vitest invocation and
#             classification below, recorded as tools.gates beside the files; the suite is the worst of its files and
#             that tool. A flow run runs it when STORY_TEST_GATES is 1 (a change under gates/), and otherwise logs
#             "gate self-tests not selected (no change under gates/)"; a hand run runs it when gates/vitest.config.ts is
#             there; STORY_TEST_NODE_FILES never runs it ("gate self-tests not run (STORY_TEST_NODE_FILES)").
#   contract  scripts/contract/*.test.mjs, the contract checker's tests, split out so other phases do not pay for them
#             (plan D7); root: at least one such file
#             Both run their files in parallel (up to nproc), each file as its own `node --test` with its own output,
#             missing-package log (STORY_MISSING_LOG) and classification, printed in file order. Each file runs with
#             NODE_OPTIONS=--import=story-missing-hook.mjs, which its node children inherit. A missing package that
#             the hook logs with an importer outside node_modules (also one a test catches, or one in a child whose
#             stderr is discarded) is 2; one logged with an importer inside node_modules (a library's own import) is
#             2 when the file exits non-zero (operator decision R1-02). "Cannot find package", "Cannot find module
#             '<bare>'", a SyntaxError or a module-not-found error is 2. A file that missing-deps.mjs reports as
#             needing a missing package is SKIPPED, and a SKIPPED file is 2: a test that did not run is never a pass.
#             The hook also writes a second per-file log (STORY_MODULE_LOG, plan D14): one record per ESM
#             ERR_MODULE_NOT_FOUND of a relative or path specifier, with own_process (the process's entry is the test
#             file). Each file's result entry lists every reason it is 2 (signals) and those records (module_errors);
#             a "Cannot find module '<path>' imported from <importer>" line that no record of the file matches gets
#             the signal `other`. tdd-check's FR-018 rule reads them; the runner's exit stays 2.
#             A workspace member's deep path (specs/032 FR-017, plan D8: a bare <pkg>/<subpath> whose node_modules/<pkg>
#             is a link to a directory outside every node_modules directory, as pnpm installs a member, and whose target
#             is missing) is no missing package for missing-deps.mjs, so the file runs; the hook writes a module record
#             for it beside its missing-package record, and the runner reads that pair as the module error: the file
#             is 2 with the signal module-not-found (from the "Cannot find module" line, as above; `other` when the
#             file exits 0 on a caught miss), never missing-package. tdd-check's workspace-deep rule reads it.
#   studio-rules  every tracked packages/studio-rules/**/*.test.mjs, run and classified as in node, in a suite of its
#             own because its tests need a Chromium (specs/030 plan D17, contracts/story-suite.md); root: the package.
#             The hook is told the suite of each file (STORY_HOOK_SUITE). In this suite only, it does not log a miss of
#             bufferutil or fsevents by Playwright's or Vite's own bundle, which try them and do without. Its
#             tests get the browser cache (STORY_BROWSER_CACHE) as PLAYWRIGHT_BROWSERS_PATH.
#   cargo     cargo test --workspace --locked --offline --no-run --message-format=json (the build), then, when it
#             built, cargo test --workspace --locked --offline --no-fail-fast; root: Cargo.toml. CARGO_TARGET_DIR
#             defaults to the main checkout's target/ (STORY_CARGO_TARGET_DIR overrides it) so worktrees do not build
#             cold. A build error is 2, with every error recorded from the compiler's JSON (plan D12); "test result:
#             FAILED" is 1, each failing test binary (target.kind test) attributed through the "Running <src>
#             (<executable>)" line before it (a doc-test or lib unit-test failure adds no entry); any other non-zero
#             run is 2. An overlaid cargo test file that lies in no workspace member package (cargo metadata
#             --no-deps --offline) did not run: 2, with the log line "cargo: <file>: not in a workspace member
#             package; its tests did not run" (operator scope amendment 5). No retry: a studio-core supervisor flake
#             (#62) shows as 1, and tdd-check as "fail" (FR-010).
#   mission-shell  packages/mission-shell (the root), as CI's "Gate: mission-shell" (plan D5, FR-002 to FR-004):
#             svelte-check with the package typecheck script's flags and --output machine-verbose, vitest run --project
#             logic --reporter=json, and, when selected (specs/032 plan D2), the browser-mode vitest project `unit`,
#             started and bounded as mission-ui's tools below; each mapped from its machine output: svelte-check 2 on
#             any unresolved-set code (TS2307, TS2792, TS7016, TS2688, TS6053, TS2306), a diagnostic outside
#             packages/mission-shell/test/**, no COMPLETED line, a tool exit other than 0 and 1, and (fail closed,
#             operator decision R1-02) a tool exit 1 with no diagnostic, a COMPLETED count that disagrees with the
#             diagnostics parsed, or a diagnostic line that cannot be parsed, else 1 on any diagnostic; vitest 2 on a
#             missing report, zero tests, a file-level error (a file failed with a message and no failed assertion: none
#             ran, all skipped or todo after a failing beforeAll, or a failing afterAll), a resolution error ("Cannot
#             find package", "Cannot find module", "Failed to load url", "Failed to resolve import",
#             ERR_MODULE_NOT_FOUND and vitest 4's other import-error wording) in a failed file's message or a failed
#             assertion's messages (operator decision R1-01; the file gets its D14 signal, never 1), or a non-zero exit
#             with no failed test and no file-level error (recorded as unhandled), or an unhandled error the story
#             reporter (story-vitest-reporter.mjs, a second --reporter) recorded, or no record from it (plan D14), else
#             1 on a failed test. Without `unit` the suite is the worse of the two. For FR-018, a relative TS2307 in a
#             test file and a vitest file-level import error record module_errors with the specifier's TypeScript
#             candidates; for specs/032 FR-017, a TS2307 or a vitest file-level import error of a workspace member's
#             deep path (as for the node suite: the package a link to a workspace directory) in the test file's own
#             import gives the signal module-not-found, not missing-package, and records module_errors with the
#             subpath's candidates in the member's directory; svelte-check's tool-level problems are recorded as
#             problems[]. `unit` runs in a flow run when
#             STORY_TEST_BROWSER names mission-shell:unit, for a mission-shell the caller adds with STORY_TEST_SUITES,
#             and in a hand run only when STORY_TEST_ONLY or STORY_TEST_SUITES names mission-shell (otherwise "hand run:
#             mission-shell unit not run (...)" is logged); the suite is the worst of the three tools and of the browser
#             start.
#   mission-ui  packages/mission-ui (root: packages/mission-ui/vitest.config.ts), its browser-mode vitest projects
#             `unit` then `perf` (specs/032 plan D2), never together. Before the first tool the browser is started
#             (story-browser.mjs, plan D1): the cache is STORY_BROWSER_CACHE, else PLAYWRIGHT_BROWSERS_PATH; its highest
#             revision R with chromium-R and chromium_headless_shell-R complete is linked, under the revisions the
#             package's provider chain (@vitest/browser-playwright -> playwright -> playwright-core, resolved from
#             the package) pins, into a per-run directory outside the worktree, and launched once in a child with a
#             30 s timeout. Not started (no cache, no complete build, the chain not resolving, a failed launch): both
#             tools are 2 and do not run, the suite's browser cause no-browser or launch-failed. Each tool runs
#             `vitest run --project <tool> --reporter=json --outputFile=<file> --reporter=story-vitest-reporter.mjs
#             --browser.api.port=<free port>` in the package directory with PLAYWRIGHT_BROWSERS_PATH set to the per-run
#             directory and PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1, and is mapped by the classification every vitest tool
#             shares (plan D4, mission-shell's logic included): the rules above, plus a file that fails to import is 2
#             with missing-package when vite's resolve or dependency-scan output names a bare specifier (a workspace
#             member's deep path in the file's own import: module-not-found with its candidates, specs/032 FR-017),
#             and a browser
#             gone mid-run (a "Failed to run the test" unhandled error, Playwright's closed wording, or vitest's
#             "still running" warning) is 2 with the signal disconnected and the browser cause disconnected. The cache
#             path is redacted to $STORY_BROWSER_CACHE and the per-run directory to <browser-dir> in every line.
#             Nothing is stood in for a package that is not installed: a test that imports one is 2.
#             Each tool run is bounded (specs/032 plan D12, FR-019): story-bound.mjs runs vitest in its own process
#             group with a wall-clock bound of STORY_BROWSER_TOOL_TIMEOUT seconds (default 300), logged once as
#             "browser tool bound: <N> s (<source>)". At the bound the whole process tree is ended (SIGTERM, then
#             SIGKILL after 5 s) and the tool is 2 with cause timeout ("<suite>: <tool>: unusable: tool timed out (<N> s,
#             <source>)", plus "<k> processes still running after the kill" when any survived); its report and record
#             are not read, and the suite's other tools still run. The runner reads the helper's status file, never its
#             exit code: a helper that was interrupted (SIGINT, SIGTERM, SIGHUP) or wrote no status is 2 with cause
#             null, logged, report and record not read. Every other browser tool record has cause null. A signal sent
#             to the runner alone (INT, TERM, HUP) while a browser tool runs is forwarded to its helper, which ends the
#             tool's tree; the runner then logs "unusable: interrupted (<signal>)" and exits 2. No retry, no longer
#             bound.
# The run set:
#   - a flow run (red.sh, tdd-check.sh) sets STORY_TEST_REQUIRED from story-suites.mjs (plan D4): the run set is the
#     required suites plus STORY_TEST_SUITES, and nothing else. An empty selection (STORY_TEST_REQUIRED set and empty:
#     no suite owns a changed path) is 2, and so is a non-empty STORY_TEST_UNCOVERED, whose files are named;
#   - a hand run (STORY_TEST_REQUIRED unset) runs every suite whose root is present, and logs each suite it leaves out;
#     a hand run runs both mission-ui tools, mission-shell's `unit` only when STORY_TEST_ONLY or STORY_TEST_SUITES names
#     mission-shell, and the gates tool when gates/vitest.config.ts is there;
#   - selection never picks a browser project for a shared input alone (story-suites.mjs, specs/032 plan D3): mission-ui
#     is required when the phase changes packages/mission-ui/test/**, then with both tools, and mission-shell gets
#     `unit` when the phase changes packages/mission-shell/test/** outside test/logic/ (STORY_TEST_BROWSER); a source
#     change alone, or a shared input alone, is logged as "browser projects not selected: <package> (<reason>)"
#     (STORY_TEST_BROWSER_SKIPPED). The transition flag BROWSER_SELECTS_SOURCE in story-suites.mjs, false until 031's
#     phase 1 flips it, widens that to any path of the package (mission-ui and vendor/ocelle select both browser
#     packages, mission-shell its `unit`); a shared input alone still selects no browser project. A required
#     mission-ui needs both its tools, or a skipped line, or it is 2; a browser suite the caller adds with
#     STORY_TEST_SUITES runs all its tools and is logged; one in both STORY_TEST_REQUIRED and STORY_TEST_SUITES runs
#     the flow's tools, logged; a suite in the run set in which no tool ran is 2;
#   - a suite in the run set whose root is absent, or that ran zero files, is 2 with a log line naming it; an empty run
#     set is 2. The run set is logged.
# Variables (specs/014 data-model.md "Runner environment"):
#   STORY_TEST_REQUIRED     (flow) comma-separated suites the phase requires; set, even empty, makes this a flow run
#   STORY_TEST_UNCOVERED    (flow) newline-separated changed test files that no selected suite runs: exit 2
#   STORY_TEST_OVERLAY      (flow) newline-separated final test files tdd-check overlaid on the run commit
#   STORY_TEST_SETUP_OVERLAY (flow) manifests and lockfile tdd-check took from HEAD for setup (story-setup.sh restores
#                           the run commit's before the tests, plan D3)
#   STORY_TEST_SUITES       adds suites (comma-separated); kept from the caller by the flow; logged when honoured
#   STORY_TEST_ONLY         (hand runs) restricts the run set; exit 2 when it drops a required suite; logged. The flow
#                           clears it, so it never narrows a red.sh or tdd-check run (FR-009)
#   STORY_TEST_RESULT       a file the runner writes the run result to (data-model.md "Run result file"):
#                           {"suites":{"<id>":{"exit":N}}}, node, contract and studio-rules adding files ({exit, signals,
#                           module_errors[{specifier, importer, resolved, own_process}]} per file), mission-shell adding
#                           tools.svelte_check {exit, files, outside, and problems when it has any} and tools.logic
#                           {exit, unhandled, files, outside}; files maps a worktree-relative path to {exit, signals,
#                           and module_errors[{specifier, importer, candidates}] when it has any}, and a file outside
#                           the worktree is an `outside` entry with "file": null. cargo adds, after a failed build, build_errors[] ({code, files, targets}, or
#                           {code: null, bin_exe, package, files, targets} for rustc's CARGO_BIN_EXE_<name> error),
#                           after a successful one test_targets[] and failed_binaries[] ({package, src}), and always
#                           unattributed (errors without a code or primary span, and failures nothing explains) and
#                           orphan_tests[]. No absolute path is written: a path outside the worktree is null.
#                           mission-ui adds browser {started, pinned, launched, cause} and tools.unit and tools.perf
#                           (as logic, plus cause: null, or timeout for a run ended at its bound), each file's signals
#                           including disconnected and missing-package; tdd-check judges them under the keys
#                           mission-ui.unit and mission-ui.perf. mission-shell adds tools.unit and browser the same way
#                           when unit ran (key mission-shell.unit), and node adds tools.gates (as logic) when the gates
#                           tool ran (key node.gates; its files keep the key node) and files_exit, the exit of its
#                           files part alone (2 when no file ran or the node mapping wrote no result). countBase judges
#                           that files part under node when files_exit is 2 and refuses it when no file entry gave 2;
#                           a browser tool record with a cause (timeout) is refused under its key whatever the verdict.
#   STORY_TEST_BROWSER      (flow) comma-separated <suite>:<tool> browser tools the selection picked
#                           (mission-ui:unit, mission-ui:perf, mission-shell:unit); an unknown entry, or one whose suite
#                           is in neither STORY_TEST_REQUIRED nor STORY_TEST_SUITES, is 2
#   STORY_TEST_BROWSER_SKIPPED (flow) newline-separated "<package><TAB><reason>" lines (reason source-only or shared
#                           input only), each logged; a malformed line is 2
#   STORY_TEST_GATES        (flow) 1 when the phase changed a path under gates/, so the node suite runs the gates tool;
#                           else empty. Any other value, or 1 without node in STORY_TEST_REQUIRED, is 2
#   STORY_BROWSER_CACHE     the browser cache (specs/032 data-model.md); set from PLAYWRIGHT_BROWSERS_PATH when unset,
#                           and the log names which variable it came from. Never written to, never printed.
#   STORY_BROWSER_TOOL_TIMEOUT the wall-clock bound of each browser tool run, whole seconds from 1 to 3600; unset or
#                           empty: 300. Any other value is 2 before any suite. Not cleared; the flow passes it through.
#   STORY_TEST_NODE_FILES   (tests of this runner only) space- or comma-separated files that the node, contract
#                           and studio-rules suites run instead of all of theirs; needs STORY_TEST_ONLY, and is exit 2 together with
#                           any flow variable (STORY_TEST_REQUIRED, STORY_TEST_UNCOVERED, STORY_TEST_OVERLAY,
#                           STORY_TEST_BROWSER, STORY_TEST_BROWSER_SKIPPED, STORY_TEST_GATES); it never runs the gates
#                           tool
# The caller's NODE_OPTIONS and NODE_PATH never reach a suite: the runner sets the hook itself. Nor do the caller's
# PLAYWRIGHT_*, PW_*, PWTEST_*, VITEST_* and VITE_* variables, PWDEBUG, BROWSER, DEBUG and DEBUG_FILE (plan D5): they
# are cleared before any suite, after the cache is taken from PLAYWRIGHT_BROWSERS_PATH. The studio-rules suite gets that
# cache as its PLAYWRIGHT_BROWSERS_PATH.
set -uo pipefail
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
worst=0
bump() { (( $1 > worst )) && worst=$1; return 0; }
log() { printf 'story-test: %s\n' "$*"; }
unusable() { log "unusable: $*"; exit 2; }
unset NODE_OPTIONS NODE_PATH NODE_TEST_CONTEXT STORY_MISSING_LOG STORY_MODULE_LOG STORY_TEST_FILE STORY_HOOK_SUITE STORY_VITEST_UNHANDLED
# Browser and vitest variables (specs/032 plan D1, D5): the cache is taken from the caller first, then the exact list is
# cleared before any suite. STORY_BROWSER_CACHE stays in every suite's environment; the browser tools get their own
# PLAYWRIGHT_BROWSERS_PATH and PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD below.
story_cache_var=STORY_BROWSER_CACHE
if [[ -z "${STORY_BROWSER_CACHE:-}" && -n "${PLAYWRIGHT_BROWSERS_PATH:-}" ]]; then
  export STORY_BROWSER_CACHE="$PLAYWRIGHT_BROWSERS_PATH"
  story_cache_var=PLAYWRIGHT_BROWSERS_PATH
fi
while IFS= read -r v; do
  case "$v" in PLAYWRIGHT_*|PW_*|PWTEST_*|VITEST_*|VITE_*|PWDEBUG|BROWSER|DEBUG|DEBUG_FILE) unset "$v" ;; esac
done < <(compgen -e)

KNOWN=(node contract cargo mission-shell mission-ui studio-rules)
list() { tr ', ' '\n\n' <<< "${1:-}" | sed '/^$/d'; }
in_list() { local x; for x in "${@:2}"; do [[ "$x" == "$1" ]] && return 0; done; return 1; }
for var in STORY_TEST_REQUIRED STORY_TEST_SUITES STORY_TEST_ONLY; do
  while IFS= read -r s; do
    [[ -n "$s" ]] || continue
    in_list "$s" "${KNOWN[@]}" || unusable "$var names unknown suite '$s' (known: ${KNOWN[*]})"
  done < <(list "${!var:-}")
done

if [[ -n "${STORY_TEST_NODE_FILES+x}" ]]; then
  for var in STORY_TEST_REQUIRED STORY_TEST_UNCOVERED STORY_TEST_OVERLAY STORY_TEST_BROWSER STORY_TEST_BROWSER_SKIPPED STORY_TEST_GATES; do
    [[ -z "${!var+x}" ]] || unusable "STORY_TEST_NODE_FILES is test-only and cannot be combined with the flow variable $var"
  done
  [[ -n "${STORY_TEST_ONLY:-}" ]] || unusable "STORY_TEST_NODE_FILES needs STORY_TEST_ONLY"
fi

mapfile -t all_tests < <(git ls-files -- '*.test.mjs')
node_files=(); contract_files=(); rules_files=()
for f in "${all_tests[@]}"; do
  if [[ "$f" == scripts/contract/*.test.mjs && "$f" != scripts/contract/*/* ]]; then contract_files+=("$f")
  elif [[ "$f" == packages/studio-rules/* ]]; then rules_files+=("$f")
  else node_files+=("$f"); fi
done

# Changed test files that no selected suite runs (the flow's selection, plan D4): the run gives no evidence for them.
mapfile -t uncovered < <(printf '%s\n' "${STORY_TEST_UNCOVERED:-}" | sed '/^$/d')
if (( ${#uncovered[@]} )); then
  for f in "${uncovered[@]}"; do log "uncovered test file: $f (no selected suite runs it)"; done
  unusable "uncovered test files: ${#uncovered[@]} changed test files that no selected suite runs (named above)"
fi

# The run set. A flow run (STORY_TEST_REQUIRED set, even empty) runs the required suites and nothing else; a hand run
# runs every suite present. STORY_TEST_SUITES adds suites to either; STORY_TEST_ONLY restricts it below.
mapfile -t required < <(list "${STORY_TEST_REQUIRED:-}")
run_set=()
if [[ -n "${STORY_TEST_REQUIRED+x}" ]]; then
  (( ${#required[@]} )) || unusable "empty selection: no suite owns a path the phase changed, so no suite can give evidence"
  run_set=("${required[@]}")
else
  if [[ -f Cargo.toml ]]; then run_set+=(cargo); else log "hand run: left out cargo (no Cargo.toml)"; fi
  if (( ${#node_files[@]} )); then run_set+=(node); else log "hand run: left out node (no tracked *.test.mjs outside scripts/contract/ and packages/studio-rules/)"; fi
  if (( ${#contract_files[@]} )); then run_set+=(contract); else log "hand run: left out contract (no tracked scripts/contract/*.test.mjs)"; fi
  if [[ -d packages/mission-shell ]]; then run_set+=(mission-shell); else log "hand run: left out mission-shell (no packages/mission-shell)"; fi
  if [[ -f packages/mission-ui/vitest.config.ts ]]; then run_set+=(mission-ui); else log "hand run: left out mission-ui (no packages/mission-ui/vitest.config.ts)"; fi
  if [[ -d packages/studio-rules ]]; then run_set+=(studio-rules); else log "hand run: left out studio-rules (no packages/studio-rules)"; fi
fi
added=()
if [[ -n "${STORY_TEST_SUITES:-}" ]]; then
  while IFS= read -r s; do in_list "$s" "${run_set[@]}" || { run_set+=("$s"); added+=("$s"); }; done < <(list "$STORY_TEST_SUITES")
  log "override STORY_TEST_SUITES=$STORY_TEST_SUITES honoured (adds suites)"
fi
if [[ -n "${STORY_TEST_ONLY:-}" ]]; then
  mapfile -t only < <(list "$STORY_TEST_ONLY")
  for s in "${required[@]}"; do
    in_list "$s" "${only[@]}" || unusable "STORY_TEST_ONLY=$STORY_TEST_ONLY drops required suite $s"
  done
  restricted=()
  for s in "${run_set[@]}"; do in_list "$s" "${only[@]}" && restricted+=("$s"); done
  run_set=("${restricted[@]}")
  log "override STORY_TEST_ONLY=$STORY_TEST_ONLY honoured (restricts the run set to: ${run_set[*]:-nothing})"
fi
(( ${#run_set[@]} )) || unusable "empty run set (no suite to run)"
ordered=(); for s in "${KNOWN[@]}"; do in_list "$s" "${run_set[@]}" && ordered+=("$s"); done; run_set=("${ordered[@]}")
if [[ -n "${STORY_TEST_REQUIRED+x}" ]]; then
  log "run set: ${run_set[*]} (required: ${required[*]}${added[*]:+; added: ${added[*]}})"
else
  log "run set: ${run_set[*]}"
fi
runs() { in_list "$1" "${run_set[@]}"; }

# ---- browser projects (specs/032 plan D3, D5; contracts/story-suites.md "Runner variables passed by the flow") ----
# Checked before any suite runs; each refusal is exit 2 with its cause.
BROWSER_TOOLS=(mission-ui:unit mission-ui:perf mission-shell:unit)
mapfile -t caller_suites < <(list "${STORY_TEST_SUITES:-}")
mapfile -t browser_entries < <(list "${STORY_TEST_BROWSER:-}")
for e in "${browser_entries[@]}"; do
  in_list "$e" "${BROWSER_TOOLS[@]}" || unusable "STORY_TEST_BROWSER names unknown browser tool '$e' (known: ${BROWSER_TOOLS[*]})"
  s=${e%%:*}
  in_list "$s" "${required[@]}" || in_list "$s" "${caller_suites[@]}" \
    || unusable "STORY_TEST_BROWSER names $e, but $s is in neither STORY_TEST_REQUIRED nor STORY_TEST_SUITES"
done
skipped_pkgs=()
skip_re=$'^(mission-ui|mission-shell)\t(source-only|shared input only)$'
while IFS= read -r line; do
  [[ -n "$line" ]] || continue
  [[ "$line" =~ $skip_re ]] || unusable "malformed STORY_TEST_BROWSER_SKIPPED line '${line//$'\t'/\\t}' (want <package><TAB><reason>: package mission-ui or mission-shell, reason source-only or shared input only)"
  skipped_pkgs+=("${BASH_REMATCH[1]}")
  log "browser projects not selected: ${BASH_REMATCH[1]} (${BASH_REMATCH[2]})"
done <<< "${STORY_TEST_BROWSER_SKIPPED:-}"
# The tools of the mission-ui suite: in a flow run, a required mission-ui runs the tools STORY_TEST_BROWSER gives (both
# or, when STORY_TEST_BROWSER_SKIPPED names it, none: then no tool runs and the suite is 2); a mission-ui the caller
# adds with STORY_TEST_SUITES, and every hand run, runs unit then perf.
mu_tools=()
if runs mission-ui; then
  if [[ -n "${STORY_TEST_REQUIRED+x}" ]] && in_list mission-ui "${required[@]}"; then
    for t in unit perf; do in_list "mission-ui:$t" "${browser_entries[@]}" && mu_tools+=("$t"); done
    (( ${#mu_tools[@]} != 1 )) || unusable "required mission-ui without both of its tools: STORY_TEST_BROWSER names only mission-ui:${mu_tools[0]} (the suite runs unit and perf)"
    (( ${#mu_tools[@]} )) || in_list mission-ui "${skipped_pkgs[@]}" \
      || unusable "required mission-ui named in neither STORY_TEST_BROWSER nor STORY_TEST_BROWSER_SKIPPED"
    in_list mission-ui "${caller_suites[@]}" && log "mission-ui: in STORY_TEST_REQUIRED and STORY_TEST_SUITES; the caller's entry adds nothing (running the flow's tools)"
  else
    mu_tools=(unit perf)
    [[ -n "${STORY_TEST_REQUIRED+x}" ]] && log "mission-ui: added by the caller (STORY_TEST_SUITES); running all its tools"
  fi
fi
# mission-shell's browser `unit` (specs/032 plan D2, D5): in a flow run, a required mission-shell runs it when
# STORY_TEST_BROWSER names mission-shell:unit, and a mission-shell the caller adds with STORY_TEST_SUITES runs it (all
# its tools); a hand run runs it only when STORY_TEST_ONLY or STORY_TEST_SUITES names mission-shell (fork 2-002 a).
ms_unit=0
if runs mission-shell; then
  if [[ -n "${STORY_TEST_REQUIRED+x}" ]] && in_list mission-shell "${required[@]}"; then
    in_list mission-shell:unit "${browser_entries[@]}" && ms_unit=1
    in_list mission-shell "${caller_suites[@]}" && log "mission-shell: in STORY_TEST_REQUIRED and STORY_TEST_SUITES; the caller's entry adds nothing (running the flow's tools)"
  elif [[ -n "${STORY_TEST_REQUIRED+x}" ]]; then
    ms_unit=1
    log "mission-shell: added by the caller (STORY_TEST_SUITES); running all its tools"
  else
    mapfile -t only_suites < <(list "${STORY_TEST_ONLY:-}")
    if in_list mission-shell "${only_suites[@]}" || in_list mission-shell "${caller_suites[@]}"; then
      ms_unit=1
    else
      log "hand run: mission-shell unit not run (name mission-shell in STORY_TEST_ONLY or STORY_TEST_SUITES to run it)"
    fi
  fi
fi
# The node suite's gates tool (specs/032 plan D11, D5): STORY_TEST_GATES is 1 or empty, and 1 needs node required. A
# flow run runs the tool when it is 1; a hand run when gates/vitest.config.ts is there; STORY_TEST_NODE_FILES never.
if [[ -n "${STORY_TEST_GATES:-}" ]]; then
  [[ "$STORY_TEST_GATES" == 1 ]] || unusable "STORY_TEST_GATES must be 1 or empty (got '$STORY_TEST_GATES')"
  in_list node "${required[@]}" || unusable "STORY_TEST_GATES set without node required (STORY_TEST_REQUIRED=${STORY_TEST_REQUIRED-unset})"
fi
gates_run=0
if runs node; then
  if [[ -n "${STORY_TEST_NODE_FILES+x}" ]]; then
    log "gate self-tests not run (STORY_TEST_NODE_FILES)"
  elif [[ -n "${STORY_TEST_REQUIRED+x}" ]]; then
    if [[ "${STORY_TEST_GATES:-}" == 1 ]]; then gates_run=1; else log "gate self-tests not selected (no change under gates/)"; fi
  elif [[ -f gates/vitest.config.ts ]]; then
    gates_run=1
  else
    log "hand run: gate self-tests not run (no gates/vitest.config.ts)"
  fi
fi
# The wall-clock bound of each browser tool run (specs/032 plan D12, spec FR-019), checked before any suite.
bound_seconds=300 bound_source=default
if [[ -n "${STORY_BROWSER_TOOL_TIMEOUT:-}" ]]; then
  { [[ "$STORY_BROWSER_TOOL_TIMEOUT" =~ ^[1-9][0-9]{0,3}$ ]] && (( STORY_BROWSER_TOOL_TIMEOUT <= 3600 )); } \
    || unusable "STORY_BROWSER_TOOL_TIMEOUT must be a whole number of seconds from 1 to 3600 (got '$STORY_BROWSER_TOOL_TIMEOUT')"
  bound_seconds=$STORY_BROWSER_TOOL_TIMEOUT bound_source=STORY_BROWSER_TOOL_TIMEOUT
fi
(( ${#mu_tools[@]} == 0 && ms_unit == 0 )) || log "browser tool bound: $bound_seconds s ($bound_source)"

if [[ -n "${STORY_TEST_NODE_FILES+x}" ]]; then
  mapfile -t wanted < <(list "$STORY_TEST_NODE_FILES")
  for w in "${wanted[@]}"; do
    { runs node && in_list "$w" "${node_files[@]}"; } || { runs contract && in_list "$w" "${contract_files[@]}"; } \
      || { runs studio-rules && in_list "$w" "${rules_files[@]}"; } \
      || unusable "STORY_TEST_NODE_FILES names $w, which is no tracked test file of a suite in the run set"
  done
  keep=(); for f in "${node_files[@]}"; do in_list "$f" "${wanted[@]}" && keep+=("$f"); done; node_files=("${keep[@]}")
  keep=(); for f in "${contract_files[@]}"; do in_list "$f" "${wanted[@]}" && keep+=("$f"); done; contract_files=("${keep[@]}")
  keep=(); for f in "${rules_files[@]}"; do in_list "$f" "${wanted[@]}" && keep+=("$f"); done; rules_files=("${keep[@]}")
  log "override STORY_TEST_NODE_FILES honoured (${#wanted[@]} files)"
fi

jobs=$(nproc 2>/dev/null || getconf _NPROCESSORS_ONLN 2>/dev/null || echo 4)
[[ "$jobs" =~ ^[1-9][0-9]*$ ]] || jobs=4
hook=$here/story-missing-hook.mjs
hook_url=$(node -e 'process.stdout.write(require("node:url").pathToFileURL(process.argv[1]).href)' "$hook") && [[ -n "$hook_url" ]] \
  || unusable "node could not build the missing-package hook's URL"
work=$(mktemp -d) || unusable "no temporary directory for the per-file logs"
trap 'rm -rf "$work"' EXIT
# Each suite's entry of the result file, in run order.
result_suites=()
record() { printf '%s' "$2" > "$work/result-$1.json"; result_suites+=("$1"); }

# One test file of a suite, in the background: probe, then node --test with its own hook logs. Writes <i>.out,
# <i>.code, and <i>.missing and <i>.modules (the hook's records, D6 and D14) or <i>.skipped (the probe's list).
run_one() {
  local suite="$1" i="$1-$2" f="$3" probe
  probe=$(node "$here/missing-deps.mjs" "$f" 2>/dev/null | tr '\n' ' ')
  if [[ -n "$probe" ]]; then
    printf '%s' "${probe% }" > "$work/$i.skipped"
    : > "$work/$i.out"; echo 2 > "$work/$i.code"
    return
  fi
  : > "$work/$i.missing"; : > "$work/$i.modules"
  # The runner took the caller's browser cache away (above); only the suite whose own tests start a browser gets it back.
  [[ "$suite" != studio-rules || -z "${STORY_BROWSER_CACHE:-}" ]] || local -x PLAYWRIGHT_BROWSERS_PATH="$STORY_BROWSER_CACHE"
  STORY_HOOK_SUITE="$suite" STORY_MISSING_LOG="$work/$i.missing" STORY_MODULE_LOG="$work/$i.modules" STORY_TEST_FILE="$f" NODE_OPTIONS="--import=$hook_url" \
    node --test --test-reporter=tap "$f" > "$work/$i.out" 2>&1
  echo "$?" > "$work/$i.code"
}

# The classification of one node-style suite's files (plan D6, D14; contracts/exit-mapping.md node row): argv is the
# suite, the directory with each file's <suite>-<i>.code, .out, .missing, .modules or .skipped, the worktree, and the
# files in order. Prints each file's output and verdict in file order, writes result-<suite>.json ({exit, files:
# {<file>: {exit, signals, module_errors}}}, data-model.md "Run result file") and exits with the suite's exit.
# signals lists every reason a file is 2: skipped, missing-package, syntax, module-not-found (an ESM "Cannot find
# module '<path>' imported from <importer>" line that a STORY_MODULE_LOG record of the file matches),
# commonjs-module-not-found, other (an unmatched module-not-found line, a module-not-found code with no such line, a
# hook marker). module_errors are the file's STORY_MODULE_LOG records, worktree-relative (null outside the worktree).
read -r -d '' NODE_MAP <<'JS'
const fs = require('node:fs');
const path = require('node:path');
const [suite, work, wt, ...files] = process.argv.slice(1);
const log = (s) => console.log(`story-test: ${s}`);
const read = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };
const real = (p) => { try { return fs.realpathSync(p); } catch { return p; } };
const roots = [...new Set([path.resolve(wt), real(path.resolve(wt))])];
// A path with its longest existing ancestor replaced by that ancestor's real path: a file Node looked for under a
// workspace member's node_modules link, in a directory the phase adds, as the member's own path (specs/032 FR-017).
const realAncestor = (abs) => {
  let d = abs;
  while (!fs.existsSync(d) && path.dirname(d) !== d) d = path.dirname(d);
  return path.join(real(d), path.relative(d, abs));
};
// A path as worktree-relative, or null when it is outside the worktree (constitution VII). A path through a
// node_modules directory is taken by its real path first, so a workspace member's file is named in the member.
const rel = (p) => {
  if (typeof p !== 'string' || p === '') return null;
  const abs = path.resolve(wt, p);
  const plain = [abs, real(abs), path.join(real(path.dirname(abs)), path.basename(abs))];
  const variants = new Set(/[\\/]node_modules[\\/]/.test(abs) ? [realAncestor(abs), ...plain] : [...plain, realAncestor(abs)]);
  for (const variant of variants) {
    for (const r of roots) {
      const x = path.relative(r, variant);
      if (x && !x.startsWith('..') && !path.isAbsolute(x)) return x.split(path.sep).join('/');
    }
  }
  return null;
};
const sortedUnique = (xs) => [...new Set(xs)].sort();
const lines = (text) => (text ?? '').split('\n');
const REC_FALSE = /^\{"package":"([^"]*)","in_node_modules":false\}$/;
const REC_TRUE = /^\{"package":"([^"]*)","in_node_modules":true\}$/;
const REC_ANY = /^\{"package":"[^"]*","in_node_modules":(true|false)\}$/;
const packageOf = (s) => (s.startsWith('@') ? s.split('/').slice(0, 2).join('/') : s.split('/')[0]);
const ESM_LINE = /Cannot find module '{1,2}(\/[^']*)'{1,2} imported from ([^\s'"]+)/;
const files_ = {};
let ran = 0;
let worst = 0;
files.forEach((f, i) => {
  const base = `${work}/${suite}-${i}`;
  const codeText = read(`${base}.code`);
  if (codeText === null) return;
  ran++;
  const code = Number(codeText.trim());
  const out = (read(`${base}.out`) ?? '').replace(/\n+$/, '');
  if (out) process.stdout.write(`${out}\n`);
  const skipped = read(`${base}.skipped`);
  if (skipped !== null) {
    const list = skipped.replace(/\n+$/, '');
    log(`SKIPPED ${f} (needs npm packages that are not installed: ${list})`);
    log(`${suite}: ${f} exit 2 (skipped: missing packages ${list})`);
    files_[f] = { exit: 2, signals: ['skipped'], module_errors: [] };
    worst = 2;
    return;
  }
  // The module records (D14), worktree-relative; a line that is no record is a signal `other` for a file that is 2.
  let badRecord = false;
  const errors = [];
  const raw = [];
  for (const l of lines(read(`${base}.modules`)).filter((x) => x !== '')) {
    let r;
    try { r = JSON.parse(l); } catch { badRecord = true; continue; }
    if (!r || typeof r !== 'object' || typeof r.specifier !== 'string') { badRecord = true; continue; }
    raw.push(r);
    const e = { specifier: r.specifier, importer: rel(r.importer), resolved: rel(r.resolved), own_process: r.own_process === true };
    if (!errors.some((x) => JSON.stringify(x) === JSON.stringify(e))) errors.push(e);
  }
  // Records with in_node_modules false, and any line that is no record (the hook's marker), always count; records
  // with in_node_modules true count when the file exits non-zero (operator decision R1-02). A record with
  // in_node_modules false that a workspace-deep module record of the same package explains (specs/032 FR-017: the
  // hook writes both for a workspace member's deep path) is that module error: the file is still 2, with the module
  // records' signals, not missing-package.
  const missingLines = lines(read(`${base}.missing`)).filter((l) => l !== '');
  const deepLeft = new Map();
  for (const r of raw) {
    if (/^(\.|\/|node:|file:|data:)/.test(r.specifier)) continue;
    const pkg = packageOf(r.specifier);
    deepLeft.set(pkg, (deepLeft.get(pkg) ?? 0) + 1);
  }
  const recFalse = [];
  const deepMissing = [];
  for (const pkg of missingLines.map((l) => REC_FALSE.exec(l)?.[1]).filter((x) => x !== undefined)) {
    if ((deepLeft.get(pkg) ?? 0) > 0) { deepLeft.set(pkg, deepLeft.get(pkg) - 1); deepMissing.push(pkg); }
    else recFalse.push(pkg);
  }
  const markers = missingLines.filter((l) => !REC_ANY.test(l));
  const missing = sortedUnique([...recFalse, ...markers]).join(' ');
  const inside = sortedUnique(missingLines.map((l) => REC_TRUE.exec(l)?.[1]).filter((x) => x !== undefined)).join(' ');
  const deepSpecs = sortedUnique(raw.map((r) => r.specifier).filter((x) => deepMissing.includes(packageOf(x)))).join(' ');
  let reason = '';
  const signals = new Set();
  if (missing) {
    reason = `missing packages: ${missing}`;
    if (recFalse.length) signals.add('missing-package');
    if (markers.length) signals.add('other');
  } else if (code !== 0 && inside) {
    reason = `missing packages, imported inside node_modules, in a failing file: ${inside}`;
    signals.add('missing-package');
  } else if (deepMissing.length) {
    reason = `missing modules of workspace packages: ${deepSpecs}`;
    // A caught miss in a file that exits 0 leaves no line to read: it is 2 with nothing that FR-017 could count.
    if (code === 0) signals.add('other');
  } else if (code !== 0 && /SyntaxError|MODULE_NOT_FOUND|Cannot find package '|Cannot find module '[^./']/.test(out)) {
    const tokens = sortedUnique(lines(out).flatMap((l) => l.match(/SyntaxError|ERR_MODULE_NOT_FOUND|MODULE_NOT_FOUND|Cannot find package '[^']*'|Cannot find module '[^./'][^']*'/g) ?? [])).slice(0, 3);
    reason = `syntax or module error: ${tokens.join(' ')}`;
  }
  if (reason && code !== 0) {
    // Every reason the output gives, for FR-018 (plan D14).
    let esm = 0;
    let esmMatched = 0;
    for (const l of lines(out)) {
      if (/SyntaxError/.test(l)) signals.add('syntax');
      if (/Cannot find package '/.test(l) || /Cannot find module '[^./']/.test(l)) signals.add('missing-package');
      if (/(^|[^A-Z_])MODULE_NOT_FOUND/.test(l)) signals.add('commonjs-module-not-found');
      const m = ESM_LINE.exec(l);
      if (m) {
        esm++;
        const same = (a, b) => a === b || (rel(a) !== null && rel(a) === rel(b));
        if (raw.some((r) => same(r.resolved, m[1]) && same(r.importer, m[2]))) { esmMatched++; signals.add('module-not-found'); }
        else signals.add('other');
      }
    }
    if (/ERR_MODULE_NOT_FOUND/.test(out) && esm === 0 && !signals.has('missing-package')) signals.add('other');
    if (badRecord) signals.add('other');
    if (!signals.size) signals.add('other');
  }
  if (reason) {
    log(`${suite}: ${f} exit 2 (${reason})`);
    worst = 2;
    files_[f] = { exit: 2, signals: [...signals], module_errors: errors };
  } else if (code === 0) {
    log(`${suite}: ${f} exit 0`);
    files_[f] = { exit: 0, signals: [], module_errors: errors };
  } else {
    log(`${suite}: ${f} exit 1 (assertion failures)`);
    worst = Math.max(worst, 1);
    files_[f] = { exit: 1, signals: [], module_errors: errors };
  }
});
log(`${suite}: ran ${ran} of ${files.length} files`);
if (ran === 0) {
  log(`${suite}: unusable: no files ran (no tracked test file of the suite)`);
  worst = 2;
}
log(`${suite}: exit ${worst}`);
fs.writeFileSync(`${work}/result-${suite}.json`, JSON.stringify({ exit: worst, files: files_ }));
// exitCode, not process.exit(): stdout to a pipe is written asynchronously, and exiting at once would drop the tail of
// a large output (the summary lines included) while a slow reader such as the flow's redactor drains it.
process.exitCode = worst;
JS

# Runs one node-style suite over its files; prints each file's output and verdict in file order (NODE_MAP).
node_suite() {
  local suite="$1" i running=0 sexit
  shift
  local -a files=("$@")
  for i in "${!files[@]}"; do
    [[ -f "${files[$i]}" ]] || continue
    run_one "$suite" "$i" "${files[$i]}" &
    running=$((running + 1))
    if (( running >= jobs )); then wait -n; running=$((running - 1)); fi
  done
  wait
  node -e "$NODE_MAP" "$suite" "$work" "$PWD" "${files[@]}"
  sexit=$?
  (( sexit == 0 || sexit == 1 )) || sexit=2
  [[ -f "$work/result-$suite.json" ]] || { log "$suite: unusable: the mapping wrote no result"; log "$suite: exit 2"; sexit=2; printf '{"exit":2}' > "$work/result-$suite.json"; }
  bump "$sexit"; result_suites+=("$suite")
}

# ---- the vitest classification shared by every vitest tool (specs/014 D5/D14, specs/032 plan D4) ----
# One function, vitestTool(), maps one vitest run (its JSON report, its exit, the story reporter's record of the run's
# unhandled errors and, for the browser tools, its output) to the tool record {exit, unhandled, files, outside}:
# 2 on a missing report, zero tests, a file-level error (a file failed with a message and no failed assertion), a
# resolution error in a failed file's message or a failed assertion's messages (never 1), a non-zero exit with no
# failed test and no file-level error (recorded as unhandled), an unhandled error the story reporter recorded, or no
# record from it; else 1 on a failed test. The report's `success` field is never read (a run whose browser never
# started reports success with zero tests). A bare specifier gives the signal missing-package, also in vite's import
# analysis wording (`Failed to resolve import "<spec>" from "<file>"`, which a browser run prints in its output while
# the report says only "Failed to import test file") and in its dependency scan (`could not be resolved`). Playwright's
# closed or disconnected wording, vitest's "Failed to run the test <file>" unhandled error and its "Some tests are
# still running" report warning (the forms a browser killed mid-run gives, phase-1 probe) give the signal
# `disconnected`; the caller records the browser cause. browserRun() runs vitestTool() per browser tool after the
# browser start and the bound helper's status (plan D1, D12). The node gates, mission-shell and mission-ui mappers
# prepend this.
read -r -d '' VITEST_LIB <<'JS'
const fs = require('node:fs');
const path = require('node:path');
const realOf = (p) => { try { return fs.realpathSync(p); } catch { return p; } };
// The worktree's paths: rel() makes a path worktree-relative, or null when it is outside (constitution VII); strip()
// removes the worktree's path from a message.
function worktree(wt) {
  const roots = [...new Set([path.resolve(wt), realOf(path.resolve(wt))])];
  const rel = (p) => {
    if (typeof p !== 'string' || p === '') return null;
    const abs = path.resolve(wt, p);
    for (const variant of new Set([abs, realOf(abs)])) {
      for (const r of roots) {
        const x = path.relative(r, variant);
        if (x && !x.startsWith('..') && !path.isAbsolute(x)) return x.split(path.sep).join('/');
      }
    }
    return null;
  };
  const strip = (m) => roots.reduce((t, r) => t.split(`${r}/`).join('').split(r).join('.'), String(m));
  return { roots, rel, strip };
}
// Replaces each [path, label] pair (also as its realpath) in a text, longest first.
function pathRedactor(pairs) {
  const all = [];
  for (const [p, label] of pairs) {
    if (!p) continue;
    for (const v of new Set([p, path.resolve(p), realOf(p)])) if (v && v !== '/') all.push([v.replace(/\/+$/, ''), label]);
  }
  all.sort((a, b) => b[0].length - a[0].length);
  return (text) => all.reduce((t, [p, label]) => t.split(p).join(label), String(text ?? ''));
}
const firstLine = (s) => String(s ?? '').split('\n')[0].trim();
const isRelativeSpec = (s) => /^(\.{1,2}(\/|$)|\/|file:)/.test(s);
const addSignal = (entry, s) => { if (s && !entry.signals.includes(s)) entry.signals.push(s); };
const addModuleError = (entry, e) => {
  entry.module_errors = entry.module_errors ?? [];
  if (!entry.module_errors.some((x) => JSON.stringify(x) === JSON.stringify(e))) entry.module_errors.push(e);
};
// FR-018 condition 2 (plan D14): the TypeScript resolution candidates of a relative or path specifier, from the
// importer's directory: as written, and .js to .ts/.tsx, .mjs to .mts, .cjs to .cts, extensionless to .ts, .tsx and
// /index.ts; worktree-relative, a candidate outside the worktree dropped.
const SUBST = { '.js': ['.ts', '.tsx'], '.mjs': ['.mts'], '.cjs': ['.cts'] };
function tsCandidates(spec, importerAbs, rel) {
  let base;
  if (spec.startsWith('file:')) {
    try { base = require('node:url').fileURLToPath(spec); } catch { return []; }
  } else if (spec.startsWith('/')) {
    base = spec;
  } else {
    base = path.resolve(path.dirname(importerAbs), spec);
  }
  const ext = path.extname(base);
  const list = [base];
  if (SUBST[ext]) for (const e of SUBST[ext]) list.push(`${base.slice(0, -ext.length)}${e}`);
  else if (ext === '') list.push(`${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts'));
  return [...new Set(list.map(rel).filter((p) => p !== null))];
}
// specs/032 FR-017 (plan D8, workspace-deep): the TypeScript candidates of a bare `<pkg>/<subpath>` specifier whose
// package is an installed workspace member, or null. The member is the nearest node_modules/<pkg> above the importer
// whose real path lies inside the worktree and outside every node_modules directory (pnpm's link to the member, by the
// manifests the install used: HEAD's in the flow's base and scaffold runs); the candidates are those of the subpath in
// that directory. A package-root specifier, a subpath with an empty, `.` or `..` segment, a package that is not
// installed or not a workspace member gives null, and the import stays a missing package.
function workspaceCandidates(spec, importerAbs, rel) {
  if (typeof spec !== 'string' || isRelativeSpec(spec) || /^[A-Za-z][A-Za-z0-9+.-]*:/.test(spec)) return null;
  const parts = spec.split('/');
  const n = spec.startsWith('@') ? 2 : 1;
  if (parts.length <= n || parts.slice(n).some((x) => x === '' || x === '.' || x === '..')) return null;
  for (let d = path.dirname(importerAbs); ; d = path.dirname(d)) {
    const link = path.join(d, 'node_modules', ...parts.slice(0, n));
    if (fs.existsSync(link)) {
      const dir = realOf(link);
      if (/[\\/]node_modules([\\/]|$)/.test(dir) || rel(dir) === null) return null;
      return tsCandidates(path.join(dir, ...parts.slice(n)), importerAbs, rel);
    }
    if (path.dirname(d) === d) return null;
  }
}
// A package or module that did not resolve, in the wordings vitest 4 and vite 7 print (operator decision R1-01 option a):
// null when the message carries none, else the D14 signal. A specifier that cannot be parsed, or a resolution failure
// that is not a missing module, gets `other`.
const RESOLUTION = [
  [/Cannot find package '([^']+)'/, 'missing-package'],
  [/Cannot find module '([^']+)'/],
  [/Cannot find module (\S+) imported from /],
  [/Failed to load url (\S+)/],
  [/Failed to resolve import "([^"]+)"/],
  [/The following dependenc(?:y is|ies are) imported but could not be resolved/, 'missing-package'],
  [/Failed to resolve module specifier "[^"]*"/, 'other'],
  [/Directory import '[^']*' is not supported/, 'other'],
  [/ERR_MODULE_NOT_FOUND|Cannot find module/, 'other'],
];
function resolutionSignal(message) {
  for (const [re, fixed] of RESOLUTION) {
    const m = re.exec(message);
    if (!m) continue;
    if (fixed) return fixed;
    return isRelativeSpec(m[1]) ? 'module-not-found' : 'missing-package';
  }
  return null;
}
function vitestSignal(message) {
  const resolution = resolutionSignal(message);
  if (resolution) return resolution;
  if (/SyntaxError/.test(message)) return 'syntax';
  return 'other';
}
// Playwright's closed or disconnected wording and vitest's own forms for a browser that went away mid-run.
const DISCONNECT = /Target page, context or browser has been closed|Browser has been disconnected|browser has disconnected|Failed to run the test /;
const STILL_RUNNING = /Some tests are still running when generating the JSON report/;
// The specifier and the importer of a vitest import error, or null when the message names no relative specifier
// (with `bare`, no specifier) and no importer inside the worktree. vite writes the importer relative to the tool's
// working directory (pkgAbs).
function importError(message, pkgAbs, rel, { bare = false } = {}) {
  const forms = [
    [/Cannot find module '([^']+)' imported from (\S+)/, (imp) => path.resolve(imp)],
    // vitest's form for a bare specifier whose package path did not resolve (a workspace member's deep path included).
    [/Cannot find package '([^']+)' imported from (\S+)/, (imp) => path.resolve(imp)],
    [/Cannot find module (\S+) imported from (\S+)/, (imp) => path.resolve(imp)],
    [/Failed to resolve import "([^"]+)" from "([^"]+)"/, (imp) => path.resolve(pkgAbs, imp)],
  ];
  for (const [re, abs] of forms) {
    const m = re.exec(message);
    if (!m) continue;
    const importerAbs = abs(m[2]);
    const importer = rel(importerAbs);
    if ((!bare && !isRelativeSpec(m[1])) || importer === null) return null;
    return { spec: m[1], importer, importerAbs };
  }
  return null;
}
// The run's unhandled errors as the story reporter recorded them (D14), as written. No readable record fails closed:
// the run's unhandled errors are unknown.
function unhandledErrors(file) {
  let record;
  try { record = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { record = null; }
  if (!record || !Array.isArray(record.unhandled)) return ['no record from the story reporter (story-vitest-reporter.mjs): the run\'s unhandled errors are unknown'];
  return record.unhandled.map(String);
}

/**
 * One vitest tool's record.
 * @param {{label: string, log: (s: string) => void, wt: string, pkgAbs: string, json: string, code: string,
 *   unhandledFile: string, outText?: string|null, clean?: (s: string) => string}} o  outText: the tool's output (the
 *   browser tools; null for `logic`); clean: applied to every message logged or recorded (the browser tools' cache
 *   and per-run directory redaction)
 * @returns {{tool: {exit: number, unhandled: string[], files: object, outside: object[]}, disconnected: boolean}}
 */
function vitestTool({ label, log, wt, pkgAbs, json, code: codeArg, unhandledFile, outText = null, clean = (s) => s }) {
  const { rel, strip } = worktree(wt);
  const tool = { exit: 0, unhandled: [], files: {}, outside: [] };
  let disconnected = false;
  if (codeArg === 'none') {
    log(`${label}: unusable: vitest is not installed (no node_modules/.bin/vitest)`);
    tool.exit = 2;
    return { tool, disconnected };
  }
  const code = Number(codeArg);
  let report;
  try {
    report = JSON.parse(fs.readFileSync(json, 'utf8'));
  } catch {
    log(`${label}: unusable: no readable vitest JSON report (vitest exit ${code})`);
    tool.exit = 2;
    return { tool, disconnected };
  }
  // vite's import analysis and dependency scan in the output (browser tools): the specifiers that did not resolve,
  // with their importers made worktree-relative from the tool's working directory.
  const text = String(outText ?? '').replace(/\x1b\[[0-9;]*m/g, '');
  const vite = [];
  for (const m of text.matchAll(/Failed to resolve import "([^"]+)" from "([^"]+)"/g)) {
    const importerAbs = path.resolve(pkgAbs, m[2]);
    if (!vite.some((v) => v.spec === m[1] && v.importerAbs === importerAbs)) vite.push({ spec: m[1], importer: rel(importerAbs), importerAbs });
  }
  const scanned = [];
  const scan = /The following dependenc(?:y is|ies are) imported but could not be resolved:([\s\S]*?)(?:Are they installed\?|$)/.exec(text);
  if (scan) for (const m of scan[1].matchAll(/^\s+(\S+)\s+\(imported by /gm)) scanned.push(m[1]);
  const bareMissing = [...new Set([...vite.filter((v) => !isRelativeSpec(v.spec)).map((v) => v.spec), ...scanned])];
  if (STILL_RUNNING.test(text)) disconnected = true;
  let worst = 0;
  let fileLevel = false;
  for (const result of Array.isArray(report.testResults) ? report.testResults : []) {
    const asserts = Array.isArray(result.assertionResults) ? result.assertionResults : [];
    const failed = asserts.filter((a) => a.status === 'failed');
    const entry = { exit: 0, signals: [] };
    let detail = '';
    const message = String(result.message ?? '');
    const file = rel(typeof result.name === 'string' ? result.name : '');
    // A failed file with a message is a file-level error when no assertion failed (none ran, every one skipped or
    // todo after a failing beforeAll, or a failing afterAll after they passed; R1-01, R1-07), or when its message is
    // a resolution error. A resolution error in a failed assertion's messages makes the file 2 as well, never 1.
    const resolved = failed.flatMap((a) => (Array.isArray(a.failureMessages) ? a.failureMessages : [])
      .map(String).filter((m) => resolutionSignal(m)).map((m) => [a, m]));
    const gone = failed.some((a) => (Array.isArray(a.failureMessages) ? a.failureMessages : []).some((m) => DISCONNECT.test(String(m))));
    if (result.status === 'failed' && message !== '' && (failed.length === 0 || resolutionSignal(message))) {
      entry.exit = 2;
      fileLevel = true;
      if (DISCONNECT.test(message)) {
        disconnected = true;
        addSignal(entry, 'disconnected');
        detail = ` (file-level error: ${clean(strip(firstLine(message)))})`;
      } else if (outText !== null && /^Failed to import test file\b/.test(message) && !resolutionSignal(message)) {
        // A browser run's import failure: the report names no cause, vite's output does. An import of this file that
        // did not resolve gives its own signal; otherwise a package the run could not resolve (imported through a
        // source file) gives missing-package; otherwise `other`.
        const own = vite.filter((v) => v.importer !== null && v.importer === file);
        if (own.length) {
          for (const v of own) {
            const deep = isRelativeSpec(v.spec) ? null : workspaceCandidates(v.spec, v.importerAbs, rel);
            if (isRelativeSpec(v.spec) || deep) {
              addSignal(entry, 'module-not-found');
              addModuleError(entry, { specifier: v.spec, importer: file, candidates: deep ?? tsCandidates(v.spec, v.importerAbs, rel) });
            } else {
              addSignal(entry, 'missing-package');
            }
          }
          detail = ` (file-level error: the test file did not load: ${own.map((v) => `Failed to resolve import "${v.spec}"`).join('; ')})`;
        } else if (bareMissing.length) {
          addSignal(entry, 'missing-package');
          detail = ` (file-level error: the test file did not load; packages the run could not resolve: ${bareMissing.join(', ')})`;
        } else {
          addSignal(entry, 'other');
          detail = ' (file-level error: the test file did not load, and the output names no import that did not resolve)';
        }
      } else {
        let signal = vitestSignal(message);
        // A workspace member's deep path that did not resolve, in a file with no assertion results (specs/032 FR-017):
        // the import is that file's own, and its module error carries the candidates in the member's directory.
        let parsed = null;
        if (signal === 'missing-package' && asserts.length === 0) {
          const bare = importError(message, pkgAbs, rel, { bare: true });
          const deep = bare && bare.importer === file ? workspaceCandidates(bare.spec, bare.importerAbs, rel) : null;
          if (deep) {
            signal = 'module-not-found';
            parsed = { ...bare, candidates: deep };
          }
        }
        // A relative module that did not resolve, in a file with no assertion results (D14): its module error from
        // vitest 4's "Cannot find module '<spec>' imported from <importer>" (or vite's "Failed to resolve import"
        // form), the importer made worktree-relative; a message that cannot be parsed, or an importer outside the
        // worktree, gets `other`.
        if (!parsed) parsed = signal === 'module-not-found' && asserts.length === 0 ? importError(message, pkgAbs, rel) : null;
        if (signal === 'module-not-found' && asserts.length === 0 && !parsed) addSignal(entry, 'other');
        else addSignal(entry, signal);
        if (parsed) addModuleError(entry, { specifier: parsed.spec, importer: parsed.importer, candidates: parsed.candidates ?? tsCandidates(parsed.spec, parsed.importerAbs, rel) });
        detail = ` (file-level error: ${clean(firstLine(message))})`;
      }
    } else if (resolved.length) {
      entry.exit = 2;
      for (const [, m] of resolved) addSignal(entry, resolutionSignal(m));
      detail = ` (resolution error: ${resolved.map(([a, m]) => `${a.fullName}: ${clean(firstLine(m))}`).join('; ')})`;
    } else if (gone) {
      entry.exit = 2;
      disconnected = true;
      addSignal(entry, 'disconnected');
      detail = ' (the browser went away during its tests)';
    } else if (failed.length) {
      entry.exit = 1;
      detail = ` (failed: ${failed.map((a) => `${a.fullName}: ${clean(firstLine(a.failureMessages?.[0]))}`).join('; ')})`;
    }
    if (file === null) tool.outside.push({ file: null, ...entry });
    else tool.files[file] = entry;
    worst = Math.max(worst, entry.exit);
    log(`${label}: ${file ?? '<outside the worktree>'} exit ${entry.exit}${detail}`);
  }
  const total = Number(report.numTotalTests);
  const failedTests = Number(report.numFailedTests);
  if (!(total > 0)) {
    log(`${label}: unusable: no tests ran (numTotalTests ${report.numTotalTests})`);
    worst = 2;
  }
  if (failedTests > 0) worst = Math.max(worst, 1);
  for (const raw of unhandledErrors(unhandledFile)) {
    const message = clean(strip(raw));
    tool.unhandled.push(message);
    log(`${label}: unusable: unhandled error: ${firstLine(message)}`);
    if (DISCONNECT.test(raw)) {
      disconnected = true;
      const named = /Failed to run the test (\S+?)\.?(?:\s|$)/.exec(raw);
      const file = named ? rel(named[1]) : null;
      if (file !== null) {
        const entry = tool.files[file] ?? { exit: 0, signals: [] };
        entry.exit = 2;
        addSignal(entry, 'disconnected');
        tool.files[file] = entry;
        log(`${label}: ${file} exit 2 (its tests did not finish: the browser went away)`);
      }
    }
  }
  if (code !== 0 && !(failedTests > 0) && !fileLevel && !tool.unhandled.length && !disconnected) {
    const message = `vitest exited ${code} with no failed test and no file-level error`;
    tool.unhandled.push(message);
    log(`${label}: unusable: ${message}`);
  }
  if (disconnected) log(`${label}: browser disconnected mid-run (the files the report omits did not run)`);
  if (tool.unhandled.length || disconnected) worst = 2;
  tool.exit = worst;
  return { tool, disconnected };
}
// The browser start's record and each browser tool's verdict (specs/032 plan D1, D4, D12), shared by the mission-ui
// mapper and mission-shell's `unit`. args holds, per tool, its name, its exit ("none" when vitest is not installed,
// "no-browser" when the browser did not start, "bound" when it ran under story-bound.mjs), the browser API port and the
// files of its JSON report, story-reporter record, output and bound status. Prints each tool's output and verdicts with
// the cache and the per-run directory redacted. Returns {browser, tools, exit}; exit is the worst tool, and 2 when a
// tool was due and the browser did not start.
function browserRun({ log, wt, pkgAbs, browserDir, browserJson, boundSeconds, boundSource, args }) {
  const redact = pathRedactor([[browserDir, '<browser-dir>'], [path.dirname(browserDir), '<runner-temp>'], [process.env.STORY_BROWSER_CACHE, '$STORY_BROWSER_CACHE']]);
  const clean = (s) => redact(s);
  let browser = { started: false, pinned: null, launched: null, cause: null };
  try {
    const b = JSON.parse(fs.readFileSync(browserJson, 'utf8'));
    browser = { started: b.started === true, pinned: b.pinned ?? null, launched: b.launched ?? null, cause: b.cause ?? null };
  } catch {
    if (args.length) browser.cause = 'launch-failed';
  }
  const tools = {};
  let exit = 0;
  // A tool whose evidence is not read (plan D12): 2, its report and record left alone.
  const unread = (cause) => ({ exit: 2, cause, unhandled: [], files: {}, outside: [] });
  for (let i = 0; i + 7 <= args.length; i += 7) {
    const [name, code, port, json, unhandledFile, outPath, statusFile] = args.slice(i, i + 7);
    if (code === 'no-browser') {
      log(`${name}: not run: the browser did not start (${browser.cause ?? 'no result from the browser start'})`);
      tools[name] = unread(null);
      exit = 2;
      continue;
    }
    if (code !== 'none') log(`${name}: vitest run --project ${name} --reporter=json --reporter=story-vitest-reporter.mjs --browser.api.port=${port}`);
    let out = null;
    try { out = fs.readFileSync(outPath, 'utf8'); } catch { out = ''; }
    const shown = clean(out).replace(/\n+$/, '');
    if (shown) process.stdout.write(`${shown}\n`);
    // The bound helper's status (story-bound.mjs), read instead of its exit code.
    let vitestCode = code;
    let verdict = null;
    if (code === 'bound') {
      let st = null;
      try { st = JSON.parse(fs.readFileSync(statusFile, 'utf8')); } catch { st = null; }
      const survivors = Number.isInteger(st?.survivors) && st.survivors > 0 ? st.survivors : 0;
      if (st?.timed_out === true) {
        log(`${name}: unusable: tool timed out (${boundSeconds} s, ${boundSource})`);
        verdict = unread('timeout');
      } else if (st?.timed_out === false && typeof st.interrupted === 'string') {
        log(`${name}: unusable: the bound helper was interrupted (${st.interrupted})`);
        verdict = unread(null);
      } else if (st?.timed_out === false && typeof st.signal === 'string') {
        log(`${name}: unusable: vitest was ended by ${st.signal}`);
        verdict = unread(null);
      } else if (st?.timed_out === false && Number.isInteger(st.code)) {
        vitestCode = String(st.code);
      } else {
        log(`${name}: unusable: the bound helper wrote no status`);
        verdict = unread(null);
      }
      if (survivors) log(`${name}: ${survivors} processes still running after the kill`);
    }
    if (verdict === null) {
      const { tool, disconnected } = vitestTool({ label: name, log, wt, pkgAbs, json, code: vitestCode, unhandledFile, outText: out, clean });
      if (disconnected) browser.cause = 'disconnected';
      verdict = { exit: tool.exit, cause: null, unhandled: tool.unhandled, files: tool.files, outside: tool.outside };
    }
    tools[name] = verdict;
    log(`${name}: exit ${verdict.exit}`);
    exit = Math.max(exit, verdict.exit);
  }
  if (args.length && !browser.started) exit = 2;
  return { browser, tools, exit };
}
JS

# ---- the node suite's gates tool (specs/032 plan D11, D4): the gate self-tests gates/vitest.config.ts includes ----
# The mapping of the gates run: argv is the worktree, the vitest JSON report and exit ("none" when vitest is not
# installed, "noconfig" when gates/vitest.config.ts is absent), the story reporter's record, and the node suite's
# result-file entry, which it rewrites with tools.gates, files_exit (its files part's own exit: 2 when the entry is
# missing or unreadable) and the suite's exit (the worst of its files and the tool).
read -r -d '' GATES_MAP <<'JS'
const [wt, json, code, unhandledFile, nodeResult] = process.argv.slice(1);
const log = (s) => console.log(`story-test: node: ${s}`);
let tool;
if (code === 'noconfig') {
  log('gates: unusable: root absent (no gates/vitest.config.ts)');
  tool = { exit: 2, unhandled: [], files: {}, outside: [] };
} else {
  ({ tool } = vitestTool({ label: 'gates', log, wt, pkgAbs: path.resolve(wt), json, code, unhandledFile }));
}
log(`gates: exit ${tool.exit}`);
let entry;
try { entry = JSON.parse(fs.readFileSync(nodeResult, 'utf8')); } catch { entry = { exit: 2 }; }
const filesExit = [0, 1, 2].includes(entry?.exit) ? entry.exit : 2;
const exit = Math.max(filesExit, tool.exit);
// files_exit keeps the files part's own exit (review R1-01): the suite's exit below is the worst of both parts, and a
// files part of 2 with no file at 2 (no files ran, or no result from the node mapping) must stay visible as such.
fs.writeFileSync(nodeResult, JSON.stringify({ ...entry, exit, files_exit: filesExit, tools: { gates: tool } }));
log(`exit ${exit} (the worst of its files and the gates tool)`);
// exitCode, not process.exit(), as in NODE_MAP: exiting at once would drop the tail of a large log (ARCH-002).
process.exitCode = exit;
JS

# Runs the gates tool from the repository root after the node suite's files (vitest from the root's node_modules/.bin),
# maps it (GATES_MAP) and bumps the run's exit.
gates_tool() {
  local g_code=none g_bin=node_modules/.bin/vitest gexit
  if [[ ! -f gates/vitest.config.ts ]]; then
    g_code=noconfig
  elif [[ -x "$g_bin" ]]; then
    log "node: gates: vitest run --config gates/vitest.config.ts --reporter=json --reporter=story-vitest-reporter.mjs"
    STORY_VITEST_UNHANDLED="$work/gates.unhandled.json" "$PWD/$g_bin" run --config gates/vitest.config.ts --reporter=json "--outputFile=$work/gates.json" "--reporter=$here/story-vitest-reporter.mjs" > "$work/gates.out" 2>&1; g_code=$?
    cat "$work/gates.out"
  fi
  node -e "$VITEST_LIB"$'\n'"$GATES_MAP" "$PWD" "$work/gates.json" "$g_code" "$work/gates.unhandled.json" "$work/result-node.json"
  gexit=$?
  (( gexit == 0 || gexit == 1 )) || gexit=2
  bump "$gexit"
}

if runs node; then
  node_suite node "${node_files[@]}"
  (( gates_run )) && gates_tool
fi
if runs contract; then node_suite contract "${contract_files[@]}"; fi
if runs studio-rules; then node_suite studio-rules "${rules_files[@]}"; fi

# ---- cargo (plan D12, contracts/exit-mapping.md cargo row) ----
# The mapping of cargo's machine output: argv is the worktree, the directory with cargo-build.json (the --no-run
# build's JSON lines), cargo-build.err, cargo-test.out, cargo-meta.json and cargo-meta.err, the build exit, the test
# run's exit ("none" when the build failed), the metadata exit, and the file the suite's result-file entry is written
# to. Reads STORY_TEST_OVERLAY. Prints the output and log lines and exits with the suite's exit.
read -r -d '' CARGO_MAP <<'JS'
const fs = require('node:fs');
const path = require('node:path');
const [wt, work, buildCodeArg, testCodeArg, metaCodeArg, outFile] = process.argv.slice(1);
const log = (s) => console.log(`story-test: cargo: ${s}`);
const read = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
const real = (p) => { try { return fs.realpathSync(p); } catch { return p; } };
const roots = [...new Set([path.resolve(wt), real(path.resolve(wt))])];
// A path as worktree-relative, or null when it is outside the worktree (constitution VII, analysis C7).
const rel = (p) => {
  if (typeof p !== 'string' || p === '') return null;
  const abs = path.resolve(wt, p);
  for (const variant of new Set([abs, real(abs)])) {
    for (const r of roots) {
      const x = path.relative(r, variant);
      if (x && !x.startsWith('..') && !path.isAbsolute(x)) return x.split(path.sep).join('/');
    }
  }
  return null;
};
const jsonLines = (text) => text.split('\n').flatMap((l) => { try { return l.trim().startsWith('{') ? [JSON.parse(l)] : []; } catch { return []; } });
const CARGO_TESTS = [/^crates\/[^/]+\/tests\//, /^apps\/[^/]+\/src-tauri\/tests\//, /^apps\/dashboard\/server\/tests\//];
const buildCode = Number(buildCodeArg);
const metaOk = metaCodeArg === '0';

// Workspace members (cargo metadata --no-deps): package names by id, and member directories.
let meta = null;
if (metaOk) { try { meta = JSON.parse(read(`${work}/cargo-meta.json`)); } catch { meta = null; } }
const byId = new Map();
const memberDirs = [];
if (meta) {
  const members = new Set(Array.isArray(meta.workspace_members) ? meta.workspace_members : []);
  for (const p of Array.isArray(meta.packages) ? meta.packages : []) {
    byId.set(p.id, p.name);
    if (members.has(p.id)) { const dir = rel(path.dirname(String(p.manifest_path ?? ''))); if (dir !== null) memberDirs.push(dir); }
  }
}
// The package name of a package id: from the metadata, else from the id itself (`path+file://<dir>#[name@]version`,
// or the older `name version (source)`).
const pkgName = (id) => {
  if (byId.has(id)) return byId.get(id);
  const s = String(id ?? '');
  let m = /^(\S+) \S+ \(/.exec(s);
  if (m) return m[1];
  m = /#([^@#]+)@[^#@]+$/.exec(s);
  if (m) return m[1];
  m = /\/([^/#]+)#[^#]*$/.exec(s);
  return m ? m[1] : null;
};

const entry = { exit: 0 };
let unattributed = 0;
const problems = [];

// The overlaid cargo test files in no workspace member package (operator scope amendment 5).
const overlay = String(process.env.STORY_TEST_OVERLAY ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
const overlaidTests = overlay.filter((f) => CARGO_TESTS.some((re) => re.test(f)));
const orphans = [];
if (overlay.length) {
  if (!meta) {
    const why = read(`${work}/cargo-meta.err`).split('\n').find((l) => l.trim()) ?? `exit ${metaCodeArg}`;
    log(`unusable: cargo metadata failed (${why.trim()}), so the overlaid cargo test files cannot be checked against the workspace members`);
    problems.push('cargo metadata failed');
    unattributed++;
  } else {
    for (const f of overlaidTests) {
      if (!memberDirs.some((d) => f.startsWith(`${d}/`))) {
        orphans.push(f);
        log(`${f}: not in a workspace member package; its tests did not run`);
      }
    }
  }
}

const records = jsonLines(read(`${work}/cargo-build.json`));
for (const r of records) {
  if (r.reason === 'compiler-message' && typeof r.message?.rendered === 'string') process.stdout.write(r.message.rendered.endsWith('\n') ? r.message.rendered : `${r.message.rendered}\n`);
}
const buildErr = read(`${work}/cargo-build.err`);
if (buildErr) process.stdout.write(buildErr.endsWith('\n') ? buildErr : `${buildErr}\n`);

const BIN_EXE = /^environment variable `CARGO_BIN_EXE_([^`]+)` not defined( at compile time)?$/;
if (buildCode !== 0) {
  // Build errors (plan D12): one per error-level message, keyed by its code, text and primary spans, so the same error
  // reported while compiling several test targets (a module under tests/ they share) is one error with every target.
  const errors = new Map();
  for (const r of records) {
    const m = r.reason === 'compiler-message' ? r.message : null;
    if (!m || m.level !== 'error') continue;
    const spans = Array.isArray(m.spans) ? m.spans : [];
    const code = typeof m.code?.code === 'string' ? m.code.code : null;
    if (code === null && spans.length === 0 && /^aborting due to/.test(String(m.message))) continue;
    const primary = spans.filter((s) => s.is_primary);
    const binExe = code === null ? BIN_EXE.exec(String(m.message)) : null;
    if (!primary.length || (code === null && !binExe)) { unattributed++; continue; }
    const files = [...new Set(primary.map((s) => rel(s.file_name)))];
    const key = JSON.stringify([code, String(m.message), primary.map((s) => [s.file_name, s.byte_start, s.byte_end])]);
    let e = errors.get(key);
    if (!e) {
      e = binExe ? { code: null, bin_exe: binExe[1], package: pkgName(r.package_id), files, targets: [] } : { code, files, targets: [] };
      errors.set(key, e);
    }
    const target = rel(r.target?.src_path);
    if (!e.targets.includes(target)) e.targets.push(target);
  }
  // A failed build that no compiler message explains (cargo itself failed: a manifest, the lockfile, the network).
  if (errors.size === 0 && unattributed === 0) unattributed = 1;
  for (const e of errors.values()) log(`build error ${e.code ?? `CARGO_BIN_EXE_${e.bin_exe} (no code)`} in ${e.files.map((f) => f ?? '<outside the worktree>').join(', ')} (test targets: ${e.targets.map((t) => t ?? '<outside the worktree>').join(', ')})`);
  if (unattributed) log(`${unattributed} build error(s) without a code or a primary span, or a failure no compiler message explains`);
  log('unusable (build error)');
  entry.exit = 2;
  entry.build_errors = [...errors.values()];
} else {
  // The test binaries (target.kind test) and their executables, from the --no-run build.
  const targets = [];
  for (const r of records) {
    if (r.reason !== 'compiler-artifact' || !Array.isArray(r.target?.kind) || !r.target.kind.includes('test') || !r.executable) continue;
    const src = rel(r.target.src_path);
    if (targets.some((t) => t.src === src && t.exe === path.basename(r.executable))) continue;
    targets.push({ package: pkgName(r.package_id), src, exe: path.basename(r.executable) });
  }
  const out = read(`${work}/cargo-test.out`);
  if (out) process.stdout.write(out.endsWith('\n') ? out : `${out}\n`);
  // Each `test result: FAILED` belongs to the binary of the `Running <src> (<executable>)` line before it; a failure
  // after `Doc-tests` (or one the runner cannot place) adds no entry.
  const failed = [];
  let current = null;
  let anyFailed = false;
  for (const line of out.split('\n')) {
    const run = /^\s*Running (?:unittests )?(.+?) \((.+)\)\s*$/.exec(line);
    if (run) { current = targets.find((t) => t.exe === path.basename(run[2].trim())) ?? null; continue; }
    if (/^\s*Doc-tests /.test(line)) { current = null; continue; }
    if (/^test result: FAILED\./.test(line)) {
      anyFailed = true;
      if (current && !failed.includes(current)) failed.push(current);
    }
  }
  const testCode = Number(testCodeArg);
  if (testCode === 0) {
    log('pass');
  } else if (anyFailed) {
    for (const t of failed) log(`failed test binary ${t.src ?? '<outside the worktree>'} (${t.package})`);
    log('assertion failures');
    entry.exit = 1;
  } else {
    log(`unusable (exit ${testCodeArg})`);
    unattributed++;
    entry.exit = 2;
  }
  entry.test_targets = targets.map(({ package: p, src }) => ({ package: p, src }));
  entry.failed_binaries = failed.map(({ package: p, src }) => ({ package: p, src }));
}
if (orphans.length || problems.length) entry.exit = 2;
entry.unattributed = unattributed;
entry.orphan_tests = orphans;
log(`exit ${entry.exit}`);
fs.writeFileSync(outFile, JSON.stringify(entry));
// exitCode, not process.exit(), as in NODE_MAP: exiting at once would drop the tail of a large log (ARCH-002).
process.exitCode = entry.exit;
JS

if runs cargo && [[ ! -f Cargo.toml ]]; then
  log "cargo: unusable: root absent (no Cargo.toml)"; log "cargo: exit 2"; bump 2; record cargo '{"exit":2}'
elif runs cargo; then
  common=$(git rev-parse --path-format=absolute --git-common-dir 2>/dev/null)
  export CARGO_TARGET_DIR=${STORY_CARGO_TARGET_DIR:-${common%/.git}/target}
  log "cargo: cargo test --workspace --locked --offline --no-run --message-format=json"
  cargo test --workspace --locked --offline --no-run --message-format=json > "$work/cargo-build.json" 2> "$work/cargo-build.err"; bcode=$?
  cargo metadata --no-deps --offline --format-version 1 > "$work/cargo-meta.json" 2> "$work/cargo-meta.err"; mcode=$?
  tcode=none
  if (( bcode == 0 )); then
    log "cargo: cargo test --workspace --locked --offline --no-fail-fast"
    cargo test --workspace --locked --offline --no-fail-fast > "$work/cargo-test.out" 2>&1; tcode=$?
  fi
  node -e "$CARGO_MAP" "$PWD" "$work" "$bcode" "$tcode" "$mcode" "$work/result-cargo.json"
  cexit=$?
  (( cexit == 0 || cexit == 1 )) || cexit=2
  [[ -f "$work/result-cargo.json" ]] || { log "cargo: unusable: the mapping wrote no result"; cexit=2; printf '{"exit":2}' > "$work/result-cargo.json"; }
  bump "$cexit"; result_suites+=(cargo)
fi


# ---- the browser tools' runner side (specs/032 plan D1, D6, D12), shared by mission-shell `unit` and mission-ui ----
# A tool of a package: its own node_modules/.bin first, then the workspace root's (as pnpm --filter runs it).
pkg_tool() {
  local p
  for p in "$1/node_modules/.bin/$2" "node_modules/.bin/$2"; do
    [[ -x "$p" ]] && { printf '%s' "$PWD/$p"; return 0; }
  done
  return 1
}
# A signal to the runner while a browser tool runs (a harness's timeout, a kill of the runner or the flow; execution
# receipt 4, ARCH-009) is forwarded to the tool's bound helper, which ends the tool's process tree; the runner waits for
# it and exits 2. Without this the signal would end only the runner, and the tree would run on until the bound.
bound_pid=
bound_signal() {
  if [[ -n "$bound_pid" ]]; then
    kill -s "$1" "$bound_pid" 2>/dev/null
    wait "$bound_pid" 2>/dev/null
  fi
  log "unusable: interrupted ($1)"
  exit 2
}
# A free local port for vitest's browser API (bind port 0, read, release; plan D6).
free_port() { node -e 'const s = require("node:net").createServer(); s.listen(0, "127.0.0.1", () => { process.stdout.write(String(s.address().port)); s.close(); });'; }
# The browser start of a suite (story-browser.mjs, plan D1): $1 the suite, $2 its package directory, $3 the per-run
# browser directory, $4 its result file. Returns the start's exit (0: started).
browser_start() {
  node "$here/story-browser.mjs" --label "$1" --package "$PWD/$2" --dir "$3" --out "$4" --variable "$story_cache_var" --timeout-ms 30000
}
# One browser tool run: $1 the package directory, $2 the tool (vitest project), $3 the prefix of its files (report
# <prefix>.json, record <prefix>.unhandled.json, output <prefix>.out, status <prefix>.status), $4 the per-run browser
# directory, $5 the browser start's exit. Sets bt_code (no-browser, none when vitest is not installed, else bound) and
# bt_port. vitest runs in the package directory under the bound helper (plan D12), in the background so a signal to the
# runner reaches the helper.
browser_tool() {
  local dir=$1 t=$2 pre=$3 bdir=$4 vt
  bt_code=no-browser bt_port=none
  (( $5 == 0 )) || return 0
  bt_code=none
  vt=$(pkg_tool "$dir" vitest) || return 0
  bt_port=$(free_port) && [[ "$bt_port" =~ ^[0-9]+$ ]] || bt_port=0
  trap 'bound_signal SIGINT' INT; trap 'bound_signal SIGTERM' TERM; trap 'bound_signal SIGHUP' HUP
  (cd "$dir" && PLAYWRIGHT_BROWSERS_PATH="$bdir" PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 STORY_VITEST_UNHANDLED="$pre.unhandled.json" \
    exec node "$here/story-bound.mjs" --seconds "$bound_seconds" --grace-ms 5000 --status "$pre.status" -- \
    "$vt" run --project "$t" --reporter=json "--outputFile=$pre.json" "--reporter=$here/story-vitest-reporter.mjs" "--browser.api.port=$bt_port") \
    > "$pre.out" 2>&1 &
  bound_pid=$!
  wait "$bound_pid"
  bound_pid=
  trap - INT TERM HUP
  bt_code=bound
}

# ---- mission-shell (plan D5, contracts/exit-mapping.md): svelte-check, the vitest `logic` project and, when selected,
# the browser `unit` project (specs/032 plan D2, D4, D12) ----
# The mapping of the tools' machine output: argv is the worktree, the package directory (worktree-relative), the
# svelte-check output file and exit ("none" when not installed), the vitest JSON report and exit ("none"), the story
# reporter's record of the run's unhandled errors (story-vitest-reporter.mjs, plan D14), and the file the suite's
# result-file entry is written to; then, when `unit` was due, the per-run browser directory, the browser start's
# result file, the bound in seconds and its source, and unit's seven browserRun() arguments. Prints the log lines and
# exits with the suite's exit.
read -r -d '' MS_MAP <<'JS'
const [wt, msRel, scOut, scCodeArg, vtJson, vtCodeArg, vtUnhandled, outFile, ...unitArgs] = process.argv.slice(1);
const log = (s) => console.log(`story-test: mission-shell: ${s}`);
const { rel } = worktree(wt);
const msAbs = path.resolve(wt, msRel);
const testPrefix = `${msRel}/test/`;
const UNRESOLVED = new Set([2307, 2792, 7016, 2688, 6053, 2306]);
const candidates = (spec, importerAbs) => tsCandidates(spec, importerAbs, rel);

function svelteCheck() {
  const tool = { exit: 0, files: {}, outside: [] };
  if (scCodeArg === 'none') {
    log('svelte-check: unusable: svelte-check is not installed (no node_modules/.bin/svelte-check)');
    tool.exit = 2;
    return tool;
  }
  const code = Number(scCodeArg);
  let text = '';
  try { text = fs.readFileSync(scOut, 'utf8'); } catch { text = ''; }
  const diags = [];
  let completed = null;
  let unparsed = 0;
  for (const line of text.split('\n')) {
    const j = /^\d+\s+(\{.*\})\s*$/.exec(line);
    if (j) {
      try { diags.push(JSON.parse(j[1])); } catch { unparsed++; }
      continue;
    }
    const c = /^\d+\s+COMPLETED\s+\d+\s+FILES\s+(\d+)\s+ERRORS\s+(\d+)\s+WARNINGS/.exec(line);
    if (c) completed = Number(c[1]) + Number(c[2]);
  }
  const problems = [];
  if (code !== 0 && code !== 1) problems.push(`tool exit ${code}`);
  if (completed === null) problems.push('no COMPLETED line in its output');
  if (unparsed) problems.push(`${unparsed} diagnostic lines could not be parsed`);
  if (completed !== null && completed !== diags.length) problems.push(`COMPLETED counts ${completed} diagnostics, ${diags.length} parsed`);
  if (completed !== null && code === 1 && diags.length === 0) problems.push('tool exit 1 with no diagnostic');
  const outside = new Map();
  const details = new Map();
  for (const d of diags) {
    const name = typeof d.filename === 'string' ? d.filename : '';
    const abs = name ? path.resolve(msAbs, name) : '';
    const file = rel(abs);
    const code = Number(d.code);
    let exit = 1;
    let signal = null;
    let spec;
    let deep = null;
    if (code === 2307) {
      exit = 2;
      spec = /Cannot find module '([^']+)'/.exec(d.message ?? '')?.[1];
      // A workspace member's deep path (specs/032 FR-017) is a missing module in that member, not a missing package.
      deep = spec !== undefined && !isRelativeSpec(spec) && abs ? workspaceCandidates(spec, abs, rel) : null;
      signal = spec === undefined ? 'other' : isRelativeSpec(spec) || deep ? 'module-not-found' : 'missing-package';
    } else if (UNRESOLVED.has(code)) {
      exit = 2;
      signal = 'other';
    }
    if (file === null || !file.startsWith(testPrefix)) {
      exit = 2;
      signal = 'other';
    }
    const key = file ?? `\0${abs}`;
    let entry;
    if (file === null) {
      entry = outside.get(key) ?? { file: null, exit: 0, signals: [] };
      outside.set(key, entry);
    } else {
      entry = tool.files[file] ?? { exit: 0, signals: [] };
      tool.files[file] = entry;
    }
    entry.exit = Math.max(entry.exit, exit);
    if (exit === 2) addSignal(entry, signal);
    // A relative TS2307 in a test file: its module error, with the importer (the file) and the candidates (D14, O3 a);
    // a workspace member's deep path: the candidates in the member's directory (FR-017).
    if (signal === 'module-not-found' && file !== null) addModuleError(entry, { specifier: spec, importer: file, candidates: deep ?? candidates(spec, abs) });
    details.set(key, [...(details.get(key) ?? []), `${d.type ?? 'ERROR'} TS${d.code} ${firstLine(d.message)}`]);
  }
  tool.outside = [...outside.values()];
  for (const [key, entry] of [...Object.entries(tool.files), ...outside.entries()]) {
    const shown = key.startsWith('\0') ? '<outside the worktree>' : key;
    log(`svelte-check: ${shown} exit ${entry.exit} (${details.get(key).join('; ')})`);
  }
  const worst = Math.max(0, ...Object.values(tool.files).map((e) => e.exit), ...tool.outside.map((e) => e.exit));
  if (problems.length) {
    log(`svelte-check: unusable: ${problems.join('; ')}`);
    tool.problems = problems;
  }
  tool.exit = problems.length ? 2 : worst;
  return tool;
}

const sc = svelteCheck();
log(`svelte-check: exit ${sc.exit}`);
const { tool: lg } = vitestTool({ label: 'logic', log, wt, pkgAbs: msAbs, json: vtJson, code: vtCodeArg, unhandledFile: vtUnhandled });
log(`logic: exit ${lg.exit}`);
let exit = Math.max(sc.exit, lg.exit);
const entry = { exit, tools: { svelte_check: sc, logic: lg } };
if (unitArgs.length) {
  const [browserDir, browserJson, boundSeconds, boundSource, ...args] = unitArgs;
  const unit = browserRun({ log, wt, pkgAbs: msAbs, browserDir, browserJson, boundSeconds, boundSource, args });
  entry.tools.unit = unit.tools.unit ?? { exit: 2, cause: null, unhandled: [], files: {}, outside: [] };
  entry.browser = unit.browser;
  exit = Math.max(exit, unit.exit, entry.tools.unit.exit);
}
entry.exit = exit;
fs.writeFileSync(outFile, JSON.stringify(entry));
// exitCode, not process.exit(), as in NODE_MAP: exiting at once would drop the tail of a large log (ARCH-002).
process.exitCode = exit;
JS

ms_dir=packages/mission-shell
# The package typecheck script's flags; only the output format differs (a test holds them equal).
SVELTE_CHECK_FLAGS=(--tsconfig ./tsconfig.json --fail-on-warnings)
ms_tool() { pkg_tool "$ms_dir" "$1"; }
if runs mission-shell && [[ ! -d "$ms_dir" ]]; then
  log "mission-shell: unusable: root absent (no $ms_dir)"; log "mission-shell: exit 2"; bump 2; record mission-shell '{"exit":2}'
elif runs mission-shell; then
  sc_code=none; vt_code=none
  if sc_bin=$(ms_tool svelte-check); then
    log "mission-shell: svelte-check ${SVELTE_CHECK_FLAGS[*]} --output machine-verbose"
    (cd "$ms_dir" && "$sc_bin" "${SVELTE_CHECK_FLAGS[@]}" --output machine-verbose) > "$work/svelte-check.out" 2>&1; sc_code=$?
    cat "$work/svelte-check.out"
  fi
  if vt_bin=$(ms_tool vitest); then
    log "mission-shell: vitest run --project logic --reporter=json --reporter=story-vitest-reporter.mjs"
    (cd "$ms_dir" && STORY_VITEST_UNHANDLED="$work/vitest-unhandled.json" "$vt_bin" run --project logic --reporter=json "--outputFile=$work/vitest.json" "--reporter=$here/story-vitest-reporter.mjs") > "$work/vitest.out" 2>&1; vt_code=$?
    cat "$work/vitest.out"
  fi
  ms_args=()
  if (( ms_unit )); then
    browser_start mission-shell "$ms_dir" "$work/browser-ms" "$work/browser-ms.json"
    browser_tool "$ms_dir" unit "$work/ms-unit" "$work/browser-ms" "$?"
    ms_args=("$work/browser-ms" "$work/browser-ms.json" "$bound_seconds" "$bound_source"
      unit "$bt_code" "$bt_port" "$work/ms-unit.json" "$work/ms-unit.unhandled.json" "$work/ms-unit.out" "$work/ms-unit.status")
  fi
  node -e "$VITEST_LIB"$'\n'"$MS_MAP" "$PWD" "$ms_dir" "$work/svelte-check.out" "$sc_code" "$work/vitest.json" "$vt_code" "$work/vitest-unhandled.json" "$work/result-mission-shell.json" "${ms_args[@]}"
  mexit=$?
  (( mexit == 0 || mexit == 1 )) || mexit=2
  [[ -f "$work/result-mission-shell.json" ]] || { log "mission-shell: unusable: the mapping wrote no result"; mexit=2; printf '{"exit":2}' > "$work/result-mission-shell.json"; }
  log "mission-shell: exit $mexit"
  bump "$mexit"; result_suites+=(mission-shell)
fi

# ---- mission-ui (specs/032 plan D1, D2, D4, D6; contracts/exit-mapping.md): the browser projects unit, perf ----
# The mapping of the browser start and each tool's run: argv is the worktree, the package directory (worktree-relative),
# the per-run browser directory, the browser start's result file, the file the suite's result-file entry is written
# to, the bound in seconds and its source (plan D12), and per tool browserRun()'s seven arguments. Prints each tool's
# output and verdicts, with the cache and the per-run directory redacted, and exits with the suite's exit.
read -r -d '' MU_MAP <<'JS'
const [wt, pkgRel, browserDir, browserJson, outFile, boundSeconds, boundSource, ...args] = process.argv.slice(1);
const log = (s) => console.log(`story-test: mission-ui: ${s}`);
if (!args.length) log('no tool ran');
const { browser, tools, exit: worst } = browserRun({ log, wt, pkgAbs: path.resolve(wt, pkgRel), browserDir, browserJson, boundSeconds, boundSource, args });
const exit = args.length ? worst : 2;
fs.writeFileSync(outFile, JSON.stringify({ exit, browser, tools }));
// exitCode, not process.exit(), as in NODE_MAP: exiting at once would drop the tail of a large log (ARCH-002).
process.exitCode = exit;
JS

mu_dir=packages/mission-ui
if runs mission-ui && [[ ! -f "$mu_dir/vitest.config.ts" ]]; then
  log "mission-ui: unusable: root absent (no $mu_dir/vitest.config.ts)"; log "mission-ui: exit 2"; bump 2; record mission-ui '{"exit":2}'
elif runs mission-ui; then
  mu_args=()
  if (( ${#mu_tools[@]} )); then
    browser_start mission-ui "$mu_dir" "$work/browser" "$work/browser.json"
    bcode=$?
    for t in "${mu_tools[@]}"; do
      browser_tool "$mu_dir" "$t" "$work/mu-$t" "$work/browser" "$bcode"
      mu_args+=("$t" "$bt_code" "$bt_port" "$work/mu-$t.json" "$work/mu-$t.unhandled.json" "$work/mu-$t.out" "$work/mu-$t.status")
    done
  fi
  node -e "$VITEST_LIB"$'\n'"$MU_MAP" "$PWD" "$mu_dir" "$work/browser" "$work/browser.json" "$work/result-mission-ui.json" "$bound_seconds" "$bound_source" "${mu_args[@]}"
  uexit=$?
  (( uexit == 0 || uexit == 1 )) || uexit=2
  [[ -f "$work/result-mission-ui.json" ]] || { log "mission-ui: unusable: the mapping wrote no result"; uexit=2; printf '{"exit":2}' > "$work/result-mission-ui.json"; }
  log "mission-ui: exit $uexit"
  bump "$uexit"; result_suites+=(mission-ui)
fi

# The run result file (data-model.md "Run result file"), when the caller asked for one.
if [[ -n "${STORY_TEST_RESULT:-}" ]]; then
  node -e '
    const fs = require("node:fs");
    const [out, work, ...suites] = process.argv.slice(1);
    const result = { suites: {} };
    for (const s of suites) result.suites[s] = JSON.parse(fs.readFileSync(`${work}/result-${s}.json`, "utf8"));
    fs.writeFileSync(out, `${JSON.stringify(result)}\n`);
  ' "$STORY_TEST_RESULT" "$work" "${result_suites[@]}" || { log "unusable: the result file could not be written"; bump 2; }
fi
exit "$worst"
