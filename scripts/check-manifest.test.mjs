// The manifest gate's event rules (029 T040; research R12; constitution VI). Imports the side-effect-free rules module,
// never scripts/check-manifest.mjs (importing it runs the whole gate and exits). Every plant is an in-memory name or
// source text, never a file in packages/.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { eventPrefixProblem, scanDispatches } from './manifest-rules.mjs';

describe('eventPrefixProblem: the element event prefix', () => {
  it('a studio- event is allowed (Studio naming, constitution VI)', () => {
    assert.equal(eventPrefixProblem('StudioX', 'studio-x'), null);
    assert.equal(eventPrefixProblem('StudioExternalToolsScreen', 'studio-tool-test'), null);
  });

  it('an sk- event is still allowed', () => {
    assert.equal(eventPrefixProblem('SkX', 'sk-x'), null);
  });

  it('any other prefix is refused, naming the element and the event', () => {
    for (const name of ['other-x', 'studiox-y', 'studio', 'x-studio-y', 'sk', 'Studio-x']) {
      const problem = eventPrefixProblem('SomeElement', name);
      assert.equal(typeof problem, 'string', name);
      assert.match(problem, /SomeElement/);
      assert.ok(problem.includes(`'${name}'`), problem);
    }
  });
});

describe('scanDispatches: literal dispatch names', () => {
  it('a literal new CustomEvent passed to dispatchEvent is found, with its line, and is no problem (positive control)', () => {
    const source = ["class A extends HTMLElement {", "  go() {", "    this.dispatchEvent(new CustomEvent('studio-x', { bubbles: true, composed: true }));", '  }', '}'].join('\n');
    assert.deepEqual(scanDispatches('a.ts', source), { names: [{ name: 'studio-x', at: 'a.ts:3' }], problems: [] });
  });

  it('a non-literal CustomEvent name is a problem and is not found as a name', () => {
    const source = ["const name = 'studio-x';", 'el.dispatchEvent(new CustomEvent(name, {}));'].join('\n');
    const { names, problems } = scanDispatches('b.ts', source);
    assert.deepEqual(names, []);
    assert.ok(problems.length > 0);
    assert.ok(problems.every((problem) => problem.startsWith('b.ts:2: ')), problems.join('\n'));
  });

  it('an aliased dispatchEvent and a new Event are problems', () => {
    const { problems } = scanDispatches('c.ts', ['const d = el.dispatchEvent.bind(el);', "d(new CustomEvent('studio-x'));", "el.dispatchEvent(new Event('studio-y'));"].join('\n'));
    assert.ok(problems.some((problem) => problem.startsWith('c.ts:1: dispatchEvent must only be called')), problems.join('\n'));
    assert.ok(problems.some((problem) => problem.startsWith('c.ts:3: new Event is forbidden')), problems.join('\n'));
  });
});
