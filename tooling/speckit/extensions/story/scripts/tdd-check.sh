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
# No retry (FR-010): every worktree runs once. A random cargo failure, such as the studio-core supervisor flake (#62),
# is reported as "fail" with the test named in the log; the operator's phase accept gate is the only acceptance.
# Rust compile-red on base (FR-016, plan D12): every run writes a result file (STORY_TEST_RESULT, outside the
# worktree). A raw exit 2 of the final tests on base counts as red (1) only when story-suites.mjs accepts it: for the
# cargo suite, compileRed (every build error an unresolved item E0425, E0412, E0433, E0599 or E0432, or rustc's
# CARGO_BIN_EXE_<name> error for a bin target cargo metadata shows at HEAD and not at base; every error in an
# overlaid file under crates/*/tests/, apps/*/src-tauri/tests/ or apps/dashboard/server/tests/; no error without a
# code or primary span; scaffold.sha present, the scaffold's own cargo suite 1 and the test binary of every target
# of an error failing there; overlaid tests of a crate the phase adds, which base does not compile, only with their
# binary failing on the scaffold), and over all suites countBase (every suite that gave 2 accepted by its own rule,
# every other 0 or 1, no result entry outside the worktree). Anything else stays 2. tdd-check.json keeps the raw
# exit as final_tests_on_base_exit and adds final_tests_on_base_counted and final_tests_on_base_reason
# (worktree-relative paths only; a path outside the worktree is shown as null). The scaffold runs before the base
# run is judged. Red commits, the scaffold and HEAD are judged by their raw exit.
# Missing relative module on base (FR-018, plan D14): moduleRed accepts a node, contract or studio-rules suite whose
# every file that gave 2 has only Node's ESM ERR_MODULE_NOT_FOUND, raised in the test file's own process (the runner's
# per-file module_errors, own_process true) for an import in an overlaid test file, of a relative or path specifier
# whose resolved file is not in the base commit and is in HEAD, with that file exit 1 on the scaffold; and, per
# mission-shell tool, the vitest logic import error of an overlaid test/logic/**/*.test.ts (importer the file
# itself, no unhandled error in the run, the file a failed assertion on the scaffold) and svelte-check's TS2307 in an
# overlaid file under packages/mission-shell/test/ (no tool-level problem, the mission-shell suite 1 on the scaffold
# and the file red there, at runtime or by a test-located diagnostic), each when one of the specifier's TypeScript
# candidates is a file in HEAD and none is in base. Since specs/032 (FR-018, plan D7) the same rule covers the browser
# tools mission-ui unit and perf and mission-shell unit and the node suite's gates tool: an overlaid test file of the
# tool whose import error's importer, joined to the tool's working directory (the package, or the root for gates), is
# the file, the browser started with no cause, the tool not timed out, an unhandled array that is empty, and the file
# a failed assertion in that tool on the scaffold. Which files exist comes from git cat-file -t (a blob) on the base,
# HEAD and scaffold commits. A bare package, an error in a source file or a child process, a module missing at HEAD,
# no scaffold or any other signal stays 2; each unusable suite is accepted by its own rule (FR-016 or FR-018), and the
# reason records each accepted rule.
# Workspace-package deep import on base (specs/032 FR-017, plan D8, kind workspace-deep): the same rule also accepts,
# from node/contract, the vitest projects of the test command and svelte-check TS2307, a bare <pkg>/<subpath> import of
# an overlaid test file when pkg is a workspace member by HEAD's pnpm-workspace.yaml and member manifests
# (story-suites.mjs's workspaceAt, read with git from the HEAD commit), its directory's package.json is in the base
# commit, and the deep target (Node's resolved file, or the TypeScript candidates) lies inside that directory, is not
# in base and is in HEAD, with the other conditions above. A package-root import, a package that is no member, a
# package absent at base or anything else stays 2.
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

# The runner's result files (STORY_TEST_RESULT, plan D12), one per run, outside every worktree; removed on exit.
results=$(mktemp -d) || emit "{\"phase\":\"$phase\",\"status\":\"unavailable\",\"tooling_tree\":\"$tree\",\"problems\":[\"no temporary directory for the run result files\"],\"head\":\"$head\"}"
trap 'rm -rf "$results"' EXIT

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
    story_result_file="$results/red-$label.json"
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
  story_result_file="$results/base.json"
  vs_base=$(story_run_tests_at "$base" "$dir/check-final-tests-on-base.log" "$head" "${final_tests[@]}")
fi

scaffold_result=""
if [[ -f "$dir/scaffold.sha" ]]; then
  scaffold=$(tr -d '[:space:]' < "$dir/scaffold.sha")
  if (( ${#final_tests[@]} > 0 )); then
    story_result_file="$results/scaffold.json"; scaffold_result=$story_result_file
    vs_scaffold=$(story_run_tests_at "$scaffold" "$dir/check-final-tests-on-scaffold.log" "$head" "${final_tests[@]}")
    check_red_exit "final tests on scaffold" "$vs_scaffold" "the final tests pass against the scaffold (no behaviour): they do not test the change"
  fi
  git merge-base --is-ancestor "$scaffold" "$head" || problems+=("scaffold commit ($scaffold) is not in the history of HEAD")
else
  vs_scaffold=null
fi

# The counted exit of the final tests on base (FR-016 and FR-018, plan D12 and D14; specs/032 FR-017): a raw 2 is judged
# by story-suites.mjs's compileRed (the cargo suite), moduleRed (node, contract, studio-rules, the vitest tools and svelte-check, with
# the workspace members at HEAD from workspaceAt) and
# countBase (every suite; O5 a) over the base and scaffold result files, the overlaid paths, the bin targets and member
# packages cargo metadata shows at HEAD and not at base, and which files exist in the base, HEAD and scaffold commits
# (git cat-file on this repository's objects, for the paths the base result file names). Every other exit counts as
# itself.
counted=$vs_base; reason=null
if [[ "$vs_base" == 2 ]]; then
  members_base=""; members_head=""
  if [[ ",$story_sel_required," == *,cargo,* ]] && node -e 'const r = JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8")); process.exit(r?.suites?.cargo?.exit === 2 ? 0 : 1)' "$results/base.json" 2>/dev/null; then
    members_base=$(story_cargo_members "$base") || members_base=""
    members_head=$(story_cargo_members "$head") || members_head=""
  fi
  # The module path goes in the environment: with node -e, argv[1] is the first argument, and story-suites.mjs runs its
  # CLI when argv[1] is the module itself.
  judged=$(STORY_JUDGE_MODULE="$root/tooling/speckit/bin/story-suites.mjs" STORY_JUDGE_OVERLAY="$(printf '%s\n' "${final_tests[@]}")" node --input-type=module -e '
    import { readFileSync } from "node:fs";
    import { pathToFileURL } from "node:url";
    import { execFileSync } from "node:child_process";
    const [baseFile, scaffoldFile, membersBase, membersHead, required, baseSha, headSha, scaffoldSha] = process.argv.slice(1);
    const { compileRed, moduleRed, countBase, workspaceAt } = await import(pathToFileURL(process.env.STORY_JUDGE_MODULE).href);
    const read = (f) => { if (!f) return null; try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };
    const parse = (s) => { try { return JSON.parse(s); } catch { return null; } };
    const base = read(baseFile);
    const scaffold = scaffoldFile ? read(scaffoldFile) : null;
    const overlaid = (process.env.STORY_JUDGE_OVERLAY ?? "").split("\n").filter(Boolean);
    const verdicts = {};
    if (base?.suites?.cargo?.exit === 2) {
      const [mb, mh] = [parse(membersBase), parse(membersHead)];
      const added = { bins: [], packages: [] };
      if (mb && mh) {
        added.bins = mh.bins.filter((b) => !mb.bins.some((x) => x.package === b.package && x.name === b.name));
        added.packages = mh.members.filter((p) => p.dir && !mb.members.some((x) => x.name === p.name && x.dir === p.dir));
      }
      verdicts.cargo = compileRed(base, scaffold, overlaid, added);
      if (!verdicts.cargo.accepted && !(mb && mh)) verdicts.cargo.reason += " (cargo metadata could not be read at base or HEAD)";
    }
    // FR-018: whether a worktree-relative path is a file in the base, HEAD or scaffold commit.
    const shas = { base: baseSha, head: headSha, scaffold: scaffoldSha };
    const seen = new Map();
    const existsAt = (commit, p) => {
      const sha = shas[commit];
      if (!/^[0-9a-f]{40,64}$/.test(sha ?? "") || typeof p !== "string" || p === "" || p.startsWith("/") || p.split("/").includes("..")) return false;
      const key = `${sha}:${p}`;
      if (!seen.has(key)) {
        let type = "";
        try { type = execFileSync("git", ["cat-file", "-t", key], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { type = ""; }
        seen.set(key, type === "blob");
      }
      return seen.get(key);
    };
    // specs/032 FR-017: the workspace members at the HEAD commit (null when unreadable: no bare import counts).
    const workspace = typeof workspaceAt === "function" ? workspaceAt(headSha) : null;
    Object.assign(verdicts, moduleRed(base, scaffold, overlaid, existsAt, workspace));
    const missing = required.split(",").filter((s) => s && base?.suites && !base.suites[s]);
    const res = missing.length
      ? { exit: 2, reasons: [`the base run result file has no entry for the selected suite(s) ${missing.join(", ")}`] }
      : countBase(base, scaffold, verdicts);
    process.stdout.write(`${res.exit}\n${JSON.stringify(res.reasons.join("; "))}\n`);
  ' "$results/base.json" "$scaffold_result" "$members_base" "$members_head" "$story_sel_required" "$base" "$head" "${scaffold_result:+$scaffold}") || judged=""
  if [[ "$judged" =~ ^[12]$'\n'\" ]]; then
    counted=${judged%%$'\n'*}; reason=${judged#*$'\n'}
  else
    counted=2; reason='"the count of the final-tests-on-base run failed (story-suites.mjs)"'
  fi
fi
if [[ "$vs_base" != null ]]; then
  case "$counted" in
    0) problems+=("the final tests pass against the code from before the phase: they do not test the change") ;;
    1) ;;
    *) problems+=("final tests on base: unusable red evidence (exit $counted, expected assertion exit 1)$([[ "$reason" == null ]] || printf ': %s' "$(node -e 'process.stdout.write(JSON.parse(process.argv[1]))' "$reason")")") ;;
  esac
fi

story_setup_overlay=""
story_result_file="$results/head.json"
at_head=$(story_run_tests_at "$head" "$dir/check-head.log" "")
story_result_file=""
(( at_head == 0 )) || problems+=("tests fail at HEAD (exit $at_head)")

status=pass; (( ${#problems[@]} == 0 )) || status=fail
plist=''; for p in "${problems[@]}"; do plist+="${plist:+,}\"$(story_json_escape "$p")\""; done
emit "{\"phase\":\"$phase\",\"status\":\"$status\",\"class\":\"$cls\",\"tooling_tree\":\"$tree\",\"base\":\"$base\",\"head\":\"$head\",\"red_commits\":$reds,\"final_tests_on_base_exit\":$vs_base,\"final_tests_on_base_counted\":$counted,\"final_tests_on_base_reason\":$reason,\"final_tests_on_scaffold_exit\":${vs_scaffold:-null},\"head_exit\":$at_head,\"problems\":[$plist]}"
