#!/usr/bin/env bash
# Records that the operator accepted a phase at the escalation gate without an approved review, and commits it.
# Writes reviews/phase-N/operator-accepted.md naming the round that was accepted; units.sh then treats the phase as
# complete until a newer review round exists. An acceptance is a decision, not evidence that checks passed.
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"
# The operator's id comes from STUDIO_OPERATOR or `git config studio.operator`, never from git's user.name (an
# agent's environment may set that to the agent). No id: refuse, so no record names the wrong approver.
who=${STUDIO_OPERATOR:-$(git config studio.operator || true)}
[[ "$who" =~ ^[A-Za-z0-9._-]{1,64}$ ]] || { echo "set the operator id: git config studio.operator <id> (or STUDIO_OPERATOR)" >&2; exit 1; }
story_require_phase "${1:-}"
phase=$1
root=$(story_repo_root); feature_dir=$(story_feature_dir); feature_rel=${feature_dir#"$root"/}
cd "$root" || exit 1
round=$(story_latest_round "$feature_dir" "$phase")
(( round > 0 )) || { echo "story: phase $phase has no review round to accept" >&2; exit 1; }
dir="$feature_rel/reviews/phase-$phase"
printf -- '---\nphase: %s\naccepted_round: %s\naccepted_at: %s\naccepted_by: "human:%s"\n---\n\nAccepted by the operator at the escalation gate with the review of round %s not approved.\n' \
  "$phase" "$round" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$who" "$round" > "$dir/operator-accepted.md"
git add -- "$dir/operator-accepted.md"
git commit -q -s -m "docs(review): operator accepts phase $phase at round $round" -- "$dir/operator-accepted.md"
printf '{"phase":"%s","accepted_round":%d}\n' "$phase" "$round"
