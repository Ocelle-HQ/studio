#!/usr/bin/env bash
# Usage: units.sh                    JSON array of the tasks.md phases that still need work: open tasks, or a latest
#                                    review that is not a fresh approval (unless the operator accepted that round).
#        units.sh --require-phase N  exit 0 only when phase N is complete; prints {"ok":..,"phase":N,"problems":[..]}
#        units.sh --require-all      exit 0 only when every phase is complete; prints {"ok":..,"phases":[..],"problems":[..]}
# A phase is complete when every task is ticked, its review history is intact, and either its latest review approves
# it and is still fresh (no code changed after it) with a tdd-check.json of pass or exempt for that same code, or the
# operator accepted exactly its latest round. Run --require-phase before a fold and --require-all before the summary
# and landing; never infer completion from a missing or stale record.
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"
mode=units; want=""
case "${1:-}" in
  "") ;;
  --require-all) mode=all ;;
  --require-phase) mode=phase; want=${2:-}; story_require_phase "$want" ;;
  *) echo "story: units.sh [--require-phase N | --require-all]" >&2; exit 2 ;;
esac
root=$(story_repo_root); feature_dir=$(story_feature_dir); feature_rel=${feature_dir#"$root"/}
tasks="$feature_dir/tasks.md"
[[ -f "$tasks" ]] || { echo "story: no tasks.md in $feature_rel" >&2; exit 1; }
cd "$root" || exit 1
here=$(dirname "${BASH_SOURCE[0]}")

# Problems of one phase, one per line; empty when complete. $1 phase, $2 open, $3 total.
phase_problems() {
  local phase=$1 open=$2 total=$3 dir v round acc tj tdd thead rhead
  dir="$feature_rel/reviews/phase-$phase"
  (( total > 0 )) || { echo "phase $phase has no tasks"; return; }
  (( open == 0 )) || echo "phase $phase has $open open tasks"
  v=$("$here/verdict.sh" "$phase" 2>/dev/null) || true
  round=$(story_latest_round "$feature_dir" "$phase")
  acc="$dir/operator-accepted.md"
  if [[ -f "$acc" && "$(story_field "$acc" accepted_round)" == "$round" && "$(story_field "$acc" accepted_by)" =~ ^human:[A-Za-z0-9._-]+$ ]]; then
    while IFS= read -r p; do [[ -n "$p" ]] && echo "$p"; done < <(story_review_integrity "$feature_rel" "$phase")
    [[ -f "$dir/tdd-check.json" ]] || echo "phase $phase was accepted by the operator but has no tdd-check.json"
    return
  fi
  if [[ "$v" != *'"ok":true'* ]]; then
    printf '%s\n' "$v" | sed -n 's/.*"problems":\[\(.*\)\]}$/\1/p' | sed 's/","/\n/g; s/^"//; s/"$//'
    return
  fi
  [[ "$v" == *'"verdict":"approved"'* ]] || echo "phase $phase: latest review (round $round) is not approved"
  [[ "$v" == *'"fresh":true'* ]] || echo "phase $phase: code changed after review round $round; a fresh review is needed"
  tj="$dir/tdd-check.json"
  if [[ ! -f "$tj" ]]; then echo "phase $phase has no tdd-check.json"; return; fi
  tdd=$(sed -n 's/.*"status":"\([a-z]*\)".*/\1/p' "$tj" | head -n 1)
  [[ "$tdd" == pass || "$tdd" == exempt ]] || echo "phase $phase: tdd-check.json status is '$tdd'"
  thead=$(sed -n 's/.*"head":"\([0-9a-f]*\)".*/\1/p' "$tj" | head -n 1)
  rhead=$(story_field "$dir/round-$round.md" head)
  story_same_code "$thead" "$rhead" "$feature_rel" || echo "phase $phase: tdd-check.json ($thead) did not check the reviewed code ($rhead)"
}

if [[ "$mode" == units ]]; then
  first=1; printf '['
  while IFS=$'\t' read -r phase title open total; do
    (( total == 0 )) && continue
    [[ -z "$(phase_problems "$phase" "$open" "$total")" ]] && continue
    round=$(story_latest_round "$feature_dir" "$phase")
    verdict=missing; (( round > 0 )) && verdict=$(story_verdict_of "$feature_dir/reviews/phase-$phase/round-$round.md")
    story=$(printf '%s' "$title" | grep -oE 'User Story [0-9]+' | head -n 1 | sed 's/User Story /US/' || true)
    (( first )) || printf ','; first=0
    printf '{"phase":%d,"title":"%s","story":"%s","open":%d,"total":%d,"latest_round":%d,"verdict":"%s"}' \
      "$phase" "$(story_json_escape "$title")" "$story" "$open" "$total" "$round" "$verdict"
  done < <(story_phase_table "$tasks")
  printf ']\n'
  exit 0
fi

problems=(); phases=(); found=false
while IFS=$'\t' read -r phase title open total; do
  [[ "$mode" == phase && "$phase" != "$want" ]] && continue
  found=true; phases+=("$phase")
  while IFS= read -r p; do [[ -n "$p" ]] && problems+=("$p"); done < <(phase_problems "$phase" "$open" "$total")
done < <(story_phase_table "$tasks")
[[ "$found" == true ]] || problems+=("no phase ${want:+$want }in $feature_rel/tasks.md")
plist=''; for p in "${problems[@]}"; do plist+="${plist:+,}\"$(story_json_escape "$p")\""; done
ok=true; (( ${#problems[@]} == 0 )) || ok=false
if [[ "$mode" == phase ]]; then
  printf '{"ok":%s,"phase":%d,"problems":[%s]}\n' "$ok" "$want" "$plist"
else
  printf '{"ok":%s,"phases":[%s],"problems":[%s]}\n' "$ok" "$(IFS=,; echo "${phases[*]}")" "$plist"
fi
[[ "$ok" == true ]]
