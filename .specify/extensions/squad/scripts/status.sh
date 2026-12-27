#!/usr/bin/env bash
# Status of the latest squad round, from input.json, the lens files, refute.md and the latest verify-K.md:
#   {"ok":..,"round":R,"lens_files":n,"confirmed":c,"fixes":x,"forks":f,"undecided":u,"verify":k,"unresolved":v,
#    "accepted":..,"fresh":..,"dir":"...","problems":[..]}
# refute.md rows:  | ID | Verdict (confirmed/refuted/duplicate) | Kind (fix/fork) | Decision | Reason |
# verify-K.md rows: | ID | Status (resolved/unresolved) | Reason |
# Exit 1 when a lens file, refute.md or a row is missing or malformed: a missing report never reads as zero findings.
# --final also requires every fork decided and every confirmed finding resolved (or accepted by the operator).
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"
squad_evidence squad-status "$@"
