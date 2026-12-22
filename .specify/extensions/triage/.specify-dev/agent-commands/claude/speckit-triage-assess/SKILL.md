---
name: speckit-triage-assess
description: Triage GitHub issues with the triage-tara profile and write a triage record with a change class; change no code
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Ocelle-HQ
  source: triage:commands/speckit.triage.assess.md
  version: 2.1.0
user-invocable: true
disable-model-invocation: false
---

# Triage Issues

Decide what kind of work the given issues are, which change class they belong to, and how much belongs together,
before any mission or op starts.

## User Input

```text
$ARGUMENTS
```

Issue numbers (`#4 #5`, `4, 5`) and optionally a note from the operator. No issue number: stop with an error.

## Steps

1. Run the assessment as the **triage-tara** agent profile: delegate to the `triage-tara` subagent when your
   environment can, passing the issues and the note; otherwise read `.claude/agents/triage-tara.md` and follow it
   yourself, exactly.
2. Run `.specify/extensions/triage/scripts/status.sh`. It must print `"ok":true`; if not, fix the record so it does
   (the problems are listed), and never by changing the decision to get past the check.
3. Make sure the result is one triage record in `triage/`, committed alone, with every frontmatter key the profile
   lists, `status: proposed`, and `spec_prompt` on one line. When the work traces to a defect of an earlier phase,
   add the optional key `followed_up: [<feature-dir>/phase-<N>, ...]`, one entry per followed-up phase, where
   `<feature-dir>` is the directory name under `specs/` or `ops/` (for example
   `followed_up: [001-stack-specialist-implementers/phase-2]`). `/ocelle-land` copies it into the landing record of
   the change it lands (FR-028); `status.sh` rejects a malformed value. Leave the key out when the work follows up
   no phase.
4. Change nothing else: no code, no spec, no GitHub comment, label or state change.

## Report

The decision, the class and areas, the minimum agent calls from `review-plan.mjs`, the issues in and out of scope,
and the record's path.