// The TypeScript settings fixture harness (plan D6, D11, D13; contract § Fixture format; FR-002 to FR-006, FR-009,
// FR-020, FR-022, SC-001, SC-002, SC-004). It mirrors crates/studio-core/tests/settings_parity.rs and
// settings_canonical.rs for the mission-ui settings modules, reached only through the side-effect-free deep path.
//
// It walks contracts/studio/settings/fixtures/ (found from import.meta.url; tests may read files, the no-I/O gate covers
// src only), rejects any fixture that breaks the fixture format, and checks every fixture: the canonical form or the
// first error, the derived values, the literal canonical string where a fixture pins it, and the result validator's
// outcome. Failures name the fixture file and the pointer. The two controls of plan D13, the FR-020 dashboard check, the
// canonical writer against literal bytes (ARCH-011, review R1-01), the field ownership table of the contract (US4) and
// the module graph guard of the deep path (plan D6) run on every run.
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CAPABILITIES,
  DENSITIES,
  FIXED_FIELDS,
  PROVIDERS,
  REDUCED_MOTIONS,
  STARTUP_OPENS,
  THEMES,
  canonicalBrowseRequest,
  canonicalCapabilityDocument,
  canonicalEnvelope,
  canonicalIntentPayload,
  canonicalInventory,
  canonicalObservation,
  canonicalPatch,
  canonicalResultValue,
  canonicalSnapshot,
  canonicalString,
  canonicalTestToolRequest,
  compareCodePoints,
  decodeBrowseRequest,
  decodeCapabilities,
  decodeEnvelope,
  decodeIntentPayload,
  decodeInventory,
  decodeObservation,
  decodeSnapshot,
  decodeTestToolRequest,
  fieldOwner,
  inventoryTotals,
  isAbsoluteLocation,
  offeredActions,
  validatePatch,
  validateResult,
  viewingImpact,
} from '@moes-media/mission-ui/src/contract/settings/index';
import type {
  BrowseRequest,
  CapabilitySet,
  DecodeError,
  DecodeResult,
  EntryPoint,
  IntentName,
  JsonValue,
  Outcome,
  ResultValue,
  TestToolRequest,
  ToolInventory,
  ToolObservation,
} from '@moes-media/mission-ui/src/contract/settings/index';

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type JsonObject = { [key: string]: Json };

const ROOT = new URL('../../../../', import.meta.url);
const FIXTURES = new URL('contracts/studio/settings/fixtures/', ROOT);
const README = new URL('contracts/studio/settings/README.md', ROOT);
const SETTINGS_SRC = new URL('packages/mission-ui/src/contract/settings/', ROOT);

/** The minimum fixture names of the contract (§ Minimum fixture names). Every fixture of the published set is in it. */
const MINIMUM = [
  'capabilities-host-label-escapes',
  'capabilities-host-label-not-string',
  'capabilities-host-label',
  'capabilities-schema-version-2',
  'capabilities-schema-version-float',
  'capabilities-unknown-key',
  'capabilities-unknown-name',
  'dashboard',
  'degraded',
  'desktop',
  'envelope-empty-project-id',
  'envelope-empty-request-id',
  'envelope-missing-request-id',
  'envelope-none',
  'envelope-project',
  'envelope-unknown-key',
  'first-error-duplicate-then-bad',
  'first-error-two-bad-elements',
  'first-error-two-bad-fields',
  'first-error-unknown-and-bad-field',
  'first-error-unknown-astral',
  'first-error-unknown-keys-reversed',
  'intent-open-diagnostics-extra-key',
  'intent-open-diagnostics',
  'intent-open-setup-guidance-unknown-tool',
  'intent-open-setup-guidance',
  'intent-patch-theme',
  'intent-patch-with-project-id',
  'intent-rescan-extra-key',
  'intent-rescan',
  'intent-tool-browse-unknown-tool',
  'intent-tool-browse',
  'intent-tool-test-custom',
  'intent-tool-test-relative',
  'invalid-scope',
  'invalid-value',
  'inventory-dashboard',
  'inventory-desktop',
  'inventory-duplicate-tool',
  'inventory-empty',
  'inventory-missing-tools',
  'inventory-partial',
  'inventory-running',
  'inventory-unknown-field',
  'inventory-unknown-tool',
  'malformed-patch',
  'no-capabilities',
  'observation-bad-time',
  'observation-duplicate-action',
  'observation-incompatible-wrong-reason',
  'observation-kind-mismatch',
  'observation-null-optional',
  'observation-permission-denied',
  'observation-purpose-mismatch',
  'observation-reason-on-available',
  'observation-requirement-mismatch',
  'observation-source-bad-kind',
  'observation-source-foreign-key',
  'observation-time-empty-fraction',
  'observation-time-lower-case',
  'observation-time-shape-only',
  'observation-unavailable-no-reason',
  'observation-unknown-action',
  'observation-untested-with-time',
  'observation-untested',
  'optional-only',
  'patch-drive-relative',
  'patch-empty',
  'patch-location-empty-tool',
  'patch-location-posix',
  'patch-location-tool-with-dots-under-application',
  'patch-location-tool-with-dots',
  'patch-location-unc',
  'patch-location-windows',
  'patch-location-with-space-arg',
  'patch-project-id-missing',
  'patch-reset-duplicate',
  'patch-reset-location',
  'patch-reset-number',
  'patch-scope-not-string',
  'patch-set-and-reset',
  'patch-set-array',
  'patch-set-wrong-type',
  'patch-theme',
  'patch-unknown-keys-astral',
  'patch-unknown-tool-under-project',
  'patch-widgets-duplicate',
  'patch-widgets-unknown-key',
  'patch-widgets',
  'request-browse-unknown-key',
  'request-browse',
  'request-test-bad-candidate-kind',
  'request-test-candidate-foreign-key',
  'request-test-custom',
  'result-apply-not-permitted',
  'result-apply-ok',
  'result-apply-with-value',
  'result-browse-cancelled',
  'result-browse-ok',
  'result-browse-relative-location',
  'result-echo-mismatch',
  'result-echo-project-added',
  'result-echo-project-dropped',
  'result-echo-project-mismatch',
  'result-inventory-location-without-edit-path',
  'result-inventory-ok',
  'result-malformed-value',
  'result-read-cancelled',
  'result-rescan-ok',
  'result-shell-code-from-host',
  'result-snapshot-device-without-edit-path',
  'result-snapshot-ok',
  'result-snapshot-project-mismatch',
  'result-snapshot-project-missing',
  'result-snapshot-project-under-none',
  'result-snapshot-without-value',
  'result-test-location-without-edit-path',
  'result-test-not-permitted',
  'result-test-ok',
  'result-test-tool-mismatch',
  'result-test-without-request',
  'snapshot-application-absent',
  'snapshot-application-foreign-key',
  'snapshot-dashboard',
  'snapshot-desktop',
  'snapshot-device-tools-table-order',
  'snapshot-device-unknown-tool',
  'snapshot-device-unknown-tools-smallest',
  'snapshot-empty-objects',
  'snapshot-no-project',
  'snapshot-project-empty-id',
  'snapshot-project-location-key',
  'snapshot-project-missing-id',
  'totals',
  'unknown-field',
  'unknown-tool',
];

const TOP_KEYS = ['name', 'document', 'tags', 'input', 'expect'];
const RESULT_INPUT_KEYS = ['issued', 'request', 'capabilities', 'result'];
const DERIVED_KEYS = ['totals', 'impact', 'offer'];
const ENTRY_POINT_NAMES: readonly string[] = ['readPreferences', 'applyPreferencesPatch', 'readToolInventory', 'rescanTools', 'testTool', 'browseExecutable'];
const INTENT_NAMES: readonly string[] = [
  'studio-settings-patch',
  'studio-tool-test',
  'studio-tool-browse',
  'studio-tools-rescan',
  'studio-open-setup-guidance',
  'studio-open-diagnostics',
];
const MUTATING = ['test', 'browse', 'set-custom-path', 'reset-to-automatic'];
const ALL_AVAILABILITIES = ['available', 'incompatible', 'pending', 'unavailable', 'untested'];

// ---- Small helpers (independent of the module under test) ---------------------------------------------------------

const isObject = (value: Json | undefined): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const has = (object: JsonObject, key: string): boolean => Object.hasOwn(object, key);

const member = (object: Json | undefined, key: string): Json | undefined =>
  isObject(object) && has(object, key) ? object[key] : undefined;

/** Code point order, written here so the harness does not lean on the writer it checks. */
function byCodePoint(a: string, b: string): number {
  const x = [...a].map((c) => c.codePointAt(0) ?? 0);
  const y = [...b].map((c) => c.codePointAt(0) ?? 0);
  for (let i = 0; i < Math.min(x.length, y.length); i += 1) {
    const d = (x[i] ?? 0) - (y[i] ?? 0);
    if (d !== 0) return d;
  }
  return x.length - y.length;
}

const escapeToken = (token: string): string => token.replaceAll('~', '~0').replaceAll('/', '~1');

function lookup(value: Json, pointer: string): Json | undefined {
  if (pointer === '') return value;
  let here: Json | undefined = value;
  for (const raw of pointer.slice(1).split('/')) {
    const token = raw.replaceAll('~1', '/').replaceAll('~0', '~');
    if (Array.isArray(here)) here = here[Number(token)];
    else here = member(here, token);
    if (here === undefined) return undefined;
  }
  return here;
}

const describeValue = (value: Json | undefined): string => (value === undefined ? 'nothing' : JSON.stringify(value));

const clone = <T>(value: T): T => structuredClone(value);

// ---- Fixtures -----------------------------------------------------------------------------------------------------

interface Fixture {
  readonly file: string;
  readonly value: JsonObject;
}

const stem = (f: Fixture): string => f.file.replace(/\.json$/, '');
const kindOf = (f: Fixture): string => {
  const kind = member(f.value, 'document');
  return typeof kind === 'string' ? kind : '';
};
const inputOf = (f: Fixture): Json => member(f.value, 'input') ?? null;
const expectOf = (f: Fixture): Json => member(f.value, 'expect') ?? null;
const isValid = (f: Fixture): boolean => member(expectOf(f), 'ok') === true;
const hasTag = (f: Fixture, tag: string): boolean => {
  const tags = member(f.value, 'tags');
  return Array.isArray(tags) && tags.includes(tag);
};

function loadFixtures(): Fixture[] {
  const files = readdirSync(FIXTURES)
    .filter((name) => name.endsWith('.json'))
    .sort();
  return files.map((file) => {
    const text = readFileSync(new URL(file, FIXTURES), 'utf8');
    const value = JSON.parse(text) as Json;
    if (!isObject(value)) throw new Error(`${file}: the fixture is not an object`);
    return { file, value };
  });
}

function fixture(fixtures: readonly Fixture[], name: string): Fixture {
  const found = fixtures.find((f) => stem(f) === name);
  if (found === undefined) throw new Error(`no fixture ${name}.json`);
  return found;
}

// ---- Fixture format -----------------------------------------------------------------------------------------------

const isKebab = (name: string): boolean => name !== '' && name.split('-').every((part) => /^[a-z0-9]+$/.test(part));

function knownKind(kind: string): boolean {
  if (['capabilities', 'inventory', 'observation', 'snapshot', 'patch', 'envelope', 'request:testTool', 'request:browseExecutable'].includes(kind)) {
    return true;
  }
  if (kind.startsWith('result:')) return ENTRY_POINT_NAMES.includes(kind.slice('result:'.length));
  if (kind.startsWith('intent:')) return INTENT_NAMES.includes(kind.slice('intent:'.length));
  return false;
}

function onlyKeys(object: JsonObject, allowed: readonly string[], at: string): string | null {
  const key = Object.keys(object).find((k) => !allowed.includes(k));
  return key === undefined ? null : `unknown fixture key ${JSON.stringify(key)} in ${at}`;
}

/** The fixture format rules of the contract; null when the fixture conforms. */
function checkFormat(f: Fixture, capabilityFixtures: ReadonlySet<string>): string | null {
  const top = f.value;
  const unknownTop = onlyKeys(top, TOP_KEYS, 'the fixture');
  if (unknownTop !== null) return unknownTop;
  for (const key of ['name', 'document', 'input', 'expect']) {
    if (!has(top, key)) return `missing fixture key ${JSON.stringify(key)}`;
  }
  const name = top['name'];
  if (typeof name !== 'string') return 'name is not a string';
  if (name !== stem(f)) return `name ${JSON.stringify(name)} differs from the file stem ${JSON.stringify(stem(f))}`;
  if (!isKebab(name)) return `name ${JSON.stringify(name)} is not kebab case`;
  const kind = top['document'];
  if (typeof kind !== 'string') return 'document is not a string';
  if (!knownKind(kind)) return `unknown document kind ${JSON.stringify(kind)}`;
  if (has(top, 'tags')) {
    const tags = top['tags'];
    if (!Array.isArray(tags)) return 'tags is not an array';
    if (tags.some((t) => t !== 'dashboard')) return 'tags may hold only "dashboard"';
  }
  const expectation = top['expect'];
  if (!isObject(expectation)) return 'expect is not an object';
  if (kind.startsWith('result:')) {
    const unknownExpect = onlyKeys(expectation, ['outcome'], 'expect');
    if (unknownExpect !== null) return unknownExpect;
    const outcome = member(expectation, 'outcome');
    if (!isObject(outcome)) return 'a result fixture needs expect.outcome';
    if (outcome['ok'] === true) {
      const unknownOutcome = onlyKeys(outcome, ['ok', 'canonical'], 'expect.outcome');
      if (unknownOutcome !== null) return unknownOutcome;
    } else if (outcome['ok'] === false) {
      const unknownOutcome = onlyKeys(outcome, ['ok', 'code'], 'expect.outcome');
      if (unknownOutcome !== null) return unknownOutcome;
      if (typeof member(outcome, 'code') !== 'string') return 'a failed outcome needs a string code';
    } else {
      return 'expect.outcome.ok is not a boolean';
    }
    const input = top['input'];
    if (!isObject(input)) return 'a result input is not an object';
    const unknownInput = onlyKeys(input, RESULT_INPUT_KEYS, 'input');
    if (unknownInput !== null) return unknownInput;
    for (const key of ['issued', 'result']) {
      if (!has(input, key)) return `a result input needs ${JSON.stringify(key)}`;
    }
    if (has(input, 'capabilities')) {
      const set = input['capabilities'];
      if (typeof set !== 'string') return 'input.capabilities is not a string';
      if (!capabilityFixtures.has(set)) return `input.capabilities ${JSON.stringify(set)} names no capability fixture`;
    }
    return null;
  }
  if (expectation['ok'] === true) {
    const unknownExpect = onlyKeys(expectation, ['ok', 'canonical', 'canonicalString', 'derived'], 'expect');
    if (unknownExpect !== null) return unknownExpect;
    if (!has(expectation, 'canonical')) return 'a valid fixture needs expect.canonical';
    if (has(expectation, 'canonicalString') && typeof expectation['canonicalString'] !== 'string') {
      return 'expect.canonicalString is not a string';
    }
  } else if (expectation['ok'] === false) {
    const unknownExpect = onlyKeys(expectation, ['ok', 'code', 'path'], 'expect');
    if (unknownExpect !== null) return unknownExpect;
    if (typeof member(expectation, 'code') !== 'string' || typeof member(expectation, 'path') !== 'string') {
      return 'an invalid fixture needs a string code and a string path';
    }
  } else {
    return 'expect.ok is not a boolean';
  }
  if (has(expectation, 'derived')) {
    if (kind !== 'inventory' && kind !== 'observation') return `expect.derived on a ${kind} fixture`;
    const derived = expectation['derived'];
    if (!isObject(derived)) return 'expect.derived is not an object';
    const unknownDerived = onlyKeys(derived, DERIVED_KEYS, 'expect.derived');
    if (unknownDerived !== null) return unknownDerived;
    if (has(derived, 'totals') && kind !== 'inventory') return 'totals belong to an inventory';
    if (has(derived, 'offer')) {
      const offer = derived['offer'];
      if (!isObject(offer)) return 'expect.derived.offer is not an object';
      const stray = Object.keys(offer).find((k) => !capabilityFixtures.has(k));
      if (stray !== undefined) return `offer key ${JSON.stringify(stray)} names no capability fixture`;
    }
  }
  return null;
}

// ---- Comparison ---------------------------------------------------------------------------------------------------

function sameLeaf(a: Json, b: Json): boolean {
  return a === b;
}

/** The pointer of the first place where got and want differ, or null when they are equal. */
function firstDifference(got: Json, want: Json, at: string): string | null {
  if (isObject(got) && isObject(want)) {
    const keys = [...new Set([...Object.keys(got), ...Object.keys(want)])].sort(byCodePoint);
    for (const key of keys) {
      const here = `${at}/${escapeToken(key)}`;
      if (!has(got, key) || !has(want, key)) return here;
      const inner = firstDifference(got[key] ?? null, want[key] ?? null, here);
      if (inner !== null) return inner;
    }
    return null;
  }
  if (Array.isArray(got) && Array.isArray(want)) {
    for (let i = 0; i < Math.max(got.length, want.length); i += 1) {
      const here = `${at}/${String(i)}`;
      if (i >= got.length || i >= want.length) return here;
      const inner = firstDifference(got[i] ?? null, want[i] ?? null, here);
      if (inner !== null) return inner;
    }
    return null;
  }
  return sameLeaf(got, want) ? null : at;
}

/** Compares two values by their canonical strings; a mismatch names the pointer of the first difference. */
function compare(what: string, got: Json, want: Json): string | null {
  if (canonicalString(got) === canonicalString(want)) return null;
  const at = firstDifference(got, want, '');
  if (at === null) return `${what}: canonical strings differ: got ${canonicalString(got)}, expected ${canonicalString(want)}`;
  return `${what} differs at ${JSON.stringify(at)}: got ${describeValue(lookup(got, at))}, expected ${describeValue(lookup(want, at))}`;
}

// ---- Decoding by kind ---------------------------------------------------------------------------------------------

interface Decoded {
  readonly canonical: Json;
  readonly inventory?: ToolInventory;
  readonly observations: readonly ToolObservation[];
}

const asJson = (value: JsonValue): Json => value as Json;

function mapResult<T>(result: DecodeResult<T>, f: (value: T) => Decoded): DecodeResult<Decoded> {
  return result.ok ? { ok: true, value: f(result.value) } : result;
}

const plain = (canonical: JsonValue): Decoded => ({ canonical: asJson(canonical), observations: [] });

function decodeKind(kind: string, input: Json): DecodeResult<Decoded> {
  switch (kind) {
    case 'capabilities':
      return mapResult(decodeCapabilities(input), (d) => plain(canonicalCapabilityDocument(d)));
    case 'inventory':
      return mapResult(decodeInventory(input), (inventory) => ({
        canonical: asJson(canonicalInventory(inventory)),
        inventory,
        observations: inventory.tools,
      }));
    case 'observation':
      return mapResult(decodeObservation(input), (observation) => ({
        canonical: asJson(canonicalObservation(observation)),
        observations: [observation],
      }));
    case 'snapshot':
      return mapResult(decodeSnapshot(input), (s) => plain(canonicalSnapshot(s)));
    case 'patch':
      return mapResult(validatePatch(input), (p) => plain(canonicalPatch(p)));
    case 'envelope':
      return mapResult(decodeEnvelope(input), (e) => plain(canonicalEnvelope(e)));
    case 'request:testTool':
      return mapResult(decodeTestToolRequest(input), (r) => plain(canonicalTestToolRequest(r)));
    case 'request:browseExecutable':
      return mapResult(decodeBrowseRequest(input), (r) => plain(canonicalBrowseRequest(r)));
    default: {
      const name = kind.slice('intent:'.length);
      if (!kind.startsWith('intent:') || !INTENT_NAMES.includes(name)) throw new Error(`no decoder for document kind ${kind}`);
      return mapResult(decodeIntentPayload(name as IntentName, input), (p) => plain(canonicalIntentPayload(p)));
    }
  }
}

const errorText = (e: DecodeError): string => `${e.code} at ${JSON.stringify(e.path)}`;

/** The valid capability fixtures, decoded: fixture name to capability set. */
function capabilitySets(fixtures: readonly Fixture[]): Map<string, CapabilitySet> {
  const sets = new Map<string, CapabilitySet>();
  for (const f of fixtures.filter((x) => kindOf(x) === 'capabilities' && isValid(x))) {
    const decoded = decodeCapabilities(inputOf(f));
    if (!decoded.ok) throw new Error(`${f.file}: a valid capability fixture fails to decode: ${errorText(decoded.error)}`);
    sets.set(stem(f), decoded.value.capabilities);
  }
  return sets;
}

function derivedValue(key: string, want: Json, decoded: Decoded, sets: ReadonlyMap<string, CapabilitySet>): Json {
  switch (key) {
    case 'totals': {
      if (decoded.inventory === undefined) throw new Error('totals on a fixture that is not an inventory');
      const totals = inventoryTotals(decoded.inventory);
      return { available: totals.available, attention: totals.attention, untested: totals.untested };
    }
    case 'impact':
      return Object.fromEntries(decoded.observations.map((o) => [o.tool, viewingImpact(o)]));
    case 'offer': {
      const offer: JsonObject = {};
      for (const name of isObject(want) ? Object.keys(want) : []) {
        const set = sets.get(name);
        if (set === undefined) throw new Error(`offer key ${JSON.stringify(name)} names no capability fixture`);
        offer[name] = Object.fromEntries(decoded.observations.map((o) => [o.tool, [...offeredActions(o, set)]]));
      }
      return offer;
    }
    default:
      throw new Error(`unknown derived key ${JSON.stringify(key)}`);
  }
}

function checkDecoded(f: Fixture, sets: ReadonlyMap<string, CapabilitySet>): string | null {
  const expectation = expectOf(f);
  const decoded = decodeKind(kindOf(f), inputOf(f));
  if (isValid(f)) {
    if (!decoded.ok) return `expected a valid ${kindOf(f)}, got ${errorText(decoded.error)}`;
    const canonical = compare('the canonical form', decoded.value.canonical, member(expectation, 'canonical') ?? null);
    if (canonical !== null) return canonical;
    const pinned = member(expectation, 'canonicalString');
    if (typeof pinned === 'string') {
      const got = canonicalString(decoded.value.canonical);
      if (got !== pinned) return `the canonical string differs: got ${JSON.stringify(got)}, expected ${JSON.stringify(pinned)}`;
    }
    const derived = member(expectation, 'derived');
    if (isObject(derived)) {
      for (const [key, want] of Object.entries(derived)) {
        const problem = compare(`derived ${key}`, derivedValue(key, want, decoded.value, sets), want);
        if (problem !== null) return problem;
      }
    }
    return null;
  }
  const wantCode = String(member(expectation, 'code'));
  const wantPath = String(member(expectation, 'path'));
  if (decoded.ok) return `expected ${wantCode} at ${JSON.stringify(wantPath)}, but it decoded to ${canonicalString(decoded.value.canonical)}`;
  if (decoded.error.code === wantCode && decoded.error.path === wantPath) return null;
  return `expected ${wantCode} at ${JSON.stringify(wantPath)}, got ${errorText(decoded.error)}`;
}

function outcomeValue(entry: EntryPoint, outcome: Outcome<ResultValue>): Json {
  if (!outcome.ok) return { ok: false, code: outcome.code };
  if (outcome.value === undefined) return { ok: true };
  return { ok: true, canonical: asJson(canonicalResultValue(entry, outcome.value)) };
}

function checkResult(f: Fixture, sets: ReadonlyMap<string, CapabilitySet>): string | null {
  const name = kindOf(f).slice('result:'.length);
  if (!ENTRY_POINT_NAMES.includes(name)) return `unknown entry point ${JSON.stringify(name)}`;
  const entry = name as EntryPoint;
  const input = inputOf(f);
  const issued = decodeEnvelope(member(input, 'issued') ?? null);
  if (!issued.ok) return `input.issued does not decode: ${errorText(issued.error)}`;
  const rawRequest = member(input, 'request');
  let request: TestToolRequest | BrowseRequest | undefined;
  if (rawRequest !== undefined) {
    if (entry === 'testTool') {
      const decoded = decodeTestToolRequest(rawRequest);
      if (!decoded.ok) return `input.request does not decode: ${errorText(decoded.error)}`;
      request = decoded.value;
    } else if (entry === 'browseExecutable') {
      const decoded = decodeBrowseRequest(rawRequest);
      if (!decoded.ok) return `input.request does not decode: ${errorText(decoded.error)}`;
      request = decoded.value;
    } else {
      return `a ${name} fixture takes no input.request`;
    }
  }
  const setName = member(input, 'capabilities');
  const set = sets.get(typeof setName === 'string' ? setName : 'desktop');
  if (set === undefined) return `no capability fixture ${JSON.stringify(setName)}`;
  const outcome = validateResult(entry, set, issued.value, request, member(input, 'result') ?? null);
  return compare('the outcome', outcomeValue(entry, outcome), member(expectOf(f), 'outcome') ?? null);
}

class Harness {
  readonly fixtures: Fixture[];
  readonly names: Set<string>;
  readonly sets: Map<string, CapabilitySet>;

  constructor() {
    this.fixtures = loadFixtures();
    this.names = new Set(this.fixtures.filter((f) => kindOf(f) === 'capabilities' && isValid(f)).map(stem));
    this.sets = capabilitySets(this.fixtures);
  }

  /** Checks one fixture: its format, then its expectation. A problem names the fixture file; null means it passes. */
  check(f: Fixture): string | null {
    let problem: string | null;
    try {
      problem = checkFormat(f, this.names) ?? (kindOf(f).startsWith('result:') ? checkResult(f, this.sets) : checkDecoded(f, this.sets));
    } catch (error) {
      problem = `threw ${String(error)}`;
    }
    return problem === null ? null : `${f.file}: ${problem}`;
  }
}

/** Builds a fixture copy whose value is changed by mutate. */
function mutated(original: Fixture, mutate: (value: JsonObject) => void): Fixture {
  const value = clone(original.value);
  mutate(value);
  return { file: original.file, value };
}

function objectAt(value: Json | undefined, what: string): JsonObject {
  if (!isObject(value)) throw new Error(`${what} is not an object`);
  return value;
}

// ---- The fixture suite --------------------------------------------------------------------------------------------

describe('settings parity: the fixture set (contracts/studio/settings/fixtures)', () => {
  it('every fixture matches its expectation', () => {
    const harness = new Harness();
    expect(harness.fixtures.length, `fixtures found in ${FIXTURES.pathname}`).toBeGreaterThanOrEqual(MINIMUM.length);
    const failures = harness.fixtures.map((f) => harness.check(f)).filter((p): p is string => p !== null);
    expect(failures, `${String(failures.length)} of ${String(harness.fixtures.length)} fixtures fail`).toEqual([]);
  });

  it('holds every name of the minimum list and, in its valid inventories, a row of each availability (FR-004)', () => {
    const fixtures = loadFixtures();
    const stems = new Set(fixtures.map(stem));
    expect(MINIMUM.filter((name) => !stems.has(name))).toEqual([]);
    const seen = new Set<string>();
    for (const f of fixtures.filter((x) => kindOf(x) === 'inventory' && isValid(x))) {
      const decoded = decodeInventory(inputOf(f));
      expect(decoded.ok, `${f.file}: a valid inventory decodes`).toBe(true);
      if (decoded.ok) for (const row of decoded.value.tools) seen.add(row.availability);
    }
    expect([...seen].sort()).toEqual(ALL_AVAILABILITIES);
  });

  it('accepts a conforming fixture and rejects each broken fixture rule, naming the file and the rule', () => {
    const harness = new Harness();
    const base = fixture(harness.fixtures, 'observation-untested');
    const result = fixture(harness.fixtures, 'result-test-not-permitted');
    const invalid = fixture(harness.fixtures, 'envelope-unknown-key');
    expect(harness.check(base)).toBeNull();
    expect(harness.check(result)).toBeNull();
    expect(harness.check(invalid)).toBeNull();

    const expectIn = (v: JsonObject): JsonObject => objectAt(v['expect'], 'expect');
    const cases: [string, Fixture, (v: JsonObject) => void, string][] = [
      ['unknown top-level key', base, (v) => { v['comment'] = 'x'; }, 'unknown fixture key "comment"'],
      ['name differs from stem', base, (v) => { v['name'] = 'observation-other'; }, 'differs from the file stem'],
      ['unknown expect key', base, (v) => { expectIn(v)['note'] = 1; }, 'unknown fixture key "note" in expect'],
      ['unknown derived key', base, (v) => { objectAt(expectIn(v)['derived'], 'derived')['score'] = 1; }, 'unknown fixture key "score" in expect.derived'],
      ['missing canonical', base, (v) => { delete expectIn(v)['canonical']; }, 'needs expect.canonical'],
      ['offer key names no capability fixture', base, (v) => { objectAt(objectAt(expectIn(v)['derived'], 'derived')['offer'], 'offer')['laptop'] = {}; }, 'offer key "laptop"'],
      ['unknown document kind', base, (v) => { v['document'] = 'observations'; }, 'unknown document kind'],
      ['unknown tag', base, (v) => { v['tags'] = ['desktop']; }, 'tags may hold only'],
      ['canonical string not a string', base, (v) => { expectIn(v)['canonicalString'] = 1; }, 'expect.canonicalString is not a string'],
      ['missing path', invalid, (v) => { delete expectIn(v)['path']; }, 'needs a string code and a string path'],
      ['unknown result input key', result, (v) => { objectAt(v['input'], 'input')['answer'] = {}; }, 'unknown fixture key "answer" in input'],
      ['result capabilities names no fixture', result, (v) => { objectAt(v['input'], 'input')['capabilities'] = 'laptop'; }, 'names no capability fixture'],
      ['result expect with ok', result, (v) => { expectIn(v)['ok'] = false; }, 'unknown fixture key "ok" in expect'],
    ];
    for (const [label, original, mutate, needle] of cases) {
      const message = harness.check(mutated(original, mutate));
      expect(message, `${label}: the harness rejects the broken fixture`).not.toBeNull();
      expect(message?.startsWith(original.file), `${label}: ${String(message)} names the file`).toBe(true);
      expect(message, `${label}: names the rule`).toContain(needle);
    }
  });
});

// ---- The two controls of plan D13 ---------------------------------------------------------------------------------

describe('settings parity: the controls of plan D13 (FR-006, SC-002)', () => {
  it('control 1: a renamed key in a copy of inventory-desktop is unknown-field at its pointer, named with the file', () => {
    const harness = new Harness();
    const original = fixture(harness.fixtures, 'inventory-desktop');
    expect(harness.check(original)).toBeNull();
    const copy = mutated(original, (v) => {
      const tools = member(v['input'], 'tools');
      const row = objectAt(Array.isArray(tools) ? tools[0] : undefined, 'the first row');
      expect(has(row, 'lastCheckedAt')).toBe(true);
      row['lastCheckAt'] = row['lastCheckedAt'] ?? null;
      delete row['lastCheckedAt'];
    });
    expect(decodeInventory(inputOf(copy))).toEqual({ ok: false, error: { code: 'unknown-field', path: '/tools/0/lastCheckAt' } });
    const message = harness.check(copy) ?? '';
    expect(message).toContain('inventory-desktop.json');
    expect(message).toContain('/tools/0/lastCheckAt');
    expect(message).toContain('unknown-field');
  });

  it('control 2: one changed value of degraded fails, naming the file, the pointer and both values', () => {
    const harness = new Harness();
    const original = fixture(harness.fixtures, 'degraded');
    expect(harness.check(original)).toBeNull();
    const copy = mutated(original, (v) => {
      const tools = member(v['input'], 'tools');
      const row = objectAt(Array.isArray(tools) ? tools[2] : undefined, 'the third row');
      expect(row['reason']).toBe('not-found');
      row['reason'] = 'cannot-execute';
    });
    const message = harness.check(copy) ?? '';
    expect(message).toContain('degraded.json');
    expect(message).toContain('"/tools/2/reason"');
    expect(message).toContain('cannot-execute');
    expect(message).toContain('not-found');
  });

  it('compares expect.canonicalString byte for byte: one escape spelled differently fails, naming the file', () => {
    const harness = new Harness();
    const original = fixture(harness.fixtures, 'capabilities-host-label-escapes');
    expect(harness.check(original)).toBeNull();
    const pinned = member(expectOf(original), 'canonicalString');
    expect(typeof pinned === 'string' && pinned.includes('\\u001f')).toBe(true);
    const copy = mutated(original, (v) => {
      objectAt(v['expect'], 'expect')['canonicalString'] = String(pinned).replace('\\u001f', '\\u001F');
    });
    const message = harness.check(copy) ?? '';
    expect(message.startsWith('capabilities-host-label-escapes.json')).toBe(true);
    expect(message).toContain('canonical string differs');
  });
});

// ---- FR-020 / SC-004 ----------------------------------------------------------------------------------------------

function collectViolations(value: Json, at: string, out: string[]): void {
  if (Array.isArray(value)) {
    value.forEach((item, i) => { collectViolations(item, `${at}/${String(i)}`, out); });
    return;
  }
  if (!isObject(value)) return;
  for (const [key, inner] of Object.entries(value)) {
    const here = `${at}/${escapeToken(key)}`;
    if (key === 'location' || key === 'customLocation') out.push(`a location at ${here}`);
    if (key === 'actions' && Array.isArray(inner)) {
      inner.forEach((action, i) => {
        if (typeof action === 'string' && MUTATING.includes(action)) out.push(`a mutating action ${action} at ${here}/${String(i)}`);
      });
    }
    collectViolations(inner, here, out);
  }
}

describe('settings parity: dashboard fixtures (FR-020, SC-004)', () => {
  it('dashboard-fixtures-carry-no-paths-or-mutations: no location and no mutating action, in input or decoded', () => {
    const fixtures = loadFixtures();
    const tagged = fixtures.filter((f) => hasTag(f, 'dashboard'));
    const stems = tagged.map(stem);
    expect(stems).toContain('inventory-dashboard');
    expect(stems).toContain('snapshot-dashboard');
    const violations: string[] = [];
    for (const f of tagged) {
      collectViolations(inputOf(f), '', violations);
      collectViolations(expectOf(f), '/expect', violations);
      const kind = kindOf(f);
      if (kind === 'inventory') {
        const decoded = decodeInventory(inputOf(f));
        if (!decoded.ok) violations.push(`${f.file}: does not decode: ${errorText(decoded.error)}`);
        else {
          decoded.value.tools.forEach((row, i) => {
            if (row.location !== undefined) violations.push(`${f.file}: decoded row ${String(i)} has a location`);
            if (row.actions.some((a) => MUTATING.includes(a))) violations.push(`${f.file}: decoded row ${String(i)} permits a mutating action`);
          });
        }
      } else if (kind === 'snapshot') {
        const decoded = decodeSnapshot(inputOf(f));
        if (!decoded.ok) violations.push(`${f.file}: does not decode: ${errorText(decoded.error)}`);
        else if (decoded.value.device !== undefined) violations.push(`${f.file}: decoded snapshot has a device scope`);
      } else if (kind === 'capabilities') {
        const decoded = decodeCapabilities(inputOf(f));
        if (!decoded.ok) violations.push(`${f.file}: does not decode: ${errorText(decoded.error)}`);
      } else {
        violations.push(`${f.file}: unexpected dashboard kind ${kind}`);
      }
    }
    expect(violations).toEqual([]);
  });
});

// ---- Decoders and rules beyond the fixture walk -------------------------------------------------------------------

describe('settings parity: rules the fixtures do not state alone', () => {
  it('FR-022: the absolute location syntax is the same on every platform', () => {
    for (const valid of ['/usr/bin/git', '/', '/usr/bin/git --version', 'C:\\Program Files\\Git\\bin\\git.exe', 'c:/tools/git.exe', '\\\\tools.example\\share\\git.exe', '\\\\server\\share']) {
      expect(isAbsoluteLocation(valid), `${JSON.stringify(valid)} is absolute`).toBe(true);
    }
    for (const invalid of ['', 'git', './git', 'bin/git', 'C:git', 'C:', '1:\\git', '~/bin/git', '\\\\', '\\\\server', '\\\\server\\', '\\\\\\share', '\\git', '\u00e9:\\git']) {
      expect(isAbsoluteLocation(invalid), `${JSON.stringify(invalid)} is not absolute`).toBe(false);
    }
  });

  it('FR-009: the decoded capability set holds the names only; the label stays beside it', () => {
    const decoded = decodeCapabilities({ schemaVersion: 1, capabilities: ['tools.test', 'settings.read', 'tools.test', 'tools.fly'], hostLabel: 'Desktop' });
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(decoded.value.hostLabel).toBe('Desktop');
    expect(decoded.value.capabilities instanceof Set).toBe(true);
    expect([...decoded.value.capabilities].sort()).toEqual(['settings.read', 'tools.test']);
    expect(Object.keys(decoded.value.capabilities)).toEqual([]);
    expect('hostLabel' in decoded.value.capabilities).toBe(false);
  });

  it('a testTool answer whose request is a BrowseRequest is malformed-answer (the identity rule cannot hold)', () => {
    const answer = {
      schemaVersion: 1,
      requestId: 'r1',
      outcome: {
        ok: true,
        value: { tool: 'git', purpose: 'version-control', kind: 'cli', requirement: 'optional', source: { kind: 'custom' }, availability: 'available', actions: [] },
      },
    };
    const desktop = new Set(CAPABILITIES);
    const browse: BrowseRequest = { tool: 'git' };
    const test: TestToolRequest = { tool: 'git', candidate: { kind: 'automatic' } };
    expect(validateResult('testTool', desktop, { requestId: 'r1' }, browse, answer)).toEqual({ ok: false, code: 'malformed-answer' });
    expect(validateResult('testTool', desktop, { requestId: 'r1' }, test, answer).ok).toBe(true);
  });

  it('decodes schemaVersion by numeric value and never by spelling (1, 1.0 and 1e0 alike)', () => {
    for (const spelling of ['1', '1.0', '1e0', '10e-1']) {
      const document = JSON.parse(`{"schemaVersion":${spelling},"capabilities":[]}`) as Json;
      expect(decodeCapabilities(document).ok, spelling).toBe(true);
    }
    expect(decodeCapabilities({ schemaVersion: 2, capabilities: [] })).toEqual({ ok: false, error: { code: 'invalid-value', path: '/schemaVersion' } });
    expect(decodeCapabilities({ schemaVersion: '1', capabilities: [] })).toEqual({ ok: false, error: { code: 'invalid-value', path: '/schemaVersion' } });
  });

  it('treats inherited object members as absent: a JSON key named like an Object.prototype member is unknown', () => {
    expect(decodeEnvelope({ requestId: 'r', toString: 'x' })).toEqual({ ok: false, error: { code: 'unknown-field', path: '/toString' } });
    expect(decodeEnvelope(JSON.parse('{"__proto__":{"requestId":"r"}}'))).toEqual({ ok: false, error: { code: 'unknown-field', path: '/__proto__' } });
    expect(decodeEnvelope({})).toEqual({ ok: false, error: { code: 'invalid-value', path: '' } });
  });
});

// ---- The canonical writer against literal bytes (ARCH-011; review phase 2 R1-01) -----------------------------------

function fixtureInput(name: string): Json {
  return inputOf(fixture(loadFixtures(), name));
}

describe('settings parity: the canonical writer against literal bytes', () => {
  it('writes no insignificant whitespace', () => {
    expect(canonicalString({ a: 1, b: [1, 2, { c: 'd e' }], f: {}, g: [] })).toBe('{"a":1,"b":[1,2,{"c":"d e"}],"f":{},"g":[]}');
  });

  it('sorts keys by code point at every nesting level', () => {
    const inner = { zeta: 1, Zeta: 2, alpha: 3, a: 4 };
    const value = { tools: { 'spec-kitty': inner, git: inner }, schemaVersion: 1, application: { startup: {}, appearance: {} } };
    expect(canonicalString(value)).toBe(
      '{"application":{"appearance":{},"startup":{}},"schemaVersion":1,' +
        '"tools":{"git":{"Zeta":2,"a":4,"alpha":3,"zeta":1},' +
        '"spec-kitty":{"Zeta":2,"a":4,"alpha":3,"zeta":1}}}',
    );
  });

  it('sorts a key above U+FFFF after a key in the private use area (never by UTF-16 code unit)', () => {
    const value = { '\u{1F600}': 'astral', '\uE000': 'private', '\uFFFD': 'replacement', z: 'ascii' };
    expect(canonicalString(value)).toBe('{"z":"ascii","\uE000":"private","\uFFFD":"replacement","\u{1F600}":"astral"}');
    expect(canonicalString({ outer: { '\u{1F600}': 1, '\uE000': 2 } })).toBe('{"outer":{"\uE000":2,"\u{1F600}":1}}');
    expect(compareCodePoints('\u{1F600}', '\uE000')).toBeGreaterThan(0);
    expect(compareCodePoints('\uE000', '\u{1F600}')).toBeLessThan(0);
    expect(compareCodePoints('a', 'ab')).toBeLessThan(0);
    expect(compareCodePoints('x', 'x')).toBe(0);
  });

  it('writes an integral schema version as an integer and keeps array order', () => {
    expect(canonicalString({ schemaVersion: 1.0, reset: [] })).toBe('{"reset":[],"schemaVersion":1}');
    expect(canonicalString({ actions: ['test', 'browse', 'set-custom-path', 'open-diagnostics'], n: [3, 1, 2] })).toBe(
      '{"actions":["test","browse","set-custom-path","open-diagnostics"],"n":[3,1,2]}',
    );
  });

  it('escapes strings as serde_json does: short escapes, lower-case \\u00XX below U+0020, everything else as itself', () => {
    const text = '\u0000\u0001\u0007\b\t\n\u000b\f\r\u001b\u001f "q" \\ / \u007f \u00e9 \u2028\u2029 \uE000 \u{1F600}';
    const literal =
      '"\\u0000\\u0001\\u0007\\b\\t\\n\\u000b\\f\\r\\u001b\\u001f \\"q\\" \\\\ / \u007f \u00e9 \u2028\u2029 \uE000 \u{1F600}"';
    expect(canonicalString(text)).toBe(literal);
    expect(canonicalString({ [text]: text })).toBe(`{${literal}:${literal}}`);
    for (let code = 0; code < 0x20; code += 1) {
      const short: Record<number, string> = { 8: '\\b', 9: '\\t', 10: '\\n', 12: '\\f', 13: '\\r' };
      const want = short[code] ?? `\\u00${code.toString(16).padStart(2, '0')}`;
      expect(canonicalString(String.fromCharCode(code)), `U+${code.toString(16)}`).toBe(`"${want}"`);
    }
  });

  it('gives capabilities desktop its literal canonical string', () => {
    const decoded = decodeCapabilities(fixtureInput('desktop'));
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(canonicalString(canonicalCapabilityDocument(decoded.value))).toBe(
      '{"capabilities":["diagnostics.read","settings.read","settings.write","tools.browse",' +
        '"tools.edit-path","tools.observe","tools.scan","tools.test"],"schemaVersion":1}',
    );
  });

  it('writes the float schema version of capabilities-schema-version-float as 1', () => {
    const decoded = decodeCapabilities(fixtureInput('capabilities-schema-version-float'));
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(canonicalString(canonicalCapabilityDocument(decoded.value))).toBe('{"capabilities":["tools.observe"],"schemaVersion":1}');
  });

  it('gives inventory-desktop its literal canonical string', () => {
    const decoded = decodeInventory(fixtureInput('inventory-desktop'));
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(canonicalString(canonicalInventory(decoded.value))).toBe(
      '{"lastCompletedScanAt":"2026-10-01T09:31:00Z","scan":"complete","schemaVersion":1,"tools":[' +
        '{"actions":["test","browse","set-custom-path","open-diagnostics"],"availability":"available",' +
        '"kind":"cli","lastCheckedAt":"2026-10-01T09:30:00Z","location":"/usr/bin/git",' +
        '"purpose":"version-control","requirement":"optional",' +
        '"source":{"kind":"automatic","via":"search-path"},"tool":"git","version":"2.43.0"},' +
        '{"actions":["test","browse","set-custom-path","reset-to-automatic","open-diagnostics"],' +
        '"availability":"available","kind":"cli","lastCheckedAt":"2026-10-01T09:30:00Z",' +
        '"location":"/usr/local/bin/spec-kitty","purpose":"mission-workflow","requiredVersion":">=0.9",' +
        '"requirement":"required","source":{"kind":"custom"},"tool":"spec-kitty","version":"0.9.2"},' +
        '{"actions":["open-diagnostics"],"availability":"available","kind":"service",' +
        '"lastCheckedAt":"2026-10-01T09:31:00Z","purpose":"mission-status","requiredVersion":"1.x",' +
        '"requirement":"required","source":{"kind":"automatic","via":"default-location"},' +
        '"tool":"mission-status","version":"1.4.0"},' +
        '{"actions":["test","browse","set-custom-path","open-setup-guidance"],"availability":"untested",' +
        '"kind":"cli","purpose":"spec-kit","requirement":"optional",' +
        '"source":{"kind":"automatic","via":"environment"},"tool":"specify"}]}',
    );
  });

  it('gives snapshot-desktop its literal canonical string', () => {
    const decoded = decodeSnapshot(fixtureInput('snapshot-desktop'));
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(canonicalString(canonicalSnapshot(decoded.value))).toBe(
      '{"application":{"appearance":{"density":"compact","reducedMotion":"reduce","theme":"dark"},' +
        '"startup":{"open":"last-project"}},' +
        '"device":{"tools":{"git":{"customLocation":"/usr/bin/git"},' +
        '"spec-kitty":{"customLocation":"C:\\\\Program Files\\\\Git\\\\bin\\\\git.exe"}}},' +
        '"project":{"dashboard":{"widgets":[{"id":"missions","visible":true},{"id":"tools","visible":false}]},' +
        '"projectId":"project-example-1","provider":"spec-kitty"},"schemaVersion":1}',
    );
  });

  it('gives patch-theme its literal canonical string', () => {
    const decoded = validatePatch(fixtureInput('patch-theme'));
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(canonicalString(canonicalPatch(decoded.value))).toBe('{"reset":[],"schemaVersion":1,"scope":"application","set":{"appearance.theme":"dark"}}');
  });

  it('gives the result-test-ok value its literal canonical string', () => {
    const input = fixtureInput('result-test-ok');
    const desktop = decodeCapabilities(fixtureInput('desktop'));
    const issued = decodeEnvelope(member(input, 'issued') ?? null);
    const request = decodeTestToolRequest(member(input, 'request') ?? null);
    expect(desktop.ok && issued.ok && request.ok).toBe(true);
    if (!desktop.ok || !issued.ok || !request.ok) return;
    const outcome = validateResult('testTool', desktop.value.capabilities, issued.value, request.value, member(input, 'result') ?? null);
    expect(outcome.ok && outcome.value !== undefined).toBe(true);
    if (!outcome.ok || outcome.value === undefined) return;
    expect(canonicalString(canonicalResultValue('testTool', outcome.value))).toBe(
      '{"actions":["test","browse","set-custom-path","reset-to-automatic"],"availability":"available",' +
        '"kind":"cli","lastCheckedAt":"2026-10-01T09:30:00Z","location":"/usr/bin/git",' +
        '"purpose":"version-control","requirement":"optional","source":{"kind":"custom"},' +
        '"tool":"git","version":"2.43.0"}',
    );
  });
});

// ---- T019: the field ownership table of the contract (US4 scenario 4, plan D1) ------------------------------------

/** FR-022, held in the test: scope, field path, type and default of each row, as the contract's table states them. */
const FR_022: readonly (readonly [string, string, string, string])[] = [
  ['application', '`appearance.theme`', '`system` | `light` | `dark`', '`system`'],
  ['application', '`appearance.density`', '`comfortable` | `compact`', '`comfortable`'],
  ['application', '`appearance.reducedMotion`', '`system` | `reduce`', '`system`'],
  ['application', '`startup.open`', '`projects` | `last-project`', '`projects`'],
  ['device', '`tools.<tool id>.customLocation`', 'absolute location', 'absent = automatic'],
  ['project', '`provider`', '`automatic` | `spec-kitty` | `spec-kit`', '`automatic`'],
  ['project', '`dashboard.widgets`', '`{ id: non-empty string, visible: boolean }[]`, ids unique', 'absent = host default layout'],
];

/** The cells of a Markdown table row, split on unescaped pipes, with `\|` read as `|`. */
function cells(line: string): string[] {
  const inner = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return inner.split(/(?<!\\)\|/).map((cell) => cell.trim().replaceAll('\\|', '|'));
}

function fieldOwnershipTable(markdown: string): string[][] {
  const lines = markdown.split('\n');
  const header = ['Scope', 'Field path', 'Type', 'Default'];
  const starts = lines.flatMap((line, i) => {
    if (!line.trim().startsWith('|')) return [];
    const row = cells(line);
    return row.length === header.length && row.every((cell, j) => cell === header[j]) ? [i] : [];
  });
  if (starts.length !== 1) throw new Error(`expected one field ownership table, found ${String(starts.length)}`);
  const rows: string[][] = [];
  for (const line of lines.slice((starts[0] ?? 0) + 2)) {
    if (!line.trim().startsWith('|')) break;
    rows.push(cells(line));
  }
  return rows;
}

const backticked = (cell: string): string[] => [...cell.matchAll(/`([^`]*)`/g)].map((m) => m[1] ?? '');

describe('settings parity: the field ownership table (FR-022, US4)', () => {
  it('matches the FR-022 list held here, row by row: scope, field path, type and default', () => {
    expect(fieldOwnershipTable(readFileSync(README, 'utf8'))).toEqual(FR_022.map((row) => [...row]));
  });

  it('agrees with the module: each path has the row\'s owner, each closed type the module\'s values and default', () => {
    for (const [scope, path] of FR_022) {
      const name = (backticked(path)[0] ?? '').replace('<tool id>', 'git');
      expect(fieldOwner(name), name).toBe(scope);
    }
    expect(fieldOwner('tools.any.thing.customLocation')).toBe('device');
    expect(fieldOwner('tools..customLocation')).toBeUndefined();
    expect(fieldOwner('appearance')).toBeUndefined();
    expect([...FIXED_FIELDS]).toEqual(FR_022.filter(([scope]) => scope !== 'device').map(([, path]) => backticked(path)[0]));
    const closed: Record<string, readonly string[]> = {
      'appearance.theme': THEMES,
      'appearance.density': DENSITIES,
      'appearance.reducedMotion': REDUCED_MOTIONS,
      'startup.open': STARTUP_OPENS,
      provider: PROVIDERS,
    };
    for (const [, path, type, fallback] of FR_022) {
      const values = closed[backticked(path)[0] ?? ''];
      if (values === undefined) continue;
      expect([...values], path).toEqual(backticked(type));
      expect(values[0], `${path}: the default is the first value`).toBe(backticked(fallback)[0]);
    }
  });
});

// ---- T019: the module graph of the deep path (plan D6; a guard, not part of the red claim) -------------------------

describe('settings parity: the deep path is side-effect free (plan D6)', () => {
  it('the module graph of contract/settings/index reaches no elements/, lit or @spec-kitty/* module', () => {
    const reached = new Set<string>();
    const bare = new Set<string>();
    const pending = [new URL('index.ts', SETTINGS_SRC)];
    while (pending.length > 0) {
      const file = pending.pop();
      if (file === undefined || reached.has(file.href)) continue;
      reached.add(file.href);
      const text = readFileSync(file, 'utf8');
      const specifiers = [...text.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"]([^'"]+)['"]/g)].map((m) => m[1] ?? '');
      for (const specifier of specifiers) {
        if (specifier.startsWith('.')) pending.push(new URL(specifier.replace(/\.js$/, '.ts'), file));
        else bare.add(specifier);
      }
    }
    const files = [...reached].map((href) => href.slice(SETTINGS_SRC.href.length));
    expect(files.length, 'the walk reaches the settings modules').toBeGreaterThanOrEqual(7);
    expect(files.filter((f) => f.includes('/') || f.includes('elements'))).toEqual([]);
    expect([...bare].filter((s) => s === 'lit' || s.startsWith('lit/') || s.startsWith('@spec-kitty/') || s.includes('elements'))).toEqual([]);
    expect([...bare]).toEqual([]);
  });
});
