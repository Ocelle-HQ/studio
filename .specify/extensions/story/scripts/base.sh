#!/usr/bin/env bash
# Records the commit a phase starts from (once) and prints {"phase":"N","base":"<sha>"}.
# The review of the phase diffs from this commit, so it covers the phase's changes and its fixes. Refuses to start a
# phase while the previous phase is not complete (units.sh --require-phase), so phases cannot advance incomplete.
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"
story_require_phase "${1:-}"
phase=$1
feature_dir=$(story_feature_dir)
dir="$feature_dir/reviews/phase-$phase"
if [[ ! -s "$dir/base.sha" ]]; then
  prev=$(story_phase_table "$feature_dir/tasks.md" | awk -F'\t' -v p="$phase" '$1 < p && $4 > 0 {last=$1} END {print last}')
  if [[ -n "$prev" ]]; then
    out=$("$(dirname "${BASH_SOURCE[0]}")/units.sh" --require-phase "$prev") || {
      printf '{"phase":"%s","base":null,"blocked_by":%s}\n' "$phase" "$out"
      echo "story: phase $prev is not complete; phase $phase cannot start" >&2
      exit 1
    }
  fi
  mkdir -p "$dir"
  git rev-parse HEAD > "$dir/base.sha"
fi
printf '{"phase":"%s","base":"%s"}\n' "$phase" "$(tr -d '[:space:]' < "$dir/base.sha")"
