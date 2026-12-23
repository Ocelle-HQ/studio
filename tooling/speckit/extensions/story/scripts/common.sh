#!/usr/bin/env bash
# Shared helpers for the story extension. Sourced, not executed.
set -euo pipefail

story_repo_root() { git rev-parse --show-toplevel; }

# Absolute feature directory of the current feature, from Spec Kit's own prerequisite check.
story_feature_dir() {
  local root json fd
  root=$(story_repo_root)
  json=$("$root/.specify/scripts/bash/check-prerequisites.sh" --json --require-tasks --include-tasks) || return 1
  fd=$(printf '%s' "$json" | sed -n 's/.*"FEATURE_DIR"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p')
  [[ "${fd#"$root"/}" =~ ^(specs|ops)/[0-9]{3,}-[a-z0-9]+(-[a-z0-9]+)*$ ]] || { echo "story: feature directory '$fd' is not specs/NNN-x or ops/NNN-x" >&2; return 1; }
  printf '%s' "$fd"
}

# Fails unless the argument is a phase number (the only value that ever reaches a path or a shell).
story_require_phase() {
  [[ "${1:-}" =~ ^[1-9][0-9]*$ ]] || { echo "story: phase must be a number, got '${1:-}'" >&2; exit 2; }
}

# The redaction script: every log and JSON record the story scripts write passes through it, so no sandbox path
# reaches a committed file.
story_redactor() { printf '%s/tooling/speckit/bin/redact-sandbox-paths.sh' "$(story_repo_root)"; }

# Fails, before anything is written, unless the redaction script is there and executable.
story_require_redactor() {
  local redactor
  redactor=$(story_redactor)
  [[ -x "$redactor" ]] || { echo "story: $redactor is missing; it redacts the logs this script writes" >&2; exit 2; }
}

story_json_escape() { printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g' -e 's/\t/ /g'; }

# Highest review round recorded for a phase, 0 when none.
story_latest_round() {
  local dir="$1/reviews/phase-$2" n max=0 f
  [[ -d "$dir" ]] || { echo 0; return; }
  for f in "$dir"/round-*.md; do
    [[ -e "$f" ]] || continue
    n=${f##*/round-}; n=${n%.md}
    [[ "$n" =~ ^[0-9]+$ ]] && (( n > max )) && max=$n
  done
  echo "$max"
}

# A frontmatter field of a file (first block only), quotes stripped.
story_field() {
  local v
  [[ -f "$1" ]] || return 0
  v=$(awk -v k="$2" 'NR==1 && $0=="---" {fm=1; next} fm && $0=="---" {exit} fm && index($0, k":")==1 {sub("^"k":[[:space:]]*", ""); print; exit}' "$1")
  v=${v#\"}; v=${v%\"}; printf '%s' "$v"
}

# Verdict line of a review file: approved | changes_requested | missing.
story_verdict_of() {
  local v
  [[ -f "$1" ]] || { echo missing; return; }
  v=$(story_field "$1" verdict)
  case "$v" in approved|changes_requested) echo "$v" ;; *) echo missing ;; esac
}

# Value of a key in story-config.yml (installed copy first, then the source copy), or empty.
story_config() {
  local root f v
  root=$(story_repo_root)
  for f in "$root/.specify/extensions/story/story-config.yml" "$root/tooling/speckit/extensions/story/story-config.yml"; do
    [[ -f "$f" ]] || continue
    v=$(sed -n "s/^$1:[[:space:]]*//p" "$f" | head -n 1)
    # Surrounding double quotes are YAML quoting; a value that only ends in a quote (a command whose last word is
    # quoted) keeps it.
    if [[ ${#v} -ge 2 && "$v" == \"*\" ]]; then v=${v#\"}; v=${v%\"}; fi
    printf '%s' "$v"
    return
  done
}

# Loop bound from tooling/speckit/governance/bounds.json (the one place the caps live).
story_bound() {
  node "$(story_repo_root)/tooling/speckit/bin/review-plan.mjs" bounds | sed -n "s/.*\"$1\":\([0-9]*\).*/\1/p"
}

# Files changed between two commits that are NOT test files and not under the feature's directory.
story_non_test_changes() {
  local from="$1" to="$2" feature_rel="$3" spec
  local -a specs args=()
  read -r -a specs <<< "$(story_config test_pathspec)"
  for spec in "${specs[@]}"; do
    if [[ "$spec" == ":("* ]]; then args+=(":(exclude,${spec#:(}"); else args+=(":(exclude)$spec"); fi
  done
  git diff --name-only "$from" "$to" -- . ":(exclude)$feature_rel" "${args[@]}"
}

# Test files changed between two commits that still exist at the second.
story_test_changes() {
  local -a specs
  read -r -a specs <<< "$(story_config test_pathspec)"
  git diff --name-only --diff-filter=d "$1" "$2" -- "${specs[@]}"
}

# True when the code (everything outside the evidence paths) is the same at two commits: the feature's reviews/
# directory and the run summaries are evidence about the code, not code. Tree-based, so it survives a history fold.
story_same_code() {
  local a="$1" b="$2" feature_rel="$3" kdir
  kdir=$(story_config knowledge_dir); kdir=${kdir:-knowledge/speckit-flows}
  git cat-file -e "$a^{commit}" 2>/dev/null && git cat-file -e "$b^{commit}" 2>/dev/null || return 1
  git diff --quiet "$a" "$b" -- . ":(exclude)$feature_rel/reviews" ":(exclude)$kdir/runs"
}

# The uncommitted changes (modified, staged or untracked) under the tooling the flow judges with, one porcelain line
# each; empty when the tooling is committed (FR-017, plan D1). red.sh and tdd-check.sh refuse to judge otherwise.
story_tooling_dirty() {
  git -C "$(story_repo_root)" status --porcelain -- tooling/speckit .specify/extensions/story
}

# The tree id of the committed runner (HEAD:tooling/speckit/bin), recorded with every piece of evidence.
story_tooling_tree() {
  git -C "$(story_repo_root)" rev-parse "HEAD:tooling/speckit/bin" 2>/dev/null || printf 'none'
}

# The suite selection of a commit range (plan D4, specs/014 contracts/story-suites.md): one JSON object
# {"suites":[...],"uncovered":[...],"svelte_only":[...],"shared":[...]} from story-suites.mjs, the one place the
# path-to-suite mapping lives, with the feature's own directory dropped. Usage: story_select <from> <to> [feature_rel].
# Non-zero on a git or usage error.
story_select() {
  node "$(story_repo_root)/tooling/speckit/bin/story-suites.mjs" --from "$1" --to "$2" ${3:+--feature "$3"}
}

# Makes a selection (story_select's JSON) the one every later story_run_tests_at of this script passes to the runner:
# STORY_TEST_REQUIRED (comma-separated suites), STORY_TEST_UNCOVERED and STORY_TEST_SVELTE_ONLY (newline-separated
# paths). tdd-check.sh calls it once, so every worktree of a check runs with the same selection (FR-008).
story_use_selection() {
  local -a parts
  mapfile -d '' -t parts < <(printf '%s' "$1" | node -e '
    let s = "";
    process.stdin.on("data", (c) => { s += c; }).on("end", () => {
      const j = JSON.parse(s);
      const list = (k) => { if (!Array.isArray(j[k])) throw new Error(`selection has no ${k}[]`); return j[k]; };
      process.stdout.write([list("suites").join(","), list("uncovered").join("\n"), list("svelte_only").join("\n")].map((x) => `${x}\0`).join(""));
    });
  ') || return 1
  (( ${#parts[@]} == 3 )) || return 1
  story_sel_set=1 story_sel_required=${parts[0]} story_sel_uncovered=${parts[1]} story_sel_svelte_only=${parts[2]}
}

# The manifests and lockfile a phase changed between two commits (D3): taken from HEAD for setup only in the runs of
# the final tests on base and on the scaffold. Newline-separated.
story_manifest_changes() {
  git diff --name-only --no-renames "$1" "$2" -- pnpm-lock.yaml pnpm-workspace.yaml ':(glob)**/package.json' ":(exclude)$3"
}

story_device() { stat -c %d "$1" 2>/dev/null || stat -f %d "$1"; }

# A new, empty directory for a worktree, on the main checkout's filesystem (plan D2): pnpm resolves its store per
# filesystem, so a worktree elsewhere would see an empty store. mktemp -d when that is on the same device, otherwise a
# hidden sibling of the main checkout (never inside it: Node and pnpm would find its node_modules by walking up).
# Prints the directory; exit 2 with a message on stderr when any ancestor holds node_modules, which would satisfy a
# missing package and turn an unusable run into a pass or an assertion red.
story_worktree_dir() {
  local root wt d
  root=$(story_repo_root)
  wt=$(mktemp -d) || return 2
  if [[ "$(story_device "$wt")" != "$(story_device "$root")" ]]; then
    rmdir "$wt"
    wt=$(mktemp -d "$(dirname "$root")/.story-wt.XXXXXX") || return 2
  fi
  d=$(dirname "$wt")
  while :; do
    if [[ -e "$d/node_modules" ]]; then
      rmdir "$wt"
      echo "story: unavailable: worktree location has a node_modules ancestor ($d/node_modules)" >&2
      return 2
    fi
    [[ "$d" == / || "$d" == . ]] && break
    d=$(dirname "$d")
  done
  printf '%s' "$wt"
}

# The bin targets and workspace member packages of a commit, from `cargo metadata --no-deps --offline` in a detached
# worktree of it (plan D12, FR-016: `added` of compileRed): one JSON object {"bins":[{package,name}],
# "members":[{name,dir}]}, every dir worktree-relative. Non-zero when the commit has no readable cargo workspace.
story_cargo_members() {
  local commit="$1" wt out code=0
  wt=$(story_worktree_dir 2>/dev/null) || return 1
  if ! git worktree add --quiet --detach "$wt" "$commit" >/dev/null 2>&1; then rm -rf "$wt"; return 1; fi
  out=$(cd "$wt" && cargo metadata --no-deps --offline --format-version 1 2>/dev/null | node -e '
    const path = require("node:path"); const fs = require("node:fs");
    const real = (p) => { try { return fs.realpathSync(p); } catch { return p; } };
    const wt = real(process.argv[1]);
    let s = ""; process.stdin.on("data", (c) => { s += c; }).on("end", () => {
      const m = JSON.parse(s);
      const members = new Set(m.workspace_members || []);
      const out = { bins: [], members: [] };
      for (const p of m.packages || []) {
        if (!members.has(p.id)) continue;
        const x = path.relative(wt, real(path.dirname(path.resolve(wt, String(p.manifest_path)))));
        const dir = x && !x.startsWith("..") && !path.isAbsolute(x) ? x.split(path.sep).join("/") : null;
        out.members.push({ name: p.name, dir });
        for (const t of p.targets || []) if ((t.kind || []).includes("bin")) out.bins.push({ package: p.name, name: t.name });
      }
      process.stdout.write(JSON.stringify(out));
    });
  ' "$wt") || code=$?
  git worktree remove --force "$wt" >/dev/null 2>&1 || rm -rf "$wt"
  (( code == 0 )) || return 1
  printf '%s' "$out"
}

# Runs setup and tests in a detached worktree of a commit. Prints the test exit code, or 2 if preparation or log
# capture fails. The output goes to the log through the redaction script.
# $1 commit, $2 log file, $3 optional: commit whose versions of $4.. files are checked out on top (the final tests,
# passed to the runner as STORY_TEST_OVERLAY).
# The runner and setup come from this (the main) checkout's committed tooling (STORY_TOOLING, plan D1), with the
# main checkout's pnpm version (STORY_PNPM_VERSION, D2). They run in a clean environment: every STORY_TEST_*
# variable except STORY_TEST_SUITES, and STORY_MISSING_LOG, STORY_MODULE_LOG, NODE_OPTIONS and NODE_PATH, are
# removed, so the caller's selection, test-file filters and Node preloads never reach a run (FR-009). The flow then
# sets the selection itself (story_use_selection: STORY_TEST_REQUIRED, STORY_TEST_UNCOVERED, STORY_TEST_SVELTE_ONLY).
# With story_result_file set (a path outside the worktree), the runner writes its run result file there
# (STORY_TEST_RESULT, data-model.md "Run result file"; plan D12); any earlier file of that name is removed first.
# With story_setup_overlay set (newline-separated manifests, D3) and $3 given, each of those files is taken from $3
# before setup (deleted when $3 does not have it) and named in STORY_TEST_SETUP_OVERLAY, so story-setup.sh installs
# HEAD's dependencies and then restores the run commit's files before the tests.
story_run_tests_at() {
  local commit="$1" log="$2" overlay="${3:-}" wt setup tests redactor root tooling pnpm_version
  local -a statuses
  shift 3
  redactor=$(story_redactor)
  root=$(story_repo_root)
  # Commands come from the current configuration, never from the commit being checked out: an old commit may
  # predate the test runner, and its empty test_command would make every run "pass".
  setup=$(story_config setup_command); tests=$(story_config test_command)
  [[ -n "$tests" ]] || { echo "story: test_command is not set" | "$redactor" > "$log"; echo 2; return; }
  tooling="$root/tooling/speckit/bin"
  pnpm_version=$(cd "$root" && pnpm --version 2>/dev/null) || pnpm_version=""
  wt=$(story_worktree_dir 2> >("$redactor" > "$log")) || { wait; echo 2; return; }
  set +e
  (
    while IFS= read -r v; do
      case "$v" in
        STORY_TEST_SUITES) ;;
        STORY_TEST_*|STORY_MISSING_LOG|STORY_MODULE_LOG|NODE_OPTIONS|NODE_PATH) unset "$v" ;;
      esac
    done < <(compgen -e)
    export STORY_TOOLING="$tooling" STORY_PNPM_VERSION="$pnpm_version"
    if [[ -n "${story_result_file:-}" ]]; then
      rm -f -- "$story_result_file"
      export STORY_TEST_RESULT="$story_result_file"
    fi
    if [[ -n "${story_sel_set:-}" ]]; then
      export STORY_TEST_REQUIRED="$story_sel_required" STORY_TEST_UNCOVERED="$story_sel_uncovered" \
        STORY_TEST_SVELTE_ONLY="$story_sel_svelte_only"
    fi
    git worktree add --quiet --detach "$wt" "$commit" >/dev/null || exit 2
    cd "$wt" || exit 2
    if [[ -n "$overlay" && -n "${story_setup_overlay:-}" ]]; then
      while IFS= read -r f; do
        [[ -n "$f" ]] || continue
        if git cat-file -e "$overlay:$f" 2>/dev/null; then
          git checkout --quiet "$overlay" -- "$f" || exit 2
        else
          git rm -q -f --ignore-unmatch -- "$f" >/dev/null || exit 2
        fi
      done <<< "$story_setup_overlay"
      export STORY_TEST_SETUP_OVERLAY="$story_setup_overlay"
      printf 'story: setup overlay from %s (restored after the install): %s\n' "$overlay" "$(tr '\n' ' ' <<< "$story_setup_overlay")"
    fi
    if [[ -n "$overlay" && $# -gt 0 ]]; then
      git checkout --quiet "$overlay" -- "$@" || exit 2
      export STORY_TEST_OVERLAY="$(printf '%s\n' "$@")"
    fi
    if [[ -n "$setup" ]]; then
      bash -c "$setup" || { printf 'story: setup failed (exit %d)\n' "$?" >&2; exit 2; }
    fi
    bash -c "$tests"
  ) 2>&1 | "$redactor" > "$log"
  statuses=("${PIPESTATUS[@]}")
  set -e
  git worktree remove --force "$wt" >/dev/null 2>&1 || rm -rf "$wt"
  if (( statuses[1] != 0 )); then
    printf 'story: test log redaction failed (exit %d)\n' "${statuses[1]}" >&2
    echo 2
    return
  fi
  echo "${statuses[0]}"
}

# Tab-separated "phase title open total" for every "## Phase N:" section of a tasks.md.
story_phase_table() {
  awk '
    function flush() { if (phase != "") printf "%s\t%s\t%d\t%d\n", phase, title, open, total }
    /^## Phase [0-9]+:/ {
      flush()
      phase = $3; sub(/:$/, "", phase)
      title = $0; sub(/^## Phase [0-9]+:[[:space:]]*/, "", title); gsub(/\t/, " ", title)
      open = 0; total = 0; next
    }
    /^## / { flush(); phase = ""; next }
    phase != "" && /^[[:space:]]*- \[[ xX]\] T[0-9]+/ { total++; if ($0 ~ /^[[:space:]]*- \[ \]/) open++ }
    END { flush() }
  ' "$1"
}

# Integrity of a phase's review history. Prints one problem per line, nothing when intact:
#   - round files are numbered 1..k with no gap;
#   - no review file was ever deleted, and none was changed after its commit (except by the landing redaction);
#   - no uncommitted change to a review file.
# A failed review therefore cannot disappear: deleting or rewriting it is reported, and the verdict scripts fail.
story_review_integrity() {
  local feature_rel="$1" phase="$2" dir latest k
  dir="$feature_rel/reviews/phase-$phase"
  latest=$(story_latest_round "$(story_repo_root)/$feature_rel" "$phase")
  for ((k = 1; k <= latest; k++)); do
    [[ -f "$dir/round-$k.md" ]] || echo "review round $k of phase $phase is missing (rounds must be 1..$latest)"
  done
  git log --format='%h' --diff-filter=D -- ":(glob)$dir/round-*.md" | while read -r c; do
    [[ -n "$c" ]] && echo "commit $c deleted a review file of phase $phase"
  done
  git log --format='%h %s' --diff-filter=M -- ":(glob)$dir/round-[0-9]*.md" | while read -r c s; do
    [[ -n "$c" && "$s" != "chore(landing): redact"* ]] && echo "commit $c changed a committed review file of phase $phase ($s)"
  done
  git status --porcelain -- ":(glob)$dir/round-*.md" | while read -r line; do
    [[ -n "$line" ]] && echo "uncommitted change to a review file: $line"
  done
  return 0
}
