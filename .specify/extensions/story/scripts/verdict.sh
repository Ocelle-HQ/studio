#!/usr/bin/env bash
# The latest review of a phase as JSON:
#   {"ok":..,"phase":"N","round":k,"verdict":"approved|changes_requested|missing|invalid","fresh":..,"batch":b,
#    "round_in_batch":i,"rounds_per_batch":3,"batch_cap":5,"cap_reached":..,"file":"...","problems":[..]}
# Fails closed (exit 1): no review, a review whose frontmatter is malformed or inconsistent (an approval with a
# blocking row or a failing TDD check), or a review history with a gap, a deletion or an edit after commit.
# fresh: the code at the review's head equals the code where the phase ends (the next phase's base, else HEAD),
# ignoring evidence files; a fix after the review makes it stale until the next round.
# Blocking rows are R<k>-<n> and ARCH-<n> rows. For a feature with Architect Andy, a reviewer-renata round must bind
# the receipt that `phase-status N --head <the round's head>` judges (architecture_receipt, architecture_digest), copy
# its blocking ARCH findings that are not overruled, and approve only a clean one; an approved operator round needs
# that check to pass for its own head (plan D6 and its amendment).
# Usage: verdict.sh <phase>
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"
story_require_phase "${1:-}"
phase=$1
root=$(story_repo_root); feature_dir=$(story_feature_dir); feature_rel=${feature_dir#"$root"/}
cd "$root" || exit 1
round=$(story_latest_round "$feature_dir" "$phase")
dir="$feature_rel/reviews/phase-$phase"; file="$dir/round-$round.md"
per=$(story_bound review_rounds_per_batch); cap=$(story_bound review_batches)
problems=()
while IFS= read -r p; do [[ -n "$p" ]] && problems+=("$p"); done < <(story_review_integrity "$feature_rel" "$phase")
verdict=missing; fresh=false
if (( round == 0 )); then
  problems+=("phase $phase has no review round")
else
  verdict=$(story_verdict_of "$file")
  [[ "$verdict" != missing ]] || problems+=("$file: verdict is not approved or changes_requested")
  [[ "$(story_field "$file" phase)" == "$phase" ]] || problems+=("$file: phase field is not $phase")
  [[ "$(story_field "$file" round)" == "$round" ]] || problems+=("$file: round field is not $round")
  rv=$(story_field "$file" reviewer)
  [[ "$rv" == reviewer-renata || "$rv" =~ ^human:[A-Za-z0-9._-]+ ]] || problems+=("$file: reviewer '$rv' is not reviewer-renata or a human operator round")
  tdd=$(story_field "$file" tdd_check)
  case "$tdd" in pass|fail|exempt|unavailable) ;; *) problems+=("$file: tdd_check '$tdd' is not pass, fail, exempt or unavailable") ;; esac
  head=$(story_field "$file" head); base=$(story_field "$file" base)
  [[ "$head" =~ ^[0-9a-f]{7,64}$ ]] && git cat-file -e "$head^{commit}" 2>/dev/null || problems+=("$file: head '$head' is not a commit in this repository")
  bsha=$(tr -d '[:space:]' < "$dir/base.sha" 2>/dev/null || true)
  if [[ "$base" =~ ^[0-9a-f]{7,64}$ && -n "$bsha" ]]; then
    story_same_code "$base" "$bsha" "$feature_rel" || problems+=("$file: base $base is not the phase base $bsha (nor the same code)")
  else
    problems+=("$file: base '$base' or base.sha is missing")
  fi
  blocking=$(grep -cE '^\|[[:space:]]*(R[0-9]+-[0-9]+|ARCH-[0-9]+)[[:space:]]*\|[[:space:]]*blocking[[:space:]]*\|' "$file" || true)
  if [[ "$verdict" == approved ]]; then
    (( blocking == 0 )) || problems+=("$file: approved with $blocking blocking findings")
    [[ "$tdd" == pass || "$tdd" == exempt ]] || problems+=("$file: approved with tdd_check $tdd")
  fi
  # Architect Andy (plan D6 and its amendment): the round's receipt binding, judged at the round's head.
  if ! andy=$(story_andy_applies "$feature_rel"); then
    problems+=("$file: cannot decide whether $feature_rel has Architect Andy (architecture-check.sh required failed)")
  elif [[ "$andy" == yes ]]; then
    while IFS= read -r p; do [[ -n "$p" ]] && problems+=("$p"); done < <(story_andy_round_problems "$feature_rel" "$phase" "$file" "$verdict" "$rv" "$head")
  fi
  # Where the phase ends: the next phase's base if it exists, else HEAD.
  end=HEAD; next="$feature_rel/reviews/phase-$((phase + 1))/base.sha"
  [[ -s "$next" ]] && end=$(tr -d '[:space:]' < "$next")
  [[ "$head" =~ ^[0-9a-f]{7,64}$ ]] && story_same_code "$head" "$end" "$feature_rel" && fresh=true
fi
(( ${#problems[@]} == 0 )) || verdict=invalid
batch=$(( round == 0 ? 0 : (round - 1) / per + 1 )); in_batch=$(( round == 0 ? 0 : (round - 1) % per + 1 ))
cap_reached=false; (( round >= per * cap )) && cap_reached=true
plist=''; for p in "${problems[@]}"; do plist+="${plist:+,}\"$(story_json_escape "$p")\""; done
ok=true; (( ${#problems[@]} == 0 )) || ok=false
printf '{"ok":%s,"phase":"%s","round":%d,"verdict":"%s","fresh":%s,"batch":%d,"round_in_batch":%d,"rounds_per_batch":%d,"batch_cap":%d,"cap_reached":%s,"file":"%s","problems":[%s]}\n' \
  "$ok" "$phase" "$round" "$verdict" "$fresh" "$batch" "$in_batch" "$per" "$cap" "$cap_reached" "$(story_json_escape "$file")" "$plist"
[[ "$ok" == true ]]
