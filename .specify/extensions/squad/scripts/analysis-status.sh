#!/usr/bin/env bash
# analysis-report.md as JSON: {"ok":..,"present":..,"fresh":..,"critical":n,"high":n,"medium":n,"low":n,"coverage":x,
# "file":"...","problems":[..]}. Exit 1 when it is missing, its counts disagree with its table, or (--final) it is stale.
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"
squad_evidence analysis-status "$@"
