# Studio settings vocabulary (contract, schema version 1)

Design copy for mission 030. Phase 1 of the tasks publishes it as `contracts/studio/settings/README.md`, together
with the tables of [data-model.md](../data-model.md) (tools, capabilities, field ownership, entities, results,
intents), so the published document stands on its own. After phase 1 the published README is the authority and this
copy is design history (plan D1). The TypeScript parity test parses the README's field ownership table and checks
each row's scope, path, type and default against the FR-022 list it holds.

This vocabulary is Studio's own. It does not extend, import or change the vendored Mission Status contract
(`contracts/spec-kitty/`). The Rust side is `studio_core::settings`. The TypeScript side is
`packages/mission-ui/src/contract/settings/` (types, decoders, canonical form, derived rules, result validator),
reached by Node code through the side-effect-free deep path `@moes-media/mission-ui/src/contract/settings/index` and
by screens also through the `@moes-media/mission-ui` root, and `@moes-media/mission-shell/shell` (host members,
guarded entry points, late-result helper).

## Documents

The top-level documents are: capability document, tool inventory, preferences snapshot, preferences patch, settings
result, and intent payloads. A tool observation appears inside an inventory or a test result. A request envelope and
the host requests (TestToolRequest, BrowseRequest) are arguments to the host, never top-level documents: they carry
no `schemaVersion`, both runtimes decode them, and they have fixture kinds of their own. The envelope's fields are
echoed in the result. Each top-level document starts with `schemaVersion: 1` (any JSON number whose value is 1; the
canonical form writes `1`).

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
4. Then the known keys, in the order of the entity's table in data-model.md. A missing required key gives
   `invalid-value` (patch: as step 1) at the object's pointer.
5. Arrays are checked by index, each element fully (steps 1 to 5) before the next. A uniqueness check runs when the
   duplicate element's key field (`tool`, widget `id`, a `reset` entry) is decoded, before that element's later
   fields, and is reported at the later duplicate.
6. Patches apply the FR-024 step order across the whole patch before any later step: every `malformed-patch` check,
   then `invalid-scope`, `unknown-tool`, `unknown-field`, `invalid-value`.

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
carried, never compared with a clock.

## Canonical form

A decoded value re-encodes to compact JSON (no insignificant whitespace):

- object keys sorted by code point;
- optional fields omitted when absent, and `null` never written;
- an empty object whose members are all optional omitted (data-model § PreferencesSnapshot);
- `schemaVersion` written as the integer `1`;
- capability names sorted and de-duplicated, with unknown names dropped; a capability document's `hostLabel` kept
  as the same string when present (data-model § CapabilityDocument);
- a patch always has both `set` (object) and `reset` (array, in input order);
- other arrays keep their order.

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
- Both harnesses are strict, and a fixture that breaks any of these rules fails the suite: an unknown key in the
  fixture envelope (top level, `expect`, `derived`, or a `result:*` `input`) fails; `name` equals the file stem;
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
- A `result:<entry point>` fixture runs the result validator (data-model § SettingsResult; plan D7) on both
  runtimes. Its `input` is `{ "issued": <envelope>, "request"?: <TestToolRequest or BrowseRequest>,
  "capabilities"?: "<capability fixture name, default desktop>", "result": <the host's answer> }`, and its `expect`
  is `{ "outcome": <outcome> }` instead of `ok`/`canonical`/`code`/`path`. The outcome is `{ "ok": true,
  "canonical": <canonical value> }` (`{ "ok": true }` for apply) or `{ "ok": false, "code": "<code>" }`, where the
  code is a host code passed through (`host-failed`, `not-permitted`, `cancelled`, an FR-024 code) or the
  validator's `malformed-answer`. It has no `path`. A cancelled answer that decodes is
  `{ "outcome": { "ok": false, "code": "cancelled" } }`.
- Both runtimes' tests enumerate the directory, so a new file is covered without a code change.

Minimum fixture names (FR-004, FR-011, FR-022, FR-024, D7, D9, D11):

| Group | Fixtures |
|---|---|
| Capabilities | `desktop`, `dashboard`, `no-capabilities`, `capabilities-unknown-name`, `capabilities-unknown-key` (invalid: `unknown-field`), `capabilities-schema-version-float` (`"schemaVersion": 1.0`, valid, canonical `1`), `capabilities-schema-version-2` (`"schemaVersion": 2`: `invalid-value` at `/schemaVersion`; the shell resolves it to the empty set), `capabilities-host-label` (valid: a few names and `"hostLabel": "Desktop"`; canonical keeps the label unchanged, and the decoded CapabilitySet holds the names only), `capabilities-host-label-not-string` (`"hostLabel": 1`: `invalid-value` at `/hostLabel`) |
| Inventory | `inventory-desktop`, `inventory-dashboard` (tag `dashboard`), `degraded`, `optional-only`, `totals` (at least one row in each total: available, attention and untested; FR-004 as amended by the operator's I1 decision), `inventory-empty`, `inventory-running`, `inventory-partial`, `inventory-duplicate-tool` (`invalid-value`), `inventory-unknown-tool` (`unknown-tool`), `inventory-unknown-field` (`unknown-field`) |
| Observation | `observation-untested`, `observation-permission-denied`, `observation-reason-on-available` (`invalid-value`), `observation-incompatible-wrong-reason` (`invalid-value`), `observation-untested-with-time` (`invalid-value`), `observation-source-bad-kind` (`invalid-value` at `/source/kind`), `observation-source-foreign-key` (`{ "kind": "custom", "via": "search-path" }`: `unknown-field` at `/source/via`), `observation-unavailable-no-reason` (`unavailable` with no `reason`: `invalid-value`), `observation-purpose-mismatch` (`invalid-value` at `/purpose`), `observation-kind-mismatch` (`invalid-value` at `/kind`), `observation-requirement-mismatch` (`invalid-value` at `/requirement`), `observation-bad-time` (a `lastCheckedAt` without the `Z` suffix: `invalid-value` at `/lastCheckedAt`), `observation-null-optional` (`"version": null`: `invalid-value` at `/version`), `observation-unknown-action` (`invalid-value` at `/actions/<i>`), `observation-duplicate-action` (`invalid-value` at the later duplicate's `/actions/<i>`) |
| Snapshot | `snapshot-desktop`, `snapshot-no-project`, `snapshot-dashboard` (tag `dashboard`; no `device` scope), `snapshot-application-absent` (valid), `snapshot-empty-objects` (valid; canonical drops the empty objects), `snapshot-application-foreign-key` (a device key under `application`: `unknown-field`), `snapshot-device-unknown-tool` (`unknown-tool`), `snapshot-project-location-key` (a location key under `project`: `unknown-field`) |
| Patch | `patch-theme`, `patch-reset-location`, `patch-location-posix`, `patch-location-windows`, `patch-location-unc`, `patch-location-with-space-arg` (`/usr/bin/git --version`, valid), `patch-widgets`, `invalid-scope` (device field under project), `unknown-tool`, `malformed-patch` (unknown top-level key), `unknown-field` (`tools.git.arguments`), `invalid-value` (relative location), `patch-drive-relative` (`invalid-value`), `patch-unknown-tool-under-project` (`invalid-scope`), `patch-set-array` (`malformed-patch`), `patch-reset-number` (`malformed-patch`), `patch-empty` (`malformed-patch`), `patch-set-and-reset` (`malformed-patch`), `patch-widgets-duplicate` (`invalid-value`), `patch-set-wrong-type` (a number for `appearance.theme`: `invalid-value`), `patch-scope-not-string` (`malformed-patch`), `patch-project-id-missing` (`invalid-scope`), `patch-reset-duplicate` (the same field twice in `reset`: `invalid-value` at the later duplicate's `/reset/<i>`), `patch-unknown-keys-astral` (two unknown keys inside `set`, one above U+FFFF and one in U+E000 to U+FFFF, inserted in reverse code-point order: `unknown-field` at the smaller code point) |
| Envelope and requests | `envelope-project`, `envelope-none`, `envelope-empty-request-id` (`invalid-value`), `envelope-empty-project-id` (`invalid-value`), `envelope-unknown-key` (`unknown-field`), `request-test-custom`, `request-test-bad-candidate-kind` (`invalid-value` at `/candidate/kind`), `request-test-candidate-foreign-key` (`{ "kind": "automatic", "location": "/usr/bin/git" }`: `unknown-field`), `request-browse`, `request-browse-unknown-key` (`unknown-field`) |
| First error (multi-defect) | `first-error-unknown-keys-reversed` (two unknown keys, inserted in reverse code-point order), `first-error-unknown-astral` (two unknown keys of an object straddling the surrogate range), `first-error-unknown-and-bad-field` (an unknown key and a bad known field: `unknown-field`), `first-error-two-bad-fields` (two bad known fields, in reverse table order: the earlier table field), `first-error-two-bad-elements` (two bad array elements: the lower index), `first-error-duplicate-then-bad` (a duplicate inventory row whose later field is also bad: `invalid-value` at its `/tools/i/tool`) |
| Result | `result-snapshot-project-mismatch`, `result-snapshot-project-under-none` and `result-snapshot-project-missing` (all `malformed-answer`, SPEC-3-02), `result-echo-mismatch` (`malformed-answer`), `result-shell-code-from-host` (`malformed-answer`), `result-read-cancelled` (`cancelled` from readPreferences: `malformed-answer`), `result-browse-cancelled` (`cancelled`), `result-test-ok`, `result-test-tool-mismatch` (observation `tool` differs from `input.request.tool`: `malformed-answer`), `result-test-not-permitted` (`not-permitted`, capabilities `dashboard`), `result-apply-not-permitted` (`not-permitted`), `result-inventory-location-without-edit-path` (capabilities `dashboard`, a row with `location`: `malformed-answer`), `result-snapshot-device-without-edit-path` (capabilities `dashboard`, a `device` member: `malformed-answer`), `result-malformed-value` (`malformed-answer`). One accepted outcome per entry point besides `result-test-ok`: `result-snapshot-ok` (readPreferences, project envelope, snapshot with the same `projectId`), `result-apply-ok` (applyPreferencesPatch, `{ "ok": true }` with no `value`: outcome `{ "ok": true }`), `result-inventory-ok` (readToolInventory, capabilities `desktop`, a row with `location`), `result-rescan-ok` (rescanTools), `result-browse-ok` (browseExecutable, `{ "location": <absolute> }`). Value rules: `result-apply-with-value` (an apply success with a `value`: `malformed-answer`), `result-snapshot-without-value` (a readPreferences success without `value`: `malformed-answer`), `result-browse-relative-location` (a browse success whose `location` is relative: `malformed-answer`), `result-test-location-without-edit-path` (capabilities `dashboard`, a testTool observation with `location`: `malformed-answer`; the validator does not repeat the entry point's capability step) |
| Intents (one valid and at least one invalid per intent, plan D9) | `intent-patch-theme`, `intent-patch-with-project-id` (`malformed-patch`), `intent-tool-test-custom`, `intent-tool-test-relative` (`invalid-value`), `intent-tool-browse`, `intent-tool-browse-unknown-tool` (`unknown-tool`), `intent-rescan`, `intent-rescan-extra-key` (`unknown-field`), `intent-open-setup-guidance` (with `tool`), `intent-open-setup-guidance-unknown-tool` (`unknown-tool`), `intent-open-diagnostics`, `intent-open-diagnostics-extra-key` (`unknown-field`) |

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
6. The answer goes through the result validator (data-model § SettingsResult): it does not decode, does not echo
   the envelope, has a value of the wrong type (a browse `location` that is not absolute included), has a `value`
   on an apply success or lacks one on any other success, carries a failure code outside the entry point's "Host
   may answer" list (the shell's own codes included), breaks a snapshot project rule, names another tool than the
   request, or carries a location the capabilities forbid (no `tools.edit-path`) → `malformed-answer`.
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
rules in their own suites; this mission pins the codes and the validator by fixtures on both runtimes.

## Intents (FR-027)

The table is in data-model.md § Intent payloads. Payload ownership:

- The screen fills the `detail`, `schemaVersion` included.
- The shell fills the request envelope, from the late-result helper's `issue`.
- For a project-scope patch, the apply entry point fills the patch's `projectId` from the envelope (step 3 above),
  so a caller cannot supply a different one.

The two navigation intents make no host request. Each intent's failures are those of its entry point above.

## Compatibility

Adding a tool, capability name, field, reason or code is a contract change: both runtimes, the fixtures and this
document change together. An unknown capability *name* is the only tolerated unknown (FR-008). A future schema
version is a new value of `schemaVersion`; version 1 decoders reject it.
