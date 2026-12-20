#!/usr/bin/env bash
# Claude Code PreToolUse hook for Bash. Reads the tool call as JSON on stdin. Blocks (exit 2, reason on stderr):
#   - any git commit with --no-verify, or one that turns sign-off off (--no-signoff);
#   - any git push to main, and any merge through gh (agents never merge; the operator does);
#   - a git commit while code is changed (anything outside the governance paths below) unless the current feature or
#     op is linked to an approved triage record (constitution: no code change without one).
# The current feature is SPECIFY_FEATURE_DIRECTORY or .specify/feature.json; its link is <feature>/triage.ref (a
# mission) or the "triage:" field of <feature>/op.md (an op). Everything else passes untouched. A guard, not a
# sandbox: it reads the command text, so it stops mistakes and shortcuts, not a determined adversary.
set -uo pipefail
input=$(cat)
if [[ "$input" == *"gh pr merge"* || "$input" == *"gh api"*"/merge"* ]]; then
  echo "Blocked: agents never merge; the operator merges (constitution)." >&2; exit 2
fi
if [[ "$input" == *"git push"* ]] && grep -qE 'git push[^"]*([[:space:]]|:)(refs/heads/)?main([[:space:]"]|$)' <<< "$input"; then
  echo "Blocked: no push to main; push the feature branch and open a pull request." >&2; exit 2
fi
[[ "$input" == *"git commit"* || "$input" == *"git -c"*"commit"* ]] || exit 0
root=$(git rev-parse --show-toplevel 2>/dev/null) || exit 0
cd "$root" || exit 0
if [[ "$input" == *"--no-verify"* || "$input" == *"--no-signoff"* ]]; then
  echo "Blocked: git commit --no-verify / --no-signoff skips the repository's checks or the DCO sign-off." >&2; exit 2
fi
mapfile -t changed < <({ git diff --name-only HEAD 2>/dev/null; git diff --cached --name-only; git ls-files --others --exclude-standard; } | sort -u)
code=()
for f in "${changed[@]}"; do
  [[ -n "$f" ]] || continue
  case "$f" in
    specs/*|ops/*|triage/*|knowledge/*|docs/*|*.md|LICENSE*|.gitignore) ;;
    *) code+=("$f") ;;
  esac
done
(( ${#code[@]} == 0 )) && exit 0
# Bootstrap: the triage link is required once the governance has landed, i.e. once the constitution exists at the
# branch's merge base with origin/main. The pull request that introduces this flow cannot link to a triage flow that
# does not exist yet; it is approved by the operator on the pull request. Without an origin/main ref the guard applies.
if mb=$(git merge-base HEAD origin/main 2>/dev/null) && ! git cat-file -e "$mb:.specify/memory/constitution.md" 2>/dev/null; then
  exit 0
fi
fd=${SPECIFY_FEATURE_DIRECTORY:-$(sed -n 's/.*"feature_directory"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' .specify/feature.json 2>/dev/null)}
fd=${fd#"$root"/}
ref=""
[[ "$fd" =~ ^(specs|ops)/[0-9]{3,}-[a-z0-9-]+$ ]] || fd=""
[[ -n "$fd" && -f "$fd/triage.ref" ]] && ref=$(tr -d '[:space:]' < "$fd/triage.ref")
[[ -z "$ref" && -n "$fd" && -f "$fd/op.md" ]] && ref=$(sed -n 's/^triage:[[:space:]]*"\{0,1\}\([^"]*\)"\{0,1\}[[:space:]]*$/\1/p' "$fd/op.md" | head -n 1)
status=""
[[ "$ref" =~ ^triage/[0-9]{3,}-[a-z0-9-]+\.md$ && -f "$ref" ]] && status=$(awk 'NR==1&&$0=="---"{f=1;next} f&&$0=="---"{exit} f&&/^status:/{sub(/^status:[[:space:]]*/,"");print;exit}' "$ref")
if [[ "$status" != approved ]]; then
  echo "Blocked: this commit changes code (${code[*]:0:5}) but the current feature (${fd:-none}) is not linked to an approved triage record (${ref:-no triage.ref or op.md triage field}). Run /studio-run first; see docs/development-workflow.md." >&2
  exit 2
fi
exit 0
