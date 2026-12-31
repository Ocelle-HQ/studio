// The External tools copy table (029 T038; contracts/external-tools-screen.md § Copy, data-model § Copy; FR-014 to
// FR-016, FR-018, FR-035, FR-038; US3 AS1, AS2; SC-009 text). Every failure code by request kind, every announcement
// key, the status keys and labels, the viewing-impact text and the files-only sentence, and the presentation copy. The
// module is imported by its file path (research R1, R9).
import {
  FAILURE_CODES,
  IMPACTS,
  SCAN_STATES,
  TOOL_IDS,
  inventoryTotals,
  viewingImpact,
  type FailureCode,
  type ToolObservation,
} from '@moes-media/mission-ui/src/contract/settings/index';
import { describe, expect, it } from 'vitest';
import { DEGRADED_INVENTORY, HEALTHY_INVENTORY, PARTIAL_INVENTORY } from '../../../mission-ui/src/elements/studio-external-tools-screen/fixtures';
import {
  EMPTY_TEXT,
  LOADING_TEXT,
  SCOPE_STATEMENT,
  announcementText,
  failureText,
  filesOnlyText,
  impactText,
  lastScanText,
  roleText,
  savedText,
  scanLabel,
  sourceText,
  statusKey,
  statusLabel,
  toolName,
  totalsText,
  type RequestKind,
} from '../../../mission-ui/src/logic/external-tools-copy';
import type { AnnouncementKey } from '../../../mission-ui/src/logic/external-tools-types';

const LEADS: Readonly<Record<RequestKind, string>> = {
  'read-inventory': 'Could not read the tools:',
  'read-snapshot': 'Could not read the saved locations:',
  rescan: 'Rescan failed:',
  test: 'Test connection failed:',
  browse: 'Browse failed:',
  apply: 'Apply failed:',
  reset: 'Reset to automatic failed:',
};
const KINDS = Object.keys(LEADS) as RequestKind[];
const HOST_CODES: Readonly<Record<string, string>> = {
  'not-permitted': 'the host refused this request.',
  'not-available': 'this host does not support this request.',
  'host-failed': 'the host could not complete the request.',
  'malformed-answer': "the host's answer could not be used.",
};
const PATCH_CODES = ['malformed-patch', 'invalid-scope', 'unknown-tool', 'unknown-field'] as const satisfies readonly FailureCode[];

const observation = (overrides: Partial<ToolObservation> = {}): ToolObservation => ({
  tool: 'git',
  purpose: 'version-control',
  kind: 'cli',
  requirement: 'optional',
  source: { kind: 'automatic', via: 'search-path' },
  availability: 'available',
  actions: [],
  ...overrides,
});
const row = (inventory: typeof DEGRADED_INVENTORY, tool: string): ToolObservation => {
  const found = inventory.tools.find((entry) => entry.tool === tool);
  if (found === undefined) throw new Error(`no ${tool} row in the fixture`);
  return found;
};

describe('failure texts: the lead of the request kind, then the code’s sentence (FR-038; SC-009)', () => {
  it.each(KINDS.flatMap((kind) => Object.keys(HOST_CODES).map((code) => [kind, code] as const)))('%s × %s', (kind, code) => {
    expect(failureText(kind, code as FailureCode)).toBe(`${LEADS[kind]} ${HOST_CODES[code]}`);
  });

  it('invalid-value: the test text (shell decode) and the apply text differ', () => {
    expect(failureText('test', 'invalid-value')).toBe('Test connection failed: the location is not an absolute location.');
    expect(failureText('apply', 'invalid-value')).toBe('Apply failed: the location is not accepted as an absolute location.');
  });

  it.each(PATCH_CODES.flatMap((code) => (['apply', 'reset'] as const).map((kind) => [kind, code] as const)))('%s × %s: the change was rejected as invalid', (kind, code) => {
    expect(failureText(kind, code)).toBe(`${LEADS[kind]} the change was rejected as invalid.`);
  });

  it('reset × invalid-value is a patch validation code too', () => {
    expect(failureText('reset', 'invalid-value')).toBe('Reset to automatic failed: the change was rejected as invalid.');
  });

  it('cancelled shows nothing; stale and capability-missing are never shown, for every kind', () => {
    for (const kind of KINDS) {
      expect(failureText(kind, 'cancelled'), kind).toBeNull();
      expect(failureText(kind, 'stale'), kind).toBeNull();
      expect(failureText(kind, 'capability-missing'), kind).toBeNull();
    }
  });

  it('every shown host text is distinct, and not-permitted reads differently from every other code', () => {
    const texts = Object.keys(HOST_CODES).map((code) => failureText('apply', code as FailureCode));
    texts.push(failureText('apply', 'invalid-value'), failureText('apply', 'unknown-field'));
    expect(new Set(texts).size).toBe(texts.length);
  });

  it('each sentence after its lead starts in lower case', () => {
    const shown = KINDS.flatMap((kind) => FAILURE_CODES.map((code) => ({ kind, code, text: failureText(kind, code) }))).filter((entry) => entry.text !== null);
    expect(shown.length).toBeGreaterThanOrEqual(KINDS.length * 4);
    for (const { kind, code, text } of shown) {
      const rest = String(text).slice(LEADS[kind].length + 1);
      expect(rest.charAt(0), `${kind} × ${code}`).toMatch(/^[a-z]$/);
      expect(String(text).startsWith(`${LEADS[kind]} `), `${kind} × ${code}`).toBe(true);
    }
  });
});

describe('status keys and labels (FR-015; US3 AS2)', () => {
  const cases: readonly (readonly [string, Partial<ToolObservation>, string, string])[] = [
    ['permission-denied over availability', { availability: 'unavailable', reason: 'permission-denied' }, 'permission-denied', 'Permission denied'],
    ['permission-denied on an available row', { availability: 'available', reason: 'permission-denied' }, 'permission-denied', 'Permission denied'],
    ['incompatible', { availability: 'incompatible', reason: 'contract-mismatch' }, 'incompatible', 'Incompatible'],
    ['unavailable, required', { availability: 'unavailable', requirement: 'required', reason: 'not-found' }, 'unavailable-required', 'Unavailable (required)'],
    ['unavailable, optional', { availability: 'unavailable', requirement: 'optional', reason: 'not-found' }, 'unavailable-optional', 'Unavailable (optional)'],
    ['checking', { availability: 'pending' }, 'pending', 'Checking'],
    ['untested', { availability: 'untested' }, 'untested', 'Not tested'],
    ['available', { availability: 'available' }, 'available', 'Available'],
  ];

  it.each(cases)('%s', (_name, overrides, key, label) => {
    expect(statusKey(observation(overrides))).toBe(key);
    expect(statusLabel(observation(overrides))).toBe(label);
  });

  it('seven distinct labels', () => {
    expect(new Set(cases.map(([, overrides]) => statusLabel(observation(overrides)))).size).toBe(7);
  });
});

describe('viewing impact, from 030’s viewingImpact (FR-014, FR-016; US3 AS1, AS2)', () => {
  it('none and unknown: the sentence alone', () => {
    expect(viewingImpact(observation())).toBe(IMPACTS[0]);
    expect(impactText(observation())).toBe('Viewing not affected.');
    expect(impactText(observation({ availability: 'untested' }))).toBe('Effect on viewing not known until the tool is checked.');
    expect(impactText(observation({ availability: 'pending' }))).toBe('Effect on viewing not known until the tool is checked.');
  });

  it('reduced and blocked: the lead, then the cause of the status key', () => {
    expect(impactText(observation({ availability: 'unavailable', reason: 'not-found' }))).toBe('Viewing works with less information: an optional tool is unavailable.');
    expect(impactText(observation({ tool: 'mission-status', kind: 'service', requirement: 'required', availability: 'unavailable', reason: 'not-found' }))).toBe(
      'Viewing is blocked: a required tool is unavailable.',
    );
    expect(impactText(observation({ tool: 'spec-kitty', requirement: 'required', availability: 'incompatible' }))).toBe('Viewing is blocked: this version is not compatible.');
    expect(impactText(observation({ availability: 'incompatible' }))).toBe('Viewing works with less information: this version is not compatible.');
    expect(impactText(observation({ availability: 'unavailable', reason: 'permission-denied' }))).toBe('Viewing works with less information: running this tool is not permitted.');
    expect(impactText(observation({ tool: 'spec-kitty', requirement: 'required', availability: 'unavailable', reason: 'permission-denied' }))).toBe(
      'Viewing is blocked: running this tool is not permitted.',
    );
  });

  it('the degraded fixture: missing required service, incompatible CLI and missing optional CLI read differently', () => {
    const rows = [row(DEGRADED_INVENTORY, 'mission-status'), row(DEGRADED_INVENTORY, 'spec-kitty'), row(DEGRADED_INVENTORY, TOOL_IDS[3])];
    expect(new Set(rows.map(statusLabel)).size).toBe(3);
    expect(new Set(rows.map(impactText)).size).toBe(3);
  });

  it('the files-only sentence on a Spec Kit CLI row with impact reduced or blocked, and on no other row', () => {
    const specKit = row(DEGRADED_INVENTORY, TOOL_IDS[3]);
    expect(filesOnlyText(specKit)).toBe('Missions are read from files only.');
    expect(filesOnlyText({ ...specKit, availability: 'incompatible' })).toBe('Missions are read from files only.');
    expect(filesOnlyText({ ...specKit, availability: 'available' })).toBeNull();
    expect(filesOnlyText({ ...specKit, availability: 'untested' })).toBeNull();
    for (const other of DEGRADED_INVENTORY.tools.filter((entry) => entry.tool !== TOOL_IDS[3])) expect(filesOnlyText(other), other.tool).toBeNull();
    for (const healthy of HEALTHY_INVENTORY.tools) expect(filesOnlyText(healthy), healthy.tool).toBeNull();
  });
});

describe('announcements (FR-022; contracts § Copy)', () => {
  const fixed: readonly (readonly [AnnouncementKey, string])[] = [
    ['test-available', 'Test connection: available.'],
    ['apply-done', 'Custom location applied.'],
    ['reset-done', 'Reset to automatic resolution.'],
    ['rescan-done', 'Rescan complete.'],
  ];

  it.each(fixed)('%s', (key, text) => {
    expect(announcementText({ seq: 1, key, tool: 'git' })).toBe(text);
  });

  it('test-not-available and test-automatic: the status label of the announcement’s observation', () => {
    const incompatible = observation({ availability: 'incompatible' });
    expect(announcementText({ seq: 1, key: 'test-not-available', tool: 'git', observation: incompatible })).toBe('Test connection: Incompatible.');
    expect(announcementText({ seq: 2, key: 'test-automatic', tool: 'git', observation: observation() })).toBe('Automatic resolution: Available.');
    expect(announcementText({ seq: 3, key: 'test-automatic', tool: 'git', observation: observation({ availability: 'unavailable', reason: 'permission-denied' }) })).toBe(
      'Automatic resolution: Permission denied.',
    );
  });

  it('the failure keys: the failure text of their request kind and code', () => {
    expect(announcementText({ seq: 1, key: 'test-failed', tool: 'git', code: 'invalid-value' })).toBe(failureText('test', 'invalid-value'));
    expect(announcementText({ seq: 1, key: 'apply-failed', tool: 'git', code: 'host-failed' })).toBe('Apply failed: the host could not complete the request.');
    expect(announcementText({ seq: 1, key: 'reset-failed', tool: 'git', code: 'not-permitted' })).toBe('Reset to automatic failed: the host refused this request.');
    expect(announcementText({ seq: 1, key: 'rescan-failed', code: 'not-available' })).toBe('Rescan failed: this host does not support this request.');
    expect(announcementText({ seq: 1, key: 'browse-failed', tool: 'git', code: 'malformed-answer' })).toBe("Browse failed: the host's answer could not be used.");
  });

  it('a failure key with a code that is never shown says nothing', () => {
    expect(announcementText({ seq: 1, key: 'browse-failed', tool: 'git', code: 'cancelled' })).toBeNull();
    expect(announcementText({ seq: 1, key: 'test-failed', tool: 'git', code: 'stale' })).toBeNull();
  });
});

describe('presentation copy (FR-014, FR-015, FR-018, FR-035)', () => {
  it('a label per scan state, four distinct labels', () => {
    expect(SCAN_STATES.map(scanLabel)).toEqual(['Never scanned', 'Scanning', 'Partial scan', 'Scan complete']);
  });

  it('the last completed scan, as given, or none yet', () => {
    expect(lastScanText('2026-12-30T09:00:00Z')).toBe('Last completed scan: 2026-12-30T09:00:00Z.');
    expect(lastScanText(undefined)).toBe('No completed scan yet.');
  });

  it('the totals labels over 030’s inventoryTotals, in order available, attention, untested', () => {
    expect(totalsText(inventoryTotals(DEGRADED_INVENTORY)).map((total) => total.text)).toEqual(['1 available', '3 need attention', '0 not tested']);
    expect(totalsText({ available: 2, attention: 0, untested: 1 })).toEqual([
      { value: '2', label: 'available', text: '2 available' },
      { value: '0', label: 'need attention', text: '0 need attention' },
      { value: '1', label: 'not tested', text: '1 not tested' },
    ]);
    const partial = inventoryTotals(PARTIAL_INVENTORY);
    expect(totalsText(partial).reduce((sum, total) => sum + Number(total.value), 0)).toBe(PARTIAL_INVENTORY.tools.length);
  });

  it('the scope statement', () => {
    expect(SCOPE_STATEMENT).toBe('Applies to this device only.');
  });

  it('the saved location: a string, none, unknown', () => {
    const saved = { git: '/opt/git/bin/git', 'spec-kitty': null, 'mission-status': null, specify: null };
    expect(savedText(saved, 'git')).toBe('Saved location: /opt/git/bin/git');
    expect(savedText(saved, 'spec-kitty')).toBe('Saved location: none.');
    expect(savedText('unknown', 'git')).toBe('Saved location: unknown.');
  });

  it('the loading and empty-state texts; loading equals no scan-state label', () => {
    expect(LOADING_TEXT).toBe('Loading the tools.');
    expect(EMPTY_TEXT).toBe('No tools found yet. A scan has not run.');
    expect(SCAN_STATES.map(scanLabel)).not.toContain(LOADING_TEXT);
  });

  it('a name for each known tool, in table order, and a role and source text for each row', () => {
    expect(TOOL_IDS.map(toolName)).toEqual(['Git', 'Spec Kitty CLI', 'Mission Status', 'Spec Kit CLI']);
    for (const entry of HEALTHY_INVENTORY.tools) {
      expect(roleText(entry), entry.tool).not.toBe('');
      expect(sourceText(entry), entry.tool).not.toBe('');
    }
    expect(sourceText(observation({ source: { kind: 'custom' } }))).toBe('Custom location');
    expect(sourceText(observation({ source: { kind: 'automatic', via: 'search-path' } }))).toBe('Automatic (search path)');
  });
});

describe('what is never shown (SC-009 text)', () => {
  it('no text names a failure code, a capability or the host label', () => {
    const texts: string[] = [];
    for (const kind of KINDS) for (const code of FAILURE_CODES) texts.push(failureText(kind, code) ?? '');
    for (const entry of [...HEALTHY_INVENTORY.tools, ...DEGRADED_INVENTORY.tools]) texts.push(statusLabel(entry), impactText(entry));
    for (const text of texts) {
      for (const code of FAILURE_CODES) expect(text, text).not.toContain(code);
      expect(text).not.toMatch(/tools\.|settings\.|diagnostics\./);
    }
  });
});
