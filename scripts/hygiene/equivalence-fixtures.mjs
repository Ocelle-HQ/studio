// Fixture builder and rule extraction for the scanner equivalence (specs/028-hygiene-leg-cpu, plan D1, D4, D6, D8).
// Not a test file: imported by equivalence-fixtures.test.mjs and by the equivalence tool (equivalence.mjs).
//
// buildFixtures(dir) writes the fixture trees under `dir` at run time and returns the cases to run on them: CLI cases
// (`{fixture, mode, argv, env}`, argv relative to the fixture root, which is the spawn's cwd and its `--root`) and
// in-process cases (`{fixture, file, text, options}` for scanText). Every value that would trip a hygiene rule is
// assembled from fragments, so this file passes the gate it feeds. Exception dates are at least 50 years from any run
// date (D6). The scan-environment values are fake (FORBIDDEN_NAME, PRIVATE_REPO).
//
// moduleSet(scriptsDir) lists the scanner's modules (check-hygiene.mjs and every module it imports, transitively, as
// repository paths under scripts/). extractRules(scriptsDir) reads every rule id the scanner can emit, with the module
// that emits it, from those modules' source; it fails on an emitting form it does not recognise (D6).
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';

export const EXPECTED_FILE = 'scripts/hygiene/fixtures/equivalence-expected.json';
export const expectedFile = join(dirname(new URL(import.meta.url).pathname), 'fixtures', 'equivalence-expected.json');

// ---- fragments

const HOME = '/' + 'home' + '/';
const USERS = '/' + 'Users' + '/';
const AT = '@';
const BS = '\\';
const A36 = 'A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8';
const TOKEN = 'gh' + 'p_' + A36;
const AUTH = '_auth' + 'Token';
const ORG = 'moes' + '-media';
const W = 'kit' + 'ty';
const OLD_CRATE = W + '-co' + 're';
const BUILTIN_REPO = 'spec-' + W + '-mission-ui';
const PRIVATE = (host) => host + '.inter' + 'nal';
const mail = (local, domain) => local + AT + domain;

/** Fake scan-environment values: one forbidden name and one private repository name, both present in the text. */
export const FORBIDDEN_NAME = 'zorb' + 'laxian';
export const PRIVATE_REPO = 'acme' + '-hidden' + '-repo';

/** Every date written into a fixture exception entry (D6: at least 50 years from any run date). */
export const FIXTURE_DATES = Object.freeze(['1970-01-01', '1970-01-01T00:00:00Z', '2200-01-01T00:00:00Z']);

// ---- line-rule texts: at least one line per guarded regex, the escaped and joined path forms, and the boundaries

const LINES = [
  'x=' + TOKEN,
  'g=' + 'gh' + 's_' + A36 + ' and ' + 'github' + '_pat_' + 'a1B2c3D4e5F6g7H8i9J0k1',
  'n=' + 'np' + 'm_' + A36,
  '//registry/:' + AUTH + '=abc123',
  '{ "npm' + 'Auth' + 'Token": "value-1" }',
  'Authorization' + ': Bearer abc.def',
  'see http' + '://' + PRIVATE('build') + '/x and https' + '://example.com/a',
  'db ' + 'db.co' + 'rp' + ':5432 and 10.1.2.3' + ':22 and 192.168.1.1' + ':8080',
  'remote git' + AT + 'build.lo' + 'cal:org/repo',
  '-----BEGIN RSA ' + 'PRIVATE ' + 'KEY-----',
  'id=' + 'AK' + 'IA' + 'ABCDEFGHIJKLMNOP',
  'tok ' + 'xo' + 'xb-' + '1234567890ab',
  'https://' + 'hooks.' + 'slack.com/services/' + 'T123/B456/abcDEF',
  'k=' + 'sk-' + 'ant-api03-' + 'A'.repeat(24),
  'k=' + 'sk-' + 'proj-' + 'B'.repeat(24),
  'k=' + 'sk-' + 'C'.repeat(48),
  'k=' + 'AI' + 'za' + 'D'.repeat(35),
  'k=' + 'sk' + '_live_' + 'E'.repeat(24),
  'k=' + 'gl' + 'pat-' + 'F'.repeat(24),
  'p=' + '/' + 'tmp/' + 'claude-' + '1234/x',
  'p=' + '/' + 'root/' + '.claude/x',
  'p=~/.' + 'claude/' + 'projects/abc',
  'p=' + '/' + 'tmp/' + 'claude/x',
  'p=' + '/' + 'var/' + 'folders/' + 'ab/xyz/T/',
  'ref ' + 'S' + 'K-' + '1234',
  'p=' + HOME + 'someone/x and ' + HOME + '<user>/placeholder',
  'p=' + USERS + 'someone/x',
  'p=C:' + BS + 'Users' + BS + 'someone',
  '"p": "C:' + BS + BS + 'Users' + BS + BS + 'someone"',
  '"p": "' + BS + '/' + 'home' + BS + '/someone' + BS + '/x"',
  '"p": "' + BS + '/' + 'Users' + BS + '/someone"',
  'w=' + HOME + 'runner/work and ' + '/github' + '/workspace/x and ' + '/__' + 'w/' + 'x and ' + '/github' + '/ho' + 'me/x',
  'w="' + BS + '/' + 'home' + BS + '/runner' + BS + '/work"',
  'p=' + '/hom' + '/__' + 'w/' + 'e/someone/x',
  'org ' + ORG + ' and ' + BUILTIN_REPO + ' and ' + PRIVATE_REPO + ' by ' + FORBIDDEN_NAME,
  'crate ' + OLD_CRATE,
  'several ' + TOKEN + ' ' + 'sk-' + 'C'.repeat(48) + ' ' + HOME + 'someone/y',
  'clean line',
];

// latin1 bytes: every byte value, a micro sign before an upper-case bearer, and a token after binary bytes
function latin1Bytes() {
  const all = Buffer.from(Array.from({ length: 256 }, (_, i) => i).filter((b) => b !== 0x0a && b !== 0x0d));
  return Buffer.concat([
    all, Buffer.from('\n'),
    Buffer.from([0xb5, 0x20]), Buffer.from('AUTHORIZATION' + ': BEARER xyz\n', 'latin1'),
    Buffer.from([0x00, 0xff, 0xe9, 0x20]), Buffer.from(TOKEN + '\n', 'latin1'),
  ]);
}

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const chunk = (type, data = Buffer.alloc(0)) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  return Buffer.concat([len, Buffer.from(type, 'latin1'), data, Buffer.alloc(4)]);
};
const png = (extra = []) => Buffer.concat([PNG_SIG, chunk('IHDR', Buffer.alloc(13)), ...extra, chunk('IEND')]);

const json = (v) => `${JSON.stringify(v, null, 2)}\n`;

/** The text files of the main fixture tree whose lines the line rules judge (also run in process). */
function lineFiles() {
  return {
    'notes/lines.txt': `${LINES.join('\n')}\n`,
    'notes/crlf.txt': `first ${TOKEN}\r\nmiddle\r\nlast ${'AK' + 'IA' + 'ABCDEFGHIJKLMNOP'}\r\n`,
    'notes/cr-only.txt': `a\r${TOKEN}\rb\r`,
    'notes/no-final-newline.txt': `ok\nlast ${TOKEN}`,
    'notes/empty.txt': '',
    'notes/long-line.txt': `${'x'.repeat(100000)} ${TOKEN}\n`,
    'notes/latin1.bin': latin1Bytes(),
    'Dockerfile': `FROM scratch\nENV T=${TOKEN}\n`,
    'docs/UPPER.MD': `${'xo' + 'xb-' + '1234567890ab'}\n`,
    'notes/a.test.mjs.snap': `${mail('person', 'corp.test')} ${mail('ok', 'example.com')} ${mail('noreply', 'users.noreply.example.org')}\n`,
    'notes/yarn.json': `{ "npm${'Auth'}${'Token'}": "value-2" }\n{ "npm${'Auth'}${'Token'}" "${'<' + 'tok' + '>'}" }\n`,
    '.npmrc': `${AUTH}=abc123\n//r/:${AUTH}=\${NPM}\n`,
    'sub/.npmrc': `${AUTH}=xyz\n`,
    'contracts/c.yaml': `owner: ${mail('person', 'corp.test')}\nok: ${mail('a', 'example.org')} ${mail('b', 'x.invalid')}\n`,
    [`${W}-specs/m1/meta.json`]: `{"actor": "someone-else", "record_path": "${BS}/abs${BS}/p", "agent": "claude"}\n`,
    [`${W}-specs/m1/status.events.jsonl`]: `{"feedback_path": "C:${BS}${BS}x", "accepted_by": "<user>"}\n`,
    [`${W}-specs/m1/spec.md`]: `see ${'#'}12 and legacy${'#'}4\nby ${mail('person', 'corp.test')} and ${mail('noreply', 'github.com')}\n`,
    '.kittify/r.md': `${mail('person', 'corp.test')} ${mail('x', 'users.noreply.github.com')}\n`,
    'CONTRIBUTING.md': `mail ${mail('team', 'example.com')} or git${AT}github.com:org/x\n`,
    'apps/storybook/x.stories.mdx': `${mail('person', 'corp.test')}\n`,
    'specs/001-demo/notes.md': `operator ${ORG} approved\nsee ${ORG}/repo\n`,
    'vendor/ocelle/elements/README.md': `  <ocelle-option value="${HOME}ana/${W}-desktop"><ocelle-icon slot="icon" name="folder"></ocelle-icon>${W}-desktop</ocelle-option>\n${HOME}ana/other\n`,
  };
}

const CI_YML = `name: ci
on:
  schedule:
    - cron: '0 0 * * *'
  pull_request:
    branches: [main, dev]
jobs:
  build:
    runs-on: ubuntu-latest
    container: node:22
    continue-on-error: true
    env:
      VITE_KEY: \${{ secrets.KEY }}
    steps:
      - uses: actions/checkout@v4
      - uses: actions/upload-artifact@v4
        with:
          path: test-results/trace
      - run: docker run ghcr.io/org/image:1.0
`;

/** The main fixture tree: every rule of the default scan fires at least once, plus the files the other modes read. */
function mainTree() {
  return {
    ...lineFiles(),
    '.gitignore': 'ignored.txt\nout/\napps/storybook/storybook-static/\n',
    'package.json': json({
      name: 'fixture', license: 'MIT', packageManager: 'pnpm@1',
      engines: { node: '>=20' },
      scripts: { lint: 'eslint --changed', install: 'pnpm install --pnpmfile x.cjs' },
      devDependencies: { '@playwright/test': '1.2.3', vitest: '^1.0.0' },
    }),
    'packages/p/package.json': json({ name: 'p', license: 'Apache-2.0', devDependencies: { '@vitest/ui': '2.0.0' } }),
    'scripts/visual.sh': 'docker run mcr.microsoft.com/playwright:v9.9.9-jammy\n',
    'scripts/gate.sh': 'git diff --name-only\n',
    'pnpm-lock.yaml': [
      "lockfileVersion: '9.0'",
      'importers:',
      '  .:',
      '    dependencies:',
      "      '@ocelle/elements':",
      '        specifier: 1.0.0',
      '        version: 1.0.0',
      'packages:',
      "  '@spec-" + "kitty/x@1.0.0':",
      '    resolution: {tarball: https://example.com/x.tgz}',
      '',
    ].join('\n'),
    'pnpm-workspace.yaml': 'packages:\n  - packages/*\n',
    'sub/pnpm-workspace.yaml': 'packages: [\n',
    '.pnpmfile.cjs': 'module.exports = {};\n',
    '.github/security-age-exceptions.json': json({
      version: 1,
      entries: [{ kind: 'advisory', ecosystem: 'npm', package: 'left-pad', version: '1.0.0', added: FIXTURE_DATES[0], published: FIXTURE_DATES[1], expires: FIXTURE_DATES[2] }],
    }),
    '.github/workflows/ci.yml': CI_YML,
    '.github/workflows/other.yml': 'on: push\npermissions:\n  contents: read\njobs:\n  x:\n    name: "Gate: fake"\n    permissions:\n      contents: read\n    runs-on: ubuntu-latest\n    steps: []\n',
    '.github/workflows/broken.yml': 'on: [push\n',
    '.github/actions/a/action.yml': 'runs:\n  using: composite\n  steps:\n    - uses: actions/setup-node@v4\n      continue-on-error: true\n',
    'gates/dormant.json': json({ gates: { nope: 'short' } }),
    'gates/plants/x/a.ts': 'export {};\n',
    'Cargo.toml': '[workspace]\nmembers = ["crates/a"]\n\n[workspace.dependencies]\nserde = "^1"\n',
    'crates/a/Cargo.toml': '[package]\nname = "a"\nlicense = "MIT"\n\n[dependencies]\nrand = "0.8"\n',
    'rust-toolchain.toml': '[toolchain]\nchannel = "stable"\n',
    'rust-toolchain': 'stable\n',
    'apps/storybook/tests/visual/__snapshots__/button--primary-chromium.png': png(),
    'apps/storybook/tests/visual/__snapshots__/broken--x-chromium.png': png([chunk('tEXt', Buffer.from('x'))]),
    'stories-index.json': json({ entries: { a: { type: 'story', id: 'button--primary' }, b: { type: 'story', id: 'card--plain' }, c: { type: 'docs', id: 'd' } } }),
    '.specify/skills/a.md': 'skill\n',
    'rec/record.md': `operator ${ORG}\nw=${HOME}runner/work\n${'S' + 'K-' + '777'}\n`,
    'rec/second.md': `by ${FORBIDDEN_NAME}\n`,
  };
}

/** Files written after `git add`: untracked (one ignored, one not), the build output and the --scan-dir tree. */
function untrackedFiles() {
  return {
    'ignored.txt': `${TOKEN}\n`,
    'untracked.txt': `${TOKEN}\n`,
    'apps/storybook/storybook-static/index.html': `<p>${HOME}runner/work ${TOKEN}</p>\n`,
    'apps/storybook/storybook-static/project.json': '{"userSince": 1}\n',
    'out/site.html': `<p>${HOME}runner/work and "${BS}/github${BS}/workspace${BS}/x" and ${USERS}someone</p>\n<p>${'S' + 'K-' + '123'}</p>\n`,
    'out/nested/project.json': '{"userSince": 2}\n',
  };
}

function write(root, files) {
  for (const [p, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, p)), { recursive: true });
    writeFileSync(join(root, p), content);
  }
}

function gitRepo(root, files, untracked = {}, links = {}) {
  mkdirSync(root, { recursive: true });
  // git is resolved from PATH, the same trust boundary as the node binary that runs this. Repository tooling only.
  const git = (...a) => execFileSync('git', a, { cwd: root, stdio: 'ignore', env: gitEnv() }); // NOSONAR S4036: PATH trusted as for node
  git('init', '-q');
  write(root, files);
  for (const [p, target] of Object.entries(links)) {
    mkdirSync(dirname(join(root, p)), { recursive: true });
    symlinkSync(target, join(root, p));
  }
  git('add', '-A');
  write(root, untracked);
}

/** git without the user's global or system configuration (D8). */
export function gitEnv(base = process.env) {
  return { PATH: base.PATH ?? '', HOME: base.HOME ?? '', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null' };
}

const OPTION_SETS = [
  {},
  { strictCi: true },
  { names: [FORBIDDEN_NAME] },
  { privateRepos: [PRIVATE_REPO] },
  { operatorRecords: true },
  { skipPaths: true },
];

/** Builds every fixture tree under `dir`; returns the CLI and in-process cases (plan D6). */
export function buildFixtures(dir) {
  const main = join(dir, 'main');
  gitRepo(main, mainTree(), untrackedFiles(), {
    '.claude/skills/speckit-a/SKILL.md': '../../../.specify/skills/a.md',
    'notes/link-anywhere': 'empty.txt',
    'notes/link-dir': '../docs',
  });
  gitRepo(join(dir, 'bare'), { 'a.txt': 'plain\n' });
  const names = { HYGIENE_FORBIDDEN_NAMES: FORBIDDEN_NAME, HYGIENE_PRIVATE_REPOS: PRIVATE_REPO };
  const r = ['--root', '.'];
  const cli = [
    { fixture: 'main', mode: 'default', argv: r, env: {} },
    { fixture: 'main', mode: 'default-scan-environment', argv: r, env: names },
    { fixture: 'main', mode: 'list-allowed', argv: [...r, '--list-allowed'], env: {} },
    { fixture: 'main', mode: 'storybook-static', argv: [...r, '--storybook-static'], env: {} },
    { fixture: 'main', mode: 'storybook-static-dir', argv: [...r, '--storybook-static', 'out'], env: names },
    { fixture: 'main', mode: 'scan-dir', argv: [...r, '--scan-dir', 'out'], env: {} },
    { fixture: 'main', mode: 'scan-dir-missing', argv: [...r, '--scan-dir', 'no-such-dir'], env: {} },
    { fixture: 'main', mode: 'record', argv: [...r, '--record', 'rec/record.md', '--record', 'rec/missing.md'], env: {} },
    { fixture: 'main', mode: 'scan-dir-records', argv: [...r, '--scan-dir', 'out', '--record', 'rec/record.md', '--record', 'rec/second.md'], env: names },
    { fixture: 'main', mode: 'stories-index', argv: [...r, '--stories-index', 'stories-index.json'], env: {} },
    { fixture: 'main', mode: 'unknown-argument', argv: [...r, '--no-such-option'], env: {} },
    { fixture: 'bare', mode: 'default', argv: r, env: {} },
  ];
  const inProcess = [];
  for (const [file, content] of Object.entries(lineFiles())) {
    const text = Buffer.isBuffer(content) ? content.toString('latin1') : content;
    for (const options of OPTION_SETS) inProcess.push({ fixture: `main/${file}`, file, text, options });
  }
  return { cli, inProcess };
}

// ---- the scanner's module set (D1)

const IMPORT = /^\s*import\s+(?:[^'"]*?\s+from\s+)?['"](\.{1,2}\/[^'"]+)['"]/gm;

/** `scripts/check-hygiene.mjs` and every module it imports under scripts/, transitively, sorted (repository paths). */
export function moduleSet(scriptsDir) {
  const seen = new Set();
  const visit = (rel) => {
    if (seen.has(rel)) return;
    seen.add(rel);
    const text = readFileSync(join(scriptsDir, rel), 'utf8');
    for (const m of text.matchAll(IMPORT)) {
      const next = posix.normalize(posix.join(posix.dirname(rel), m[1]));
      if (next.startsWith('..')) throw new Error(`scripts/${rel} imports ${m[1]}, outside scripts/`);
      visit(next);
    }
  };
  visit('check-hygiene.mjs');
  return [...seen].map((p) => `scripts/${p}`).sort(byCodeUnit);
}

/** UTF-16 code-unit order, the order of a plain `.sort()` on strings; locale-independent, unlike `localeCompare`. */
function byCodeUnit(a, b) {
  if (a < b) return -1;
  return a > b ? 1 : 0;
}

// ---- rule extraction (D6)

/**
 * The source with comments blanked and the contents of strings, templates and regex literals masked (same length,
 * delimiters kept), so brackets and keywords can be read off it. Literal values are read from the original.
 */
export function maskSource(src) {
  const out = src.split('');
  const n = src.length;
  let i = 0;
  let lastSig = '';
  const blank = (from, to, keep = false) => {
    for (let k = from; k < to; k += 1) if (out[k] !== '\n') out[k] = keep ? out[k] : ' ';
  };
  const mask = (from, to) => {
    for (let k = from; k < to; k += 1) if (out[k] !== '\n') out[k] = '_';
  };
  const regexAllowed = () => lastSig === '' || '(,=:[!&|?{};+-*%<>~^'.includes(lastSig.at(-1)) || /\b(?:return|typeof|case|of|in)$/.test(lastSig);
  const skipTemplate = (start) => {
    let k = start + 1;
    while (k < n && src[k] !== '`') {
      if (src[k] === '\\') k += 2;
      else if (src[k] === '$' && src[k + 1] === '{') {
        let depth = 1;
        k += 2;
        while (k < n && depth > 0) {
          if (src[k] === '`') k = skipTemplate(k);
          else if (src[k] === "'" || src[k] === '"') k = skipString(k);
          else { if (src[k] === '{') depth += 1; else if (src[k] === '}') depth -= 1; k += 1; }
        }
      } else k += 1;
    }
    return k + 1;
  };
  const skipString = (start) => {
    let k = start + 1;
    while (k < n && src[k] !== src[start]) k += src[k] === '\\' ? 2 : 1;
    return k + 1;
  };
  while (i < n) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') {
      const end = src.indexOf('\n', i);
      const stop = end < 0 ? n : end;
      blank(i, stop);
      i = stop;
    } else if (c === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2);
      const stop = end < 0 ? n : end + 2;
      blank(i, stop);
      i = stop;
    } else if (c === "'" || c === '"') {
      const end = skipString(i);
      mask(i + 1, end - 1);
      lastSig = c;
      i = end;
    } else if (c === '`') {
      const end = skipTemplate(i);
      mask(i + 1, end - 1);
      lastSig = c;
      i = end;
    } else if (c === '/' && regexAllowed()) {
      let k = i + 1;
      let cls = false;
      while (k < n && (cls || src[k] !== '/') && src[k] !== '\n') {
        if (src[k] === '\\') k += 1;
        else if (src[k] === '[') cls = true;
        else if (src[k] === ']') cls = false;
        k += 1;
      }
      mask(i + 1, k);
      i = k + 1;
      while (i < n && /[a-z]/.test(src[i])) i += 1;
      lastSig = '/';
    } else {
      if (!/\s/.test(c)) {
        lastSig = /[\w$]/.test(c) ? (/[\w$]/.test(lastSig.at(-1) ?? '') ? lastSig + c : c) : c;
      }
      i += 1;
    }
  }
  return out.join('');
}

const OPEN = { '(': ')', '[': ']', '{': '}' };
const CLOSE = { ')': '(', ']': '[', '}': '{' };

/** Index of the bracket that closes the one opening at `at` (masked code). */
function closing(code, at) {
  const stack = [];
  for (let k = at; k < code.length; k += 1) {
    if (OPEN[code[k]]) stack.push(code[k]);
    else if (CLOSE[code[k]]) {
      if (stack.pop() !== CLOSE[code[k]]) throw new Error('unbalanced brackets');
      if (stack.length === 0) return k;
    }
  }
  throw new Error('unbalanced brackets');
}

/** Index of the unmatched opening bracket before `at` (masked code), or -1. */
function enclosing(code, at) {
  const stack = [];
  for (let k = at - 1; k >= 0; k -= 1) {
    if (CLOSE[code[k]]) stack.push(code[k]);
    else if (OPEN[code[k]]) {
      if (stack.length === 0) return k;
      if (OPEN[code[k]] !== stack.pop()) throw new Error('unbalanced brackets');
    }
  }
  return -1;
}

/** Top-level comma-separated parts of the bracket content between `from` and `to` (exclusive), as [start, end). */
function parts(code, from, to) {
  const out = [];
  let depth = 0;
  let start = from;
  for (let k = from; k < to; k += 1) {
    if (OPEN[code[k]]) depth += 1;
    else if (CLOSE[code[k]]) depth -= 1;
    else if (code[k] === ',' && depth === 0) {
      out.push([start, k]);
      start = k + 1;
    }
  }
  if (code.slice(start, to).trim() !== '') out.push([start, to]);
  return out.map(([s, e]) => {
    let a = s;
    let b = e;
    while (a < b && /\s/.test(code[a])) a += 1;
    while (b > a && /\s/.test(code[b - 1])) b -= 1;
    return [a, b];
  });
}

const STRING = /^(['"])([^'"\\]*)\1$/;

/**
 * Parsed view of one module: its source, masked code, module-level string constants and helper definitions
 * (`const NAME = (PARAMS) => BODY`).
 */
function analyse(src, file) {
  const code = maskSource(src);
  const fail = (at, why) => {
    const line = src.slice(0, at).split('\n').length;
    throw new Error(`${file}:${line}: ${why}`);
  };
  const consts = new Map();
  for (const m of code.matchAll(/\bconst\s+([A-Za-z_$][\w$]*)\s*=\s*(['"])/g)) {
    const at = m.index + m[0].length - 1;
    const end = src.indexOf(m[2], at + 1);
    if (!/^\s*[;,\n)]/.test(code.slice(end + 1))) continue;
    const value = src.slice(at + 1, end);
    consts.set(m[1], consts.has(m[1]) && consts.get(m[1]) !== value ? null : value);
  }
  const helpers = [];
  for (const m of code.matchAll(/\bconst\s+([A-Za-z_$][\w$]*)\s*=\s*\(([^()]*)\)\s*=>\s*/g)) {
    const bodyStart = m.index + m[0].length;
    const params = m[2].split(',').map((p) => p.trim().replace(/\s*=.*$/, '')).filter(Boolean);
    let bodyEnd;
    const call = /^[\w$.]+\(/.exec(code.slice(bodyStart));
    if ('{(['.includes(code[bodyStart])) bodyEnd = closing(code, bodyStart) + 1;
    else if (call) bodyEnd = closing(code, bodyStart + call[0].length - 1) + 1;
    else {
      const stop = code.slice(bodyStart).search(/[;\n]/);
      bodyEnd = stop < 0 ? code.length : bodyStart + stop;
    }
    helpers.push({ name: m[1], params, bodyStart, bodyEnd, start: m.index });
  }
  // the innermost helper whose body holds `at`
  const inHelper = (at) => helpers.filter((h) => at >= h.bodyStart && at < h.bodyEnd).sort((x, y) => y.bodyStart - x.bodyStart)[0] ?? null;
  return { src, code, consts, helpers, inHelper, fail, file };
}

/** Object literals with a `rule` key and a `message` key (findings): their range, rule or helper parameter index. */
function objectSites(a) {
  const sites = [];
  for (const m of a.code.matchAll(/(?<=[{,]\s*)rule\b(?=\s*[:,}])/g)) {
    const open = enclosing(a.code, m.index);
    if (open < 0 || a.code[open] !== '{') continue;
    const close = closing(a.code, open);
    const keys = parts(a.code, open + 1, close).map(([s, e]) => [s, e, a.code.slice(s, e)]);
    if (!keys.some(([, , k]) => /^message\b\s*(?::|$)/.test(k))) continue;
    const [s, e] = keys.find(([, , k]) => /^rule\b/.test(k));
    const text = a.src.slice(s, e);
    const helper = a.inHelper(open);
    const valueText = text === 'rule' ? 'rule' : text.replace(/^rule\s*:\s*/, '');
    const lit = STRING.exec(valueText);
    const site = { start: open, end: close + 1, rule: null, param: null, helper };
    if (lit) site.rule = lit[2];
    else if (/^[A-Za-z_$][\w$]*$/.test(valueText)) {
      if (helper && helper.params.includes(valueText)) site.param = helper.params.indexOf(valueText);
      else if (a.consts.get(valueText)) site.rule = a.consts.get(valueText);
      else a.fail(s, `rule value ${valueText} is not a string literal, a string constant or a helper parameter`);
    } else a.fail(s, `unrecognised rule value ${valueText}`);
    sites.push(site);
  }
  return sites;
}

const callsOf = (a, name) => [...a.code.matchAll(new RegExp(`(?<![\\w$.])${name.replace(/\$/g, '\\$')}\\s*\\(`, 'g'))]
  .filter((m) => !/\bconst\s+$/.test(a.code.slice(Math.max(0, m.index - 12), m.index)))
  .map((m) => ({ start: m.index, open: m.index + m[0].length - 1 }));

/**
 * Every emitting site of a module: `{start, end, rule, helper, viaHelper}` where [start, end) is the finding
 * expression (an object literal, or a call of a finding helper) and `helper` the innermost helper whose body holds it.
 * Helper kinds: `param` (the rule is the call's argument at `index`: `finding(rule, …)`, or a wrapper such as
 * `add(rule, …)` that passes its parameter on) and `const` (a helper whose body is one finding of a fixed rule; each
 * call is a site). Unrecognised forms throw.
 */
function emissions(a) {
  const kinds = new Map();
  const setKind = (name, kind) => {
    const old = kinds.get(name);
    if (old && JSON.stringify(old) !== JSON.stringify(kind)) a.fail(0, `two helpers named ${name} emit rules differently`);
    kinds.set(name, kind);
  };
  const sites = [];
  for (const s of objectSites(a)) {
    if (s.param !== null) setKind(s.helper.name, { kind: 'param', index: s.param });
    else sites.push({ start: s.start, end: s.end, rule: s.rule, helper: s.helper });
  }
  const seen = new Set();
  for (let grew = true; grew;) {
    grew = false;
    for (const [name, k] of [...kinds]) {
      if (k.kind !== 'param') continue;
      for (const c of callsOf(a, name)) {
        if (seen.has(c.start)) continue;
        seen.add(c.start);
        const close = closing(a.code, c.open);
        const arg = parts(a.code, c.open + 1, close)[k.index];
        if (!arg) a.fail(c.start, `${name}() without its rule argument`);
        const text = a.src.slice(arg[0], arg[1]);
        const lit = STRING.exec(text);
        const helper = a.inHelper(c.start);
        if (lit) sites.push({ start: c.start, end: close + 1, rule: lit[2], helper });
        else if (helper && helper.params.includes(text)) {
          setKind(helper.name, { kind: 'param', index: helper.params.indexOf(text) });
          grew = true;
        } else if (a.consts.get(text)) sites.push({ start: c.start, end: close + 1, rule: a.consts.get(text), helper });
        else a.fail(c.start, `${name}() called with a rule that is not a literal, a constant or a helper parameter`);
      }
    }
  }
  for (const s of [...sites]) {
    if (!s.helper || kinds.has(s.helper.name)) continue;
    const body = a.code.slice(s.helper.bodyStart, s.helper.bodyEnd).trim();
    const inner = a.code.slice(s.start, s.end);
    if (body === inner || body === `(${inner})`) {
      setKind(s.helper.name, { kind: 'const', rule: s.rule });
      for (const c of callsOf(a, s.helper.name)) {
        sites.push({ start: c.start, end: closing(a.code, c.open) + 1, rule: s.rule, helper: a.inHelper(c.start), viaHelper: s.helper.name });
      }
    }
  }
  return { sites, kinds };
}

/** `[{rule, module}]` for every rule id the scanner in `scriptsDir` can emit, sorted by rule then module. */
export function extractRules(scriptsDir) {
  const pairs = new Map();
  for (const module of moduleSet(scriptsDir)) {
    const src = readFileSync(join(scriptsDir, module.slice('scripts/'.length)), 'utf8');
    for (const s of emissions(analyse(src, module)).sites) pairs.set(`${s.rule}\0${module}`, { rule: s.rule, module });
  }
  const order = (x, y) => (x < y ? -1 : x > y ? 1 : 0);
  return [...pairs.values()].sort((x, y) => order(x.rule, y.rule) || order(x.module, y.module));
}

/**
 * The module source with every finding of `rule` disabled at its emitting site, so it is never pushed (the control of
 * plan D4): a push of the finding becomes `void 0`; the finding as an element of an array literal or of a push with
 * several arguments is removed with one comma; a call of a pushing wrapper becomes `void 0`; a helper whose body is
 * the finding keeps its body and has its calls disabled the same way. Any other context throws, never a silent no-op.
 */
export function disableRule(src, rule, file = 'module') {
  const a = analyse(src, file);
  const { sites, kinds } = emissions(a);
  const own = sites.filter((s) => s.rule === rule);
  if (own.length === 0) throw new Error(`${file} does not emit ${rule}`);
  const pushing = (name) => a.helpers.some((h) => h.name === name && /\.push\s*\(/.test(a.code.slice(h.bodyStart, h.bodyEnd)));
  const edits = [];
  for (const s of own) {
    const kind = s.helper ? kinds.get(s.helper.name) : undefined;
    if (!s.viaHelper && kind?.kind === 'const' && kind.rule === rule) continue; // the helper's body; its calls are sites
    const callee = /^([\w$]+)\s*\(/.exec(a.code.slice(s.start, s.end))?.[1];
    if (callee && kinds.get(callee)?.kind === 'param' && pushing(callee)) {
      edits.push([s.start, s.end, 'void 0']);
      continue;
    }
    const open = enclosing(a.code, s.start);
    if (open < 0) a.fail(s.start, `cannot disable ${rule} here`);
    const close = closing(a.code, open);
    const items = parts(a.code, open + 1, close);
    const idx = items.findIndex(([x, y]) => x === s.start && y === s.end);
    const before = a.code.slice(0, open).replace(/\s+$/, '');
    const isPush = a.code[open] === '(' && /\.push$/.test(before);
    const isArray = a.code[open] === '[' && !/[\w$)\]]$/.test(before);
    if (idx < 0 || (!isPush && !isArray)) a.fail(s.start, `cannot disable ${rule} in this context`);
    if (isPush && items.length === 1) {
      const recv = /[\w$.]+\.push$/.exec(before);
      edits.push([before.length - recv[0].length, close + 1, 'void 0']);
      continue;
    }
    const [x, y] = items[idx];
    if (idx < items.length - 1) edits.push([x, items[idx + 1][0], '']);
    else if (idx > 0) edits.push([items[idx - 1][1], y, '']);
    else edits.push([x, y, '']);
  }
  edits.sort((p, q) => q[0] - p[0]);
  let out = src;
  for (const [x, y, text] of edits) out = out.slice(0, x) + text + out.slice(y);
  return out;
}
