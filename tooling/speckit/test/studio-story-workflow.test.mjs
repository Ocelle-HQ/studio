// The studio-story workflow routes like /ocelle-run (US1 s12, FR-001, FR-027, contracts/route-cli.md "Workflow
// engine"): a `route` shell step runs route.sh after `base` and before `implement`, and `implement` and `fix` are
// given its profile. The implement and fix commands accept that `profile=` only when it equals route.json's profile.
// The workflow is read as text (no YAML package: the hygiene gate runs without an install). Both the canonical source
// and the installed copy are checked.
// Run: node --test tooling/speckit/test/studio-story-workflow.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const WORKFLOWS = ['tooling/speckit/workflows/studio-story/workflow.yml', '.specify/workflows/studio-story/workflow.yml'];
const PROFILE_ARG = 'profile={{ steps.route.output.data.profile }}';

// Steps as { id, indent, body } in file order, at any nesting depth: a step starts at "- id: X" and runs to the next
// line at the same or a smaller indent.
function steps(text) {
  const lines = text.split('\n');
  const out = [];
  lines.forEach((l, i) => {
    const m = /^(\s*)- id: (\S+)\s*$/.exec(l);
    if (!m) return;
    const indent = m[1].length;
    const body = [l];
    for (let j = i + 1; j < lines.length; j++) {
      const n = lines[j];
      if (n.trim() === '' || n.trim().startsWith('#')) { body.push(n); continue; }
      if (n.length - n.trimStart().length <= indent) break;
      body.push(n);
    }
    out.push({ id: m[2], indent, body: body.join('\n') });
  });
  return out;
}

for (const rel of WORKFLOWS) {
  const text = () => readFileSync(join(root, rel), 'utf8');

  test(`${rel}: a route step runs route.sh after base and before implement`, () => {
    const top = steps(text()).filter((s) => s.indent === 2).map((s) => s.id);
    const iBase = top.indexOf('base');
    const iRoute = top.indexOf('route');
    const iImpl = top.indexOf('implement');
    assert.ok(iBase >= 0 && iImpl >= 0, `base and implement exist: ${top.join(', ')}`);
    assert.ok(iRoute >= 0, `a top-level route step exists: ${top.join(', ')}`);
    assert.equal(iRoute, iBase + 1, 'route follows base');
    assert.equal(iImpl, iRoute + 1, 'implement follows route');
    const route = steps(text()).find((s) => s.id === 'route').body;
    assert.match(route, /^\s+type: shell$/m);
    assert.match(route, /^\s+run: "\.specify\/extensions\/story\/scripts\/route\.sh \{\{ inputs\.phase \}\}"$/m);
    assert.match(route, /^\s+output_format: json$/m);
    assert.doesNotMatch(route, /continue_on_error|on_error/, 'a non-zero exit of route stops the run');
  });

  test(`${rel}: implement and fix are given the routed profile`, () => {
    const all = steps(text());
    for (const id of ['implement', 'fix']) {
      const s = all.filter((x) => x.id === id);
      assert.equal(s.length, 1, `one ${id} step`);
      const args = /^\s+args: "(.*)"$/m.exec(s[0].body)?.[1];
      assert.equal(args, `phase={{ inputs.phase }} ${PROFILE_ARG}`, `${id} args`);
    }
  });

  test(`${rel}: the workflow version is 1.1.0`, () => {
    assert.match(text(), /^workflow:\n(?: {2}.*\n)*? {2}version: "1\.1\.0"$/m);
  });
}

test('the workflow registry lists studio-story at version 1.1.0', () => {
  let reg = null;
  try {
    reg = JSON.parse(readFileSync(join(root, '.specify/workflows/workflow-registry.json'), 'utf8'));
  } catch {
    reg = null;
  }
  assert.equal(reg?.workflows?.['studio-story']?.version, '1.1.0');
});

// The command text an agent follows (D1): the profile is optional, refused unless it equals route.json's profile, and
// then the agent follows .claude/agents/<profile>.md. Checked in the canonical source and in the rendered skill.
const COMMANDS = {
  implement: ['tooling/speckit/extensions/story/commands/speckit.story.implement.md', '.claude/skills/speckit-story-implement/SKILL.md'],
  fix: ['tooling/speckit/extensions/story/commands/speckit.story.fix.md', '.claude/skills/speckit-story-fix/SKILL.md'],
};

for (const [name, files] of Object.entries(COMMANDS)) {
  for (const rel of files) {
    test(`${rel}: ${name} accepts profile= only when it equals route.json's profile`, () => {
      const t = readFileSync(join(root, rel), 'utf8');
      const input = t.slice(t.indexOf('## User Input'), t.indexOf('## Steps'));
      assert.match(input, /`profile=<p>`/, 'the input section names the optional profile');
      assert.match(input, /reviews\/phase-<N>\/route\.json/, 'it is compared with the routing record');
      assert.match(input, /refuse|stop with an error/i, 'a different profile is refused');
      assert.match(input, /\.claude\/agents\/<p>\.md/, 'the agent follows the routed profile');
    });
  }
}
