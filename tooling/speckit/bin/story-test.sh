#!/usr/bin/env bash
# Studio's test command for the story extension (story-config.yml test_command). Runs from the repository root of the
# worktree it is started in and normalises exit codes to the red/green contract (specs/014 contracts/exit-mapping.md):
#   0  every suite in the run set passed
#   1  at least one test failed on an assertion, and no suite was unusable
#   2  unusable: a compile or syntax error, a missing package or module, a skipped file, a tool that could not start,
#      or a variable combination the runner refuses (below)
# Suites (the worst suite decides; 2 > 1 > 0):
#   node      every tracked *.test.mjs outside scripts/contract/
#   contract  scripts/contract/*.test.mjs (the contract checker's tests, split out so other phases do not pay for
#             them; plan D7)
#             Both run their files in parallel (up to nproc), each file as its own `node --test` with its own output,
#             missing-package log (STORY_MISSING_LOG) and classification, printed in file order. Each file runs with
#             NODE_OPTIONS=--import=story-missing-hook.mjs, which its node children inherit. A missing package that
#             the hook logs with an importer outside node_modules (also one a test catches, or one in a child whose
#             stderr is discarded) is 2; one logged with an importer inside node_modules (a library's own import) is
#             2 when the file exits non-zero (operator decision R1-02). "Cannot find package", "Cannot find module
#             '<bare>'", a SyntaxError or a module-not-found error is 2. A file that missing-deps.mjs reports as
#             needing a missing package is SKIPPED, and a SKIPPED file is 2.
#   cargo     cargo test --workspace --locked --offline, when Cargo.toml exists. CARGO_TARGET_DIR defaults to the main
#             checkout's target/ (STORY_CARGO_TARGET_DIR overrides it) so worktrees do not build cold.
# The run set by hand is every suite present (cargo with a Cargo.toml, node and contract with their tracked files).
# An empty run set is 2, and so is a suite in the run set whose root is absent or that ran zero files.
# Variables:
#   STORY_TEST_REQUIRED     (flow) comma-separated suites the phase requires
#   STORY_TEST_SUITES       adds suites; logged when honoured
#   STORY_TEST_ONLY         (hand runs) restricts the run set; exit 2 when it drops a required suite; logged
#   STORY_TEST_NODE_FILES   (tests of this runner only) space- or comma-separated files that the node and contract
#                           suites run instead of all of theirs; needs STORY_TEST_ONLY, and is exit 2 together with
#                           any flow variable (STORY_TEST_REQUIRED, STORY_TEST_UNCOVERED, STORY_TEST_SVELTE_ONLY,
#                           STORY_TEST_OVERLAY)
# The caller's NODE_OPTIONS and NODE_PATH never reach a suite: the runner sets the hook itself.
set -uo pipefail
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
worst=0
bump() { (( $1 > worst )) && worst=$1; return 0; }
log() { printf 'story-test: %s\n' "$*"; }
unusable() { log "unusable: $*"; exit 2; }
unset NODE_OPTIONS NODE_PATH NODE_TEST_CONTEXT STORY_MISSING_LOG STORY_MODULE_LOG STORY_TEST_FILE

KNOWN=(node contract cargo)
list() { tr ', ' '\n\n' <<< "${1:-}" | sed '/^$/d'; }
in_list() { local x; for x in "${@:2}"; do [[ "$x" == "$1" ]] && return 0; done; return 1; }
for var in STORY_TEST_REQUIRED STORY_TEST_SUITES STORY_TEST_ONLY; do
  while IFS= read -r s; do
    [[ -n "$s" ]] || continue
    in_list "$s" "${KNOWN[@]}" || unusable "$var names unknown suite '$s' (known: ${KNOWN[*]})"
  done < <(list "${!var:-}")
done

if [[ -n "${STORY_TEST_NODE_FILES+x}" ]]; then
  for var in STORY_TEST_REQUIRED STORY_TEST_UNCOVERED STORY_TEST_SVELTE_ONLY STORY_TEST_OVERLAY; do
    [[ -z "${!var+x}" ]] || unusable "STORY_TEST_NODE_FILES is test-only and cannot be combined with the flow variable $var"
  done
  [[ -n "${STORY_TEST_ONLY:-}" ]] || unusable "STORY_TEST_NODE_FILES needs STORY_TEST_ONLY"
fi

mapfile -t all_tests < <(git ls-files -- '*.test.mjs')
node_files=(); contract_files=()
for f in "${all_tests[@]}"; do
  if [[ "$f" == scripts/contract/*.test.mjs && "$f" != scripts/contract/*/* ]]; then contract_files+=("$f"); else node_files+=("$f"); fi
done

# The run set: every suite present (hand-run default), plus STORY_TEST_SUITES; STORY_TEST_ONLY restricts it.
mapfile -t required < <(list "${STORY_TEST_REQUIRED:-}")
run_set=()
[[ -f Cargo.toml ]] && run_set+=(cargo)
(( ${#node_files[@]} )) && run_set+=(node)
(( ${#contract_files[@]} )) && run_set+=(contract)
for s in "${required[@]}"; do in_list "$s" "${run_set[@]}" || run_set+=("$s"); done
if [[ -n "${STORY_TEST_SUITES:-}" ]]; then
  while IFS= read -r s; do in_list "$s" "${run_set[@]}" || run_set+=("$s"); done < <(list "$STORY_TEST_SUITES")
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
runs() { in_list "$1" "${run_set[@]}"; }

if [[ -n "${STORY_TEST_NODE_FILES+x}" ]]; then
  mapfile -t wanted < <(list "$STORY_TEST_NODE_FILES")
  for w in "${wanted[@]}"; do
    { runs node && in_list "$w" "${node_files[@]}"; } || { runs contract && in_list "$w" "${contract_files[@]}"; } \
      || unusable "STORY_TEST_NODE_FILES names $w, which is no tracked test file of a suite in the run set"
  done
  keep=(); for f in "${node_files[@]}"; do in_list "$f" "${wanted[@]}" && keep+=("$f"); done; node_files=("${keep[@]}")
  keep=(); for f in "${contract_files[@]}"; do in_list "$f" "${wanted[@]}" && keep+=("$f"); done; contract_files=("${keep[@]}")
  log "override STORY_TEST_NODE_FILES honoured (${#wanted[@]} files)"
fi

jobs=$(nproc 2>/dev/null || getconf _NPROCESSORS_ONLN 2>/dev/null || echo 4)
[[ "$jobs" =~ ^[1-9][0-9]*$ ]] || jobs=4
hook=$here/story-missing-hook.mjs
hook_url=$(node -e 'process.stdout.write(require("node:url").pathToFileURL(process.argv[1]).href)' "$hook") && [[ -n "$hook_url" ]] \
  || unusable "node could not build the missing-package hook's URL"
work=$(mktemp -d) || unusable "no temporary directory for the per-file logs"
trap 'rm -rf "$work"' EXIT

# One test file, in the background: probe, then node --test with its own hook log. Writes <i>.out, <i>.code, and
# <i>.missing (the hook's records) or <i>.skipped (the probe's list).
run_one() {
  local i="$1" f="$2" probe
  probe=$(node "$here/missing-deps.mjs" "$f" 2>/dev/null | tr '\n' ' ')
  if [[ -n "$probe" ]]; then
    printf '%s' "${probe% }" > "$work/$i.skipped"
    : > "$work/$i.out"; echo 2 > "$work/$i.code"
    return
  fi
  : > "$work/$i.missing"
  STORY_MISSING_LOG="$work/$i.missing" STORY_TEST_FILE="$f" NODE_OPTIONS="--import=$hook_url" \
    node --test --test-reporter=tap "$f" > "$work/$i.out" 2>&1
  echo "$?" > "$work/$i.code"
}

# Runs one node-style suite over its files; prints each file's output and verdict in file order.
node_suite() {
  local suite="$1" i f code out reason missing inside ran=0 sworst=0 running=0
  shift
  local -a files=("$@")
  for i in "${!files[@]}"; do
    [[ -f "${files[$i]}" ]] || continue
    run_one "$suite-$i" "${files[$i]}" &
    running=$((running + 1))
    if (( running >= jobs )); then wait -n; running=$((running - 1)); fi
  done
  wait
  for i in "${!files[@]}"; do
    f=${files[$i]}
    [[ -f "$work/$suite-$i.code" ]] || continue
    ran=$((ran + 1))
    code=$(< "$work/$suite-$i.code"); out=$(< "$work/$suite-$i.out")
    [[ -z "$out" ]] || printf '%s\n' "$out"
    if [[ -f "$work/$suite-$i.skipped" ]]; then
      log "SKIPPED $f (needs npm packages that are not installed: $(< "$work/$suite-$i.skipped"))"
      log "$suite: $f exit 2 (skipped: missing packages $(< "$work/$suite-$i.skipped"))"
      bump 2; sworst=2; continue
    fi
    # Records with in_node_modules false, and any line that is no record (the hook's marker), always count; records
    # with in_node_modules true count when the file exits non-zero.
    missing=$( { sed -nE 's/^\{"package":"([^"]*)","in_node_modules":false\}$/\1/p' "$work/$suite-$i.missing"
      grep -vE '^\{"package":"[^"]*","in_node_modules":(true|false)\}$' "$work/$suite-$i.missing"; } | sed '/^$/d' | sort -u | tr '\n' ' ')
    missing=${missing% }
    inside=$(sed -nE 's/^\{"package":"([^"]*)","in_node_modules":true\}$/\1/p' "$work/$suite-$i.missing" | sort -u | tr '\n' ' ')
    inside=${inside% }
    reason=""
    if [[ -n "$missing" ]]; then
      reason="missing packages: $missing"
    elif (( code != 0 )) && [[ -n "$inside" ]]; then
      reason="missing packages, imported inside node_modules, in a failing file: $inside"
    elif (( code != 0 )) && grep -qE "SyntaxError|MODULE_NOT_FOUND|Cannot find package '|Cannot find module '[^./']" <<< "$out"; then
      reason="syntax or module error: $(grep -oE "SyntaxError|ERR_MODULE_NOT_FOUND|MODULE_NOT_FOUND|Cannot find package '[^']*'|Cannot find module '[^./'][^']*'" <<< "$out" | sort -u | head -n 3 | tr '\n' ' ')"
      reason=${reason% }
    fi
    if [[ -n "$reason" ]]; then
      log "$suite: $f exit 2 ($reason)"; bump 2; sworst=2
    elif (( code == 0 )); then
      log "$suite: $f exit 0"
    else
      log "$suite: $f exit 1 (assertion failures)"; bump 1; (( sworst < 1 )) && sworst=1
    fi
  done
  log "$suite: ran $ran of ${#files[@]} files"
  if (( ran == 0 )); then
    log "$suite: unusable: no files ran (no tracked test file of the suite)"; bump 2; sworst=2
  fi
  log "$suite: exit $sworst"
}

if runs node; then node_suite node "${node_files[@]}"; fi
if runs contract; then node_suite contract "${contract_files[@]}"; fi

if runs cargo && [[ ! -f Cargo.toml ]]; then
  log "cargo: unusable: root absent (no Cargo.toml)"; log "cargo: exit 2"; bump 2
elif runs cargo; then
  common=$(git rev-parse --path-format=absolute --git-common-dir 2>/dev/null)
  export CARGO_TARGET_DIR=${STORY_CARGO_TARGET_DIR:-${common%/.git}/target}
  out=$(cargo test --workspace --locked --offline 2>&1); code=$?
  printf '%s\n' "$out"
  if (( code == 0 )); then log "cargo: pass"
  elif grep -qE '^error(\[E[0-9]+\])?: |could not compile' <<< "$out" && ! grep -q 'test result: FAILED' <<< "$out"; then log "cargo: unusable (build error)"; bump 2
  elif grep -q 'test result: FAILED' <<< "$out"; then log "cargo: assertion failures"; bump 1
  else log "cargo: unusable (exit $code)"; bump 2
  fi
fi
exit "$worst"
