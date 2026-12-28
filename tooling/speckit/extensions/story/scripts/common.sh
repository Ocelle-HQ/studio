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
    v=${v#\"}; v=${v%\"}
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

# True when the code is the same at two commits outside the review-only paths. Usage: story_same_code A B <feature>
# Review-only paths are evidence about the code, not code: the feature's reviews/ directory, the knowledge run
# directory (runs/ under knowledge_dir) and gate rows appended to the feature's approvals.md (story_gate_rows_only).
# One-way: A is the reference commit (the commit the evidence was written for, or the reviewed commit) and B the commit
# judged against it; gate rows may be added from A to B, never removed. So every caller passes the reference first
# (units.sh: the round's head, then the tdd-check.json head; verdict.sh: the round's base or head, then the phase base
# or end). Tree-based, so it survives a history fold. Any error means different. The node counterpart, which applies
# the same rule, is sameArchitectureContent in tooling/speckit/bin/architecture-evidence.mjs (spec 026).
story_same_code() {
  local a="$1" b="$2" feature_rel="$3" kdir
  kdir=$(story_config knowledge_dir); kdir=${kdir:-knowledge/speckit-flows}
  git cat-file -e "$a^{commit}" 2>/dev/null && git cat-file -e "$b^{commit}" 2>/dev/null || return 1
  git diff --quiet "$a" "$b" -- . ":(exclude)$feature_rel/reviews" ":(exclude)$kdir/runs" ":(exclude)$feature_rel/approvals.md" || return 1
  git diff --quiet "$a" "$b" -- "$feature_rel/approvals.md" && return 0
  story_gate_rows_only "$a" "$b" "$feature_rel/approvals.md" || return 1
}

# True only when the approvals file P (relative to the root) changed from commit A to commit B by complete gate rows
# appended at its end (spec 026 data-model.md, Gate-only change): P is mode 100644 at both, A's file is empty or ends in
# LF, B's file is A's bytes followed by a suffix that ends in LF, holds no NUL, and whose every line is a gate row as
# record-gate.sh writes it, with a HEAD as long as the repository's object format makes it. Usage:
# story_gate_rows_only A B P. Bytes are matched under LC_ALL=C. It runs in a subshell whose EXIT trap removes its
# temporary directory (a RETURN trap would outlive the function in bash and fire in the callers). Any error: false.
story_gate_rows_only() (
  export LC_ALL=C
  local a=$1 b=$2 p=$3 tmp ma mb la lb fmt h ctl re line g c n lead
  tmp=$(mktemp -d) || exit 1
  trap 'rm -rf -- "$tmp"' EXIT
  ma=$(git ls-tree --full-tree "$a" -- "$p") && mb=$(git ls-tree --full-tree "$b" -- "$p") || exit 1
  [[ "$ma" == "100644 blob "* && "$mb" == "100644 blob "* ]] || exit 1
  git cat-file blob "$a:$p" > "$tmp/a" && git cat-file blob "$b:$p" > "$tmp/b" || exit 1
  la=$(wc -c < "$tmp/a") && lb=$(wc -c < "$tmp/b") || exit 1
  la=${la//[[:space:]]/}; lb=${lb//[[:space:]]/}
  [[ "$la" =~ ^[0-9]+$ && "$lb" =~ ^[0-9]+$ ]] && (( lb > la )) || exit 1
  if (( la > 0 )); then
    [[ "$(tail -c 1 "$tmp/a" | od -An -tx1 | tr -d ' \n')" == 0a ]] || exit 1
    cmp -s -n "$la" "$tmp/a" "$tmp/b" || exit 1
  fi
  tail -c +"$(( la + 1 ))" "$tmp/b" > "$tmp/s" || exit 1
  [[ "$(tail -c 1 "$tmp/s" | od -An -tx1 | tr -d ' \n')" == 0a ]] || exit 1
  tr -d '\000' < "$tmp/s" | cmp -s - "$tmp/s" || exit 1
  fmt=$(git rev-parse --show-object-format 2>/dev/null) || exit 1
  case "$fmt" in sha1) h=40 ;; sha256) h=64 ;; *) exit 1 ;; esac
  # The control bytes 0x01-0x1F and 0x7F. A bash string cannot hold NUL (an escape for it would end the string),
  # so NUL is refused by the tr check above instead.
  ctl=$'\001-\037\177'
  re='^\| ([0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])T([01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]Z) \| ([a-z0-9]+(-[a-z0-9]+)*) \| ([a-z]+(-[a-z]+)*) \| human:([A-Za-z0-9._-]{1,64}) \| ([0-9a-f]{'"$h"'}) \| ([^|'"$ctl"']+) \|$'
  while IFS= read -r line; do
    [[ "$line" =~ $re ]] || exit 1
    g=${BASH_REMATCH[5]}; c=${BASH_REMATCH[7]}; n=${BASH_REMATCH[11]}
    (( ${#g} <= 40 && ${#c} <= 24 && ${#n} <= 1200 )) && [[ "$g" != architecture ]] || exit 1
    lead=$(printf '%s' "$n" | tr -d '\200-\277' | wc -c) || exit 1
    (( ${lead//[[:space:]]/} <= 200 )) || exit 1
  done < "$tmp/s"
  exit 0
)

# Runs setup and tests in a detached worktree of a commit. Prints the test exit code, or 2 if preparation or log
# capture fails. The output goes to the log through the redaction script.
# $1 commit, $2 log file, $3 optional: commit whose versions of $4.. files are checked out on top.
story_run_tests_at() {
  local commit="$1" log="$2" overlay="${3:-}" wt setup tests redactor
  local -a statuses
  shift 3
  redactor=$(story_redactor)
  # Commands come from the current configuration, never from the commit being checked out: an old commit may
  # predate the test runner, and its empty test_command would make every run "pass".
  setup=$(story_config setup_command); tests=$(story_config test_command)
  [[ -n "$tests" ]] || { echo "story: test_command is not set" | "$redactor" > "$log"; echo 2; return; }
  wt=$(mktemp -d)
  set +e
  (
    git worktree add --quiet --detach "$wt" "$commit" >/dev/null || exit 2
    cd "$wt" || exit 2
    if [[ -n "$overlay" && $# -gt 0 ]]; then
      git checkout --quiet "$overlay" -- "$@" || exit 2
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

# Architect Andy (plan D1, D6 and its amendment). The validator is tooling/speckit/bin/architecture-evidence.mjs, the
# program architecture-check.sh runs; it is called here with this feature's directory, so the receipts judged are
# always those of the feature whose reviews are judged.
story_andy() { node "$(story_repo_root)/tooling/speckit/bin/architecture-evidence.mjs" "$@"; }

# Prints yes or no: does the feature ($1, relative) have Architect Andy? Fails when that cannot be decided.
story_andy_applies() {
  local out
  out=$(story_andy required "$1" 2>/dev/null) || return 1
  case "$out" in
    '{"applicable":true}') echo yes ;;
    '{"applicable":false}') echo no ;;
    *) return 1 ;;
  esac
}

# Runs `phase-status <phase> --head <head>` for feature $1, phase $2, head $3. Sets andy_code (exit code), andy_out
# (the status JSON, empty for a refusal) and andy_err (the first stderr line, without the program's prefix).
story_andy_status() {
  local errf
  errf=$(mktemp)
  andy_code=0
  andy_out=$(story_andy phase-status "$1" "$2" --head "$3" 2> "$errf") || andy_code=$?
  andy_err=$(head -n 1 "$errf"); andy_err=${andy_err#architecture-evidence: }
  rm -f -- "$errf"
}

# A string field of a one-line JSON object ($1), or empty.
story_json_string() { sed -n "s/.*\"$2\":\"\([^\"]*\)\".*/\1/p" <<< "$1" | head -n 1; }

# The ids of the blocking findings of receipt $1 that the status JSON $2 does not list as overruled, one per line.
story_andy_blocking_ids() {
  node -e '
    const fs = require("node:fs");
    const receipt = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
    const overruled = JSON.parse(process.argv[2]).overruled ?? [];
    for (const f of receipt.findings) if (f.severity === "blocking" && !overruled.includes(f.id)) console.log(f.id);
  ' "$1" "$2"
}

# Andy problems of a phase review round (plan D6 and its amendment), one per line; empty when it is fine.
# $1 feature (relative), $2 phase, $3 round file, $4 its verdict, $5 its reviewer, $6 its head.
#   - A reviewer-renata round binds architecture_receipt and architecture_digest; phase-status --head <its head> must
#     print that receipt and digest. A blocking receipt (exit 2 with the status JSON) is accepted only when the round
#     is not approved, and the round has one blocking row per blocking ARCH id that is not overruled. An operator
#     decision still due (exit 4), a stale, missing or invalid receipt is a problem.
#   - An operator round binds nothing; an approved one needs phase-status --head <its head> to exit 0.
story_andy_round_problems() {
  local feature_rel=$1 phase=$2 file=$3 verdict=$4 rv=$5 head=$6 dir ar ad jfile jdigest id
  dir="$feature_rel/reviews/phase-$phase"
  if [[ "$rv" == reviewer-renata ]]; then
    ar=$(story_field "$file" architecture_receipt); ad=$(story_field "$file" architecture_digest)
    [[ "$ar" =~ ^architecture-[1-9][0-9]*\.json$ ]] || { echo "$file: architecture_receipt '$ar' is missing or not architecture-J.json (Architect Andy feature)"; return 0; }
    [[ "$ad" =~ ^sha256:[0-9a-f]{64}$ ]] || { echo "$file: architecture_digest '$ad' is missing or not sha256:<hex> (Architect Andy feature)"; return 0; }
    [[ "$head" =~ ^[0-9a-f]{7,64}$ ]] || return 0
    story_andy_status "$feature_rel" "$phase" "$head"
    if [[ -z "$andy_out" ]]; then
      echo "$file: architecture receipt $ar is not usable for the round's head $head: $andy_err"
      return 0
    fi
    jfile=$(story_json_string "$andy_out" file); jdigest=$(story_json_string "$andy_out" digest)
    if [[ "$jfile" != "$dir/$ar" ]]; then
      echo "$file: binds architecture_receipt $ar, but phase-status --head $head judges ${jfile##*/}"
      return 0
    fi
    [[ "$jdigest" == "$ad" ]] || echo "$file: architecture_digest $ad is not the committed digest of $ar ($jdigest)"
    case "$andy_code" in
      0) ;;
      4) echo "$file: $ar needs an operator architecture decision first ($andy_err)" ;;
      *) [[ "$verdict" != approved ]] || echo "$file: approved with a blocking architecture receipt $ar ($andy_err)" ;;
    esac
    while IFS= read -r id; do
      [[ "$id" =~ ^ARCH-[0-9]+$ ]] || continue
      grep -qE "^\|[[:space:]]*$id[[:space:]]*\|[[:space:]]*blocking[[:space:]]*\|" "$file" \
        || echo "$file: blocking architecture finding $id of $ar has no blocking row"
    done < <(story_andy_blocking_ids "$jfile" "$andy_out")
  elif [[ "$verdict" == approved ]]; then
    story_andy_status "$feature_rel" "$phase" "$head"
    (( andy_code == 0 )) || echo "$file: an approved operator round needs a clean architecture receipt current for its head $head: $andy_err"
  fi
  return 0
}
