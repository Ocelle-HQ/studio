#!/usr/bin/env bash
# A stand-in for vitest in the story runner's own tests (specs/032 T002, T004, T006): it replays, per --project, the
# recorded JSON report, story-reporter record, output and exit kept in ../.stub/<project>.{json,unhandled,out,code},
# and records its working directory, arguments, environment and the per-run browser directory it was given.
data="$(cd "$(dirname "$0")/../.stub" && pwd)"
project="" out="" prev=""
for a in "$@"; do
  case "$a" in --outputFile=*) out="${a#--outputFile=}" ;; esac
  [ "$prev" = "--project" ] && project="$a"
  prev="$a"
done
{ pwd; printf '%s\n' "$@"; } > "$data/$project.args"
env > "$data/$project.env"
if [ -n "${PLAYWRIGHT_BROWSERS_PATH:-}" ]; then
  { printf '%s\n' "$PLAYWRIGHT_BROWSERS_PATH"; ls "$PLAYWRIGHT_BROWSERS_PATH"; } > "$data/$project.browsers" 2>&1
fi
if [ -f "$data/$project.json" ] && [ -n "$out" ]; then cp "$data/$project.json" "$out"; fi
if [ -n "${STORY_VITEST_UNHANDLED:-}" ] && [ -f "$data/$project.unhandled" ]; then cp "$data/$project.unhandled" "$STORY_VITEST_UNHANDLED"; fi
if [ -f "$data/$project.out" ]; then cat "$data/$project.out"; fi
exit "$(cat "$data/$project.code" 2>/dev/null || echo 0)"
