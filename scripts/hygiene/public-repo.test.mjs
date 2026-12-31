// Public-repository rules (Studio #5): bare issue references in mission records, former private repository names,
// agent sandbox paths, private hostnames, credential shapes and the wider personal e-mail scope.
// Every reference-, path-, host-, key- and address-shaped string is assembled at run time from fragments, so this file
// passes the gate it tests. Test titles avoid the bracketed rule ids, which the plants look for in the planted output.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { bareIssueRefs, privateRepoNames, scanText } from './rules.mjs';

const SCRIPT = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'check-hygiene.mjs');
const H = '#';
const rules = (file, text, options) => scanText(file, text, options).map((f) => f.rule);
const has = (file, text, rule, options) => rules(file, text, options).includes(rule);
const noEcho = (file, text, secret, options) => assert.ok(!JSON.stringify(scanText(file, text, options)).includes(secret));

// ---- legacy issue references in mission records

test('bare issue references are found with their position and number', () => {
  const line = `as ${H}4 did, and ${H}17's port; ${H}492-${H}504`;
  assert.deepEqual(bareIssueRefs(line).map((r) => r.number), [4, 17, 492, 504]);
  assert.equal(line[bareIssueRefs(line)[0].index], H);
});

test('namespaced references, entities, anchors, escapes and CSS colours are not bare references', () => {
  for (const text of [
    `legacy${H}4`, `spec-kitty${H}957`, `spec-kitty-design${H}505`, `studio${H}20`, `&${H}74;`, `[x](${H}4-overview)`,
    `\\${H}4`, `color: ${H}999`, `background-color:${H}123456`, `border: 1px solid; fill: ${H}888;`, `${H}abc`,
  ]) assert.deepEqual(bareIssueRefs(text), [], text);
  // a colour-length number outside a declaration is still a reference
  assert.equal(bareIssueRefs(`see ${H}957 upstream`).length, 1);
});

test('a bare reference in kitty-specs or .kittify is reported, the same text elsewhere is not', () => {
  for (const file of ['kitty-specs/m/spec.md', 'kitty-specs/m/issue-matrix.json', '.kittify/charter/charter.md']) {
    assert.ok(has(file, `Follows ${H}17.`, 'legacy-issue-ref'), file);
    assert.ok(has(file, `"${H}516": {`, 'legacy-issue-ref'), file);
    assert.ok(!has(file, `Follows legacy${H}17.`, 'legacy-issue-ref'), file);
  }
  for (const file of ['README.md', 'crates/x/src/lib.rs', 'docs/hygiene.md']) {
    assert.ok(!has(file, `Follows ${H}17.`, 'legacy-issue-ref'), file);
  }
});

// ---- former private repository names

const ORG = ['MOES', 'Media'].join('-');
const OLD_REPO = ['spec', 'kitty', 'mission', 'ui'].join('-');

test('a former private repository is reported as owner/name, inside a URL and by its old name, without the value', () => {
  for (const text of [`moved to ${ORG}/kitty-x`, `https://github.com/${ORG.toLowerCase()}/x`, `it is \`${OLD_REPO}\``]) {
    assert.ok(has('kitty-specs/m/plan.md', text, 'private-repo-ref'), text);
    assert.ok(has('README.md', text, 'private-repo-ref'), text);
    noEcho('README.md', text, text.includes(OLD_REPO) ? OLD_REPO : ORG.toLowerCase());
  }
});

test('the npm scope and the current package name are naming (Studio #6), not repository references', () => {
  for (const text of [`import '@${ORG.toLowerCase()}/mission-ui';`, '# kitty-mission-ui', '"name": "kitty-mission-ui"']) {
    assert.ok(!has('README.md', text, 'private-repo-ref'), text);
  }
});

test('extra private repository names come from the environment list and replace nothing built in', () => {
  const extra = ['secret', 'tooling', 'repo'].join('-');
  assert.ok(privateRepoNames(`${extra}, ab`).includes(extra));
  assert.ok(privateRepoNames('').includes(OLD_REPO));
  assert.ok(!privateRepoNames('ab').includes('ab'));
  assert.ok(has('a.md', `see ${extra} logs`, 'private-repo-ref', { privateRepos: privateRepoNames(extra) }));
  assert.ok(!has('a.md', `see ${extra}s logs`, 'private-repo-ref', { privateRepos: privateRepoNames(extra) }));
  assert.ok(!has('a.md', `see ${extra} logs`, 'private-repo-ref'));
});

// ---- agent sandbox paths

const SANDBOX = [
  ['/', 'root', '/.', 'claude', '/projects/x/session.jsonl'].join(''),
  ['~/.', 'claude', '/worktrees/feature'].join(''),
  ['cwd=.', 'claude', '/projects/abc'].join(''),
  ['/', 'tmp/', 'claude', '/sandbox/x'].join(''),
  ['/private/', 'tmp/', 'claude', '/x'].join(''),
  ['/', 'var/', 'folders/', 'ab/xyz123_/T/tmp.1'].join(''),
];

test('agent sandbox, worktree and per-user temp paths are reported without the value', () => {
  for (const p of SANDBOX) {
    assert.ok(has('notes.md', `at ${p}`, 'sandbox-path'), p);
    noEcho('notes.md', `at ${p}`, p);
  }
});

test('the ignore-file entry for agent folders and ordinary temp paths pass', () => {
  for (const text of ['.claude/', '/.claude/settings.json', ['/', 'tmp/', 'build/out'].join(''), '/root', ['/', 'var/', 'folders'].join('')]) {
    assert.ok(!has('.gitignore', text, 'sandbox-path'), text);
  }
});

test('the sandbox rule follows the path switch like the other path rules', () => {
  assert.ok(!has('notes.md', SANDBOX[0], 'sandbox-path', { skipPaths: true }));
});

// ---- private hostnames and addresses

const url = (host) => ['http', 's://', host, '/x'].join('');

test('URLs on private hostnames and RFC 1918 addresses are reported without the value', () => {
  const hosts = [
    ['ci', 'corp'].join('.'), ['git', 'internal'].join('.') + ':8443', ['nas', 'lan'].join('.'), ['wiki', 'intranet'].join('.'),
    ['box', 'home', 'arpa'].join('.'), ['10', '1', '2', '3'].join('.'), ['192', '168', '0', '1'].join('.') + ':6006',
    ['172', '20', '0', '5'].join('.'), ['user', '@', 'ci', '.', 'corp'].join(''),
  ];
  for (const h of hosts) {
    assert.ok(has('README.md', `open ${url(h)}`, 'private-host'), h);
    noEcho('README.md', `open ${url(h)}`, h);
  }
});

test('loopback, public hosts and non-URL words pass', () => {
  const hosts = ['localhost:6006', '127.0.0.1:8080', '[::1]:3000', 'example.com', ['172', '32', '0', '1'].join('.'), ['11', '0', '0', '1'].join('.'), 'corp.example.com'];
  for (const h of hosts) assert.ok(!has('README.md', `open ${url(h)}`, 'private-host'), h);
  assert.ok(!has('a.ts', ['this', 'internal', 'value'].join('.'), 'private-host'));
});

// ---- credential shapes

const CREDS = {
  'private key block': ['-----BEGIN ', 'OPENSSH ', 'PRIVATE ', 'KEY-----'].join(''),
  'AWS access key id': ['AK', 'IA', 'ABCDEFGHIJ234567'].join(''),
  'Slack token': ['xo', 'xb-', '1234567890-abcdefghij'].join(''),
  'Slack webhook': ['https://hooks.', 'slack.com/services/', 'T0AAAA/B0BBBB/', 'abcdef123456'].join(''),
  'Anthropic API key': ['sk-', 'ant-', 'api03-', 'A1b2C3d4E5f6G7h8I9j0K1l2'].join(''),
  'OpenAI API key': ['sk-', 'proj-', 'A1b2C3d4E5f6G7h8I9j0K1l2'].join(''),
  'Google API key': ['AI', 'za', 'A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r'].join(''),
  'Stripe secret key': ['sk_', 'live_', 'A1b2C3d4E5f6G7h8I9j0K1l2'].join(''),
  'GitLab token': ['gl', 'pat-', 'A1b2C3d4E5f6G7h8I9j0'].join(''),
};

test('each credential shape is reported by kind, never by value', () => {
  for (const [kind, value] of Object.entries(CREDS)) {
    const found = scanText('notes.md', `k=${value}`).filter((f) => f.rule === 'credential-shape');
    assert.equal(found.length, 1, kind);
    assert.match(found[0].message, new RegExp(kind));
    assert.ok(!JSON.stringify(found).includes(value), kind);
  }
});

test('look-alikes pass: element names, public keys, short ids and placeholders', () => {
  for (const text of [
    'sk-work-package-screen', 'sk-ant', ['-----BEGIN ', 'PUBLIC ', 'KEY-----'].join(''), ['AK', 'IA', 'SHORT'].join(''),
    ['xo', 'xb-', '<token>'].join(''), ['sk_', 'test_', 'A1b2C3d4E5f6G7h8I9j0K1l2'].join(''),
  ]) assert.ok(!has('notes.md', text, 'credential-shape'), text);
});

// ---- personal e-mail in records, stories, fixtures and snapshots

const mail = (local, domain) => [local, domain].join('@');

test('a personal address is reported in .kittify records and noreply passes there', () => {
  assert.ok(has('.kittify/charter/charter.md', mail('person', 'corp.test'), 'email-address'));
  assert.ok(!has('.kittify/charter/charter.md', mail('noreply', 'github.com'), 'email-address'));
  assert.ok(!has('.kittify/charter/charter.md', mail('person', 'example.com'), 'email-address'));
});

test('stories, fixtures and snapshots anywhere are strict: only example domains pass', () => {
  const files = [
    'apps/storybook/src/a.stories.svelte', 'apps/storybook/src/a.stories.mdx', 'packages/mission-shell/src/stories/a.stories.ts',
    'apps/x/test/fixtures/a.json', 'crates/x/tests/fixtures/a.json', 'apps/x/a.fixture.json',
    'apps/storybook/tests/visual/__snapshots__/a.txt', 'packages/x/test/a.test.ts.snap',
  ];
  for (const file of files) {
    assert.deepEqual(rules(file, mail('person', 'corp.test')), ['email-address'], file);
    assert.deepEqual(rules(file, mail('noreply', 'github.com')), ['email-address'], file);
    assert.deepEqual(rules(file, mail('person', 'example.org')), [], file);
    noEcho(file, mail('jdoe', 'corp.test'), 'jdoe');
  }
});

test('an address outside records, stories, fixtures and snapshots is left alone', () => {
  for (const file of ['README.md', 'packages/x/src/a.ts', 'LICENSE']) assert.deepEqual(rules(file, mail('person', 'corp.test')), [], file);
});

// ---- community files (specs/010, research R3): the strictest e-mail mode, every address reported

const COMMUNITY = [
  'CONTRIBUTING.md', 'SECURITY.md', 'CODE_OF_CONDUCT.md', '.github/ISSUE_TEMPLATE/bug.yml',
  '.github/ISSUE_TEMPLATE/config.yml', '.github/pull_request_template.md',
];
const COMMUNITY_ADDRESSES = [
  ['jdoe', 'corp.test'], ['jdoe', 'example.com'], ['jdoe', 'example.org'], ['jdoe', 'example.net'],
  ['jdoe', 'host.invalid'], ['noreply', 'github.com'], ['12345+jdoe', 'users.noreply.github.com'],
];

test('the community files report every address, reserved domains and noreply included', () => {
  for (const file of COMMUNITY) {
    for (const [local, domain] of COMMUNITY_ADDRESSES) {
      assert.deepEqual(rules(file, `Contact ${mail(local, domain)} for help.`), ['email-address'], `${file} ${domain}`);
    }
  }
});

test('a community-file finding withholds the address', () => {
  for (const file of COMMUNITY) {
    for (const [local, domain] of COMMUNITY_ADDRESSES) {
      const found = scanText(file, `Contact ${mail(local, domain)} for help.`);
      assert.equal(found.length, 1, `${file} ${domain}`);
      assert.ok(!JSON.stringify(found).includes(local) && !JSON.stringify(found).includes(domain), `${file} ${domain}`);
    }
  }
});

test('the community scope is anchored at the root and leaves an scp-style git remote alone there', () => {
  for (const file of COMMUNITY) {
    assert.deepEqual(rules(file, `git clone ${mail('git', 'github.com')}:owner/repo.git`), [], file);
    assert.deepEqual(rules(file, `${mail('person', 'corp.test')} and ${mail('other', 'example.com')}`), ['email-address', 'email-address'], file);
  }
  assert.deepEqual(rules('.github/ISSUE_TEMPLATE/epic.yml', mail('person', 'example.net')), ['email-address']);
  for (const file of ['docs/CONTRIBUTING.md', 'packages/x/SECURITY.md', '.github/workflows/ci.yml', 'README.md', 'LICENSE']) {
    assert.deepEqual(rules(file, mail('person', 'corp.test')), [], file);
  }
});

test('the script reports an address at a reserved domain in SECURITY.md of a scratch repository, value withheld', () => {
  const dir = mkdtempSync(join(tmpdir(), 'hyg-public-'));
  const local = ['security', 'contact'].join('-');
  try {
    writeFileSync(join(dir, 'SECURITY.md'), `# Security\n\nWrite to ${mail(local, 'example.com')}.\n`);
    writeFileSync(join(dir, 'README.md'), `Write to ${mail(local, 'corp.test')}.\n`);
    const r = spawnSync('node', [SCRIPT, '--root', dir, '--scan-dir', '.'], { encoding: 'utf8' });
    assert.notEqual(r.status, 0, r.stdout);
    const lines = r.stdout.split('\n').filter((l) => l.includes(['[email', 'address]'].join('-')));
    assert.equal(lines.length, 1, r.stdout);
    assert.ok(lines[0].includes(' SECURITY.md'), r.stdout);
    assert.ok(!r.stdout.includes(local), r.stdout);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the original scoped paths report an address once, not twice', () => {
  assert.deepEqual(rules('packages/mission-ui/src/elements/x/x.stories.ts', mail('person', 'corp.test')), ['email-address']);
});

// ---- the script, end to end

test('the script reports every new rule on untracked files in a scratch repository, values withheld', () => {
  const dir = mkdtempSync(join(tmpdir(), 'hyg-public-'));
  try {
    mkdirSync(join(dir, 'kitty-specs'), { recursive: true });
    writeFileSync(join(dir, 'kitty-specs/a.md'), `Follows ${H}17.\n`);
    writeFileSync(join(dir, 'b.md'), `${ORG}/x\n${SANDBOX[0]}\n${url(['ci', 'corp'].join('.'))}\n${CREDS['private key block']}\n`);
    const r = spawnSync('node', [SCRIPT, '--root', dir, '--scan-dir', '.'], { encoding: 'utf8' });
    assert.notEqual(r.status, 0);
    for (const rule of ['legacy-issue-ref', 'private-repo-ref', 'sandbox-path', 'private-host', 'credential-shape']) {
      assert.ok(r.stdout.includes(`[${rule}]`), rule);
    }
    assert.ok(!r.stdout.includes(ORG) && !r.stdout.includes(SANDBOX[0]));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the script reads extra private repository names from the environment', () => {
  const dir = mkdtempSync(join(tmpdir(), 'hyg-public-'));
  const extra = ['secret', 'tooling', 'repo'].join('-');
  try {
    writeFileSync(join(dir, 'a.md'), `see ${extra}\n`);
    const clean = spawnSync('node', [SCRIPT, '--root', dir, '--scan-dir', '.'], { encoding: 'utf8' });
    assert.equal(clean.status, 0, clean.stdout);
    const r = spawnSync('node', [SCRIPT, '--root', dir, '--scan-dir', '.'], {
      encoding: 'utf8', env: { ...process.env, HYGIENE_PRIVATE_REPOS: extra },
    });
    assert.notEqual(r.status, 0);
    assert.ok(r.stdout.includes('[private-repo-ref]') && !r.stdout.includes(extra));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// ---- review fixes (PR 42 review N1-N7); every value assembled at run time as above

test('a reference behind an unknown prefix is reported in records; the explicit namespaces and path fragments pass', () => {
  for (const text of [`see PR${H}17`, `foo${H}17`, `Mission-ui${H}4`, `ui${H}9`]) {
    assert.ok(has('kitty-specs/m/spec.md', text, 'legacy-issue-ref'), text);
  }
  for (const text of [`post-legacy${H}19`, `spec-kitty-design${H}492`, `studio${H}20`, `(spec.md${H}4-x)`, `a/b${H}4`, `x.html${H}5`]) {
    assert.ok(!has('kitty-specs/m/spec.md', text, 'legacy-issue-ref'), text);
  }
  const [r] = bareIssueRefs(`see Mission-ui${H}4`);
  assert.deepEqual({ prefix: r.prefix, prefixStart: r.prefixStart, number: r.number }, { prefix: 'Mission-ui', prefixStart: 4, number: 4 });
  assert.equal(bareIssueRefs(`see ${H}4`)[0].prefix, null);
});

test('the bare organisation of a former private repository is reported, also as an organisation URL', () => {
  for (const text of [`https://github.com/${ORG}`, `https://github.com/${ORG.toLowerCase()}/`, `the ${ORG} org`]) {
    assert.ok(has('docs/x.md', text, 'private-repo-ref'), text);
  }
  assert.ok(!has('docs/x.md', `import '@${ORG.toLowerCase()}/mission-ui';`, 'private-repo-ref'));
});

test('an agent project path under any home prefix is reported; prose naming the folder pattern passes', () => {
  const dot = ['.', 'claude'].join('');
  assert.ok(has('notes.md', `$HOME/${dot}/projects/p/a.jsonl`, 'sandbox-path'));
  assert.ok(has('notes.md', `\${HOME}/${dot}/worktrees/w1`, 'sandbox-path'));
  assert.ok(!has('notes.md', `transcripts live in ~/${dot}/projects/ by default`, 'sandbox-path'));
});

test('scheme-less private hosts are reported: host:port, an RFC 1918 address with a port, an scp-style remote', () => {
  const internal = ['db', 'internal'].join('.');
  for (const text of [
    `connect ${['10', '0', '0', '5'].join('.')}:5432`, `git clone git@${['git', 'internal'].join('.')}:org/r.git`, `dsn ${internal}:5432`,
    url(['printer', 'local'].join('.')), url(`[${['fd12', '3456', '', '1'].join(':')}]`),
  ]) assert.ok(has('README.md', text, 'private-host'), text);
  for (const text of [
    `version ${['10', '1', '2', '3'].join('.')}`, `${['127', '0', '0', '1'].join('.')}:8080`, url(['example', 'private'].join('.')),
    'window.local', ['this', 'internal'].join('.') + ' = 1',
  ]) assert.ok(!has('README.md', text, 'private-host'), text);
});

test('OpenAI service-account, admin and legacy keys are reported; the AWS documentation example key passes', () => {
  const body = 'A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8S9t0U1v2W3x4';
  for (const value of [['sk-', 'svcacct-', body].join(''), ['sk-', 'admin-', body].join(''), ['sk-', body].join('')]) {
    assert.ok(has('notes.md', `k=${value}`, 'credential-shape'), value.slice(0, 10));
  }
  assert.ok(!has('notes.md', ['AK', 'IA', 'IOSFODNN7', 'EXAMPLE'].join(''), 'credential-shape'));
  assert.ok(!has('notes.md', 'sk-work-package-screen-element-name-with-many-parts-x', 'credential-shape'));
});

test('the e-mail scope covers .story files, test data and mocks, and leaves an scp-style git remote alone', () => {
  for (const file of ['apps/x/src/a.story.ts', 'apps/x/test/data/a.json', 'packages/x/src/mocks/a.ts', 'packages/x/__mocks__/a.ts']) {
    assert.deepEqual(rules(file, mail('jdoe', 'corp.test')), ['email-address'], file);
  }
  assert.deepEqual(rules('apps/storybook/src/a.stories.svelte', `${mail('git', 'github.com')}:org/repo.git`), []);
  assert.deepEqual(rules('apps/storybook/src/a.stories.svelte', `${mail('git', 'corp.test')} wrote`), ['email-address']);
});
