// The External tools row model (029 T037; data-model "Element-internal row state", contracts/external-tools-screen.md
// § Events and "Rendering and interaction rules"; research R7, R8; FR-017, FR-018, FR-019, FR-021, FR-023, FR-028,
// FR-037, FR-041; SC-005 element cases). The element only renders what these pure functions decide, so the rules and
// every exact intent payload are asserted here, in Node. The module is imported by its file path (research R1, R9).
import {
  CAPABILITIES,
  LOCATION_FIELD_PREFIX,
  LOCATION_FIELD_SUFFIX,
  SCHEMA_VERSION,
  SCOPES,
  SOURCE_KINDS,
  TOOL_IDS,
  capabilitySet,
  type Capability,
  type ToolId,
  type ToolInventory,
  type ToolObservation,
} from '@moes-media/mission-ui/src/contract/settings/index';
import { describe, expect, it } from 'vitest';
import type { Announcement, RowState } from '../../../mission-ui/src/logic/external-tools-types';
import {
  applyExpand,
  applySubmittable,
  chooseMode,
  controlFlags,
  createRow,
  currentCandidate,
  editDraft,
  intentDetail,
  issueBrowse,
  issueTest,
  offeredControls,
  reactToRowState,
  rescanFlags,
  rescanOffered,
  seedRow,
  testSubmittable,
  testedOk,
  toggleExpanded,
  unspoken,
  type ElementRow,
} from '../../../mission-ui/src/logic/external-tools-row';

const [AUTOMATIC, CUSTOM] = SOURCE_KINDS;
const DEVICE = SCOPES[1];
const ALL = capabilitySet(CAPABILITIES);
const without = (...names: Capability[]) => capabilitySet(CAPABILITIES.filter((name) => !names.includes(name)));
const field = (tool: ToolId): string => `${LOCATION_FIELD_PREFIX}${tool}${LOCATION_FIELD_SUFFIX}`;

const EMPTY: RowState = { pending: null, pendingCandidate: null, test: null, browsed: null, failure: null, applied: 0, resetToAutomatic: 0 };
const NONE_SAVED = { git: null, 'spec-kitty': null, 'mission-status': null, specify: null } as const;

const observation = (overrides: Partial<ToolObservation> = {}): ToolObservation => ({
  tool: 'git',
  purpose: 'version-control',
  kind: 'cli',
  requirement: 'optional',
  source: { kind: 'automatic', via: 'search-path' },
  availability: 'available',
  location: '/usr/bin/git',
  actions: ['test', 'browse', 'set-custom-path', 'reset-to-automatic', 'open-diagnostics', 'open-setup-guidance'],
  ...overrides,
});

/** A row in Custom mode with `draft` typed and a test of it issued. */
function customTested(draft: string): ElementRow {
  const seeded = seedRow(createRow(), { ...NONE_SAVED, git: '/opt/git/bin/git' }, 'git');
  return issueTest(editDraft(seeded, draft));
}

/** The row state after an accepted test answer of `location` with `availability`. */
const answered = (location: string, availability: ToolObservation['availability'] = 'available'): RowState => ({
  ...EMPTY,
  test: { candidate: { kind: 'custom', location }, outcome: { ok: true, observation: observation({ availability, source: { kind: 'custom' }, location }) } },
});

describe('creation and mode seeding (FR-018)', () => {
  it('a new row has no mode yet, an empty draft, revision 0 and nothing acted on', () => {
    expect(createRow()).toEqual({
      mode: null,
      draft: '',
      revision: 0,
      testIssuedAt: null,
      browseIssuedAt: null,
      lastBrowsedSeq: 0,
      lastApplied: 0,
      lastReset: 0,
    });
  });

  it('first expansion: Custom with an empty draft when the snapshot saves a location for the tool', () => {
    const row = seedRow(createRow(), { ...NONE_SAVED, git: '/opt/git/bin/git' }, 'git');
    expect(row.mode).toBe(CUSTOM);
    expect(row.draft).toBe('');
  });

  it('first expansion: Automatic when nothing is saved, when another tool is saved, and when the saved value is unknown', () => {
    expect(seedRow(createRow(), NONE_SAVED, 'git').mode).toBe(AUTOMATIC);
    expect(seedRow(createRow(), { ...NONE_SAVED, specify: '/opt/specify' }, 'git').mode).toBe(AUTOMATIC);
    expect(seedRow(createRow(), 'unknown', 'git').mode).toBe(AUTOMATIC);
  });

  it('a seeded row keeps its mode: a later snapshot does not change it', () => {
    const seeded = seedRow(createRow(), NONE_SAVED, 'git');
    expect(seedRow(seeded, { ...NONE_SAVED, git: '/opt/git/bin/git' }, 'git')).toEqual(seeded);
  });
});

describe('edits and revision (FR-018, FR-037)', () => {
  it('every edit sets the draft and increments the revision, even to the same text', () => {
    const seeded = seedRow(createRow(), { ...NONE_SAVED, git: '/x' }, 'git');
    const a = editDraft(seeded, '/opt/a');
    expect(a.draft).toBe('/opt/a');
    expect(a.revision).toBe(1);
    const again = editDraft(a, '/opt/a');
    expect(again.revision).toBe(2);
  });

  it('a mode switch increments the revision; choosing the current mode changes nothing', () => {
    const seeded = seedRow(createRow(), NONE_SAVED, 'git');
    const custom = chooseMode(seeded, CUSTOM);
    expect(custom.mode).toBe(CUSTOM);
    expect(custom.revision).toBe(seeded.revision + 1);
    expect(chooseMode(custom, CUSTOM)).toEqual(custom);
  });

  it('the current candidate: automatic in Automatic mode, the draft as typed in Custom mode', () => {
    expect(currentCandidate(seedRow(createRow(), NONE_SAVED, 'git'))).toEqual({ kind: AUTOMATIC });
    const typed = '/opt/Tool Kit/bïn/git';
    expect(currentCandidate(customTested(typed))).toEqual({ kind: CUSTOM, location: typed });
  });

  it('issuing a test records its candidate and revision; issuing a browse records the revision', () => {
    const row = customTested('/opt/a');
    expect(row.testIssuedAt).toEqual({ candidate: { kind: CUSTOM, location: '/opt/a' }, revision: row.revision });
    expect(issueBrowse(row).browseIssuedAt).toEqual({ revision: row.revision });
  });
});

describe('the tested state and the Apply gate (FR-018, FR-037; SC-005 element cases)', () => {
  it('tested: an available answer for the current draft at the issued revision makes Apply submittable', () => {
    const row = customTested('/opt/a');
    expect(testedOk(row, answered('/opt/a'))).toBe(true);
    expect(applySubmittable(row, answered('/opt/a'), false)).toBe(true);
  });

  it('untested: no answer yet, or a test pending, leaves Apply not submittable', () => {
    const row = customTested('/opt/a');
    expect(testedOk(row, EMPTY)).toBe(false);
    expect(applySubmittable(row, EMPTY, false)).toBe(false);
    const pending: RowState = { ...answered('/opt/a'), pending: 'test', pendingCandidate: { kind: 'custom', location: '/opt/a' } };
    expect(applySubmittable(row, pending, false)).toBe(false);
  });

  it.each(['unavailable', 'incompatible', 'untested', 'pending'] as const)('an answer whose observation is %s is a failed test', (availability) => {
    const row = customTested('/opt/a');
    expect(testedOk(row, answered('/opt/a', availability))).toBe(false);
    expect(applySubmittable(row, answered('/opt/a', availability), false)).toBe(false);
  });

  it('a failure answer (or the decode refusal) is a failed test', () => {
    const row = customTested('opt/a');
    const refused: RowState = { ...EMPTY, test: { candidate: { kind: 'custom', location: 'opt/a' }, outcome: { ok: false, code: 'invalid-value' } } };
    expect(testedOk(row, refused)).toBe(false);
    expect(applySubmittable(row, refused, false)).toBe(false);
  });

  it('A tested, then any edit to B: A’s answer neither marks B tested nor allows Apply', () => {
    const row = editDraft(customTested('/opt/a'), '/opt/b');
    expect(testedOk(row, answered('/opt/a'))).toBe(false);
    expect(applySubmittable(row, answered('/opt/a'), false)).toBe(false);
  });

  it('A tested, edited to B and back to A: not tested again until a new test', () => {
    const back = editDraft(editDraft(customTested('/opt/a'), '/opt/b'), '/opt/a');
    expect(testedOk(back, answered('/opt/a'))).toBe(false);
    expect(applySubmittable(back, answered('/opt/a'), false)).toBe(false);
    const retested = issueTest(back);
    expect(applySubmittable(retested, answered('/opt/a'), false)).toBe(true);
  });

  it('an answer for B arriving while the draft is A is not A’s test', () => {
    const row = customTested('/opt/a');
    expect(testedOk(row, answered('/opt/b'))).toBe(false);
  });

  it('a mode switch away and back drops the tested state', () => {
    const row = chooseMode(chooseMode(customTested('/opt/a'), AUTOMATIC), CUSTOM);
    expect(applySubmittable(row, answered('/opt/a'), false)).toBe(false);
  });

  it('an empty draft in Custom mode: neither Test nor Apply is submittable', () => {
    const row = issueTest(editDraft(customTested('/opt/a'), ''));
    expect(testSubmittable(row, EMPTY)).toBe(false);
    expect(applySubmittable(row, { ...EMPTY, test: { candidate: { kind: 'custom', location: '' }, outcome: { ok: true, observation: observation() } } }, false)).toBe(false);
  });

  it('a pending device patch, or Automatic mode, leaves Apply not submittable', () => {
    const row = customTested('/opt/a');
    expect(applySubmittable(row, answered('/opt/a'), true)).toBe(false);
    const automatic = issueTest(seedRow(createRow(), NONE_SAVED, 'git'));
    const automaticOk: RowState = { ...EMPTY, test: { candidate: { kind: 'automatic' }, outcome: { ok: true, observation: observation() } } };
    expect(testedOk(automatic, automaticOk)).toBe(true);
    expect(applySubmittable(automatic, automaticOk, false)).toBe(false);
  });

  it('Test is submittable in Automatic mode always, in Custom mode for a non-empty draft, and not again for the candidate pending', () => {
    expect(testSubmittable(seedRow(createRow(), NONE_SAVED, 'git'), EMPTY)).toBe(true);
    const row = customTested('/opt/a');
    expect(testSubmittable(row, EMPTY)).toBe(true);
    const pendingA: RowState = { ...EMPTY, pending: 'test', pendingCandidate: { kind: 'custom', location: '/opt/a' } };
    expect(testSubmittable(row, pendingA)).toBe(false);
    // Once the draft changes, Test is available for the new draft (FR-021).
    expect(testSubmittable(editDraft(row, '/opt/b'), pendingA)).toBe(true);
  });
});

describe('reactions to the row state (FR-023, research R8)', () => {
  const custom = (): ElementRow => seedRow(createRow(), { ...NONE_SAVED, git: '/opt/git/bin/git' }, 'git');

  it('a browse issued at the current revision: the answer becomes the draft, untested, revision incremented', () => {
    const row = issueBrowse(custom());
    const next: RowState = { ...EMPTY, browsed: { seq: 1, location: '/opt/Tool Kit/bïn/git' } };
    const { row: after, focus } = reactToRowState(row, { ...EMPTY, pending: 'browse' }, next);
    expect(after.draft).toBe('/opt/Tool Kit/bïn/git');
    expect(after.revision).toBe(row.revision + 1);
    expect(after.lastBrowsedSeq).toBe(1);
    expect(focus).toBeNull();
    expect(testedOk(after, answered('/opt/Tool Kit/bïn/git'))).toBe(false);
  });

  it('the draft edited after the browse was issued: the answer is ignored', () => {
    const row = editDraft(issueBrowse(custom()), '/opt/mine');
    const { row: after } = reactToRowState(row, EMPTY, { ...EMPTY, browsed: { seq: 1, location: '/opt/other' } });
    expect(after.draft).toBe('/opt/mine');
    expect(after.revision).toBe(row.revision);
    expect(after.lastBrowsedSeq).toBe(1);
  });

  it('the row switched to Automatic after the browse: the answer is ignored', () => {
    const row = chooseMode(issueBrowse(custom()), AUTOMATIC);
    const { row: after } = reactToRowState(row, EMPTY, { ...EMPTY, browsed: { seq: 1, location: '/opt/other' } });
    expect(after.draft).toBe('');
    expect(after.mode).toBe(AUTOMATIC);
  });

  it('a data-seeded browse (no Browse emitted, draft never edited) becomes the draft (FR-027)', () => {
    const { row: after } = reactToRowState(custom(), EMPTY, { ...EMPTY, browsed: { seq: 3, location: '/opt/homebrew/bin/git' } });
    expect(after.draft).toBe('/opt/homebrew/bin/git');
    expect(after.revision).toBe(1);
  });

  it('a browse seq already acted on is not applied twice', () => {
    const state: RowState = { ...EMPTY, browsed: { seq: 1, location: '/opt/a' } };
    const once = reactToRowState(issueBrowse(custom()), EMPTY, state).row;
    const edited = editDraft(once, '/opt/mine');
    expect(reactToRowState(edited, state, state).row).toEqual(edited);
  });

  it('a cancelled browse (settled with no answer and no failure) keeps focus on Browse', () => {
    const row = issueBrowse(custom());
    const { row: after, focus } = reactToRowState(row, { ...EMPTY, pending: 'browse' }, EMPTY);
    expect(after).toEqual(row);
    expect(focus).toBe('browse');
  });

  it('a new applied value clears the draft, stays Custom and moves focus to the draft field', () => {
    const row = customTested('/opt/a');
    const { row: after, focus } = reactToRowState(row, EMPTY, { ...EMPTY, applied: 1 });
    expect(after.mode).toBe(CUSTOM);
    expect(after.draft).toBe('');
    expect(after.revision).toBe(row.revision + 1);
    expect(after.lastApplied).toBe(1);
    expect(focus).toBe('field');
  });

  it('a new resetToAutomatic value sets Automatic, discards the draft and moves focus to the mode choice', () => {
    const row = customTested('/opt/a');
    const { row: after, focus } = reactToRowState(row, EMPTY, { ...EMPTY, resetToAutomatic: 1 });
    expect(after.mode).toBe(AUTOMATIC);
    expect(after.draft).toBe('');
    expect(after.lastReset).toBe(1);
    expect(focus).toBe('mode');
  });

  it('no change of the row state: nothing changes and focus stays', () => {
    const row = customTested('/opt/a');
    const state = answered('/opt/a');
    expect(reactToRowState(row, state, state)).toEqual({ row, focus: null });
  });
});

describe('busy versus disabled (research R7; FR-018, FR-021, FR-040)', () => {

  it('Test is busy while its own candidate is pending, and disabled for an empty draft', () => {
    expect(controlFlags('test', customTested('/opt/a'), { ...EMPTY, pending: 'test', pendingCandidate: { kind: 'custom', location: '/opt/a' } }, false)).toEqual({ busy: true, disabled: false });
    expect(controlFlags('test', editDraft(customTested('/opt/a'), ''), EMPTY, false)).toEqual({ busy: false, disabled: true });
    expect(controlFlags('test', customTested('/opt/a'), EMPTY, false)).toEqual({ busy: false, disabled: false });
  });

  it('Browse is busy while a browse of the row is pending', () => {
    expect(controlFlags('browse', customTested('/opt/a'), { ...EMPTY, pending: 'browse' }, false)).toEqual({ busy: true, disabled: false });
    expect(controlFlags('browse', customTested('/opt/a'), EMPTY, false)).toEqual({ busy: false, disabled: false });
  });

  it('Apply is busy while a device patch is pending, disabled while untested, available once tested', () => {
    expect(controlFlags('apply', customTested('/opt/a'), answered('/opt/a'), true)).toEqual({ busy: true, disabled: false });
    expect(controlFlags('apply', customTested('/opt/a'), EMPTY, false)).toEqual({ busy: false, disabled: true });
    expect(controlFlags('apply', customTested('/opt/a'), answered('/opt/a'), false)).toEqual({ busy: false, disabled: false });
  });

  it('Reset is busy while a device patch is pending and never behind a test', () => {
    expect(controlFlags('reset', customTested('/opt/a'), EMPTY, true)).toEqual({ busy: true, disabled: false });
    expect(controlFlags('reset', customTested('/opt/a'), EMPTY, false)).toEqual({ busy: false, disabled: false });
  });

  it('Rescan is busy while a rescan is pending', () => {
    expect(rescanFlags(true)).toEqual({ busy: true, disabled: false });
    expect(rescanFlags(false)).toEqual({ busy: false, disabled: false });
  });
});

describe('controls offered by offerAction (FR-016, FR-018)', () => {
  it('a desktop host: every row action, the path, and the Diagnostics link only when Diagnostics is offered', () => {
    expect(offeredControls(observation(), ALL, true)).toEqual({ test: true, browse: true, apply: true, reset: true, diagnostics: true, path: true });
    expect(offeredControls(observation(), ALL, false).diagnostics).toBe(false);
  });

  it('a capability missing removes its control; no tools.edit-path removes the path, Apply and Reset', () => {
    expect(offeredControls(observation(), without('tools.test'), true).test).toBe(false);
    expect(offeredControls(observation(), without('tools.browse'), true).browse).toBe(false);
    expect(offeredControls(observation(), without('tools.edit-path'), true)).toEqual({ test: true, browse: true, apply: false, reset: false, diagnostics: true, path: false });
    expect(offeredControls(observation(), without('settings.write'), true)).toMatchObject({ apply: false, reset: false });
  });

  it('an action the row does not list is not offered, whatever the capabilities', () => {
    expect(offeredControls(observation({ actions: ['test'] }), ALL, true)).toEqual({ test: true, browse: false, apply: false, reset: false, diagnostics: false, path: true });
  });

  it('the dashboard (observe and read only): no mutating or probing control and no path', () => {
    const dashboard = capabilitySet(['settings.read', 'tools.observe']);
    expect(offeredControls(observation(), dashboard, false)).toEqual({ test: false, browse: false, apply: false, reset: false, diagnostics: false, path: false });
  });

  it('Rescan only with tools.scan', () => {
    expect(rescanOffered(ALL)).toBe(true);
    expect(rescanOffered(without('tools.scan'))).toBe(false);
  });
});

describe('expanding rows (FR-017, FR-041)', () => {
  const inventory = (tools: readonly ToolId[]): ToolInventory => ({
    schemaVersion: 1,
    scan: 'complete',
    tools: tools.map((tool) => observation({ tool })),
  });

  it('a new expandSeq expands expandTool, and only it', () => {
    expect(applyExpand({ expanded: 'specify', lastExpandSeq: 0 }, { expandTool: 'git', expandSeq: 1, inventory: inventory(TOOL_IDS) })).toEqual({ expanded: 'git', lastExpandSeq: 1 });
  });

  it('a new expandSeq with no tool collapses every row', () => {
    expect(applyExpand({ expanded: 'git', lastExpandSeq: 1 }, { expandTool: null, expandSeq: 2, inventory: inventory(TOOL_IDS) })).toEqual({ expanded: null, lastExpandSeq: 2 });
  });

  it('a tool the inventory has no row for expands nothing', () => {
    expect(applyExpand({ expanded: null, lastExpandSeq: 0 }, { expandTool: 'mission-status', expandSeq: 1, inventory: inventory(['git', 'specify']) })).toEqual({ expanded: null, lastExpandSeq: 1 });
  });

  it('the same expandSeq (a later inventory) does not change the expanded row', () => {
    const state = { expanded: 'specify' as ToolId, lastExpandSeq: 1 };
    expect(applyExpand(state, { expandTool: 'git', expandSeq: 1, inventory: inventory(TOOL_IDS) })).toEqual(state);
  });

  it('a disclosure toggle: opening sets the row and closes the others; closing the expanded row leaves none', () => {
    expect(toggleExpanded('git', 'specify', true)).toBe('specify');
    expect(toggleExpanded('specify', 'specify', false)).toBeNull();
    expect(toggleExpanded('git', 'specify', false)).toBe('git');
  });
});

describe('announcements to speak (FR-022)', () => {
  const a = (seq: number): Announcement => ({ seq, key: 'rescan-done' });

  it('every announcement after the last spoken seq, in seq order, including two identical ones', () => {
    expect(unspoken([a(1), a(2), a(3)], 1).map((x) => x.seq)).toEqual([2, 3]);
    expect(unspoken([a(4), a(5)], 0).map((x) => x.seq)).toEqual([4, 5]);
    expect(unspoken([a(4), a(5)], 5)).toEqual([]);
  });
});

describe('intentDetail: the exact payload of every fired intent (FR-019, FR-028)', () => {
  it.each(TOOL_IDS)('%s: Test with the automatic candidate', (tool) => {
    expect(intentDetail('test', tool, AUTOMATIC, '/ignored')).toEqual({ schemaVersion: SCHEMA_VERSION, tool, candidate: { kind: AUTOMATIC } });
  });

  it.each(TOOL_IDS)('%s: Test with the custom candidate, the draft as typed', (tool) => {
    expect(intentDetail('test', tool, CUSTOM, '/opt/a')).toEqual({ schemaVersion: SCHEMA_VERSION, tool, candidate: { kind: CUSTOM, location: '/opt/a' } });
  });

  it.each(TOOL_IDS)('%s: Browse', (tool) => {
    expect(intentDetail('browse', tool, CUSTOM, '/opt/a')).toEqual({ schemaVersion: SCHEMA_VERSION, tool });
  });

  it.each(TOOL_IDS)('%s: Apply sets the device-scope custom location to the draft', (tool) => {
    expect(intentDetail('apply', tool, CUSTOM, '/opt/a')).toEqual({ schemaVersion: SCHEMA_VERSION, scope: DEVICE, set: { [field(tool)]: '/opt/a' } });
  });

  it.each(TOOL_IDS)('%s: Reset to automatic resets the device-scope custom location', (tool) => {
    expect(intentDetail('reset', tool, AUTOMATIC, '')).toEqual({ schemaVersion: SCHEMA_VERSION, scope: DEVICE, reset: [field(tool)] });
  });

  it('Rescan', () => {
    expect(intentDetail('rescan', 'git', AUTOMATIC, '')).toEqual({ schemaVersion: SCHEMA_VERSION });
  });

  it.each(TOOL_IDS)('%s: the Diagnostics link', (tool) => {
    expect(intentDetail('open-diagnostics', tool, AUTOMATIC, '')).toEqual({ schemaVersion: SCHEMA_VERSION, tool });
  });

  it('a draft with a space and a non-ASCII character is carried unchanged, as one value (spec Edge Cases)', () => {
    const typed = '/opt/Tool Kit/bïn/git';
    expect(intentDetail('test', 'git', CUSTOM, typed)).toEqual({ schemaVersion: 1, tool: 'git', candidate: { kind: 'custom', location: typed } });
    expect(intentDetail('apply', 'git', CUSTOM, typed)).toEqual({ schemaVersion: 1, scope: 'device', set: { 'tools.git.customLocation': typed } });
  });

  it('a patch detail never carries a project identity', () => {
    expect(Object.keys(intentDetail('apply', 'git', CUSTOM, '/opt/a')).sort()).toEqual(['schemaVersion', 'scope', 'set']);
    expect(Object.keys(intentDetail('reset', 'git', AUTOMATIC, '')).sort()).toEqual(['reset', 'schemaVersion', 'scope']);
  });
});
