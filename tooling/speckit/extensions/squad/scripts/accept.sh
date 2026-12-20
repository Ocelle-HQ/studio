#!/usr/bin/env bash
# Records that the operator accepted the plan with unresolved findings in the latest squad round, and commits it.
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"
# The operator's id comes from STUDIO_OPERATOR or `git config studio.operator`, never from git's user.name (an
# agent's environment may set that to the agent). No id: refuse, so no record names the wrong approver.
who=${STUDIO_OPERATOR:-$(git config studio.operator || true)}
[[ "$who" =~ ^[A-Za-z0-9._-]{1,64}$ ]] || { echo "set the operator id: git config studio.operator <id> (or STUDIO_OPERATOR)" >&2; exit 1; }
root=$(squad_repo_root); cd "$root" || exit 1
s=$(squad_evidence squad-status) || true
dir=$(printf '%s' "$s" | squad_json_field dir); r=$(printf '%s' "$s" | squad_json_field round); k=$(printf '%s' "$s" | squad_json_field verify)
[[ "$r" =~ ^[1-9][0-9]*$ && -d "$dir" ]] || { echo "squad: no squad round to accept" >&2; exit 1; }
[[ "$k" =~ ^[1-9][0-9]*$ ]] || { echo "squad: round $r has no verify yet; accept after a verify" >&2; exit 1; }
printf -- '---\nround: %s\naccepted_verify: %s\naccepted_at: %s\naccepted_by: "human:%s"\n---\n\nAccepted by the operator with unresolved findings in verify-%s.md.\n' \
  "$r" "$k" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$who" "$k" > "$dir/operator-accepted.md"
git add -- "$dir/operator-accepted.md"
git commit -q -s -m "docs(plan): operator accepts squad round $r at verify $k" -- "$dir/operator-accepted.md"
printf '{"round":%d,"accepted_verify":%d}\n' "$r" "$k"
