// The rules of the manifest check that need no TypeScript (specs/030-kiblet-rules-screens/contracts/manifest-check.md).
// The scan of the sources and the new manifests themselves are proven by the plants of the gate.
import assert from 'node:assert/strict';
import test from 'node:test';
import { PACKAGES, dispatchProblems, driftProblems, eventNames, manifestProblems } from './manifest-packages.mjs';

const MISSION = 'packages/mission-ui';
const RULES = 'packages/studio-rules';
const packageAt = (dir) => PACKAGES.find((pkg) => pkg.dir === dir);

/** A manifest with one element for each entry. */
const manifest = (...elements) => ({
  modules: elements.map(({ name, events = [], members = [{ kind: 'field', name: 'status' }] }) => ({
    path: `src/elements/${name}/${name}.ts`,
    declarations: [{ name, customElement: true, members, events: events.map((event) => ({ name: event })) }],
  })),
});
const SCREEN = '/**\n * A screen.\n *\n * @screen\n */\n';
const WIDGET = '/** A widget. */\n';
const problems = (dir, made, source = SCREEN) => manifestProblems(packageAt(dir), made, () => source);

test('the table has each package with its prefixes', () => {
  assert.deepEqual(PACKAGES.map(({ dir, name, prefixes }) => [dir, name, prefixes]), [
    [MISSION, '@moes-media/mission-ui', ['sk-', 'studio-']],
    [RULES, '@ocelle/studio-rules', ['studio-']],
  ]);
});

test('eventNames gives the events of all elements', () => {
  const made = manifest({ name: 'A', events: ['studio-a', 'studio-b'] }, { name: 'B', events: ['studio-c'] }, { name: 'C' });
  assert.deepEqual([...eventNames(made)].sort(), ['studio-a', 'studio-b', 'studio-c']);
  assert.deepEqual([...eventNames({ modules: [{ path: 'src/parts.ts' }] })], []);
});

test('rule 1: equal manifests are no drift', () => {
  for (const pkg of PACKAGES) assert.deepEqual(driftProblems(pkg, '{"modules":[]}\n', '{"modules":[]}\n'), []);
});

test('rule 1: one other byte is drift, and the package is named', () => {
  for (const pkg of PACKAGES) {
    const found = driftProblems(pkg, '{"modules":[]}\n', '{"modules":[]}');
    assert.ok(found.some((each) => each.startsWith(`manifest drift: ${pkg.dir}/custom-elements.json`)), found.join('\n'));
  }
});

test('rule 1: an event that only one of the two has is named', () => {
  const before = JSON.stringify(manifest({ name: 'A', events: ['studio-gone'] }));
  const after = JSON.stringify(manifest({ name: 'A', events: ['studio-new'] }));
  const text = driftProblems(packageAt(RULES), before, after).join('\n');
  assert.match(text, /manifest drift.*'studio-gone'/);
  assert.match(text, /manifest drift.*'studio-new'/);
});

test('rule 2: events with the prefix of their package pass', () => {
  assert.deepEqual(problems(MISSION, manifest({ name: 'SkA', events: ['sk-open-mission', 'studio-tool-test'] })), []);
  assert.deepEqual(problems(RULES, manifest({ name: 'StudioA', events: ['studio-rules-retry', 'studio-question-answer'] })), []);
});

for (const [what, dir, event, prefixes] of [
  ['a mission-ui element with another prefix', MISSION, 'rules-retry', "'sk-' or 'studio-'"],
  ['a studio-rules element with an sk- event', RULES, 'sk-open-mission', "'studio-'"],
  ['a studio-rules element with another prefix', RULES, 'rules-retry', "'studio-'"],
  ['the prefix with nothing after it, mission-ui', MISSION, 'sk-', "'sk-' or 'studio-'"],
  ['the prefix with nothing after it, studio-rules', RULES, 'studio-', "'studio-'"],
  ['the prefix in the middle', RULES, 'my-studio-event', "'studio-'"],
]) {
  test(`rule 2: ${what} fails`, () => {
    assert.deepEqual(problems(dir, manifest({ name: 'Made', events: [event] })), [`Made: event '${event}' must start with ${prefixes}`]);
  });
}

test('rule 3: a screen without a status fails, a widget does not', () => {
  const made = manifest({ name: 'Made', members: [{ kind: 'method', name: 'status' }] });
  for (const { dir } of PACKAGES) {
    assert.deepEqual(problems(dir, made), ["Made: screen-contract element must declare a 'status' property"]);
    assert.deepEqual(problems(dir, made, WIDGET), []);
  }
});

test('rule 3: the source that is read is the one of the module', () => {
  const made = manifest({ name: 'one', members: [] }, { name: 'two', members: [] });
  const found = manifestProblems(packageAt(RULES), made, (path) => (path === 'src/elements/two/two.ts' ? SCREEN : WIDGET));
  assert.deepEqual(found, ["two: screen-contract element must declare a 'status' property"]);
});

test('all problems are listed, not only the first', () => {
  const made = manifest({ name: 'One', events: ['sk-a', 'studio-b', 'rules-c'], members: [] }, { name: 'Two', events: ['sk-d'] });
  assert.equal(problems(RULES, made).length, 4);
});

// ---- rule 4 ----

const DECLARED = new Map([
  [MISSION, new Set(['sk-open-mission'])],
  [RULES, new Set(['studio-rules-retry'])],
]);
const sent = (dir, name) => [{ file: `${dir}/src/elements/a/a.ts`, name, at: `${dir}/src/elements/a/a.ts:7` }];

test('rule 4: an event that its own manifest declares passes', () => {
  assert.deepEqual(dispatchProblems([...sent(MISSION, 'sk-open-mission'), ...sent(RULES, 'studio-rules-retry')], DECLARED), []);
});

test("rule 4: any other package is held to mission-ui's manifest", () => {
  assert.deepEqual(dispatchProblems(sent('packages/mission-shell', 'sk-open-mission'), DECLARED), []);
});

for (const [what, dir, name] of [
  ['studio-rules: declared nowhere', RULES, 'studio-rules-other'],
  ["studio-rules: declared only by mission-ui", RULES, 'sk-open-mission'],
  ['mission-ui: declared only by studio-rules', MISSION, 'studio-rules-retry'],
  ['another package: declared only by studio-rules', 'packages/mission-shell', 'studio-rules-retry'],
  ['a package whose name only begins like a listed one', 'packages/studio-rules-extra', 'studio-rules-retry'],
]) {
  test(`rule 4: an event that is not declared fails, with its place; ${what}`, () => {
    assert.deepEqual(dispatchProblems(sent(dir, name), DECLARED), [
      `${dir}/src/elements/a/a.ts:7: event '${name}' is dispatched in source but not declared in the manifest`,
    ]);
  });
}
