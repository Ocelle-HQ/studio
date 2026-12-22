#!/usr/bin/env bash
# Records an operator decision at a gate of the flow and commits it alone.
# Usage: record-gate.sh [--approvals docs/governance/<name>-approvals.md] <gate> <choice> [note]
#   gate    lower-case words with hyphens (op, spec, plan, tasks, feature, fold-phase-2, land, ...)
#   choice  the option the operator chose (approve, reject, accept, more-rounds, decided, ...)
# Appends a row to <current feature>/approvals.md: time, gate, choice, operator, HEAD, note. The operator id comes from
# STUDIO_OPERATOR or `git config studio.operator`, never git's user.name; without one the script refuses. The
# orchestrator runs it only right after the operator answered; .claude/settings.json makes every call ask the human.
# --approvals <file>: a gate that concerns no feature (the scorecard gate) writes its row to that file instead,
# created with the same header on first use, and commits only it. The file must match
# docs/governance/<name>-approvals.md (lower-case words joined by hyphens); the current feature is not looked up.
set -euo pipefail
approvals=""
if [[ "${1:-}" == --approvals ]]; then
  approvals=${2-}
  [[ "$approvals" =~ ^docs/governance/[a-z0-9]+(-[a-z0-9]+)*-approvals\.md$ ]] || { echo "record-gate: --approvals must name docs/governance/<name>-approvals.md" >&2; exit 2; }
  shift 2
fi
gate=${1:-}; choice=${2:-}; note=${3:-}
[[ "$gate" =~ ^[a-z0-9]+(-[a-z0-9]+)*$ && ${#gate} -le 40 ]] || { echo "record-gate: gate must be lower-case words joined by hyphens" >&2; exit 2; }
[[ "$choice" =~ ^[a-z]+(-[a-z]+)*$ && ${#choice} -le 24 ]] || { echo "record-gate: choice must be lower-case words joined by hyphens" >&2; exit 2; }
[[ ${#note} -le 200 && "$note" != *'|'* && "$note" != *$'\n'* ]] || { echo "record-gate: note must be one line, at most 200 characters, without |" >&2; exit 2; }
who=${STUDIO_OPERATOR:-$(git config studio.operator || true)}
[[ "$who" =~ ^[A-Za-z0-9._-]{1,64}$ ]] || { echo "set the operator id: git config studio.operator <id> (or STUDIO_OPERATOR)" >&2; exit 1; }
root=$(git rev-parse --show-toplevel); cd "$root"
if [[ -n "$approvals" ]]; then
  f=$approvals; mkdir -p "$(dirname "$f")"
else
  fd=${SPECIFY_FEATURE_DIRECTORY:-$(sed -n 's/.*"feature_directory"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' .specify/feature.json 2>/dev/null)}
  fd=${fd#"$root"/}
  [[ "$fd" =~ ^(specs|ops)/[0-9]{3,}-[a-z0-9]+(-[a-z0-9]+)*$ && -d "$fd" ]] || { echo "record-gate: no current feature (specs/NNN-x or ops/NNN-x)" >&2; exit 1; }
  f="$fd/approvals.md"
fi
[[ -f "$f" ]] || printf '# Operator decisions\n\nRecorded by tooling/speckit/bin/record-gate.sh; one row per gate answer.\n\n| At | Gate | Choice | Operator | HEAD | Note |\n|---|---|---|---|---|---|\n' > "$f"
printf '| %s | %s | %s | human:%s | %s | %s |\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$gate" "$choice" "$who" "$(git rev-parse HEAD)" "${note:--}" >> "$f"
git add -- "$f"
git commit -q -s -m "docs(gate): $gate $choice by the operator" -- "$f"
if [[ -n "$approvals" ]]; then
  printf '{"approvals":"%s","gate":"%s","choice":"%s"}\n' "$f" "$gate" "$choice"
else
  printf '{"feature":"%s","gate":"%s","choice":"%s"}\n' "$fd" "$gate" "$choice"
fi
