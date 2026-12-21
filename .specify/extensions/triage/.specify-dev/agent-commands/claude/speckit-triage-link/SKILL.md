---
name: speckit-triage-link
description: Link the current mission to its approved triage record (runs automatically after specify)
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Ocelle-HQ
  source: triage:commands/speckit.triage.link.md
  version: 2.0.0
user-invocable: true
disable-model-invocation: false
---

# Link the Mission to its Triage Record

Every mission traces to an approved triage record. The repository's commit guard blocks code commits until the
current feature is linked.

## User Input

```text
$ARGUMENTS
```

No input is needed.

## Steps

1. Run `.specify/extensions/triage/scripts/link.sh` from the repository root.
2. If it fails, stop and report its error word for word: the mission has no approved triage record. Do not create
   or edit a triage record yourself; triage and its approval go through `/ocelle-run` or the `studio-triage`
   workflow.

## Report

The feature directory and the triage record it is linked to, or the error.