#!/usr/bin/env bash
# Shared helpers for the triage extension. Sourced, not executed.
set -euo pipefail
triage_root() { git rev-parse --show-toplevel; }
triage_json_escape() { printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g' -e 's/\t/ /g'; }
# Latest triage/NNN-*.md (the highest number), or empty.
triage_latest() {
  local root f n max=0 best=""
  root=$(triage_root)
  for f in "$root"/triage/[0-9]*-*.md; do
    [[ -e "$f" ]] || continue
    n=${f##*/}; n=${n%%-*}
    [[ "$n" =~ ^[0-9]+$ ]] || continue
    n=$((10#$n))
    (( n > max )) && { max=$n; best=$f; }
  done
  printf '%s' "$best"
}
# Value of a frontmatter key (first block only), quotes stripped.
triage_field() {
  local v
  v=$(awk -v k="$2" 'NR==1 && $0=="---" {fm=1; next} fm && $0=="---" {exit} fm && index($0, k":")==1 {sub("^"k":[[:space:]]*", ""); print; exit}' "$1")
  v=${v#\"}; v=${v%\"}; printf '%s' "$v"
}
# The operator's id: STUDIO_OPERATOR or `git config studio.operator`, never git's user.name (an agent's environment
# may set that to the agent). No valid id: refuse, so no record names the wrong approver.
triage_operator() {
  local who=${STUDIO_OPERATOR:-$(git config studio.operator || true)}
  [[ "$who" =~ ^[A-Za-z0-9._-]{1,64}$ ]] || { echo "set the operator id: git config studio.operator <id> (or STUDIO_OPERATOR)" >&2; return 1; }
  printf '%s' "$who"
}
