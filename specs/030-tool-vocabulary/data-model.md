# Data model: 030 tool-vocabulary

Wire names are camelCase. "opt" means the key may be absent, and absent means "not set". `null` is never valid
unless a row says so; a `null` given for an optional field is `invalid-value`. Field order in each table is the
**decode order** (contract § Decode order). Every top-level document has `schemaVersion: 1` first.

## CapabilityDocument (FR-008, FR-009, FR-010, FR-012)

Not a host request (spec-gate answer SPEC-3-01 = A): `ShellHost.capabilities()` answers this document directly.

| Field | Type | Rule |
|---|---|---|
| `schemaVersion` | `1` | other → `invalid-value` |
| `capabilities` | string[] | each a string (else `invalid-value`); unknown names dropped on decode; duplicates collapse |
| `hostLabel` | string, opt | display only; no decision function takes it (FR-009) |

The decoded value is a set of the known names: `settings.read`, `settings.write`, `tools.observe`, `tools.scan`,
`tools.test`, `tools.browse`, `tools.edit-path`, `diagnostics.read`. Its canonical form lists them sorted, without
duplicates or unknown names. An unknown *key* is `unknown-field`. In the shell, any decode failure gives the empty
set.

Named sets: **desktop** = all eight; **dashboard** = `settings.read`, `tools.observe`, `diagnostics.read`;
**none** = `[]`.

## ToolObservation (FR-013 to FR-017, FR-019)

| Field | Type | Rule |
|---|---|---|
| `tool` | `git` \| `spec-kitty` \| `mission-status` \| `specify` | other string → `unknown-tool` |
| `purpose` | fixed key per tool | must equal the tool's key, else `invalid-value` |
| `kind` | `cli` \| `service` | must equal the tool's kind, else `invalid-value` |
| `requirement` | `required` \| `optional` | must equal the tool's requirement, else `invalid-value` |
| `source` | `{ kind: "automatic", via: "search-path" \| "environment" \| "default-location" }` \| `{ kind: "custom" }` | |
| `version` | string, opt | detected version, free text |
| `requiredVersion` | string, opt | free text |
| `availability` | `untested` \| `pending` \| `available` \| `unavailable` \| `incompatible` | |
| `reason` | `not-found` \| `permission-denied` \| `cannot-execute` \| `crashing` \| `contract-mismatch`, opt | present iff availability ∈ {unavailable, incompatible}; `contract-mismatch` iff `incompatible` |
| `lastCheckedAt` | RFC 3339 UTC string (`…Z`), opt | absent when `untested` |
| `location` | absolute location, opt | FR-022 syntax |
| `actions` | string[] of `test`, `browse`, `set-custom-path`, `reset-to-automatic`, `open-setup-guidance`, `open-diagnostics` | unknown → `invalid-value`; duplicate → `invalid-value` |

Tool table (FR-013):

| Tool | Kind | Requirement | Purpose |
|---|---|---|---|
| `git` | `cli` | `optional` | `version-control` |
| `spec-kitty` | `cli` | `required` | `mission-workflow` |
| `mission-status` | `service` | `required` | `mission-status` |
| `specify` | `cli` | `optional` | `spec-kit` |

Derived (both runtimes, pure):

- `viewingImpact(observation)`: `available` → `none`; `untested` or `pending` → `unknown`; `unavailable` or
  `incompatible` → `reduced` (optional) or `blocked` (required).
- `offerAction(observation, capabilities, action)`: true iff `action ∈ actions` and the capability rule holds:
  - `test` needs `tools.test`;
  - `browse` needs `tools.browse`;
  - `set-custom-path` and `reset-to-automatic` need `tools.edit-path` and `settings.write`;
  - navigation actions need nothing.

  `offeredActions(observation, capabilities)` returns the filtered list in `actions` order.

## ToolInventory (FR-018)

| Field | Type | Rule |
|---|---|---|
| `schemaVersion` | `1` | |
| `scan` | `never` \| `running` \| `partial` \| `complete` | |
| `lastCompletedScanAt` | RFC 3339 UTC, opt | |
| `tools` | ToolObservation[] | two rows with the same `tool` → `invalid-value` at the second row's `/tools/i/tool` |

No request or project identity (the result carries it). Derived `inventoryTotals(inventory)` is
`{ available, attention, untested }`, counted by availability alone; the three add up to `tools.length`.

## PreferencesSnapshot (FR-021, FR-022)

| Field | Type | Rule |
|---|---|---|
| `schemaVersion` | `1` | |
| `application` | object of application fields, each opt | unknown key → `unknown-field`; a key owned by another scope → `invalid-scope` |
| `device` | object with `tools`, opt: `{ <tool id>: { customLocation } }` | unknown tool id → `unknown-tool` |
| `project` | `{ projectId, provider?, dashboard? }`, opt | absent when no project is open |

Field ownership:

| Scope | Field path (patch name) | Type | Default (when absent) |
|---|---|---|---|
| application | `appearance.theme` | `system` \| `light` \| `dark` | `system` |
| application | `appearance.density` | `comfortable` \| `compact` | `comfortable` |
| application | `appearance.reducedMotion` | `system` \| `reduce` | `system` |
| application | `startup.open` | `projects` \| `last-project` | `projects` |
| device | `tools.<tool id>.customLocation` | absolute location | absent = automatic |
| project | `provider` | `automatic` \| `spec-kitty` \| `spec-kit` | `automatic` |
| project | `dashboard.widgets` | `{ id: non-empty string, visible: boolean }[]`, ids unique | absent = host default layout |

In the snapshot the dotted names nest: `application.appearance.theme`, `device.tools.git.customLocation`,
`project.dashboard.widgets`. No project field can hold a location (FR-023).

Shell rule (D7, SPEC-3-02): a snapshot result is `malformed-answer` when `project` is present and its `projectId`
differs from the echoed project identity, or when `project` is present under a binding of none.

## PreferencesPatch (FR-024, D10)

| Field | Type | Rule |
|---|---|---|
| `schemaVersion` | `1` | other or missing → `malformed-patch` |
| `scope` | `application` \| `device` \| `project` | missing → `malformed-patch`; other string → `invalid-scope` |
| `projectId` | string, required iff `scope = project` | wrong presence → `invalid-scope` |
| `set` | object `{ <field path>: value }`, opt | not an object → `malformed-patch` |
| `reset` | string[], opt | not a list of strings → `malformed-patch`; duplicates → `invalid-value` |

The check order is FR-024's: `malformed-patch` (any of its causes, including an unknown top-level key, a field both
set and reset, and both `set` and `reset` empty or absent), then `invalid-scope`, `unknown-tool`, `unknown-field`,
`invalid-value`. Within a step, entries are checked in `set` key order (code point), then `reset` order. Ownership is
by pattern (`tools.<any>.customLocation` is device-owned). Canonical form: always `set` and `reset`.

## RequestEnvelope (FR-025, FR-026)

| Field | Type | Rule |
|---|---|---|
| `requestId` | non-empty string | |
| `projectId` | non-empty string, opt | absent = none |

Subjects and bindings follow the FR-026 table. The shell builds envelopes; hosts echo them.

## SettingsResult<T> (FR-028, FR-029)

| Field | Type | Rule |
|---|---|---|
| `schemaVersion` | `1` | |
| `requestId` | string | must equal the issued one (else `malformed-answer`) |
| `projectId` | string, opt | must equal the issued binding (else `malformed-answer`) |
| `outcome` | `{ ok: true, value?: T }` \| `{ ok: false, code }` | `value` per entry point (below); `value` absent exactly for apply |

| Entry point | `T` |
|---|---|
| readPreferences | PreferencesSnapshot |
| applyPreferencesPatch | none (`value` absent) |
| readToolInventory, rescanTools | ToolInventory |
| testTool | ToolObservation (its `tool` must equal the request's) |
| browseExecutable | `{ location }` (absolute) |

Failure codes: `capability-missing`, `not-available`, `host-failed`, `malformed-answer`, `cancelled`, `stale`, and
the FR-024 codes. Codes the host may send are in D7. The shell's own codes in a host answer are `malformed-answer`.

## Intent payloads (FR-027, D9)

The CustomEvent `detail` is the screen-filled part. Each has `schemaVersion: 1`.

| Intent | detail | Capability | Subject / binding |
|---|---|---|---|
| `studio-settings-patch` | PreferencesPatch without `projectId` | `settings.write` | `studio-settings-patch` + scope; project-bound only for `project` |
| `studio-tool-test` | `{ tool, candidate: { kind: "automatic" } \| { kind: "custom", location } }` | `tools.test` | + tool; project-bound |
| `studio-tool-browse` | `{ tool }` | `tools.browse` | + tool; project-independent |
| `studio-tools-rescan` | `{}` (only `schemaVersion`) | `tools.scan` | no target; project-bound |
| `studio-open-setup-guidance` | `{ tool? }` | none | no host request |
| `studio-open-diagnostics` | `{ tool? }` | none | no host request |

Decode codes: unknown key → `unknown-field`; unknown tool → `unknown-tool`; bad value or relative location →
`invalid-value`; the patch detail uses the patch codes (`projectId` present in the detail → `malformed-patch`,
because the shell fills it).

## Late-result helper state (FR-026)

Per subject: `{ requestId, binding, settled }`. `issue(subject, binding)` replaces the entry. `accept(subject, result, currentProject)` applies
the rules (1) to (4) of FR-026 and marks the entry settled on success. A result whose subject has no entry is
dropped.
