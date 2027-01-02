---
check: 3
verdict: clean
input_digest: sha256:9be0009cf51acec3d556fabbbf5fdf4e0649fcbf8ad4611d34bb14b6fcd68f14
---

# Spec check 3

Read: `spec.md`, `checklists/requirements.md`, the constitution (1.2.0, unchanged since check 1), `check-1.md`,
`check-1-fixes.md`, `check-2.md`, `check-2-fixes.md` and 018's `data-model.md` (§ "Reads a change covers", § Errors).
Line numbers are those of `spec.md` at the digest above.

**Earlier checks.** Every finding of check 2 is resolved as `check-2-fixes.md` says:

- SPEC-2-01: FR-013 (lines 309-318) now watches every file and folder any read depends on, and lists at least
  `.specify/feature.json`, `.specify/init-options.json`, `.specify/integration.json`, `.specify/memory/`,
  `.specify/workflows/runs/` and the feature directory with its appearance, disappearance and move. US3 scenario 3
  (lines 129-130) gives `feature-list` for the feature directory appearing; scenario 4 (lines 134-137) gives `project`
  for the version and integration files; the new scenario 10 (lines 153-158) gives `project` (for `featureDirectory`,
  which only `project` covers) and `feature-list` (which covers every read of each feature added or removed) for a
  `feature.json` move, events covering every read of each feature id present under both directories, and no event
  when the directory used stays the same. These match data-model "Reads a change covers". Edge Cases (lines 232-236),
  FR-022 (lines 365-367) and the US3 Independent Test (lines 117-120) list the new cases.
- SPEC-2-02: US3 scenario 6 (lines 141-144) now reads "**Given** an open subscription, **When** the watcher reports
  lost or unreliable notifications, **Then** ...".

Check 1's findings stay resolved; the fix for check 2 did not reopen any of them.

**Constitution.** No conflict found. The new watched files are all under `.specify/` or the feature directory, which
principle II assigns to this adapter. The reader still reads only and starts no process (FR-010, FR-017). Screen and
host edge cases (view states, themes, keyboard, Host/Origin) do not apply, because FR-028 rules out any screen or host.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-3-01 | note | FR-013 (line 317), also FR-015 (line 331), FR-019 (line 350), FR-022 (line 369), FR-028 (line 396) | A sentence that follows a bullet list without a blank line or indent is, in Markdown, a lazy continuation of the last bullet. So in FR-013 the debounce window and the atomic-save requirement render as part of the `.specify/workflows/runs/` bullet, not as requirements on the whole watcher. The meaning is clear from the wording, so no test changes. | Put a blank line before each such closing sentence, or indent it to the requirement's level. |
