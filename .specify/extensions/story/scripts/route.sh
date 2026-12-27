#!/usr/bin/env bash
# Routes phase N and pins the choice (FR-027, contracts/route-cli.md): runs route-implementer.mjs N --record, which
# writes FEATURE_DIR/reviews/phase-N/route.json when it does not exist yet, and commits that file alone, signed off
# ("chore(phase-N): routing record"), whenever HEAD does not hold it: also when an earlier run wrote it and its commit
# was refused. Nothing is committed when HEAD already holds the record. It prints the routing line, which the workflow
# engine exposes as steps.route.output.data, only once HEAD holds the record. A non-zero exit of the router is this
# script's exit, and nothing is committed then. Usage: route.sh <N>
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"
story_require_phase "${1:-}"
phase=$1
root=$(story_repo_root)
feature_dir=$(story_feature_dir)
feature_rel=${feature_dir#"$root"/}
cd "$root" || exit 1
record="$feature_rel/reviews/phase-$phase/route.json"
in_head() { git cat-file -e "HEAD:$record" 2>/dev/null; }
code=0
line=$(node tooling/speckit/bin/route-implementer.mjs "$phase" --record) || code=$?
(( code == 0 )) || exit "$code"
# HEAD, not the working tree, decides: a record left behind by a refused commit (staged or not) is committed now.
if ! in_head; then
  git add -- "$record"
  # A pathspec commits only the record: anything else already staged stays staged and out of this commit.
  git commit -q -s -m "chore(phase-$phase): routing record" -- "$record" >&2
  in_head || { echo "route.sh: $record is not in HEAD after the commit" >&2; exit 1; }
fi
printf '%s\n' "$line"
