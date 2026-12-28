#!/usr/bin/env bash
# Checks that a delegated role touched only the files it may. Usage: scope-check.sh <role> <base-sha>
# Looks at commits since <base-sha> plus staged, unstaged and untracked changes. A path is in scope when it matches
# one of the role's allowed patterns and none of its denied patterns. No role may write an operator architecture
# decision record or a feature's approvals.md: both are operator records, written only by record-gate.sh (the squash
# role, which checks the orchestrator's own gated landing branch, may write the landed feature's approvals.md). Prints
#   {"role":"...","ok":true|false,"outside":["path", ...]}
# Exit 0 allows the step, 1 rejects paths outside its scope, and 2 means the check could not run.
set -euo pipefail
role=${1:-}; base=${2:-}
F='specs/*'; O='ops/*'
# Evidence that only its own role writes: review verdicts, operator records and the red/green anchors. The routing
# record (route.json) is written only by the orchestrator's route.sh, so the implement role may not write it either.
verdicts="$F/reviews/phase-*/round-[0-9].md $F/reviews/phase-*/round-[0-9][0-9].md $O/reviews/phase-*/round-[0-9].md $O/reviews/phase-*/round-[0-9][0-9].md"
anchors="*/reviews/phase-*/base.sha */reviews/phase-*/scaffold.sha */reviews/phase-*/red-commits */reviews/phase-*/tdd-exempt.md */reviews/phase-*/round-*-fixes.md */reviews/phase-*/route.json"
route_record="*/reviews/phase-*/route.json"
# The landing record (reviews/landing.json) is written by the orchestrator in /ocelle-land, never by the implement role.
landing_record="*/reviews/landing.json"
# Architect Andy (plan D8): only role architecture writes a receipt. Brace expansion does not happen in [[ == ]], so
# every glob is spelled out. No role may write an operator architecture decision record: only record-gate.sh creates
# one (plan D11), so its glob is in operator and in the denied list of every role.
receipts="$F/reviews/execution/architecture-*.json $F/reviews/phase-*/architecture-*.json $F/reviews/landing/architecture-*.json $O/reviews/execution/architecture-*.json $O/reviews/phase-*/architecture-*.json $O/reviews/landing/architecture-*.json"
decisions="*/reviews/*/architecture-*-decision.md"
# approvals.md is an operator record too (spec 026 FR-011, plan D10): only record-gate.sh, run by the orchestrator
# between delegations, appends gate rows to it, and the freshness comparison treats appended gate rows as review-only
# on that premise. So it is in operator and in the denied list of every delegated role; squash is the orchestrator's
# own gated branch and keeps its exact $fd/approvals.md allowance. The glob matches approvals.md at any
# depth ([[ == ]] lets * cross /), wider than specs/NNN-x and ops/NNN-x on purpose: a wider match fails closed.
approvals="*/approvals.md"
operator="*/operator-accepted.md triage/* $decisions $approvals"
declare -A allowed=(
  [triage]='triage/*'
  [review]="$F/reviews/phase-* $O/reviews/phase-*"
  [landing]="$F/reviews/landing/* $O/reviews/landing/* triage/*-landing-*.md"
  [spec-check]="$F/reviews/spec/check-[0-9].md $F/reviews/spec/check-[0-9][0-9].md"
  [analyze]="$F/analysis-report.md $O/analysis-report.md"
  [lens]="$F/reviews/plan/round-*/lens-*.json"
  [refute]="$F/reviews/plan/round-*/lens-*.json $F/reviews/plan/round-*/refute.md"
  [verify]="$F/reviews/plan/round-*/verify-*.md"
  [planner]="$F $O"
  [implement]='*'
  # squash: the landed feature's landing record and approvals.md only; the feature is resolved below.
  [squash]=''
  [scorecard]='docs/governance/profile-scorecard.md docs/governance/remote-signals.json docs/governance/scorecard-approvals.md'
  [architecture]="$receipts"
)
declare -A denied=(
  [triage]="$decisions $approvals"
  [review]="$anchors */operator-accepted.md $receipts $decisions $approvals"
  [landing]="$receipts $decisions $approvals"
  [spec-check]="$decisions $approvals"
  [analyze]="$decisions $approvals"
  [lens]="$decisions $approvals"
  [refute]="$decisions $approvals"
  [verify]="$decisions $approvals"
  [planner]="$receipts $verdicts $operator */reviews/plan/round-*/lens-*.json */reviews/plan/round-*/refute.md */reviews/plan/round-*/verify-*.md */reviews/plan/round-*/input.json */reviews/spec/check-[0-9].md */reviews/spec/check-[0-9][0-9].md */reviews/phase-*"
  [squash]="$decisions"
  [scorecard]="$decisions $approvals"
  [implement]="$receipts $verdicts $operator $route_record $landing_record */reviews/plan/* */reviews/spec/* */reviews/landing/* */analysis-report.md */reviews/phase-*/tdd-check.json .specify/memory/constitution.md"
  [architecture]="$decisions $approvals"
)
[[ -n "$role" && -n "${allowed[$role]+x}" ]] || { echo "scope-check: role must be one of: ${!allowed[*]}" >&2; exit 2; }
[[ "$base" =~ ^[0-9a-f]{7,64}$ ]] && git cat-file -e "$base^{commit}" 2>/dev/null || { echo "scope-check: base must be a commit sha" >&2; exit 2; }
root=$(git rev-parse --show-toplevel) && cd "$root" || exit 2
if [[ "$role" == squash ]]; then
  # The feature as record-gate.sh resolves it: SPECIFY_FEATURE_DIRECTORY, else .specify/feature.json.
  fd=${SPECIFY_FEATURE_DIRECTORY:-$(sed -n 's/.*"feature_directory"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' .specify/feature.json 2>/dev/null)}
  fd=${fd#"$root"/}
  [[ "$fd" =~ ^(specs|ops)/[0-9]{3,}-[a-z0-9]+(-[a-z0-9]+)*$ ]] || { echo "scope-check: the squash role needs the landed feature (SPECIFY_FEATURE_DIRECTORY or .specify/feature.json)" >&2; exit 2; }
  allowed[squash]="$fd/reviews/landing.json $fd/approvals.md"
fi
git merge-base --is-ancestor "$base" HEAD || { echo "scope-check: base is not an ancestor of HEAD" >&2; exit 2; }
paths=$(mktemp) || exit 2
trap 'rm -f -- "$paths"' EXIT
# Read exact paths, including both sides of a rename. Check the index and the worktree separately.
git log --format= --diff-merges=first-parent --no-renames --name-only -z "$base..HEAD" -- > "$paths" &&
  git diff --cached --no-renames --name-only -z -- >> "$paths" &&
  git diff --no-renames --name-only -z -- >> "$paths" &&
  git ls-files --others --exclude-standard -z -- >> "$paths" || exit 2
read -r -a pats <<< "${allowed[$role]}"
read -r -a nots <<< "${denied[$role]}"
outside=()
while IFS= read -r -d '' f; do
  ok=false
  # shellcheck disable=SC2053  # the patterns are globs on purpose
  for p in "${pats[@]}"; do [[ "$f" == $p ]] && { ok=true; break; }; done
  # shellcheck disable=SC2053
  if $ok; then for p in "${nots[@]}"; do [[ "$f" == $p ]] && { ok=false; break; }; done; fi
  $ok || outside+=("$f")
done < "$paths"
printf '%s\0' "${outside[@]}" | node -e '
  const outside = [...new Set(require("node:fs").readFileSync(0, "utf8").split("\0").filter(Boolean))].sort();
  console.log(JSON.stringify({ role: process.argv[1], ok: outside.length === 0, outside }));
' "$role" || exit 2
(( ${#outside[@]} == 0 ))
