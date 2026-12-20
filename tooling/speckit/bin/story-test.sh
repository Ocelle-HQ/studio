#!/usr/bin/env bash
# Studio's test command for the story extension (story-config.yml test_command). Runs from the repository root of the
# worktree it is started in and normalises exit codes to the red/green contract:
#   0  every selected suite passed
#   1  at least one test failed on an assertion (and no suite was unusable)
#   2  unusable: a compile error, a syntax error, a missing local module, or a tool that could not start
# Suites (STORY_TEST_SUITES, comma separated, default "node,cargo"):
#   node   node --test over every tracked *.test.mjs, one file at a time. A file that needs an npm package that is not
#          installed (missing-deps.mjs, by static imports, without loading it; or "Cannot find package" at run time) is
#          reported as SKIPPED and does not count. Skipped never helps a red
#          or green claim: a skipped red test is not red (red.sh records nothing), and a skipped final test passes
#          against base, which tdd-check.sh reports as a failure. The UI suites need the npm install that #8 unblocks.
#   cargo  cargo test --workspace --locked --offline, when Cargo.toml exists. CARGO_TARGET_DIR defaults to the main
#          checkout's target/ (STORY_CARGO_TARGET_DIR overrides it) so worktrees do not build cold.
set -uo pipefail
suites=${STORY_TEST_SUITES:-node,cargo}
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
worst=0
bump() { (( $1 > worst )) && worst=$1; return 0; }
log() { printf 'story-test: %s\n' "$*"; }

if [[ ",$suites," == *",node,"* ]]; then
  mapfile -t files < <(git ls-files -- '*.test.mjs')
  run=()
  for f in "${files[@]}"; do
    [[ -f "$f" ]] || continue
    probe=$(node "$here/missing-deps.mjs" "$f" | tr '\n' ' ')
    if [[ -n "$probe" ]]; then log "SKIPPED $f (needs npm install: ${probe% })"; else run+=("$f"); fi
  done
  ran=0
  for f in "${run[@]}"; do
    out=$(node --test --test-reporter=tap "$f" 2>&1); code=$?
    if (( code != 0 )) && grep -q "Cannot find package '" <<< "$out"; then
      # The file loaded but the code it tests needs an npm package at run time (a child process, a dynamic import).
      log "SKIPPED $f (needs npm install at run time: $(grep -o "Cannot find package '[^']*'" <<< "$out" | sort -u | head -n 3 | tr '\n' ' '))"
      continue
    fi
    ran=$((ran + 1))
    printf '%s\n' "$out"
    if (( code == 0 )); then :
    elif grep -qE 'SyntaxError|ERR_MODULE_NOT_FOUND' <<< "$out"; then log "node: $f unusable (syntax or module error)"; bump 2
    else log "node: $f has assertion failures"; bump 1
    fi
  done
  log "node: ran $ran of ${#files[@]} files"
fi

if [[ ",$suites," == *",cargo,"* && -f Cargo.toml ]]; then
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
