#!/usr/bin/env bash
# Architect Andy status entry point (contracts/cli.md). Usage: architecture-check.sh <mode> [phase]
#   modes: required | execution-input | execution-status | phase-input N | phase-status N | landing-input | landing-status
# Resolves the current feature from .specify/feature.json (specs/NNN-x or ops/NNN-x inside the repository) and runs
# architecture-evidence.mjs <mode> <feature> [phase] beside this script. Exit codes are the validator's: 0 ok,
# 2 refused, 3 stale partial phase round (operator recovery), 4 operator architecture decision required.
#
# Provenance: ported from Ocelle-HQ/ocelle-components tooling/speckit/bin/architecture-check.sh at
# 53196e3f0c44a02e12defddb05e8a98fc4751522. Adapted seams: the feature comes from .specify/feature.json, not from
# the story extension's prerequisite check (which needs tasks.md, absent at the plan stage); execution-input is the
# validator's own mode (seam 2), so this script does not call 161's design-evidence.mjs; the validator is the copy
# beside this script, never one from the repository a caller points at.
set -euo pipefail
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
root=$(git rev-parse --show-toplevel) || { echo "architecture-check: not inside a git repository" >&2; exit 2; }
fail() { echo "architecture-check: $1" >&2; exit 2; }
[[ -f "$root/.specify/feature.json" ]] || fail "no current feature: .specify/feature.json is missing"
feature=$(node -e '
  try {
    const v = JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8")).feature_directory;
    process.stdout.write(typeof v === "string" ? v : "");
  } catch { process.stdout.write(""); }
' "$root/.specify/feature.json")
feature=${feature%/}; feature=${feature#"$root"/}
[[ "$feature" =~ ^(specs|ops)/[0-9]{3,}-[a-z0-9]+(-[a-z0-9]+)*$ ]] || fail "feature directory '$feature' is not specs/NNN-x or ops/NNN-x"
[[ -d "$root/$feature" && "$(cd "$root/$feature" && pwd -P)" == "$(cd "$root" && pwd -P)/$feature" ]] \
  || fail "feature directory $feature is not inside the repository"
cd "$root"
exec node "$here/architecture-evidence.mjs" "${1:-}" "$feature" ${2:+"$2"}
