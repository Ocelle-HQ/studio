---
check: 2
verdict: clean
input_digest: sha256:3eb25e1b0c6225e830159addbba572c6005a512b6d1612e0f4dd13222647cfc1
---

# Spec check 2

Earlier checks: every finding of check 1 is resolved as `check-1-fixes.md` says. SPEC-1-01: FR-004 (lines 291-295)
and SC-007 (lines 425-427) now forbid only new stand-ins and name the existing ones outside #10 to #13, so they agree
with FR-025 (lines 386-390). SPEC-1-02, SPEC-1-03 and SPEC-1-04: the operator answers (all `a`) are recorded in
Background (lines 42-52) and carried into FR-004, FR-005, FR-012, FR-021, FR-022, FR-025, SC-002, the edge cases and
the Assumptions. SPEC-1-05 to SPEC-1-13 are applied (FR-022 lines 367-376; Terms line 62; US2 scenario 1 lines
122-123; FR-001, FR-002, FR-020 read MUST NOT; US3 scenario 1, FR-016, SC-004 cover slots, parts and recorded payload
types; US2 scenario 4 and SC-008 keep the content assertions; the internal-test and theme and narrow-width edge cases
are added; the phase routing is marked as a plan expectation).

Re-checked on the branch: 17 `import '@spec-kitty/elements'` under `packages/mission-ui/src`; 120 test files under
`packages/mission-ui/test` import `@spec-kitty/tokens` and 2 import `@spec-kitty/elements`;
`apps/storybook/.storybook/preview.ts` lines 5 and 7; no `@spec-kitty/` import in `packages/mission-shell/src`
(`ConnectionBanner.svelte:22` and `RefreshButton.svelte:12` render `sk-notice` and `sk-button`). Every exception the
spec cites (E-01, E-02, E-03, E-16 to E-19, E-26, E-27, E-29, E-31 to E-34, E-36) is recorded in
`eslint.config.mjs` or `stylelint.config.mjs`; G-12 is recorded in `sk-shell-nav-item.ts:3`. The part overrides of
FR-022 are in the three `header-parts.ts` files (drift, projects, work package screens) and in `files-parts.ts`. The
manifest is at `vendor/ocelle/elements/custom-elements.json`.

Constitution: no requirement conflicts with a principle. The swaps follow V; keeping the `sk-*` element and event
names is allowed by VI (the screen-by-screen rename is optional, and the operator ruled it out in Q3); the
token-test exception of FR-005 and SC-002 rests on the operator's answer to SPEC-1-04 (IX); no contract or host
boundary is touched (FR-024). No blocking or operator finding remains.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-2-01 | note | spec.md Input (lines 16-17) against FR-003 (lines 289-290) and Edge Cases "Storybook preview loads tokens and elements globally" (lines 270-272) | The Input says `preview.ts:7` switches to `@ocelle/elements`. The edge case says stories must register Ocelle elements through the product's mechanism, "not through a preview-only import that hides a missing registration". A global `import '@ocelle/elements'` in the preview is such an import. FR-003 only says what the preview must not import, so the plan can read it either way. | Say in FR-003 whether the preview imports `@ocelle/elements` at all, or leave registration in stories to the FR-013 mechanism alone. |
| SPEC-2-02 | note | spec.md FR-005 (lines 297-299), SC-002 (lines 413-415), Edge Cases (lines 245-247) | A failing test is excused when it "fails only because `@ocelle/tokens` is loaded before #9". The spec does not say what the listed reason must show, so a test that fails for a swap reason as well could be listed. | Require each listed test to name the failing assertion and the `--sk-*` property whose computed value it reads, and to match an entry of the FR-020 token record. |
| SPEC-2-03 | note | spec.md Edge Cases "Both themes" and "Narrow width" (lines 263-267) | Both themes and narrow width are checked only "in stories and through the visual review lens". A story cannot fail, and no FR or SC names the evidence. Long text in the swapped primitives (for example headers, action rows, table cells) is not covered except the E-29 pill ellipsis. This is acceptable while `visual` is dormant, but the review has nothing to point at. | Say that the visual review lens records a verdict per theme and at narrow width (and for long text), or add an SC that names that review as the evidence. |
