# Phase 1 evidence: the mission-ui suite on the real tree at the mission's base (T016; FR-006, SC-002)

- Tree: `988b7edf6ff1b38598cd0e47c27e06bf8a5e5868` (`reviews/phase-1/base.sha`), checked out in a fresh detached
  worktree (`git worktree add --detach`) and installed offline with `tooling/speckit/bin/story-setup.sh`.
- Runner: this phase's implementation (`tooling/speckit/bin/story-test.sh` and `story-browser.mjs` from the main
  checkout's working tree, the tree of the green commit), run from the worktree root:
  `STORY_TEST_ONLY=mission-ui STORY_TEST_RESULT=<file> bash <repo>/tooling/speckit/bin/story-test.sh`, with
  `STORY_BROWSER_CACHE` unset and the cache named only by `PLAYWRIGHT_BROWSERS_PATH`.
- Environment: Linux 6.18, 4 CPUs (Intel Xeon 2.10 GHz), Node v22.24.0, pnpm 11.18.0; cache with
  `chromium-1243` and `chromium_headless_shell-1243`, Playwright 1.62.1 pinning 1234.

## Finding for the phase gate: the cold `unit` run never ends

With an empty `packages/mission-ui/node_modules/.vite` (every fresh flow worktree, plan D6), vite's dependency scan
fails on the `@spec-kitty/*` imports ("Failed to run dependency scan. Skipping dependency pre-bundling"), so vite
finds `lit`, `lit/*`, `markdown-it` and `yaml` while the tests run, reloads the test page twice ("optimized
dependencies changed. reloading"; vitest: "Vite unexpectedly reloaded a test"), and `vitest run --project unit` then
prints nothing more and never exits. Seen 3 times out of 3:

| Run | Result |
|-----|--------|
| the runner, cold (first run in the fresh worktree) | `unit` silent from its last output on; stopped by hand after 10 min |
| plain `vitest run --project unit` in `packages/mission-ui`, cold, no runner | killed by `timeout 300` (exit 124) |
| plain `vitest run --project unit`, cold again | killed by `timeout 240` (exit 124), 2 reloads |
| plain `vitest run --project perf`, cold | ends in 9.5 s (1 reload): 6 failed, 3 passed |

So the runner is not the cause: vitest itself hangs, and the runner, which bounds the browser start's launch check
(30 s) but no vitest run, waits for ever. The plan bounds no vitest tool run and FR-004 forbids an `optimizeDeps`
change in the package config, so phase 1 does not add a bound. That would change the plan, so it is escalated to the
phase gate. Until it is settled, a flow run (red.sh, tdd-check) that selects mission-ui on the real tree hangs in
its first, vite-cold worktree.

## Result with vite's dependency cache filled (a second run in the same worktree)

`story-test: mission-ui: exit 2`, browser `{"started":true,"pinned":"1234","launched":"1243","cause":null}`.

| Tool | Exit | Files 0 | Files 2 with `missing-package` | unhandled | outside |
|------|------|---------|--------------------------------|-----------|---------|
| `unit` | 2 | 63 | 120 | 0 | 0 |
| `perf` | 2 | 3 | 6 | 0 | 0 |

Every file that does not load is 2 with the signal `missing-package` and a log line naming the `@spec-kitty/…`
specifiers (121 by vite's import-analysis line, 5 by the dependency scan's list, where the importer was a source
file); no file is 1, every loaded file is 0. Plain vitest on the same tree agrees: `unit` "120 failed | 63 passed
(183)", `perf` "6 failed | 3 passed (9)". The log names the cache only as `$PLAYWRIGHT_BROWSERS_PATH`.

## The runner's log (story-test lines, redacted)

```text
story-test: override STORY_TEST_ONLY=mission-ui honoured (restricts the run set to: mission-ui)
story-test: run set: mission-ui
story-test: mission-ui: browser: cache from $PLAYWRIGHT_BROWSERS_PATH
story-test: mission-ui: browser: pinned 1234, launched 1243 (159.0.8154.112)
story-test: mission-ui: unit: vitest run --project unit --reporter=json --reporter=story-vitest-reporter.mjs --browser.api.port=35847
story-test: mission-ui: unit: packages/mission-ui/test/artifact-defaults.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/artifact-facts.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/artifact-icons.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/artifact-path.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/artifact-refusal.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/artifact-size.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/artifact-status.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/artifact-tree.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/artifact-types.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/artifact-view.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/artifact-wp.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/defaults.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/drift-announce.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/drift-defaults.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/drift-finding.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/drift-keys.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/drift-part-copy.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/drift-part-selectors.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/elements/custom-elements.json")
story-test: mission-ui: unit: packages/mission-ui/test/drift-report.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/drift-retry.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/drift-stories-distinct.test.ts exit 2 (file-level error: the test file did not load; packages the run could not resolve: @spec-kitty/tokens, @spec-kitty/elements/custom-elements.json, @spec-kitty/elements, @spec-kitty/styles/progress/sk-progress.css?inline, @spec-kitty/styles/breadcrumbs/sk-breadcrumbs.css?inline)
story-test: mission-ui: unit: packages/mission-ui/test/drift-types.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/host-composition.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/labels.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/lookup.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/markdown-budget.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/markdown-corpus-model.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/markdown-corpus.screen.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/markdown-corpus.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/markdown-label-scan.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/markdown-links.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/markdown-model.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/markdown-parse.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/markdown-source.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/ops-copy.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/ops-fixtures.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/ops-look.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/ops-no-clock.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/ops-page-parts.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/ops-part-selectors.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/ops-retry-union.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/ops-row-parts.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/ops-row.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/ops-state-parts.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/ops-text.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/ops-time.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/overflow-region.multi.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/percent.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/placement.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/project-entry.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/project-retry.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/project-row.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/projects-defaults.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/retry-types.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/row.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/search.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/shell-tier.degrade.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/shell-tier.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-artifact-screen.a11y.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-artifact-screen.announce.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-artifact-screen.composition.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-artifact-screen.document.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-artifact-screen.dynamic.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-artifact-screen.eyebrow.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-artifact-screen.focus.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-artifact-screen.inspector.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-artifact-screen.integration.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-artifact-screen.layout.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-artifact-screen.links.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-artifact-screen.media.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-artifact-screen.notices.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-artifact-screen.overflow.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-artifact-screen.payload.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-artifact-screen.refusal.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-artifact-screen.skeleton-frame.test.ts exit 2 (file-level error: the test file did not load; packages the run could not resolve: @spec-kitty/tokens, @spec-kitty/elements/custom-elements.json, @spec-kitty/elements, @spec-kitty/styles/progress/sk-progress.css?inline, @spec-kitty/styles/breadcrumbs/sk-breadcrumbs.css?inline)
story-test: mission-ui: unit: packages/mission-ui/test/sk-artifact-screen.skeleton.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-artifact-screen.source.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-artifact-screen.states.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-artifact-screen.table.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-artifact-screen.tabs.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-artifact-screen.tier.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-artifact-screen.tree.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-artifact-screen.treehost.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-artifact-screen.truncation.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-drift-screen.a11y.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-drift-screen.announce.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-drift-screen.detail.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-drift-screen.divider.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-drift-screen.edge.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-drift-screen.events-detail.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-drift-screen.events-list.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-drift-screen.header.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-drift-screen.list-keys.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-drift-screen.rescan-busy.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-drift-screen.resolution.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-drift-screen.skeleton.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-drift-screen.states.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-drift-screen.table.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-drift-screen.tiers.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-drift-screen.time.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-filter-toggle-group.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-mission-sample.test.ts exit 2 (file-level error: the test file did not load; packages the run could not resolve: @spec-kitty/tokens, @spec-kitty/elements/custom-elements.json, @spec-kitty/elements, @spec-kitty/styles/progress/sk-progress.css?inline, @spec-kitty/styles/breadcrumbs/sk-breadcrumbs.css?inline)
story-test: mission-ui: unit: packages/mission-ui/test/sk-mission-shell-overlays.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-mission-shell.picker.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-mission-shell.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-missions-screen.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-open-project-dialog.events.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-open-project-dialog.focus.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-open-project-dialog.keyboard.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-open-project-dialog.skeleton.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-open-project-dialog.states.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-ops-screen.a11y.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-ops-screen.announce.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-ops-screen.edge.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-ops-screen.events-retry.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-ops-screen.events.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-ops-screen.evidence.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-ops-screen.hostile.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-ops-screen.rows.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-ops-screen.skeleton.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-ops-screen.state-card.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-ops-screen.states.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-ops-screen.tiers.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-phase-bar.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-pipeline-screen.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-projects-screen.a11y.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-projects-screen.edge.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-projects-screen.events.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-projects-screen.header.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-projects-screen.liveregion.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-projects-screen.rows.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-projects-screen.skeleton.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-projects-screen.states.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-projects-screen.tier.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-shell-nav-item.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-shell-tree.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-work-package-board.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-work-package-screen.a11y.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-work-package-screen.events-1.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-work-package-screen.events-3.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-work-package-screen.events-4.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-work-package-screen.events-5.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-work-package-screen.events-6.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-work-package-screen.events-7.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-work-package-screen.landing-1.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-work-package-screen.landing-2.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-work-package-screen.landing-3.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-work-package-screen.landing-4.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-work-package-screen.landing-5.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-work-package-screen.landing-6.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-work-package-screen.landing-d5.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-work-package-screen.premerge.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-work-package-screen.skeleton.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-work-package-screen.states.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-work-package-screen.tier.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/sk-work-package-screen.time.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/step.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/summary.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/surface-freeze.test.ts exit 2 (file-level error: the test file did not load; packages the run could not resolve: @spec-kitty/tokens, @spec-kitty/elements/custom-elements.json, @spec-kitty/elements, @spec-kitty/styles/progress/sk-progress.css?inline, @spec-kitty/styles/breadcrumbs/sk-breadcrumbs.css?inline)
story-test: mission-ui: unit: packages/mission-ui/test/time.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/visually-hidden.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/vocabulary-homes.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/walk-allowed.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/wp-actor.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/wp-chain-parts.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/wp-defaults.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/wp-facts-parts.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/wp-files-parts.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/wp-files.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/wp-header-parts.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/wp-history-parts.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/wp-history.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/wp-lists.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/wp-pairing.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/wp-part-selectors.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/elements/custom-elements.json")
story-test: mission-ui: unit: packages/mission-ui/test/wp-retry-union.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/wp-retry.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/wp-review-parts.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/wp-review.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/wp-staleness.test.ts exit 0
story-test: mission-ui: unit: packages/mission-ui/test/wp-state-parts.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/wp-style-pins.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: packages/mission-ui/test/wp-work-parts.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: unit: exit 2
story-test: mission-ui: perf: vitest run --project perf --reporter=json --reporter=story-vitest-reporter.mjs --browser.api.port=44797
story-test: mission-ui: perf: packages/mission-ui/test/artifact-tree.perf.test.ts exit 0
story-test: mission-ui: perf: packages/mission-ui/test/markdown-corpus-model.perf.test.ts exit 0
story-test: mission-ui: perf: packages/mission-ui/test/markdown-corpus.perf.test.ts exit 0
story-test: mission-ui: perf: packages/mission-ui/test/sk-artifact-screen.perf.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: perf: packages/mission-ui/test/sk-drift-screen.perf.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: perf: packages/mission-ui/test/sk-missions-screen.perf.test.ts exit 2 (file-level error: the test file did not load; packages the run could not resolve: @spec-kitty/tokens, @spec-kitty/elements, @spec-kitty/styles/progress/sk-progress.css?inline, @spec-kitty/styles/breadcrumbs/sk-breadcrumbs.css?inline, @spec-kitty/styles/data-table/sk-data-table.css?inline, @spec-kitty/styles/empty-state/sk-empty-state.css?inline, @spec-kitty/styles/event-timeline/sk-event-timeline.css?inline, @spec-kitty/styles/facts/sk-facts.css?inline, @spec-kitty/styles/pill-tag/sk-pill-tag.css?inline, @spec-kitty/styles/segmented-choice/sk-segmented-choice.css?inline, @spec-kitty/styles/workflow-board/sk-workflow-board.css?inline, @spec-kitty/styles/workflow-lane/sk-workflow-lane.css?inline)
story-test: mission-ui: perf: packages/mission-ui/test/sk-ops-screen.perf.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: perf: packages/mission-ui/test/sk-projects-screen.perf.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: perf: packages/mission-ui/test/sk-work-package-screen.perf.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: perf: exit 2
story-test: mission-ui: exit 2
```

## Fix round 1 (T017c; ARCH-001, plan D12): the same cold run, now bounded

- Tree: `988b7edf6ff1b38598cd0e47c27e06bf8a5e5868` again, in a new detached worktree (`git worktree add --detach`)
  installed offline with `tooling/speckit/bin/story-setup.sh`; `packages/mission-ui/node_modules/.vite` absent before
  the run.
- Runner: the fix commit `1cd18f47` (`story-test.sh` with `story-bound.mjs`), from the main checkout, run from the
  worktree root: `STORY_TEST_ONLY=mission-ui STORY_TEST_RESULT=<file> bash <repo>/tooling/speckit/bin/story-test.sh`,
  `STORY_BROWSER_CACHE` and `STORY_BROWSER_TOOL_TIMEOUT` unset (so the default bound), the cache named only by
  `PLAYWRIGHT_BROWSERS_PATH`. Same machine as above.

Result: the run **ends**. Exit 2, wall time 313 s (from `date` around the command). `mission-ui.unit` is 2 with
`cause: "timeout"` after the 300 s default bound, recorded `{"exit": 2, "cause": "timeout", "unhandled": [],
"files": {}, "outside": []}` (its report and record are not read). `perf` still ran after it: exit 2, `cause: null`,
3 files 0 and 6 files 2 with `missing-package` naming `@spec-kitty/…`, 0 unhandled, 0 outside, as in the warm run
above. Browser `{"started":true,"pinned":"1234","launched":"1243","cause":null}`. After the run `ps` listed no
vitest, Chromium or headless-shell process (two `chrome-headless` zombies reparented to PID 1 showed right after the
run and were reaped shortly after; none was running).

This is **not usable mission-ui red or green evidence** on the real tree: a vite-cold worktree, which every flow
worktree is (plan D6), gives `unit` 2 `timeout`, never a per-file verdict. That is the limit plan "Interface for 031"
states; warming vite's cache in the runner is follow-up issue #216, a precondition of nothing here. The bound turns
the hang into a visible, fail-closed 2 within bound + grace + the rest of the suite.

```text
story-test: override STORY_TEST_ONLY=mission-ui honoured (restricts the run set to: mission-ui)
story-test: run set: mission-ui
story-test: browser tool bound: 300 s (default)
story-test: mission-ui: browser: cache from $PLAYWRIGHT_BROWSERS_PATH
story-test: mission-ui: browser: pinned 1234, launched 1243 (159.0.8154.112)
story-test: mission-ui: unit: vitest run --project unit --reporter=json --reporter=story-vitest-reporter.mjs --browser.api.port=44973
story-test: mission-ui: unit: unusable: tool timed out (300 s, default)
story-test: mission-ui: unit: exit 2
story-test: mission-ui: perf: vitest run --project perf --reporter=json --reporter=story-vitest-reporter.mjs --browser.api.port=40069
story-test: mission-ui: perf: packages/mission-ui/test/sk-artifact-screen.perf.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: perf: packages/mission-ui/test/sk-drift-screen.perf.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: perf: packages/mission-ui/test/sk-missions-screen.perf.test.ts exit 2 (file-level error: the test file did not load; packages the run could not resolve: @spec-kitty/tokens, @spec-kitty/elements, and 10 @spec-kitty/styles/… ?inline specifiers)
story-test: mission-ui: perf: packages/mission-ui/test/sk-ops-screen.perf.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: perf: packages/mission-ui/test/sk-projects-screen.perf.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: perf: packages/mission-ui/test/sk-work-package-screen.perf.test.ts exit 2 (file-level error: the test file did not load: Failed to resolve import "@spec-kitty/tokens")
story-test: mission-ui: perf: exit 2
story-test: mission-ui: exit 2
```

(The three `perf` files that loaded print `exit 0` lines, left out above; the sk-missions-screen line is shortened.)
