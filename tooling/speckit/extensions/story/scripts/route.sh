#!/usr/bin/env bash
# Routes phase N and pins the choice (FR-027, contracts/route-cli.md): runs route-implementer.mjs N --record, which
# writes FEATURE_DIR/reviews/phase-N/route.json when it does not exist yet, and commits that file alone, signed off
# ("chore(phase-N): routing record"). Nothing is committed when the record already existed. Prints the routing line,
# which the workflow engine exposes as steps.route.output.data. A non-zero exit of the router is this script's exit,
# and nothing is committed then. Usage: route.sh <N>
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"
story_require_phase "${1:-}"
phase=$1
root=$(story_repo_root)
feature_dir=$(story_feature_dir)
feature_rel=${feature_dir#"$root"/}
cd "$root" || exit 1
record="$feature_rel/reviews/phase-$phase/route.json"
existed=false
[[ -e "$record" ]] && existed=true
code=0
line=$(node tooling/speckit/bin/route-implementer.mjs "$phase" --record) || code=$?
(( code == 0 )) || exit "$code"
if [[ "$existed" == false ]]; then
  git add -- "$record"
  # A pathspec commits only the record: anything else already staged stays staged and out of this commit.
  git commit -q -s -m "chore(phase-$phase): routing record" -- "$record" >&2
fi
printf '%s\n' "$line"
