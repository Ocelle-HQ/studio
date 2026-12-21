#!/usr/bin/env bash
# Opens the next squad round reviews/plan/round-R/ and prints {"round":R,"lenses":[...],"dir":"...","input_digest":".."}.
# The lenses come from the feature's change class and approved areas (review-plan.mjs lenses R): round 1 runs the
# class's lenses, later rounds the fresh-eyes lens on the fixed artifacts. Refuses a round past the cap.
# input.json binds the round to the digest of the design artifacts; every lens file must carry the same digest.
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"
root=$(squad_repo_root); cd "$root" || exit 1
d=$(squad_evidence digest design) || { printf '%s\n' "$d"; exit 1; }
fd=$(printf '%s' "$d" | squad_json_field feature)
[[ -f "$fd/plan.md" ]] || { echo "squad: no plan.md in $fd" >&2; exit 1; }
base="$fd/reviews/plan"; mkdir -p "$base"
r=1; while [[ -d "$base/round-$r" ]]; do r=$((r + 1)); done
cap=$(node tooling/speckit/bin/review-plan.mjs bounds | squad_json_field squad_rounds)
(( r <= cap )) || { echo "squad: round $r would pass the cap of $cap rounds" >&2; exit 1; }
plan=$(node tooling/speckit/bin/review-plan.mjs lenses "$r") || { printf '%s\n' "$plan"; exit 1; }
lenses=$(printf '%s' "$plan" | sed -n 's/.*"lenses":\(\[[^]]*\]\).*/\1/p')
[[ -n "$lenses" && "$lenses" != "[]" ]] || { echo "squad: the class of this feature runs no squad" >&2; exit 1; }
dig=$(printf '%s' "$d" | squad_json_field digest)
mkdir -p "$base/round-$r"
printf '{"round":%d,"lenses":%s,"input_digest":"%s","base":"%s"}\n' "$r" "$lenses" "$dig" "$(git rev-parse HEAD)" > "$base/round-$r/input.json"
# Commit the round's opening alone, so the tree is clean before the lenses run (their scope check counts files).
git add -- "$base/round-$r/input.json"
git commit -q -s -m "docs(plan): open squad round $r" -- "$base/round-$r/input.json"
printf '{"round":%d,"lenses":%s,"dir":"%s","input_digest":"%s"}\n' "$r" "$lenses" "$(squad_json_escape "$base/round-$r")" "$dig"
