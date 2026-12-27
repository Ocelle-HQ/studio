#!/usr/bin/env bash
# Opens the next squad round reviews/plan/round-R/ and prints {"round":R,"lenses":[...],"dir":"...","input_digest":".."}.
# The lenses come from the feature's change class and approved areas (review-plan.mjs lenses R): round 1 runs the
# class's lenses, later rounds the fresh-eyes lens on the fixed artifacts. Refuses a round past the cap.
# input.json binds the round to the digest of the design artifacts; every lens file must carry the same digest.
# Architect Andy (plan D1): for a feature with Andy (architecture-check.sh required) input.json also records
# "architecture_review": true and the lenses include architecture; for a feature without Andy (an op, a class without
# Andy, a feature in classes.json architecture_legacy) it has neither, so its rounds are written as before. The key
# records what the round asked for; squadStatus judges it, and activation never reads it. Undecidable: no round.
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
andy=$(bash tooling/speckit/bin/architecture-check.sh required) \
  || { echo "squad: cannot decide whether this feature has Architect Andy (architecture-check.sh required failed)" >&2; exit 1; }
case "$andy" in
  '{"applicable":true}')
    [[ "$lenses" == *'"architecture"'* ]] || { echo "squad: this feature has Architect Andy but round $r lists no architecture lens" >&2; exit 1; }
    key=',"architecture_review":true' ;;
  '{"applicable":false}')
    [[ "$lenses" != *'"architecture"'* ]] || { echo "squad: this feature has no Architect Andy but round $r lists the architecture lens" >&2; exit 1; }
    key='' ;;
  *) echo "squad: unexpected answer from architecture-check.sh required: $andy" >&2; exit 1 ;;
esac
dig=$(printf '%s' "$d" | squad_json_field digest)
mkdir -p "$base/round-$r"
printf '{"round":%d,"lenses":%s,"input_digest":"%s","base":"%s"%s}\n' "$r" "$lenses" "$dig" "$(git rev-parse HEAD)" "$key" > "$base/round-$r/input.json"
# Commit the round's opening alone, so the tree is clean before the lenses run (their scope check counts files).
git add -- "$base/round-$r/input.json"
git commit -q -s -m "docs(plan): open squad round $r" -- "$base/round-$r/input.json"
printf '{"round":%d,"lenses":%s,"dir":"%s","input_digest":"%s"}\n' "$r" "$lenses" "$(squad_json_escape "$base/round-$r")" "$dig"
