#!/usr/bin/env bash
# Creates ops/NNN-<slug>/ and points Spec Kit's current feature (.specify/feature.json) at it, so the story
# workflow implements and reviews the op like a mission phase. Usage: op-new.sh <slug> [--scaffold] | op-new.sh --scaffold
# --scaffold (docs-only class): also writes op.md, spec.md, plan.md and a one-phase tasks.md from the approved triage
# record and commits them, so a docs-only op needs no planner call. Prints {"op":"ops/NNN-slug","number":N}.
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"
slug=${1:-}; mode=${2:-}
# op-new.sh --scaffold alone takes the slug from the triage record's file name (triage/NNN-<slug>.md).
if [[ "$slug" == --scaffold && -z "$mode" ]]; then
  mode=--scaffold; slug=$(basename "$(triage_latest)" .md); slug=${slug#*-}
fi
[[ "$slug" =~ ^[a-z0-9]+(-[a-z0-9]+)*$ && ${#slug} -le 48 ]] || { echo "triage: slug must be lowercase words joined by hyphens, at most 48 characters" >&2; exit 2; }
[[ -z "$mode" || "$mode" == --scaffold ]] || { echo "triage: op-new.sh <slug> [--scaffold]" >&2; exit 2; }
root=$(triage_root); cd "$root" || exit 1
"$(dirname "${BASH_SOURCE[0]}")/status.sh" >/dev/null || { echo "triage: the latest triage record is invalid" >&2; exit 1; }
rec=$(triage_latest); rec=${rec#"$root"/}
[[ "$(triage_field "$rec" decision)" == op && "$(triage_field "$rec" status)" == approved ]] || { echo "triage: the latest record is not an approved op" >&2; exit 1; }
if [[ "$mode" == --scaffold && "$(triage_field "$rec" class)" != docs-only ]]; then
  echo "triage: --scaffold is for the docs-only class only; other ops are set up by planner-pim" >&2; exit 1
fi
mkdir -p ops
max=0
for d in ops/[0-9]*-*/; do [[ -d "$d" ]] || continue; n=${d%/}; n=${n##*/}; n=${n%%-*}; n=$((10#$n)); (( n > max )) && max=$n; done
num=$(printf '%03d' $((max + 1)))
dir="ops/$num-$slug"; mkdir -p "$dir"
printf '{"feature_directory": "%s"}\n' "$dir" > .specify/feature.json
if [[ "$mode" == --scaffold ]]; then
  title=$(sed -n 's/^# Triage [0-9]*:[[:space:]]*//p' "$rec" | head -n 1)
  prompt=$(triage_field "$rec" spec_prompt)
  issues=$(triage_field "$rec" issues)
  cat > "$dir/op.md" <<OP
---
op: $num
triage: $rec
issues: $issues
class: docs-only
mode_of_work: task_execution
accountable: "$(triage_field "$rec" decided_by)"
semver: none
status: started
---

# Op $num: ${title:-$slug}

## Intent

$prompt

## Acceptance

The documentation says what the triage record asks for, and the reviewer finds it accurate against the repository.
No file outside documentation changes (tdd-check.sh verifies this for the docs-only exemption).

## Constitution principles touched

Public-repo hygiene; evidence-based acceptance.
OP
  printf '# Spec: %s\n\nScaffolded for a docs-only op from %s. Intent: %s\n' "${title:-$slug}" "$rec" "$prompt" > "$dir/spec.md"
  printf '# Plan: %s\n\nChange only documentation. Test approach: none; the phase records tdd-exempt.md with kind docs-only.\n' "${title:-$slug}" > "$dir/plan.md"
  printf '# Tasks: %s\n\n## Phase 1: %s\n\n- [ ] T001 %s\n' "${title:-$slug}" "${title:-$slug}" "$prompt" > "$dir/tasks.md"
  git add -- "$dir"
  git commit -q -s -m "docs(op): $num — ${title:-$slug} (docs-only scaffold)" -- "$dir"
fi
printf '{"op":"%s","number":%d}\n' "$dir" "$((10#$num))"
