#!/usr/bin/env bash
# Failure-rate loop for op 004 (#62): runs one kitty-core lib test N times, alone (--exact), and counts failures.
# Usage: loop.sh [-n RUNS] [-l HOGS] [TEST]
#   -n RUNS  number of runs (default 1000)
#   -l HOGS  busy-loop CPU hogs to run alongside, for a loaded machine (default 0)
#   TEST     full test path (default: the original flaky test)
# Prints one line: "<test> runs=<N> hogs=<H> failures=<F>" and exits 0 whatever the count, so it can measure
# both the red (expected failures) and the green (expected none) state. Run from the repository root.
# Baseline before the fix (4-CPU container, 2026-12-21): the original test failed 5/1000 idle and 3/1000 with 4 hogs.
set -euo pipefail
runs=1000; hogs=0
while getopts "n:l:" o; do case $o in n) runs=$OPTARG ;; l) hogs=$OPTARG ;; *) exit 2 ;; esac; done
shift $((OPTIND - 1))
test=${1:-supervisor::tests::a_child_that_has_exited_beats_a_ready_future}
[[ "$runs" =~ ^[0-9]+$ && "$hogs" =~ ^[0-9]+$ ]] || { echo "loop.sh: -n and -l take numbers" >&2; exit 2; }
pkg=kitty-core; [[ -d crates/studio-core ]] && pkg=studio-core
bin=$(cargo test -p "$pkg" --lib --frozen --no-run --message-format=json 2>/dev/null \
  | sed -n 's/.*"executable":"\([^"]*\)".*/\1/p' | tail -n 1)
[[ -x "$bin" ]] || { echo "loop.sh: could not build the $pkg lib tests" >&2; exit 1; }
pids=()
cleanup() { for p in "${pids[@]}"; do kill "$p" 2>/dev/null || true; done; }
trap cleanup EXIT
for ((h = 0; h < hogs; h++)); do (while :; do :; done) & pids+=($!); done
fail=0
for ((i = 0; i < runs; i++)); do
  timeout 60 "$bin" --exact "$test" -q >/dev/null 2>&1 || fail=$((fail + 1))
done
echo "$test runs=$runs hogs=$hogs failures=$fail"
