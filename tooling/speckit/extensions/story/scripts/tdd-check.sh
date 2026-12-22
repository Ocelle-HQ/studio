#!/usr/bin/env bash
# Independent red/green check of a phase, run before every review. Usage: tdd-check.sh <phase> [--strict]
# Checks, each in a clean worktree:
#   1. every recorded red commit changes only test files, has an assertion failure (exit 1) and is in HEAD's history;
#   2. the phase's final test files, run against the code from before the phase (base), fail
#      (so tests rewritten after the red step cannot pass vacuously);
#   3. if the phase has a scaffold commit (scaffold.sh), the final tests give assertion red against it too;
#   4. the tests pass at HEAD.
# An exemption (reviews/phase-N/tdd-exempt.md with frontmatter kind and reason, and no red commit) is checked too:
#   kind docs-only    only documentation changed since base (verified here, mechanically);
#   kind rust-inline  the behaviour is only testable through an inline #[cfg(test)] module (the reviewer judges);
#   kind runner-setup the phase sets up the test runner itself (the reviewer judges);
#   kind no-behaviour the phase changes no behaviour a test could observe (the reviewer judges).
# The change class limits the kinds: docs-only allows only docs-only; bug-fix allows rust-inline and runner-setup.
# The judge is this checkout's committed tooling (FR-017): uncommitted changes under tooling/speckit or
# .specify/extensions/story make the status "unavailable" with the paths in "problems", before anything runs. Every
# record carries "tooling_tree" (HEAD:tooling/speckit/bin). red-commits lines are "<label> <sha>" with an optional
# "tooling=<tree>" field (red.sh writes it; older two-field lines stay valid).
# Suite selection (FR-008, story-suites.mjs): the suites are selected once, from the paths changed between base and
# HEAD, and every worktree of the check runs with that one selection (red commits, final tests on base and on the
# scaffold, HEAD). A suite runs when it owns a changed path; a changed shared input runs every suite. The selection
# covers the phase's own tests, not regressions in suites the phase did not select: CI is the regression gate. A
# changed test file no selected suite runs, or an empty selection, is unusable (exit 2). red.sh selects from base to
# the red commit, which may run fewer suites; this check re-runs each red commit with its own selection, so a red test
# outside it is not red here and the check fails.
# Dependencies (D3): when the phase changed pnpm-lock.yaml, pnpm-workspace.yaml or a package.json, the runs of the
# final tests on base and on the scaffold install with HEAD's versions of those files and then restore the run
# commit's before the tests (STORY_TEST_SETUP_OVERLAY, story-setup.sh). Red commits run with no overlay, and
# test_pathspec excludes manifests, so a phase that adds a package commits it before its red commit (normally in the
# scaffold commit); a red commit whose package is missing is unusable red evidence.
# No retry (FR-010): every worktree runs once. A random cargo failure, such as the kitty-core supervisor flake (#62),
# is reported as "fail" with the test named in the log; the operator's phase accept gate is the only acceptance.
# Writes reviews/phase-N/tdd-check.json and prints it, both redacted. status: pass | fail | exempt | unavailable.
# Exits 0 whatever the status, so the story workflow goes on to the review, which reads tdd-check.json and records a
# "fail" as a blocking finding; units.sh and summary.sh read the JSON too. Every caller must read the status, not the
# exit code. With --strict it exits 1 on "fail" or "unavailable", for a caller that reads the exit code alone.
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"
story_require_phase "${1:-}"
story_require_redactor
phase=$1
strict=0
case "${2:-}" in
  '') ;;
  --strict) strict=1 ;;
  *) echo "usage: tdd-check.sh <phase> [--strict]" >&2; exit 2 ;;
esac
root=$(story_repo_root); feature_dir=$(story_feature_dir); feature_rel=${feature_dir#"$root"/}
cd "$root" || exit 1
dir="$feature_rel/reviews/phase-$phase"; mkdir -p "$dir"
out="$dir/tdd-check.json"
emit() {
  printf '%s\n' "$1" | "$(story_redactor)" | tee "$out"
  (( strict )) && [[ "$1" =~ \"status\":\"(fail|unavailable)\" ]] && exit 1
  exit 0
}
head=$(git rev-parse HEAD)
tree=$(story_tooling_tree)

dirty=$(story_tooling_dirty)
if [[ -n "$dirty" ]]; then
  plist=''; while IFS= read -r line; do plist+="${plist:+,}\"$(story_json_escape "uncommitted tooling change: $line")\""; done <<< "$dirty"
  emit "{\"phase\":\"$phase\",\"status\":\"unavailable\",\"head\":\"$head\",\"tooling_tree\":\"$tree\",\"problems\":[$plist]}"
fi
[[ -f "$dir/base.sha" ]] || emit "{\"phase\":\"$phase\",\"status\":\"fail\",\"head\":\"$head\",\"tooling_tree\":\"$tree\",\"problems\":[\"no base.sha: the phase was not started by the story workflow\"]}"
base=$(tr -d '[:space:]' < "$dir/base.sha")
cls=$(node tooling/speckit/bin/review-plan.mjs current 2>/dev/null | sed -n 's/.*"class":"\([a-z-]*\)".*/\1/p' || true)

if [[ -f "$dir/tdd-exempt.md" && ! -s "$dir/red-commits" ]]; then
  kind=$(story_field "$dir/tdd-exempt.md" kind); reason=$(story_field "$dir/tdd-exempt.md" reason)
  problems=()
  case "$kind" in docs-only|rust-inline|runner-setup|no-behaviour) ;; *) problems+=("tdd-exempt.md: kind '$kind' is not docs-only, rust-inline, runner-setup or no-behaviour") ;; esac
  [[ ${#reason} -ge 10 ]] || problems+=("tdd-exempt.md: reason is missing or too short to judge")
  case "$cls:$kind" in
    docs-only:docs-only|bug-fix:rust-inline|bug-fix:runner-setup) ;;
    docs-only:*) problems+=("class docs-only allows only kind docs-only") ;;
    bug-fix:*) problems+=("class bug-fix needs a red test; only rust-inline or runner-setup may be exempt") ;;
    :*) problems+=("the current feature has no approved change class (review-plan.mjs current failed)") ;;
  esac
  if [[ "$kind" == docs-only ]]; then
    code=$(git diff --name-only "$base" HEAD -- . ":(exclude)$feature_rel" | grep -vE '(\.md$|^docs/|^LICENSE$)' | tr '\n' ' ' || true)
    [[ -z "$code" ]] || problems+=("kind docs-only, but files other than documentation changed: $code")
  fi
  plist=''; for p in "${problems[@]}"; do plist+="${plist:+,}\"$(story_json_escape "$p")\""; done
  st=exempt; (( ${#problems[@]} == 0 )) || st=fail
  emit "{\"phase\":\"$phase\",\"status\":\"$st\",\"tooling_tree\":\"$tree\",\"kind\":\"$(story_json_escape "$kind")\",\"class\":\"$cls\",\"reason_file\":\"$(story_json_escape "$dir/tdd-exempt.md")\",\"base\":\"$base\",\"head\":\"$head\",\"problems\":[$plist]}"
fi
[[ -n "$(story_config test_command)" ]] || emit "{\"phase\":\"$phase\",\"status\":\"unavailable\",\"tooling_tree\":\"$tree\",\"problems\":[\"test_command is not set in story-config.yml\"],\"head\":\"$head\"}"

if ! sel=$(story_select "$base" "$head" "$feature_rel") || ! story_use_selection "$sel"; then
  emit "{\"phase\":\"$phase\",\"status\":\"unavailable\",\"tooling_tree\":\"$tree\",\"problems\":[\"the suite selection of base..HEAD failed (story-suites.mjs)\"],\"head\":\"$head\"}"
fi

problems=()
check_red_exit() {
  local lane="$1" code="$2" passed="$3"
  case "$code" in
    0) problems+=("$passed") ;;
    1) ;;
    *) problems+=("$lane: unusable red evidence (exit $code, expected assertion exit 1)") ;;
  esac
}

reds='['; first=1
if [[ -s "$dir/red-commits" ]]; then
  while read -r label sha rest; do
    [[ -n "$label" ]] || continue
    [[ "$label" =~ ^(phase|fix-[0-9]+)$ && "$sha" =~ ^[0-9a-f]{40,64}$ && ( -z "$rest" || "$rest" =~ ^tooling=([0-9a-f]{40,64}|none)$ ) ]] \
      || { problems+=("red-commits: malformed line '$label $sha${rest:+ $rest}'"); continue; }
    non_test=$(story_non_test_changes "$sha^" "$sha" "$feature_rel" | tr '\n' ' ')
    code=$(story_run_tests_at "$sha" "$dir/check-red-$label.log" "")
    [[ -z "$non_test" ]] || problems+=("red commit $label ($sha) changes non-test files: $non_test")
    check_red_exit "red commit $label ($sha)" "$code" "red commit $label ($sha): tests pass, so they were not red"
    git merge-base --is-ancestor "$sha" "$head" || problems+=("red commit $label ($sha) is not in the history of HEAD")
    (( first )) || reds+=','; first=0
    reds+="{\"label\":\"$label\",\"sha\":\"$sha\",\"exit_code\":$code}"
  done < "$dir/red-commits"
else
  problems+=("no red commit recorded (red.sh) and no tdd-exempt.md")
fi
reds+=']'

mapfile -t final_tests < <(story_test_changes "$base" "$head")
# The manifests the phase changed, taken from HEAD for setup in the base and scaffold runs (D3); a final test file
# that is also a manifest stays overlaid for the tests.
story_setup_overlay=$(story_manifest_changes "$base" "$head" "$feature_rel" | grep -vxF -f <(printf '%s\n' "${final_tests[@]}") || true)
if (( ${#final_tests[@]} == 0 )); then
  problems+=("the phase changed no test file")
  vs_base=null
else
  vs_base=$(story_run_tests_at "$base" "$dir/check-final-tests-on-base.log" "$head" "${final_tests[@]}")
  check_red_exit "final tests on base" "$vs_base" "the final tests pass against the code from before the phase: they do not test the change"
fi

if [[ -f "$dir/scaffold.sha" ]]; then
  scaffold=$(tr -d '[:space:]' < "$dir/scaffold.sha")
  if (( ${#final_tests[@]} > 0 )); then
    vs_scaffold=$(story_run_tests_at "$scaffold" "$dir/check-final-tests-on-scaffold.log" "$head" "${final_tests[@]}")
    check_red_exit "final tests on scaffold" "$vs_scaffold" "the final tests pass against the scaffold (no behaviour): they do not test the change"
  fi
  git merge-base --is-ancestor "$scaffold" "$head" || problems+=("scaffold commit ($scaffold) is not in the history of HEAD")
else
  vs_scaffold=null
fi

story_setup_overlay=""
at_head=$(story_run_tests_at "$head" "$dir/check-head.log" "")
(( at_head == 0 )) || problems+=("tests fail at HEAD (exit $at_head)")

status=pass; (( ${#problems[@]} == 0 )) || status=fail
plist=''; for p in "${problems[@]}"; do plist+="${plist:+,}\"$(story_json_escape "$p")\""; done
emit "{\"phase\":\"$phase\",\"status\":\"$status\",\"class\":\"$cls\",\"tooling_tree\":\"$tree\",\"base\":\"$base\",\"head\":\"$head\",\"red_commits\":$reds,\"final_tests_on_base_exit\":$vs_base,\"final_tests_on_scaffold_exit\":${vs_scaffold:-null},\"head_exit\":$at_head,\"problems\":[$plist]}"
