# Phase 5 review round 2: fixes

Review: `round-2.md` (changes_requested, operator round at landing). No code behaviour changes, so there is no red
commit. OP-01 is a version-only change: no test pins the story extension's version, so it has no behaviour to test.
OP-02 to OP-05 are design text only (naming and docs), which step 3 exempts from red.

Fix commit (tested candidate): `1a3b61b`. On it `node tooling/speckit/bin/sync-check.mjs` is green and
`npm run -s test:scripts` passes (1012 tests, 0 failed).

OP-01: `bash tooling/speckit/install.sh` re-rendered the copies. The install diff is the version in
`.specify/extensions/story/extension.yml` and in the three story `SKILL.md` renders under
`.specify/extensions/story/.specify-dev/agent-commands/claude/` (the `.claude/skills` entries are symlinks to them),
plus the story version and `manifest_hash` in `.specify/extensions/.registry`. The hash equals the sha256 of the new
`extension.yml`. The installer also rewrote `installed_at` for triage, squad and story. The bump does not cause that,
so it is reverted, as the earlier bumps `d0a2169` and `0c7f26b` did. The constitution and `story-config.yml` are
unchanged (the installer kept the existing config).

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| OP-01 | fixed: story extension 2.2.0 -> 2.3.0, copies re-rendered by `install.sh`, sync-check green | none: version only, no test pins it | `tooling/speckit/extensions/story/extension.yml`, `.specify/extensions/story/` renders, `.specify/extensions/.registry` (`1a3b61b`) |
| OP-02 | fixed by planner-pim in `32b7f81` (design text only) | none: docs | `data-model.md` ("Run result file", cargo entry) |
| OP-03 | fixed by planner-pim in `32b7f81` (design text only) | none: docs | `data-model.md` ("Run result file", mission-shell `tools.svelte_check`) |
| OP-04 | fixed by planner-pim in `32b7f81` (design text only) | none: docs | `contracts/story-suites.md`, `plan.md` D14 |
| OP-05 | fixed by planner-pim in `32b7f81` (design text only) | none: docs | `tasks.md` (T049a) |
