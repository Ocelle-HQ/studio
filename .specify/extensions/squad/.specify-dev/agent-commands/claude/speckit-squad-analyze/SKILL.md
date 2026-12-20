---
name: speckit-squad-analyze
description: Run /speckit-analyze's cross-artifact analysis unchanged and save the report as analysis-report.md
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Ocelle-HQ
  source: squad:commands/speckit.squad.analyze.md
  version: 2.0.0
user-invocable: true
disable-model-invocation: false
---

# Analyze and Save the Report

Run the cross-artifact analysis of spec, plan and tasks exactly as `/speckit-analyze` defines it, then save the
report so the tasks gate (and anyone later) can read it. The only difference from `/speckit-analyze` is that the
report is written to a file, bound to the digest of what it analysed, and committed. **Change no spec, plan or
task file.**

## User Input

```text
$ARGUMENTS
```

No input is needed.

## Steps

1. Run `node .specify/extensions/squad/scripts/evidence.mjs digest tasks` and keep its `digest`.
2. Read the `/speckit-analyze` command (for Claude Code: `.claude/skills/speckit-analyze/SKILL.md`) and follow its
   steps exactly: prerequisites, loading the artifacts, the semantic model, every detection pass, severity
   assignment, the report structure and the next actions. Constitution conflicts stay CRITICAL. Skip its offer of
   remediation, and run its hooks as written.
3. Write the report to `FEATURE_DIR/analysis-report.md`, replacing any earlier one (git keeps the history), with
   this frontmatter above the report exactly as `/speckit-analyze` formats it:

   ```markdown
   ---
   analyzed_at: <ISO 8601 UTC>
   input_digest: <the digest from step 1>
   critical: <count>
   high: <count>
   medium: <count>
   low: <count>
   coverage: <percentage of requirements with at least one task, a number>
   ---
   ```

   The counts must equal the rows of each severity (`CRITICAL`, `HIGH`, `MEDIUM`, `LOW`) in the findings table.
4. Run `.specify/extensions/squad/scripts/analysis-status.sh`. It must print `"ok":true`; correct the report if not.
5. Commit only that file: `docs(analyze): <feature> — <critical> critical, <high> high`, signed off. Do not push.

## Report

The counts per severity, the coverage, and the next actions.