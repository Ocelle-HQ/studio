# Phase 1 evidence: contract document and fixture set

Paths are repository-relative; command output is quoted after `tooling/speckit/bin/redact-sandbox-paths.sh`.

- Base: `base.sh 1` recorded `cc3a83c6` in `base.sha`.
- Red: none. The phase is data and documentation only; `tdd-exempt.md` records kind `no-behaviour` (T007).
- Tested candidate: `38cc5073` `feat(030-tool-vocabulary): phase 1 — contract document and fixture set`, run with a
  clean working tree.

## T007: the fixture set

The checks were run with a reference checker held outside the repository (a scratch script, not committed: the
strict harnesses that enforce the same rules are phase 2's `settings_parity.rs` and phase 3's
`settings-parity.test.ts`). It does the following:

- Parses every file as strict JSON: ASCII only, no duplicate keys, no `NaN` or `Infinity`.
- Checks the § Fixture format keys only (top level, `expect`, `derived`, `result:*` `input`), `name` equal to the
  stem, kebab case, and `tags` only `["dashboard"]`.
- Applies the FR-020 rule to every `dashboard` fixture: no `location` or `customLocation`, and no mutating or probing
  action.
- Decodes every non-result fixture with its own implementation of the README rules (decode order, first error,
  canonical form) and compares `ok`/`code`/`path` and the canonical string.
- Computes `totals`, `impact` and `offer` and compares them with `expect.derived`. Every `offer` key and
  `input.capabilities` must name a valid capability fixture.
- Runs its own result validator on every `result:*` fixture and compares `expect.outcome`.
- Parses the README's minimum list (the backticked names outside the parentheses of each Fixtures cell) and requires
  a fixture for each name. It also requires that the valid inventories hold all five availabilities and that each
  `totals` total is non-empty.

A mutation run on a scratch copy confirmed that the checker fails on a planted defect. Five defects were planted, and
each was reported: a wrong path on `snapshot-project-empty-id`, the UTF-16 order on `patch-unknown-keys-astral`, a
later-field path on `first-error-duplicate-then-bad`, a wrong total on `totals`, and a deleted `request-browse`.

Output on `38cc5073`:

```
119 fixtures; minimum list 119 names
valid inventory availabilities: ['available', 'incompatible', 'pending', 'unavailable', 'untested']
problems: 0
exit=0
```

Every fixture is in the minimum list, and the list has no name without a fixture.

## T007: gates

`pnpm contract:check` on `38cc5073`:

```
$ node scripts/contract/check.mjs
contract gate: ok (204 vendored files, 5 anchor files, 157 fixtures, 2 bulk pages, 6 bulk documents, 663 records checked for coherence, 255 files in the hygiene scope, 221 files in the provisional scan, 77 JSON examples, 134 JSON fixtures, 10 routes, 1 bundled document, 5 change items)
exit=0
```

The counts match the base: the contract gate scans `contracts/spec-kitty/` and `contracts/fixtures/` only (plan D1),
so the new directory is outside its scope.

`npm run hygiene` on `38cc5073`:

```
> hygiene
> node tooling/speckit/bin/sync-check.mjs && node scripts/check-hygiene.mjs

sync-check: tooling/speckit and the installed .specify/ and .claude/skills copies are in sync
hygiene: 0 finding(s)
exit=0
```

## Operator-stated rule U2

The rule was relayed by the orchestrator on 2026-12-30. The tasks approval row in `approvals.md` records it: "U2:
projectId non-empty (invalid-value) added in phase 1".

- **The rule:** `PreferencesSnapshot.project.projectId` is a required, non-empty string; otherwise the error is
  `invalid-value`.
- **README:** § PreferencesSnapshot states the rule and marks it operator-stated.
- **Fixture:** `snapshot-project-empty-id` pins it, with `"projectId": ""` giving `invalid-value` at
  `/project/projectId`. It is listed in the README's minimum list, Snapshot group, so both harnesses require it.
- **Not added:** a fixture for a missing `projectId`, which analysis U2 also suggested. That case is already
  `invalid-value` at `/project` under the general rule for a missing required key (§ Decode order and errors,
  step 4).
- **Design copies:** `contracts/settings-vocabulary.md` and `data-model.md` of this feature are now design history
  (plan D1) and are unchanged.

## Choices the contract left open, pinned by fixtures

The contract text allowed more than one reading in these cases. Each fixture fixes one reading, and the decoders
of phases 2 and 3 must follow the fixture:

- `patch-set-and-reset`: a field that is both set and reset is reported at its `reset` entry (`/reset/1`).
- `patch-empty`, `patch-project-id-missing` and `observation-unavailable-no-reason` report at the object (`""`).
  Each is a missing key, or an object-level rule.
- `snapshot-device-unknown-tool`: an unknown tool id under `device.tools` is reported at `/device/tools/<id>`.
- `malformed-patch` and `intent-patch-with-project-id` report the unknown or forbidden top-level key at
  `/<key>`.
