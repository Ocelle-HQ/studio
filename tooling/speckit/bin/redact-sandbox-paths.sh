#!/usr/bin/env bash
# Redacts machine paths from logs and records before they are committed (constitution: public-repo hygiene).
#   redact-sandbox-paths.sh                       stdin to stdout
#   redact-sandbox-paths.sh --in-place <file>...  rewrites each file (no backup)
#   redact-sandbox-paths.sh --verify <rev>        checks that <rev> changes files only by this redaction
#   redact-sandbox-paths.sh --verify <from>..<to> checks that range
# Only the matched prefix changes, in this order: the checkout root of the current repository (from git) becomes
# <repo>; a temporary worktree or scratch directory under the system temp root becomes <tmp>; any user home (the
# root account's home, a Linux home directory or a macOS Users directory) followed by a path character becomes
# <home>/. The character before the path is kept; every other byte, the lines and their order stay. Each
# substitution repeats until the line holds no match. This source writes each prefix with a group after its leading
# slash, so it holds no line that the hygiene gate's path rules match.
# --verify proves a commit is only this redaction: each file of `git diff --raw --no-renames` must be a modified
# regular file, with the same mode on both sides, whose new blob is byte for byte this program run over its old blob.
# It exits 0 with a summary, 1 with one finding per file, and 2 with a cause. It reads git objects only.
set -euo pipefail
export LC_ALL=C

usage() { echo "usage: redact-sandbox-paths.sh [--in-place <file>... | --verify <rev> | --verify <from>..<to>]" >&2; exit 2; }

before='(^|[^A-Za-z0-9._~-])'
repo=$(git rev-parse --show-toplevel 2>/dev/null || true)
repo_rule=""
if [[ -n "$repo" && "$repo" =~ ^/[A-Za-z0-9._/-]+$ ]]; then
  # The checkout root as a literal (its dots escaped), only when no path-name character follows it.
  esc=$(printf '%s' "$repo" | sed -e 's/[.]/[.]/g')
  repo_rule=":repo
s#${before}${esc}([^A-Za-z0-9._-]|\$)#\\1<repo>\\2#
t repo"
fi
program="
${repo_rule}
:tmp
s#${before}/(tmp)/[A-Za-z0-9._-]+#\\1<tmp>#
t tmp
:home
s#${before}/(root|home/[A-Za-z0-9._-]+|Users/[A-Za-z0-9._-]+)/([A-Za-z0-9._-])#\\1<home>/\\3#
t home
"

verify_fail() { echo "redact-sandbox-paths: verify: $1" >&2; exit 2; }
verify_commit() { git rev-parse --verify --quiet "$1^{commit}" > /dev/null || verify_fail "$1 is not a commit"; }
verify_finding() { echo "redact-sandbox-paths: verify: $1: $2"; findings=$((findings + 1)); }

verify() {
  [[ $# -eq 1 ]] || verify_fail "takes exactly one argument, <rev> or <from>..<to>"
  local err code=0 from to
  err=$(git rev-parse --git-dir 2>&1 > /dev/null) || verify_fail "${err%%$'\n'*}"
  if [[ "$1" == *..* ]]; then
    from=${1%%..*}; to=${1#*..}
    verify_commit "$from"; verify_commit "$to"
  else
    to=$1; from="$1^1"
    verify_commit "$to"
    git rev-parse --verify --quiet "$from^{commit}" > /dev/null || verify_fail "$to has no parent"
  fi
  err=$(git diff --quiet --no-renames "$from" "$to" 2>&1 > /dev/null) || code=$?
  case $code in
    0) verify_fail "no change in $from..$to" ;;
    1) ;;
    *) verify_fail "${err%%$'\n'*}" ;;
  esac
  local entries=()
  mapfile -d '' entries < <(git diff --raw --no-renames -z "$from" "$to")
  local findings=0 files=0 i path old_mode new_mode status
  for (( i = 0; i + 1 < ${#entries[@]}; i += 2 )); do
    path=${entries[i+1]}; files=$((files + 1))
    read -r old_mode new_mode _ _ status <<< "${entries[i]#:}"
    case "$status" in
      A) verify_finding "$path" added; continue ;;
      D) verify_finding "$path" deleted; continue ;;
    esac
    if [[ "$old_mode" != "$new_mode" ]]; then verify_finding "$path" "mode changed"; continue; fi
    if [[ "$new_mode" != 100644 && "$new_mode" != 100755 ]]; then verify_finding "$path" "not a regular file"; continue; fi
    cmp -s <(git cat-file blob "$from:$path" | sed -E -e "$program") <(git cat-file blob "$to:$path") \
      || verify_finding "$path" "not the redaction of its old content"
  done
  (( findings == 0 )) || exit 1
  echo "redact-sandbox-paths: verify: $files files changed, each only by the redaction"
}

case "${1:-}" in
  "") [[ $# -eq 0 ]] || usage; exec sed -E -e "$program" ;;
  --in-place) shift; [[ $# -gt 0 ]] || usage; exec sed -E -i -e "$program" -- "$@" ;;
  --verify) shift; verify "$@" ;;
  *) usage ;;
esac
