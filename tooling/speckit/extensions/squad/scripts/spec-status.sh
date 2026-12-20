#!/usr/bin/env bash
# Latest spec check (reviews/spec/check-K.md) as JSON:
#   {"ok":..,"check":k,"cap":3,"verdict":"clean|issues|missing|invalid","fresh":..,"blocking":n,"operator_questions":q,
#    "fix_allowed":..,"file":"...","problems":[..]}
# fix_allowed is blocking > 0 and k below the cap: the loop's decision, from the script. Exit 1 on missing or invalid
# evidence; with --final also on a stale report (spec.md changed after the check).
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"
squad_evidence spec-status "$@"
