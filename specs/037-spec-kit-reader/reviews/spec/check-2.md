---
check: 2
verdict: issues
input_digest: sha256:a8fd6405196f5320730ed00640965a1346b568c5d80750cc1098a10f36bd0de4
---

# Spec check 2

Read: `spec.md`, `checklists/requirements.md`, the constitution (1.2.0, unchanged since check 1), `check-1.md`,
`check-1-fixes.md`, 018's `data-model.md` (§ Change stream, § "Reads a change covers", § Errors),
`contracts/client-port.md`, `contracts/spec-kit/read-model/openapi.yaml` (`streamChanges`) and
`contracts/spec-kit/fixtures/PROVENANCE.md`. Line numbers are those of `spec.md` at the digest above.

**Earlier checks.** Every finding of check 1 is resolved as `check-1-fixes.md` says:

- SPEC-1-01: FR-011 carries operator answer B, and no marker remains.
- SPEC-1-02: FR-015 and US3 scenarios 7 and 8 define the subscription end and rule out `provider-restart`. The end
  matches the port's stream `failed`, after which the stream ends (018 client-port `SpecKitChange`).
- SPEC-1-03: US3 scenario 3 splits out `tasks.md` created or deleted. `document` F `tasks.md` covers both the
  `documents` F and `tasks` F reads, per data-model "Reads a change covers".
- SPEC-1-04 to 1-06 and SPEC-1-08: fixed as stated.
- SPEC-1-07: the dispute holds. `git branch --show-current` gives `claude/037-spec-kit-reader`, which the header names.

**Constitution.** No conflict found. Principle II's text is unchanged since check 1. Screen and host edge cases (view
states, themes, keyboard, Host/Origin) do not apply, because FR-028 rules out any screen or host.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-2-01 | blocking | FR-013 (lines 295-297); US3 scenario 4 (lines 133-135); FR-004, FR-009; Edge Cases "feature directory itself disappears" (lines 221-222) | FR-013 gives a closed list of watched locations: the feature directory, `.specify/memory/` and `.specify/workflows/runs/`. But reads also depend on files outside that list. `getProject` reads `specKitVersion` and `integration` from `.specify/init-options.json` and `.specify/integration.json` (FR-009; PROVENANCE.md mapping rows for every `project.yaml`). FR-004 takes the feature directory, and so every feature read, from `.specify/feature.json`. The contract requires an event for every read that changes ("a provider that changes any other read must emit another event for it", data-model "Reads a change covers"). As written, an edit to any of these three files changes the reads but emits no event. A subscriber then keeps stale documents until the next `reset`. The spec also covers the feature directory disappearing but not appearing. `empty-project` and `with-workflow-run` have no `specs/`, so creating `specs/` (or `feature.json` pointing to a new directory) during a subscription has no expected event. A plan built on FR-013 would build this gap, and no scenario would catch it. | Extend FR-013 to every file the reads depend on, at least `.specify/init-options.json`, `.specify/integration.json` and `.specify/feature.json`, or define the rule as "every file any read depends on". In US3, add the expected events: `project` for a change to the version or integration file; `feature-list` (or a `reset`, if the spec prefers) when `feature.json` changes the feature directory; `feature-list` when the feature directory appears. Add these cases to FR-022. |
| SPEC-2-02 | note | US3 scenario 6, second half (lines 139-141) | "**Given** the watcher reports lost or unreliable notifications, **Then** ..." has no **When**. The step is testable as it stands, but it breaks the Given/When/Then form the other scenarios keep. | Rephrase, for example: "**Given** an open subscription, **When** the watcher reports lost or unreliable notifications, **Then** ...". |
