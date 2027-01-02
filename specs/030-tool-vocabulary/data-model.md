# Data model: 030 tool-vocabulary

Wire names are camelCase. "opt" means the key may be absent, and absent means "not set". `null` is never valid
unless a row says so; a `null` given for an optional field is `invalid-value`. Field order in each table is the
**decode order** (contract § Decode order). Every top-level document has `schemaVersion: 1` first.

`schemaVersion` is valid when it is a JSON number whose numeric value equals 1, so `1`, `1.0` and `1e0` are all
valid (TypeScript cannot see the lexical form after `JSON.parse`; Rust compares the `f64` value). The canonical form
always writes the integer `1`. A fixture pins `1.0`.

Tagged unions (`source`, `candidate`, `outcome`) are decoded discriminator first: a missing or unknown
discriminator (`kind`, `ok`) is `invalid-value` at its pointer, and only then are that variant's keys checked for
unknown keys and decoded (contract § Decode order).

## CapabilityDocument (FR-008, FR-009, FR-010, FR-012)

Not a host request (spec-gate answer SPEC-3-01 = A): `ShellHost.capabilities()` answers this document directly.

| Field | Type | Rule |
|---|---|---|
| `schemaVersion` | `1` | numeric value other than 1 → `invalid-value` |
| `capabilities` | string[] | each a string (else `invalid-value`); unknown names dropped on decode; duplicates collapse |
| `hostLabel` | string, opt | display only; not a string (including `null`) → `invalid-value` at `/hostLabel`; no decision function takes it (FR-009) |

The decoder returns the decoded document: a **CapabilitySet** and, apart from it, the optional label. The
CapabilitySet is the set of the known names: `settings.read`, `settings.write`, `tools.observe`, `tools.scan`,
`tools.test`, `tools.browse`, `tools.edit-path`, `diagnostics.read`. It holds the names only and has no label
field, in Rust and in TypeScript, so FR-009 holds by type: `safeCapabilities` returns the CapabilitySet alone, and
every guarded entry point and derived function (`offerAction`, `offeredActions`) takes the CapabilitySet, never the
document or the label.

Canonical form of a capability document: `schemaVersion`, the names sorted without duplicates or unknown names,
and `hostLabel` kept as the same string when present (any string, the empty string included, carried unchanged; no
trimming or normalisation), omitted when absent. Fixtures pin a document with a label and a non-string label
(contract § Minimum fixture names, Capabilities). An unknown *key* is `unknown-field`. In the shell, any decode
failure gives the empty set.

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
| `location` | absolute location, opt | FR-022 syntax; must be absent when the sending host lacks `tools.edit-path` (result validator, § SettingsResult) |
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
| `application` | object `{ appearance?: { theme?, density?, reducedMotion? }, startup?: { open? } }`, opt | absent = nothing set; any other key, including a key owned by another scope, → `unknown-field` |
| `device` | object `{ tools?: { <tool id>: { customLocation? } } }`, opt | unknown tool id → `unknown-tool`; any other key → `unknown-field` |
| `project` | `{ projectId, provider?, dashboard?: { widgets? } }`, opt | absent when no project is open; any other key, including a location key, → `unknown-field` |

Canonical form: an object all of whose members are optional and that is empty (`application`, `appearance`,
`startup`, `device`, `device.tools`, a tool entry, `dashboard`) is omitted, because absent and empty both mean
"nothing set". `project` always keeps `projectId`. Fixtures pin an absent `application` and a snapshot of empty
objects.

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

Result rules (the result validator, plan D7, SPEC-3-02): a snapshot result is `malformed-answer` when

- `project` is present and its `projectId` differs from the echoed project identity;
- `project` is present under a binding of none;
- the binding is a project and `project` is absent (a host with nothing stored for that project still sends
  `{ projectId }`);
- the resolved capabilities lack `tools.edit-path` and the snapshot has a `device` member (FR-030).

## PreferencesPatch (FR-024, D10)

| Field | Type | Rule |
|---|---|---|
| `schemaVersion` | `1` | other, missing or not a number → `malformed-patch` |
| `scope` | `application` \| `device` \| `project` | missing or not a string → `malformed-patch`; other string → `invalid-scope` |
| `projectId` | non-empty string, required iff `scope = project` | under scope `project`: missing, not a string or empty → `invalid-scope`; present under another scope → `invalid-scope` |
| `set` | object `{ <field path>: value }`, opt | not an object → `malformed-patch`; a value of the wrong JSON type for its field → `invalid-value` |
| `reset` | string[], opt | not a list of strings → `malformed-patch`; duplicates → `invalid-value` |

The check order is FR-024's: `malformed-patch` (any of its causes, including an unknown top-level key, a field both
set and reset, and both `set` and `reset` empty or absent), then `invalid-scope`, `unknown-tool`, `unknown-field`,
`invalid-value`. Within a step, entries are checked in `set` key order (code point), then `reset` order. Ownership is
by pattern (`tools.<any>.customLocation` is device-owned). Canonical form: always `set` and `reset`.

**PatchDetail** (the `studio-settings-patch` intent detail, and the argument of the apply entry point): a
PreferencesPatch without `projectId` (`projectId` present → `malformed-patch`). The apply entry point fills
`projectId` from the envelope when `scope` is `project` (plan D8), so the patch the host receives can never name a
project other than the envelope's; with no project open the filled patch has no `projectId` and fails
`invalid-scope`.

## RequestEnvelope (FR-025, FR-026)

| Field | Type | Rule |
|---|---|---|
| `requestId` | non-empty string | empty or not a string → `invalid-value` |
| `projectId` | non-empty string, opt | absent = none; empty or not a string → `invalid-value` |

No `schemaVersion`: an envelope is an argument to the host, not a top-level document. Both runtimes decode it
(hosts 016 and 017 receive it); unknown key → `unknown-field`. Subjects and bindings follow the FR-026 table. The
shell builds envelopes; hosts echo them. Fixture kind `envelope`.

## Host requests (FR-028)

Arguments to a host member beside the envelope. Like the envelope they carry no `schemaVersion`; the shell builds
them from the decoded intent detail by dropping its `schemaVersion`. Unknown key → `unknown-field`.

| Type | Fields | Rule | Fixture kind |
|---|---|---|---|
| TestToolRequest | `tool`, `candidate`: `{ kind: "automatic" }` \| `{ kind: "custom", location }` | unknown tool → `unknown-tool`; relative location → `invalid-value` | `request:testTool` |
| BrowseRequest | `tool` | unknown tool → `unknown-tool` | `request:browseExecutable` |

## SettingsResult<T> (FR-028, FR-029)

| Field | Type | Rule |
|---|---|---|
| `schemaVersion` | `1` | |
| `requestId` | string | must equal the issued one (else `malformed-answer`) |
| `projectId` | string, opt | must equal the issued binding (else `malformed-answer`) |
| `outcome` | `{ ok: true, value?: T }` \| `{ ok: false, code }` | `value` per entry point (below); `value` absent exactly for apply: a `value` in an apply success, or a success of any other entry point without `value`, is `malformed-answer` |

| Entry point | `T` |
|---|---|
| readPreferences | PreferencesSnapshot |
| applyPreferencesPatch | none (`value` absent) |
| readToolInventory, rescanTools | ToolInventory |
| testTool | ToolObservation (its `tool` must equal the TestToolRequest's) |
| browseExecutable | `{ location }`: the one key `location`, an absolute location (FR-022 syntax); a relative or otherwise invalid location, or any other key, is `malformed-answer` |

Failure codes: `capability-missing`, `not-available`, `host-failed`, `malformed-answer`, `cancelled`, `stale`,
`not-permitted`, and the FR-024 codes.

Codes a host may send, per entry point (contract § Entry points):

| Entry point | Host may answer |
|---|---|
| readPreferences, readToolInventory, rescanTools, testTool | `host-failed`, `not-permitted` |
| browseExecutable | `host-failed`, `not-permitted`, `cancelled` |
| applyPreferencesPatch | `host-failed`, `not-permitted`, the FR-024 codes |

Any other failure code in a host answer, including the shell's own codes (`capability-missing`, `not-available`,
`malformed-answer`, `stale`), is `malformed-answer`. The Rust and TypeScript result types can represent every code
(FR-002); hosts MUST NOT send codes outside their entry point's list.

**Result validator** (plan D7; both runtimes): `validateResult(entryPoint, capabilities, issued, request, answer)`
→ outcome. `request` is the TestToolRequest or BrowseRequest for those entry points and absent otherwise. It
decodes `answer` as a `SettingsResult` of the entry point's `T` (the `value` presence rule and the browse location
rule included), checks the echo, the code list above, the snapshot
rules, the observation `tool` equality and the `tools.edit-path` location rule (no observation `location` in an
inventory or test result, no snapshot `device`, when `capabilities` lacks `tools.edit-path`), and returns either the
host's outcome or `{ ok: false, code: "malformed-answer" }`. `malformed-answer` is a validator outcome, not a decode
code.

## Intent payloads (FR-027, D9)

The CustomEvent `detail` is the screen-filled part. Each has `schemaVersion: 1`.

| Intent | detail | Capability | Subject / binding |
|---|---|---|---|
| `studio-settings-patch` | PreferencesPatch without `projectId` | `settings.write`; also `tools.edit-path` when it sets or resets a `customLocation` field (contract § Entry points, step 4) | `studio-settings-patch` + scope; project-bound only for `project` |
| `studio-tool-test` | `{ tool, candidate: { kind: "automatic" } \| { kind: "custom", location } }` | `tools.test` | + tool; project-bound |
| `studio-tool-browse` | `{ tool }` | `tools.browse` | + tool; project-independent |
| `studio-tools-rescan` | `{}` (only `schemaVersion`) | `tools.scan` | no target; project-bound |
| `studio-open-setup-guidance` | `{ tool? }` | none | no host request |
| `studio-open-diagnostics` | `{ tool? }` | none | no host request |

The `studio-settings-patch` detail is the PatchDetail above. Decode codes: unknown key → `unknown-field`; unknown tool → `unknown-tool`; bad value or relative location →
`invalid-value`; the patch detail uses the patch codes (`projectId` present in the detail → `malformed-patch`,
because the shell fills it).

## Late-result helper state (FR-026)

Per subject: `{ requestId, binding, settled }`. Subjects are opaque strings supplied by the caller, so the helper
spells no settings literal. `issue(subject, binding)` replaces the entry. `accept(subject, result, currentProject)`
applies the rules (1) to (4) of FR-026 and marks the entry settled whenever it returns true, whatever the outcome
(a failure outcome settles the request too). A result whose subject has no entry is dropped.
