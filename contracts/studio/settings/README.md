# Studio settings vocabulary (contract, schema version 1)

**This file is the authority for the Studio settings vocabulary.** It was published by phase 1 of mission 030 from
the design copy [`settings-vocabulary.md`](../../../specs/030-tool-vocabulary/contracts/settings-vocabulary.md) and
the tables of [`data-model.md`](../../../specs/030-tool-vocabulary/data-model.md) (plan D1), so that it stands on its
own. Those two files are design history from now on; where they and this file differ, this file wins. The
TypeScript parity test parses the [field ownership table](#field-ownership) below and checks each row's scope, path,
type and default against the FR-022 list it holds.

This vocabulary is Studio's own. It does not extend, import or change the vendored Mission Status contract
(`contracts/spec-kitty/`). The Rust side is `studio_core::settings`. The TypeScript side is
`packages/mission-ui/src/contract/settings/` (types, decoders, canonical form, derived rules, result validator),
reached by Node code through the side-effect-free deep path `@moes-media/mission-ui/src/contract/settings/index` and
by screens also through the `@moes-media/mission-ui` root, and `@moes-media/mission-shell/shell` (host members,
guarded entry points, late-result helper). The fixtures are in [`fixtures/`](fixtures/).

## Documents

The top-level documents are: capability document, tool inventory, preferences snapshot, preferences patch, settings
result, and intent payloads. A tool observation appears inside an inventory or a test result. A request envelope and
the host requests (TestToolRequest, BrowseRequest) are arguments to the host, never top-level documents: they carry
no `schemaVersion`, both runtimes decode them, and they have fixture kinds of their own. The envelope's fields are
echoed in the result. Each top-level document starts with `schemaVersion: 1` (any JSON number whose value is 1; the
canonical form writes `1`).

Wire names are camelCase. In the entity tables below, "opt" means the key may be absent, and absent means "not
set". `null` is never valid unless a row says so; a `null` given for an optional field is `invalid-value`. Field
order in each table is the **decode order** (§ Decode order and errors, step 4). Every top-level document has
`schemaVersion: 1` first.

`schemaVersion` is valid when it is a JSON number whose numeric value equals 1, so `1`, `1.0` and `1e0` are all
valid (TypeScript cannot see the lexical form after `JSON.parse`; Rust compares the `f64` value). The canonical form
always writes the integer `1`. A fixture pins `1.0`.

Tagged unions (`source`, `candidate`, `outcome`) are decoded discriminator first: a missing or unknown
discriminator (`kind`, `ok`) is `invalid-value` at its pointer, and only then are that variant's keys checked for
unknown keys and decoded (§ Decode order and errors).

## CapabilityDocument (FR-008, FR-009, FR-010, FR-012)

Not a host request (spec-gate answer SPEC-3-01 = A): `ShellHost.capabilities()` answers this document directly.

| Field | Type | Rule |
|---|---|---|
| `schemaVersion` | `1` | numeric value other than 1 → `invalid-value` |
| `capabilities` | string[] | each a string (else `invalid-value`); unknown names dropped on decode; duplicates collapse |
| `hostLabel` | string, opt | display only; not a string (including `null`) → `invalid-value` at `/hostLabel`; no decision function takes it (FR-009) |

The decoder returns the decoded document: a **CapabilitySet** and, apart from it, the optional label. The
CapabilitySet is the set of the known names:

| Capability name | Grants |
|---|---|
| `settings.read` | reading the preferences snapshot |
| `settings.write` | applying a preferences patch |
| `tools.observe` | reading the tool inventory |
| `tools.scan` | rescanning the tools |
| `tools.test` | testing a tool |
| `tools.browse` | browsing for an executable |
| `tools.edit-path` | setting or resetting a `tools.<tool id>.customLocation` field, and seeing locations |
| `diagnostics.read` | reading diagnostics |

The CapabilitySet holds the names only and has no label field, in Rust and in TypeScript, so FR-009 holds by type:
`safeCapabilities` returns the CapabilitySet alone, and every guarded entry point and derived function
(`offerAction`, `offeredActions`) takes the CapabilitySet, never the document or the label. No capability name
grants running a command line (FR-012).

Canonical form of a capability document: `schemaVersion`, the names sorted without duplicates or unknown names,
and `hostLabel` kept as the same string when present (any string, the empty string included, carried unchanged; no
trimming or normalisation), omitted when absent. Fixtures pin a document with a label and a non-string label
(§ Minimum fixture names, Capabilities). An unknown *key* is `unknown-field`. In the shell, any decode failure gives
the empty set.

Named sets (each is a capability fixture of the same name, except **none**, whose fixture is `no-capabilities`):

| Set | Names |
|---|---|
| **desktop** | all eight |
| **dashboard** | `settings.read`, `tools.observe`, `diagnostics.read` |
| **none** | `[]` |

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

The first four actions (`test`, `browse`, `set-custom-path`, `reset-to-automatic`) are mutating or probing actions;
the two others are navigation actions.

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
`{ available, attention, untested }`, counted by availability alone (`available` → available; `unavailable` or
`incompatible` → attention; `untested` or `pending` → untested); the three add up to `tools.length`.

## PreferencesSnapshot (FR-021, FR-022)

| Field | Type | Rule |
|---|---|---|
| `schemaVersion` | `1` | |
| `application` | object `{ appearance?: { theme?, density?, reducedMotion? }, startup?: { open? } }`, opt | absent = nothing set; any other key, including a key owned by another scope, → `unknown-field` |
| `device` | object `{ tools?: { <tool id>: { customLocation? } } }`, opt | unknown tool id → `unknown-tool`; any other key → `unknown-field` |
| `project` | `{ projectId, provider?, dashboard?: { widgets? } }`, opt | absent when no project is open; any other key, including a location key, → `unknown-field` |

`project.projectId` is a required, non-empty string: missing, not a string or the empty string → `invalid-value`
(at `/project/projectId`, or at `/project` when the key is missing). *Operator-stated rule U2 (tasks approval,
`approvals.md`, 2026-12-30; analysis U2), pinned by the fixtures `snapshot-project-empty-id` and
`snapshot-project-missing-id`.* It gives the snapshot's
project identity the same rule as `RequestEnvelope.projectId` and FR-025, so a bare snapshot with an empty project
identity is rejected the same way on both runtimes, not only inside a result.

Canonical form: an object all of whose members are optional and that is empty (`application`, `appearance`,
`startup`, `device`, `device.tools`, a tool entry, `dashboard`) is omitted, because absent and empty both mean
"nothing set". `project` always keeps `projectId`. Fixtures pin an absent `application` and a snapshot of empty
objects.

### Field ownership

Each field has exactly one owning scope (FR-022). The field path is the name a patch uses; the default is the value
that applies when the field is absent.

| Scope | Field path | Type | Default |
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

Under the snapshot's `device.tools`, the unknown tool ids are checked first, as the unknown keys of that object
(§ Decode order and errors, step 3): the smallest by code point is `unknown-tool` at `/device/tools/<id>`. The known
tool entries are then decoded in tool table order (`git`, `spec-kitty`, `mission-status`, `specify`), not in key
order. *Operator decision (phase 3, 2026-12-30), pinned by `snapshot-device-unknown-tools-smallest` and
`snapshot-device-tools-table-order`.*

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
by pattern (`tools.<any>.customLocation` is device-owned), where `<any>` is any non-empty text between `tools.` and
`.customLocation`, dots included; its tool part is checked in the `unknown-tool` step, and `tools..customLocation`
names no field (`unknown-field`). A `dashboard.widgets` value is decoded in the `invalid-value` step with the widget
decoder, whose own steps apply inside it: an unknown key of a widget object is `unknown-field` at
`/set/dashboard.widgets/<i>/<key>`. Canonical form: always `set` and `reset`. *Operator decision (phase 3,
2026-12-30), pinned by `patch-location-tool-with-dots`, `patch-location-tool-with-dots-under-application`,
`patch-location-empty-tool` and `patch-widgets-unknown-key`.*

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
| `projectId` | string, opt | must equal the issued binding (else `malformed-answer`): present with the same value when the issued envelope has a `projectId`, absent when it has none; a different value, a dropped one or an added one is `malformed-answer` |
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

Codes a host may send, per entry point (§ Entry points and failures):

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
rule included), checks the echo, the code list above, the snapshot rules, the observation `tool` equality and the
`tools.edit-path` location rule (no observation `location` in an inventory or test result, no snapshot `device`,
when `capabilities` lacks `tools.edit-path`), and returns either the host's outcome or
`{ ok: false, code: "malformed-answer" }`. `malformed-answer` is a validator outcome, not a decode code. A `testTool`
success is `malformed-answer` when `request` is absent or is not a TestToolRequest, because the identity rule cannot
hold. *Operator decision (phase 3, 2026-12-30), pinned by `result-test-without-request`.*

## Intent payloads (FR-027, D9)

The CustomEvent `detail` is the screen-filled part. Each has `schemaVersion: 1`.

| Intent | detail | Capability | Subject / binding |
|---|---|---|---|
| `studio-settings-patch` | PreferencesPatch without `projectId` | `settings.write`; also `tools.edit-path` when it sets or resets a `customLocation` field (§ Entry points and failures, step 4) | `studio-settings-patch` + scope; project-bound only for `project` |
| `studio-tool-test` | `{ tool, candidate: { kind: "automatic" } \| { kind: "custom", location } }` | `tools.test` | + tool; project-bound |
| `studio-tool-browse` | `{ tool }` | `tools.browse` | + tool; project-independent |
| `studio-tools-rescan` | `{}` (only `schemaVersion`) | `tools.scan` | no target; project-bound |
| `studio-open-setup-guidance` | `{ tool? }` | none | no host request |
| `studio-open-diagnostics` | `{ tool? }` | none | no host request |

The `studio-settings-patch` detail is the PatchDetail above. Decode codes: unknown key → `unknown-field`; unknown
tool → `unknown-tool`; bad value or relative location → `invalid-value`; the patch detail uses the patch codes
(`projectId` present in the detail → `malformed-patch`, because the shell fills it).

Payload ownership:

- The screen fills the `detail`, `schemaVersion` included.
- The shell fills the request envelope, from the late-result helper's `issue`.
- For a project-scope patch, the apply entry point fills the patch's `projectId` from the envelope (§ Entry points
  and failures, step 3), so a caller cannot supply a different one.

The two navigation intents make no host request. Each intent's failures are those of its entry point
(§ Entry points and failures).

## Decode order and errors

Both runtimes decode from parsed JSON and report the **first** error as `{ code, path }`. `path` is a JSON Pointer
(RFC 6901) to the offending value, or to the object for a missing key.

1. The value must have the expected JSON type (object, array, string, boolean, number). Otherwise the code is
   `invalid-value`, except for the FR-024 `malformed-patch` causes of a patch or patch detail: the patch itself not
   an object, `schemaVersion` missing or not 1, `scope` missing or not a string, `set` not an object, `reset` not a
   list or holding a non-string. A wrong-typed value inside `set` is `invalid-value`; a missing, non-string or empty
   `projectId` under scope `project` is `invalid-scope`.
2. For a tagged union (`source`, `candidate`, `outcome`), the discriminator (`kind`, `ok`) is checked first: missing
   or unknown gives `invalid-value` at the discriminator's pointer (at the object for a missing one). Steps 3 and 4
   then apply with the chosen variant's keys, so a key of another variant is `unknown-field`.
3. For an object, unknown keys come next: the smallest unknown key, by code point, is reported as `unknown-field`
   at `<object>/<key>`. In a patch, an unknown **top-level** key is `malformed-patch` (FR-024). Keys are compared by
   Unicode code point: Rust `str` ordering; TypeScript MUST compare code points (for example by iterating with
   `codePointAt`) and MUST NOT use the default `sort()` or `<` on strings, which compare UTF-16 code units and
   disagree for a key above U+FFFF against one in U+E000 to U+FFFF.
4. Then the known keys, in the order of the entity's table in this document. A missing required key gives
   `invalid-value` (patch: as step 1) at the object's pointer.
5. Arrays are checked by index, each element fully (steps 1 to 5) before the next. A uniqueness check runs when the
   duplicate element's key field (`tool`, widget `id`, a `reset` entry) is decoded, before that element's later
   fields, and is reported at the later duplicate.
6. Patches apply the FR-024 step order across the whole patch before any later step: every `malformed-patch` check,
   then `invalid-scope`, `unknown-tool`, `unknown-field`, `invalid-value`.

Pointers that follow from these steps, stated here so that no reading rests on a fixture alone:

- A rule about an object as a whole (a conditional rule between its fields, such as `reason` required for an
  `unavailable` observation, or a patch whose `set` and `reset` are both empty or absent, or a missing `projectId`
  under patch scope `project`) is reported at the pointer of that object; for a top-level document that is the empty
  pointer `""`.
- A field both set and reset in a patch is `malformed-patch` at its entry in `reset` (`/reset/<i>`).
- An unknown or forbidden top-level key of a patch or patch detail (including `projectId` in a patch detail) is
  `malformed-patch` at `/<key>`.
- An unknown tool id under the snapshot's `device.tools` is `unknown-tool` at `/device/tools/<id>`.

Codes: `malformed-patch`, `invalid-scope`, `unknown-tool`, `unknown-field`, `invalid-value`. At a guarded entry
point any decode error in a host answer becomes `malformed-answer` (D7). For the capability document it becomes the
empty set instead.

**Absolute location** (FR-022) is purely syntactic and the same everywhere: a non-empty string that starts with `/`,
or with `[A-Za-z]:\` or `[A-Za-z]:/`, or with `\\` followed by a non-empty server, `\` and a non-empty share. The
whole string is one location, spaces included. Anything else is `invalid-value`.

**Use of a location (normative for every host).** A location is used only as the program path of a direct process
start: no shell, no splitting on spaces, no expansion of environment variables or `~`, and no command line built
from it. That is why `/usr/bin/git --version` is a valid location that later tests as not found, and why FR-012 can
say no field holds a command line. Discovery (#76) and hosts 016 and 017 test this rule; whether Windows `.bat` or
`.cmd` locations are refused is left to #76 under it.

**Times** are RFC 3339 in UTC with a `Z` suffix and optional fractional seconds. The shape is checked; values are
carried, never compared with a clock. The shape is exactly `YYYY-MM-DDTHH:MM:SS`, then optionally `.` and one or more
digits, then `Z`, with ASCII digits and an upper-case `T` and `Z`. No range check is made, so `2026-13-32T25:61:61Z`
has the shape. *Operator decision (phase 3, 2026-12-30), pinned by `observation-time-shape-only`,
`observation-time-lower-case` and `observation-time-empty-fraction`.*

## Canonical form

A decoded value re-encodes to compact JSON (no insignificant whitespace):

- object keys sorted by code point;
- optional fields omitted when absent, and `null` never written;
- an empty object whose members are all optional omitted (§ PreferencesSnapshot);
- `schemaVersion` written as the integer `1`;
- capability names sorted and de-duplicated, with unknown names dropped; a capability document's `hostLabel` kept
  as the same string when present (§ CapabilityDocument);
- a patch always has both `set` (object) and `reset` (array, in input order);
- other arrays keep their order;
- strings (keys and values) escaped as stated below.

String escaping: `"` is written `\"` and `\` is written `\\`; U+0008, U+0009, U+000A, U+000C and U+000D are written
`\b`, `\t`, `\n`, `\f` and `\r`; every other code point below U+0020 is written `\u00XX` with lower-case hex
digits (U+001F is `\u001f`). Every other character is written as itself, unescaped: `/`, U+007F, U+2028, U+2029,
other non-ASCII characters and characters above U+FFFF included. This is what `serde_json` and `JSON.stringify` write
for a string without a lone surrogate. A string that holds a lone surrogate is outside this contract (Rust cannot
decode it). *Operator decision (phase 3, 2026-12-30; architecture ARCH-011), pinned by
`capabilities-host-label-escapes` through `expect.canonicalString`.*

Two runtimes agree on a value when their canonical strings are byte-equal.

## Fixture format

`contracts/studio/settings/fixtures/<name>.json`, one fixture per file, `<name>` in kebab case:

```json
{
  "name": "<name>",
  "document": "capabilities | inventory | observation | snapshot | patch | envelope | request:testTool | request:browseExecutable | result:<entry point> | intent:<intent name>",
  "tags": ["dashboard"],
  "input": {},
  "expect": { "ok": true, "canonical": {}, "derived": {} }
}
```

- An invalid fixture has `"expect": { "ok": false, "code": "<code>", "path": "<pointer>" }`.
- A valid fixture may also have `"canonicalString": "<text>"` in `expect`: the exact canonical string, which both
  harnesses compare byte for byte with their writer's output (`expect.canonical` alone is compared through the
  writer, so it cannot pin the writer's bytes).
- Both harnesses are strict, and a fixture that breaks any of these rules fails the suite: an unknown key in the
  fixture envelope (top level, `expect`, `derived`, or a `result:*` `input`) fails; `expect.canonicalString`, when
  present, is a string and the fixture is valid; `name` equals the file stem;
  `expect.canonical` is required when `expect.ok` is true, and `code` plus `path` when it is false; every key of
  `offer` and every `input.capabilities` names an existing capability fixture. Each suite asserts that the
  enumerated fixture names contain every name of the minimum list below, so an empty or misdirected directory walk
  fails, and that the valid `inventory` fixtures together hold at least one row of each availability (`untested`,
  `pending`, `available`, `unavailable`, `incompatible`; FR-004).
- `tags` is optional. `dashboard` marks a fixture that the FR-020 test checks: no `location` anywhere, and no
  `test`, `browse`, `set-custom-path` or `reset-to-automatic` in any `actions`.
- `derived` is optional:
  - `totals` (inventory);
  - `impact` (map from tool id to impact; inventory or observation);
  - `offer` (map from capability fixture name to a map from tool id to the offered action list; inventory or
    observation).
- A `result:<entry point>` fixture runs the result validator (§ SettingsResult; plan D7) on both runtimes. Its
  `input` is `{ "issued": <envelope>, "request"?: <TestToolRequest or BrowseRequest>, "capabilities"?: "<capability
  fixture name, default desktop>", "result": <the host's answer> }`, and its `expect` is `{ "outcome": <outcome> }`
  instead of `ok`/`canonical`/`code`/`path`. The outcome is `{ "ok": true, "canonical": <canonical value> }`
  (`{ "ok": true }` for apply) or `{ "ok": false, "code": "<code>" }`, where the code is a host code passed through
  (`host-failed`, `not-permitted`, `cancelled`, an FR-024 code) or the validator's `malformed-answer`. It has no
  `path`. A cancelled answer that decodes is `{ "outcome": { "ok": false, "code": "cancelled" } }`.
- Both runtimes' tests enumerate the directory, so a new file is covered without a code change.

Minimum fixture names (FR-004, FR-011, FR-022, FR-024, D7, D9, D11; and the operator-stated rule U2):

| Group | Fixtures |
|---|---|
| Capabilities | `desktop`, `dashboard`, `no-capabilities`, `capabilities-unknown-name`, `capabilities-unknown-key` (invalid: `unknown-field`), `capabilities-schema-version-float` (`"schemaVersion": 1.0`, valid, canonical `1`), `capabilities-schema-version-2` (`"schemaVersion": 2`: `invalid-value` at `/schemaVersion`; the shell resolves it to the empty set), `capabilities-host-label` (valid: a few names and `"hostLabel": "Desktop"`; canonical keeps the label unchanged, and the decoded CapabilitySet holds the names only), `capabilities-host-label-not-string` (`"hostLabel": 1`: `invalid-value` at `/hostLabel`), `capabilities-host-label-escapes` (valid: a label with control characters, a quote, a backslash, `/`, U+007F, U+2028, U+2029, non-ASCII and an astral character; `expect.canonicalString` pins the escaping) |
| Inventory | `inventory-desktop`, `inventory-dashboard` (tag `dashboard`), `degraded`, `optional-only`, `totals` (at least one row in each total: available, attention and untested; FR-004 as amended by the operator's I1 decision), `inventory-empty`, `inventory-running`, `inventory-partial`, `inventory-duplicate-tool` (`invalid-value`), `inventory-unknown-tool` (`unknown-tool`), `inventory-unknown-field` (`unknown-field`), `inventory-missing-tools` (no `tools`: `invalid-value` at the empty pointer) |
| Observation | `observation-untested`, `observation-permission-denied`, `observation-reason-on-available` (`invalid-value`), `observation-incompatible-wrong-reason` (`invalid-value`), `observation-untested-with-time` (`invalid-value`), `observation-source-bad-kind` (`invalid-value` at `/source/kind`), `observation-source-foreign-key` (`{ "kind": "custom", "via": "search-path" }`: `unknown-field` at `/source/via`), `observation-unavailable-no-reason` (`unavailable` with no `reason`: `invalid-value`), `observation-purpose-mismatch` (`invalid-value` at `/purpose`), `observation-kind-mismatch` (`invalid-value` at `/kind`), `observation-requirement-mismatch` (`invalid-value` at `/requirement`), `observation-bad-time` (a `lastCheckedAt` without the `Z` suffix: `invalid-value` at `/lastCheckedAt`), `observation-null-optional` (`"version": null`: `invalid-value` at `/version`), `observation-unknown-action` (`invalid-value` at `/actions/<i>`), `observation-duplicate-action` (`invalid-value` at the later duplicate's `/actions/<i>`), `observation-time-shape-only` (`lastCheckedAt` `2026-13-32T25:61:61.5Z`: valid, no range check), `observation-time-lower-case` (lower-case `t` and `z`: `invalid-value` at `/lastCheckedAt`), `observation-time-empty-fraction` (`.` with no digit: `invalid-value` at `/lastCheckedAt`) |
| Snapshot | `snapshot-desktop`, `snapshot-no-project`, `snapshot-dashboard` (tag `dashboard`; no `device` scope), `snapshot-application-absent` (valid), `snapshot-empty-objects` (valid; canonical drops the empty objects), `snapshot-application-foreign-key` (a device key under `application`: `unknown-field`), `snapshot-device-unknown-tool` (`unknown-tool`), `snapshot-project-location-key` (a location key under `project`: `unknown-field`), `snapshot-project-empty-id` (`"projectId": ""` under `project`: `invalid-value` at `/project/projectId`; operator-stated rule U2), `snapshot-project-missing-id` (`project` without `projectId`: `invalid-value` at `/project`; U2 and § Decode order and errors, step 4), `snapshot-device-unknown-tools-smallest` (unknown tool ids `svn` and `bzr` beside a `git` entry with a bad location: `unknown-tool` at `/device/tools/bzr`), `snapshot-device-tools-table-order` (bad locations under `mission-status` and `spec-kitty`: `invalid-value` at `/device/tools/spec-kitty/customLocation`, tool table order) |
| Patch | `patch-theme`, `patch-reset-location`, `patch-location-posix`, `patch-location-windows`, `patch-location-unc`, `patch-location-with-space-arg` (`/usr/bin/git --version`, valid), `patch-widgets`, `invalid-scope` (device field under project), `unknown-tool`, `malformed-patch` (unknown top-level key), `unknown-field` (`tools.git.arguments`), `invalid-value` (relative location), `patch-drive-relative` (`invalid-value`), `patch-unknown-tool-under-project` (`invalid-scope`), `patch-set-array` (`malformed-patch`), `patch-reset-number` (`malformed-patch`), `patch-empty` (`malformed-patch`), `patch-set-and-reset` (`malformed-patch`), `patch-widgets-duplicate` (`invalid-value`), `patch-set-wrong-type` (a number for `appearance.theme`: `invalid-value`), `patch-scope-not-string` (`malformed-patch`), `patch-project-id-missing` (`invalid-scope`), `patch-reset-duplicate` (the same field twice in `reset`: `invalid-value` at the later duplicate's `/reset/<i>`), `patch-unknown-keys-astral` (two unknown keys inside `set`, one above U+FFFF and one in U+E000 to U+FFFF, inserted in reverse code-point order: `unknown-field` at the smaller code point), `patch-location-tool-with-dots` (scope `device`, `tools.git.exe.customLocation`: `unknown-tool`), `patch-location-tool-with-dots-under-application` (the same path under scope `application`: `invalid-scope`), `patch-location-empty-tool` (`tools..customLocation` in `reset`: `unknown-field` at `/reset/0`), `patch-widgets-unknown-key` (a widget with an unknown key and a bad `visible`: `unknown-field` at `/set/dashboard.widgets/1/order`) |
| Envelope and requests | `envelope-project`, `envelope-none`, `envelope-empty-request-id` (`invalid-value`), `envelope-empty-project-id` (`invalid-value`), `envelope-unknown-key` (`unknown-field`), `envelope-missing-request-id` (no `requestId`: `invalid-value` at the empty pointer), `request-test-custom`, `request-test-bad-candidate-kind` (`invalid-value` at `/candidate/kind`), `request-test-candidate-foreign-key` (`{ "kind": "automatic", "location": "/usr/bin/git" }`: `unknown-field`), `request-browse`, `request-browse-unknown-key` (`unknown-field`) |
| First error (multi-defect) | `first-error-unknown-keys-reversed` (two unknown keys, inserted in reverse code-point order), `first-error-unknown-astral` (two unknown keys of an object straddling the surrogate range), `first-error-unknown-and-bad-field` (an unknown key and a bad known field: `unknown-field`), `first-error-two-bad-fields` (two bad known fields, in reverse table order: the earlier table field), `first-error-two-bad-elements` (two bad array elements: the lower index), `first-error-duplicate-then-bad` (a duplicate inventory row whose later field is also bad: `invalid-value` at its `/tools/i/tool`) |
| Result | `result-snapshot-project-mismatch`, `result-snapshot-project-under-none` and `result-snapshot-project-missing` (all `malformed-answer`, SPEC-3-02), `result-echo-mismatch` (`malformed-answer`), `result-echo-project-mismatch`, `result-echo-project-dropped` and `result-echo-project-added` (the answer's `projectId` differs from the issued one, is missing although one was issued, or is present although none was issued: all `malformed-answer`), `result-shell-code-from-host` (`malformed-answer`), `result-read-cancelled` (`cancelled` from readPreferences: `malformed-answer`), `result-browse-cancelled` (`cancelled`), `result-test-ok`, `result-test-tool-mismatch` (observation `tool` differs from `input.request.tool`: `malformed-answer`), `result-test-not-permitted` (`not-permitted`, capabilities `dashboard`), `result-apply-not-permitted` (`not-permitted`), `result-inventory-location-without-edit-path` (capabilities `dashboard`, a row with `location`: `malformed-answer`), `result-snapshot-device-without-edit-path` (capabilities `dashboard`, a `device` member: `malformed-answer`), `result-malformed-value` (`malformed-answer`). One accepted outcome per entry point besides `result-test-ok`: `result-snapshot-ok` (readPreferences, project envelope, snapshot with the same `projectId`), `result-apply-ok` (applyPreferencesPatch, `{ "ok": true }` with no `value`: outcome `{ "ok": true }`), `result-inventory-ok` (readToolInventory, capabilities `desktop`, a row with `location`), `result-rescan-ok` (rescanTools), `result-browse-ok` (browseExecutable, `{ "location": <absolute> }`). Value rules: `result-apply-with-value` (an apply success with a `value`: `malformed-answer`), `result-snapshot-without-value` (a readPreferences success without `value`: `malformed-answer`), `result-browse-relative-location` (a browse success whose `location` is relative: `malformed-answer`), `result-test-location-without-edit-path` (capabilities `dashboard`, a testTool observation with `location`: `malformed-answer`; the validator does not repeat the entry point's capability step), `result-test-without-request` (a testTool success with no `input.request`: `malformed-answer`) |
| Intents (one valid and at least one invalid per intent, plan D9) | `intent-patch-theme`, `intent-patch-with-project-id` (`malformed-patch`), `intent-tool-test-custom`, `intent-tool-test-relative` (`invalid-value`), `intent-tool-browse`, `intent-tool-browse-unknown-tool` (`unknown-tool`), `intent-rescan`, `intent-rescan-extra-key` (`unknown-field`), `intent-open-setup-guidance` (with `tool`), `intent-open-setup-guidance-unknown-tool` (`unknown-tool`), `intent-open-diagnostics`, `intent-open-diagnostics-extra-key` (`unknown-field`) |

The `document` values of the fixtures: `result:<entry point>` uses the entry point names of § SettingsResult
(`readPreferences`, `applyPreferencesPatch`, `readToolInventory`, `rescanTools`, `testTool`, `browseExecutable`),
and `intent:<intent name>` the intent names of § Intent payloads (for example `intent:studio-tool-test`).

## Entry points and failures (FR-028 to FR-030)

The entry points live in `packages/mission-shell/src/settings/host-settings.ts` and are published from
`@moes-media/mission-shell/shell` (plan D12). Each takes the host and, except `safeCapabilities`, the resolved
capability set as explicit arguments; there is no module state. `SettingsResult<T>` is the answer: its `requestId`
and `projectId` are the issued envelope's, and its `outcome` is the validated one.

| Entry point (shell) | Host member | Capability | Success | Host may answer |
|---|---|---|---|---|
| `safeCapabilities(host)` → `Promise<CapabilitySet>` | `capabilities?()` | none | capability set (names only; the document's `hostLabel` is not part of it, FR-009); any failure → empty set | (bare document, not a result) |
| `safeReadPreferences(host, capabilities, envelope)` | `readPreferences?(envelope)` | `settings.read` | snapshot | `host-failed`, `not-permitted` |
| `safeApplyPreferencesPatch(host, capabilities, envelope, detail: PatchDetail)` | `applyPreferencesPatch?(envelope, patch)` | `settings.write`; also `tools.edit-path` for a patch that sets or resets a `customLocation` field (step 4) | no value | `host-failed`, `not-permitted`, FR-024 codes |
| `safeReadToolInventory(host, capabilities, envelope)` | `readToolInventory?(envelope)` | `tools.observe` | inventory | `host-failed`, `not-permitted` |
| `safeTestTool(host, capabilities, envelope, request: TestToolRequest)` | `testTool?(envelope, request)` | `tools.test` | observation of `request.tool` | `host-failed`, `not-permitted` |
| `safeBrowseExecutable(host, capabilities, envelope, request: BrowseRequest)` | `browseExecutable?(envelope, request)` | `tools.browse` | `{ location }` | `host-failed`, `not-permitted`, `cancelled` |
| `safeRescanTools(host, capabilities, envelope)` | `rescanTools?(envelope)` | `tools.scan` | inventory | `host-failed`, `not-permitted` |

Each of the six returns `Promise<SettingsResult<T>>` and checks in this order, stopping at the first that applies:

1. Capability not granted → `capability-missing`, and the host is not called.
2. Member absent → `not-available`, and nothing is called.
3. Apply only: the detail is decoded as a PatchDetail (`projectId` present → `malformed-patch`); the entry point
   fills `projectId` from the envelope when `scope` is `project`; the filled patch is validated (FR-024). The first
   failure is answered and the host is not called. The host receives the filled patch, so its `projectId` always
   equals the envelope's.
4. Apply only: the filled patch sets or resets a `tools.<tool id>.customLocation` field and the capabilities lack
   `tools.edit-path` → `capability-missing`, and the host is not called (operator, plan gate OQ-1).
5. The call throws or rejects → `host-failed`.
6. The answer goes through the result validator (§ SettingsResult): it does not decode, does not echo the envelope,
   has a value of the wrong type (a browse `location` that is not absolute included), has a `value` on an apply
   success or lacks one on any other success, carries a failure code outside the entry point's "Host may answer"
   list (the shell's own codes included), breaks a snapshot project rule, names another tool than the request, or
   carries a location the capabilities forbid (no `tools.edit-path`) → `malformed-answer`.
7. Otherwise the host's outcome.

The late-result helper then decides whether the consumer applies the outcome; a dropped answer is `stale`, which is
never shown.

## Host enforcement (FR-030, normative for every host)

The shell's capability check is advisory: in dashboard mode the shell is browser code served by the loopback host.
Every host MUST refuse any request its own declared capabilities do not grant, answering `not-permitted` without
acting:

- without `settings.read`: no snapshot; without `settings.write`: no patch is stored;
- without `tools.edit-path`: no patch that sets or resets a `tools.<tool id>.customLocation` field is stored;
- without `tools.observe`: no inventory; without `tools.test`, `tools.browse` or `tools.scan`: no test, browse or
  scan is started.

A host whose declared capabilities lack `tools.edit-path` MUST omit the snapshot's `device` member and every
observation `location`; the result validator answers `malformed-answer` otherwise. Hosts 016 and 017 test these
rules in their own suites; mission 030 pins the codes and the validator by fixtures on both runtimes.

## Compatibility

Adding a tool, capability name, field, reason or code is a contract change: both runtimes, the fixtures and this
document change together. An unknown capability *name* is the only tolerated unknown (FR-008). A future schema
version is a new value of `schemaVersion`; version 1 decoders reject it.
