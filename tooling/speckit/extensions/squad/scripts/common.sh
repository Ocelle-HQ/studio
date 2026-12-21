#!/usr/bin/env bash
# Shared helpers for the squad extension. Sourced, not executed.
set -euo pipefail
squad_repo_root() { git rev-parse --show-toplevel; }
squad_evidence() { node "$(dirname "${BASH_SOURCE[0]}")/evidence.mjs" "$@"; }
squad_json_escape() { printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g'; }
# A field of the one-line JSON object on stdin (string or number), or empty.
squad_json_field() { sed -n "s/.*\"$1\":\"\\{0,1\\}\\([^\",}]*\\)\"\\{0,1\\}[,}].*/\\1/p" | head -n 1; }
