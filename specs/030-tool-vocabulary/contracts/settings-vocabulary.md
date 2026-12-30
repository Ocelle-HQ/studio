# Studio settings vocabulary (contract, schema version 1)

Design copy for mission 030. Phase 1 of the tasks publishes it as `contracts/studio/settings/README.md`, together
with the tables of [data-model.md](../data-model.md) (tools, capabilities, field ownership, entities, results,
intents), so the published document stands on its own. The two copies are kept in step.

This vocabulary is Studio's own. It does not extend, import or change the vendored Mission Status contract
(`contracts/spec-kitty/`). The Rust side is `studio_core::settings`. The TypeScript side is
`@moes-media/mission-ui` (`contract/settings/`) and `@moes-media/mission-shell` (host members, guarded entry points,
late-result helper).

## Documents

The top-level documents are: capability document, tool inventory, preferences snapshot, preferences patch, settings
result, and intent payloads. A tool observation appears inside an inventory or a test result. A request envelope is
an argument to the host, never a document on its own; its fields are echoed in the result. Each top-level document
starts with `schemaVersion: 1`.

## Decode order and errors

Both runtimes decode from parsed JSON and report the **first** error as `{ code, path }`. `path` is a JSON Pointer
(RFC 6901) to the offending value, or to the object for a missing key.

1. The value must have the expected JSON type (object, array, string, boolean). Otherwise the code is
   `malformed-patch` for a patch or patch detail, and `invalid-value` for anything else.
2. For an object, unknown keys come next: the smallest unknown key, by code point, is reported as `unknown-field`
   at `<object>/<key>`. In a patch, an unknown **top-level** key is `malformed-patch` (FR-024).
3. Then the known keys, in the order of the entity's table in data-model.md. A missing required key gives
   `invalid-value` (patch: `malformed-patch` for `schemaVersion` and `scope`) at the object's pointer.
4. Arrays are checked by index. Uniqueness errors are reported at the later duplicate.
5. Patches apply the FR-024 step order across the whole patch before any later step: every `malformed-patch` check,
   then `invalid-scope`, `unknown-tool`, `unknown-field`, `invalid-value`.

Codes: `malformed-patch`, `invalid-scope`, `unknown-tool`, `unknown-field`, `invalid-value`. At a guarded entry
point any decode error in a host answer becomes `malformed-answer` (D7). For the capability document it becomes the
empty set instead.

**Absolute location** (FR-022) is purely syntactic and the same everywhere: a non-empty string that starts with `/`,
or with `[A-Za-z]:\` or `[A-Za-z]:/`, or with `\\` followed by a non-empty server, `\` and a non-empty share. The
whole string is one location, spaces included. Anything else is `invalid-value`.

**Times** are RFC 3339 in UTC with a `Z` suffix and optional fractional seconds. The shape is checked; values are
carried, never compared with a clock.

## Canonical form

A decoded value re-encodes to compact JSON (no insignificant whitespace):

- object keys sorted by code point;
- optional fields omitted when absent, and `null` never written;
- capability names sorted and de-duplicated, with unknown names dropped;
- a patch always has both `set` (object) and `reset` (array, in input order);
- other arrays keep their order.

Two runtimes agree on a value when their canonical strings are byte-equal.

## Fixture format

`contracts/studio/settings/fixtures/<name>.json`, one fixture per file, `<name>` in kebab case:

```json
{
  "name": "<name>",
  "document": "capabilities | inventory | observation | snapshot | patch | result:<entry point> | intent:<intent name>",
  "tags": ["dashboard"],
  "input": {},
  "expect": { "ok": true, "canonical": {}, "derived": {} }
}
```

- An invalid fixture has `"expect": { "ok": false, "code": "<code>", "path": "<pointer>" }`.
- `tags` is optional. `dashboard` marks a fixture that the FR-020 test checks: no `location` anywhere, and no
  `test`, `browse`, `set-custom-path` or `reset-to-automatic` in any `actions`.
- `derived` is optional:
  - `totals` (inventory);
  - `impact` (map from tool id to impact; inventory or observation);
  - `offer` (map from capability fixture name to a map from tool id to the offered action list; inventory or
    observation).
- For `result:<entry point>` documents, `input` may hold `issued` (the envelope the shell issued) beside `result`.
  The expected outcome is then the entry point's typed outcome after D7 (for example
  `{ "ok": false, "code": "malformed-answer" }`).
- Both runtimes' tests enumerate the directory, so a new file is covered without a code change.

Minimum fixture names (FR-004, FR-011, FR-022, FR-024, D7, D9, D11):

| Group | Fixtures |
|---|---|
| Capabilities | `desktop`, `dashboard`, `no-capabilities`, `capabilities-unknown-name`, `capabilities-unknown-key` (invalid: `unknown-field`) |
| Inventory | `inventory-desktop`, `inventory-dashboard` (tag `dashboard`), `degraded`, `optional-only`, `totals`, `inventory-empty`, `inventory-running`, `inventory-partial`, `inventory-duplicate-tool` (`invalid-value`), `inventory-unknown-tool` (`unknown-tool`), `inventory-unknown-field` (`unknown-field`) |
| Observation | `observation-untested`, `observation-permission-denied`, `observation-reason-on-available` (`invalid-value`), `observation-incompatible-wrong-reason` (`invalid-value`), `observation-untested-with-time` (`invalid-value`) |
| Snapshot | `snapshot-desktop`, `snapshot-no-project`, `snapshot-dashboard` (tag `dashboard`; no `device` scope) |
| Patch | `patch-theme`, `patch-reset-location`, `patch-location-posix`, `patch-location-windows`, `patch-location-unc`, `patch-location-with-space-arg` (`/usr/bin/git --version`, valid), `patch-widgets`, `invalid-scope` (device field under project), `unknown-tool`, `malformed-patch` (unknown top-level key), `unknown-field` (`tools.git.arguments`), `invalid-value` (relative location), `patch-drive-relative` (`invalid-value`), `patch-unknown-tool-under-project` (`invalid-scope`), `patch-set-array` (`malformed-patch`), `patch-reset-number` (`malformed-patch`), `patch-empty` (`malformed-patch`), `patch-set-and-reset` (`malformed-patch`), `patch-widgets-duplicate` (`invalid-value`) |
| Result | `result-snapshot-project-mismatch` and `result-snapshot-project-under-none` (both `malformed-answer`, SPEC-3-02), `result-echo-mismatch` (`malformed-answer`), `result-shell-code-from-host` (`malformed-answer`), `result-browse-cancelled`, `result-test-ok` |
| Intents | `intent-tool-test-custom`, `intent-tool-test-relative` (`invalid-value`), `intent-tool-browse-unknown-tool` (`unknown-tool`), `intent-patch-with-project-id` (`malformed-patch`), `intent-open-diagnostics`, `intent-rescan-extra-key` (`unknown-field`) |

## Entry points and failures (FR-028 to FR-030)

| Entry point (shell) | Host member | Capability | Success | Host may answer |
|---|---|---|---|---|
| `safeCapabilities()` | `capabilities?()` | none | capability set; any failure → empty set | (bare document, not a result) |
| `safeReadPreferences(env)` | `readPreferences?(env)` | `settings.read` | snapshot | `host-failed` |
| `safeApplyPreferencesPatch(env, patch)` | `applyPreferencesPatch?(env, patch)` | `settings.write` | no value | `host-failed`, FR-024 codes |
| `safeReadToolInventory(env)` | `readToolInventory?(env)` | `tools.observe` | inventory | `host-failed` |
| `safeTestTool(env, req)` | `testTool?(env, req)` | `tools.test` | observation of `req.tool` | `host-failed` |
| `safeBrowseExecutable(env, req)` | `browseExecutable?(env, req)` | `tools.browse` | `{ location }` | `host-failed`, `cancelled` |
| `safeRescanTools(env)` | `rescanTools?(env)` | `tools.scan` | inventory | `host-failed` |

Each entry point except `safeCapabilities` checks in this order and stops at the first that applies:

1. Capability not granted → `capability-missing`, and the host is not called.
2. Member absent → `not-available`, and nothing is called.
3. Apply only: patch invalid → its FR-024 code, and the host is not called.
4. The call throws or rejects → `host-failed`.
5. The answer does not decode, does not echo the envelope, has a value of the wrong type, carries a shell-only code,
   or breaks the snapshot project rule → `malformed-answer`.
6. Otherwise the host's outcome.

The late-result helper then decides whether the consumer applies the outcome; a dropped answer is `stale`, which is
never shown.

## Intents (FR-027)

The table is in data-model.md § Intent payloads. Payload ownership:

- The screen fills the `detail`, `schemaVersion` included.
- The shell fills the request envelope, from the late-result helper's `issue`.
- For a project-scope patch, the shell also fills the patch's `projectId`, equal to the envelope's.

The two navigation intents make no host request. Each intent's failures are those of its entry point above.

## Compatibility

Adding a tool, capability name, field, reason or code is a contract change: both runtimes, the fixtures and this
document change together. An unknown capability *name* is the only tolerated unknown (FR-008). A future schema
version is a new value of `schemaVersion`; version 1 decoders reject it.
