#!/usr/bin/env bash
# Records a red commit and proves it is red. Usage: red.sh <phase> <label>
#   label: "phase" for the phase's tests, "fix-<round>" for a review fix's tests.
# Run right after committing the failing tests (tests only). Runs the tests at that commit (the log redacted) and,
# only when the commit is tests-only and the test command exits 1, appends "<label> <sha>" to reviews/phase-N/red-commits.
# A commit that is not red is not recorded: strengthen the tests, amend, and run again. Prints
#   {"phase":"N","label":"...","sha":"...","tests_only":true,"red":true,"recorded":true,"exit_code":1,"log":"..."}
# "red" must be true: tests that pass before the implementation exist prove nothing. Rust: an inline #[cfg(test)]
# module is source, not a test file; put the red test in the crate's tests/ directory (constitution).
# The tests are judged by this checkout's committed tooling (FR-017): with uncommitted changes under tooling/speckit
# or .specify/extensions/story it prints "status":"unavailable" with the paths, records nothing and exits 2.
# "tooling_tree" (HEAD:tooling/speckit/bin) is in the JSON and on the red-commits line ("<label> <sha> tooling=<tree>").
# The suites are selected from the paths changed between base.sha and the red commit (story-suites.mjs, FR-008), so
# a red commit that changes only mission-shell tests runs the mission-shell suite only. tdd-check re-runs the commit
# with its own selection (base..HEAD) and requires exit 1 there too, so a red test outside that selection fails it.
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"
story_require_phase "${1:-}"
story_require_redactor
phase=$1; label=${2:-phase}
[[ "$label" =~ ^(phase|fix-[0-9]+)$ ]] || { echo "story: label must be 'phase' or 'fix-<round>'" >&2; exit 2; }
root=$(story_repo_root); feature_dir=$(story_feature_dir); feature_rel=${feature_dir#"$root"/}
cd "$root" || exit 1
dir="$feature_rel/reviews/phase-$phase"; mkdir -p "$dir"
[[ -s "$dir/base.sha" ]] || { echo "story: run base.sh $phase first" >&2; exit 1; }
sha=$(git rev-parse HEAD)
dirty=$(story_tooling_dirty)
if [[ -n "$dirty" ]]; then
  paths=''; while IFS= read -r line; do paths+="${paths:+,}\"$(story_json_escape "${line:3}")\""; done <<< "$dirty"
  printf '{"phase":"%s","label":"%s","sha":"%s","status":"unavailable","reason":"the tooling has uncommitted changes; commit them first (FR-017)","paths":[%s]}\n' "$phase" "$label" "$sha" "$paths" | "$(story_redactor)"
  exit 2
fi
tree=$(story_tooling_tree)
[[ -n "$(story_config test_command)" ]] || { printf '{"phase":"%s","label":"%s","sha":"%s","status":"unavailable","reason":"test_command is not set in story-config.yml"}\n' "$phase" "$label" "$sha"; exit 0; }
base=$(tr -d '[:space:]' < "$dir/base.sha")
if ! sel=$(story_select "$base" "$sha" "$feature_rel") || ! story_use_selection "$sel"; then
  printf '{"phase":"%s","label":"%s","sha":"%s","status":"unavailable","reason":"the suite selection of base.sha..%s failed (story-suites.mjs)"}\n' "$phase" "$label" "$sha" "$sha"
  exit 2
fi
non_test=$(story_non_test_changes "$sha^" "$sha" "$feature_rel")
log="$dir/red-$label.log"
code=$(story_run_tests_at "$sha" "$log" "")
tests_only=true; [[ -z "$non_test" ]] || tests_only=false
red=false; (( code == 1 )) && red=true
recorded=false
if [[ "$tests_only" == true && "$red" == true ]]; then
  sed -i "/^$label /d" "$dir/red-commits" 2>/dev/null || true
  echo "$label $sha tooling=$tree" >> "$dir/red-commits"
  recorded=true
fi
hint=""
if [[ "$tests_only" == false ]] && grep -qE '^(crates|apps)/.*/src/.*\.rs$' <<< "$non_test"; then
  hint="Rust source changed in the red commit: an inline #[cfg(test)] module cannot be a test-only red commit; move the red test to the crate's tests/ directory, or record tdd-exempt.md (kind: rust-inline) with the reason"
fi
printf '{"phase":"%s","label":"%s","sha":"%s","tests_only":%s,"red":%s,"recorded":%s,"exit_code":%d,"tooling_tree":"%s","log":"%s","non_test":"%s","hint":"%s"}\n' \
  "$phase" "$label" "$sha" "$tests_only" "$red" "$recorded" "$code" "$tree" "$(story_json_escape "$log")" \
  "$(story_json_escape "$(tr '\n' ' ' <<< "$non_test")")" "$(story_json_escape "$hint")"
