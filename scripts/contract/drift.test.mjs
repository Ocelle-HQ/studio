// The scheduled drift alert (FR-012): drift.mjs against temporary local git repositories only. No network anywhere:
// CONTRACT_REMOTE_URL points at a local repository, and "unreachable" is a local path that does not exist (A13).
// These tests run inside every contract gate clean run, so child output is captured and asserted on, never echoed
// (D9), and no contract plant token may appear in it (E5).
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { comparePinnedFiles, LAYOUT, REPO, ROOT } from './common.mjs';
import { classify, drift, exitCodeFor, relocationFrom } from './drift.mjs';
import { repoUrl } from './remote.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const dirs = [];
after(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});
const temp = (prefix) => {
  const d = mkdtempSync(join(tmpdir(), prefix));
  dirs.push(d);
  return d;
};
const hash = (s) => createHash('sha256').update(s).digest('hex');
const git = (cwd, ...args) => execFileSync('git', [
  '-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', '-c', 'init.defaultBranch=main', ...args,
], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

/** The upstream files below UPSTREAM_PATHS, relative to `contracts/`, plus one file outside them. */
const UPSTREAM = {
  'mission-status/openapi.yaml': 'openapi: 3.1.0\n',
  'mission-status/schemas/Mission.json': '{"type":"object"}\n',
  '_shared/parameters/PageSize.yaml': 'name: page_size\n',
};

/**
 * A local upstream repository with `files` (contracts/-relative) and `other` (repository-relative) committed on main;
 * returns its path and HEAD.
 */
function upstream(files, other = {}) {
  const dir = temp('drift-upstream-');
  git(dir, 'init', '-q');
  for (const [rel, text] of [...Object.entries(files).map(([k, v]) => [`contracts/${k}`, v]), ...Object.entries(other)]) {
    mkdirSync(dirname(join(dir, rel)), { recursive: true });
    writeFileSync(join(dir, rel), text);
  }
  writeFileSync(join(dir, 'README.md'), 'not a contract file\n');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'upstream');
  return { url: dir, head: git(dir, 'rev-parse', 'HEAD') };
}

/**
 * A project copy holding only drift.mjs, common.mjs, remote.mjs and a PIN.json: no node_modules, so every run also
 * proves the script loads with Node built-ins only. `pinText` is written verbatim.
 */
function project(pinText) {
  const root = temp('drift-project-');
  mkdirSync(join(root, 'scripts/contract'), { recursive: true });
  for (const f of ['drift.mjs', 'common.mjs', 'remote.mjs']) copyFileSync(join(HERE, f), join(root, 'scripts/contract', f));
  mkdirSync(dirname(join(root, LAYOUT.pin)), { recursive: true });
  writeFileSync(join(root, LAYOUT.pin), pinText);
  return root;
}
const PIN_SHA = 'b'.repeat(40);
const pinFor = (files) => `${JSON.stringify({
  repo: 'spec-kitty/spec-kitty', sha: PIN_SHA, provenance: 'main',
  files: Object.fromEntries(Object.entries(files).map(([k, v]) => [k, hash(v)])),
}, null, 2)}\n`;

/** Commit `files` (contracts/-relative) on top of the repository `dir` and tag the commit `tag` (none when null). */
function commitTagged(dir, files, tag) {
  for (const [rel, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, 'contracts', rel)), { recursive: true });
    writeFileSync(join(dir, 'contracts', rel), text);
  }
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '--allow-empty', '-m', tag ?? 'main');
  if (tag) git(dir, 'tag', '-a', '-m', tag, tag);
  return git(dir, 'rev-parse', 'HEAD');
}
const tagPinFor = (files, tag) => {
  const pin = JSON.parse(pinFor(files));
  delete pin.provenance;
  return `${JSON.stringify({ ...pin, provenance: 'tag', tag }, null, 2)}\n`;
};
/** The stable-release line of research R6: the newest stable release above an rc tag pin, and that pin. */
const stableLine = (stable, pinTag) => `Stable release: \`${stable}\` is newer than the pinned release candidate \`${pinTag}\`. `
  + 'Re-pin to it (docs/ci.md, "Contract drift").';

/** Spawn drift.mjs; a private TMPDIR keeps every fetch directory inside the test's own temporary tree. */
function run(root, url, { summary } = {}) {
  // No real network: git may use local paths only, and the core remote is a path that does not exist (research R4).
  const env = {
    ...process.env, CONTRACT_REMOTE_URL: url, TMPDIR: temp('drift-tmp-'), GIT_ALLOW_PROTOCOL: 'file',
    CONTRACT_CORE_URL: join(temp('drift-core-'), 'missing.git'),
  };
  delete env.GITHUB_STEP_SUMMARY;
  if (summary) env.GITHUB_STEP_SUMMARY = summary;
  const r = spawnSync(process.execPath, [join(root, 'scripts/contract/drift.mjs')], { cwd: root, encoding: 'utf8', env });
  return { code: r.status, stdout: r.stdout, stderr: r.stderr };
}

// The contract plant tokens, read from the plant descriptor itself, plus the `contract: ` message prefix (WP03).
const PLANT_TOKENS = [
  ...JSON.parse(readFileSync(join(ROOT, 'gates/plants/contract/plant.json'), 'utf8')).map((p) => p.expectFailPattern),
  'contract: ',
];
const assertNoPlantToken = (r) => {
  const all = `${r.stdout}${r.stderr}`;
  assert.equal(all.includes('## Contract drift'), true);
  assert.deepEqual(PLANT_TOKENS.filter((t) => all.includes(t)), []);
};
const outputs = [];

test('drift: the upstream files equal the pin, exit 0', () => {
  const up = upstream(UPSTREAM);
  const summary = join(temp('drift-summary-'), 'summary.md');
  const r = run(project(pinFor(UPSTREAM)), up.url, { summary });
  outputs.push(r);
  assert.equal(r.code, 0);
  const expected = [
    '## Contract drift', '',
    `Upstream \`open-kitty/spec-kitty-events\` HEAD \`${up.head}\` compared with the pinned \`${PIN_SHA}\`.`, '',
    'In sync: 3 files match PIN.json.', '',
  ].join('\n');
  assert.equal(r.stdout, expected);
  assert.equal(readFileSync(summary, 'utf8'), expected);
});

test('drift: one changed file and one added file are listed per category, exit 1', () => {
  const up = upstream({
    ...UPSTREAM,
    'mission-status/openapi.yaml': 'openapi: 3.1.1\n',
    'mission-status/schemas/Wp.json': '{"type":"object","title":"Wp"}\n',
  });
  const r = run(project(pinFor(UPSTREAM)), up.url);
  outputs.push(r);
  assert.equal(r.code, 1);
  assert.equal(r.stdout, [
    '## Contract drift', '',
    `Upstream \`open-kitty/spec-kitty-events\` HEAD \`${up.head}\` compared with the pinned \`${PIN_SHA}\`.`, '',
    'Drift: 2 files differ from PIN.json. Review with `pnpm contract:update` and re-pin.', '',
    '### Added (1)', '', '- `mission-status/schemas/Wp.json`', '',
    '### Removed (0)', '',
    '### Changed (1)', '', '- `mission-status/openapi.yaml`', '',
  ].join('\n'));
});

test('drift: an upstream that cannot be fetched (a local path that does not exist) is unreachable, exit 2', () => {
  const missing = join(temp('drift-gone-'), 'missing.git');
  const r = run(project(pinFor(UPSTREAM)), missing);
  outputs.push(r);
  assert.equal(r.code, 2);
  assert.equal(r.stdout, [
    '## Contract drift', '',
    'Upstream unreachable: the git fetch of `open-kitty/spec-kitty-events` failed, so nothing was compared.', '',
  ].join('\n'));
});

test('drift: a malformed PIN.json is an error, exit 3, before any fetch', () => {
  const up = upstream(UPSTREAM);
  const cases = [
    ['{ not json', 'Error: PIN.json is not valid JSON.'],
    ['{"sha":"x"}\n', 'Error: PIN.json has no files map of sha256 hashes.'],
  ];
  let ran = 0;
  for (const [pinText, line] of cases) {
    const r = run(project(pinText), up.url);
    outputs.push(r);
    assert.equal(r.code, 3, pinText);
    assert.equal(r.stdout, ['## Contract drift', '', line, ''].join('\n'));
    assert.equal(r.stderr, '', pinText);
    ran += 1;
  }
  assert.equal(ran, 2);
});

// Upstream's own pin of the extracted read service (open-kitty/spec-kitty pins/read-service.source.yaml), trimmed.
const READ_SERVICE_PIN = [
  '# Pin lockfile: which released build of this service core runs.',
  'service: read-service',
  'repository: https://github.com/open-kitty/spec-kitty-events',
  'tag: service-v0.1.0-rc.5',
  'commit: c4ae9879fb032518153be8c32b33fa591d7a1772',
  'assets:',
  '  jvm:',
  '    name: mission-status-api-0.1.0-rc.5.jar',
  '',
].join('\n');
const removedHeader = (head, n) => [
  '## Contract drift', '',
  `Upstream \`open-kitty/spec-kitty-events\` HEAD \`${head}\` compared with the pinned \`${PIN_SHA}\`.`, '',
  `Removed or relocated: every pinned file (${n}) is gone from upstream \`contracts/mission-status\` and \`contracts/_shared\`. `
    + 'This is not ordinary drift: upstream removed or moved the pinned contract tree. Re-pinning to a new source is an operator decision (docs/ci.md, "Contract drift").', '',
];
const removedList = (extra = []) => [
  '### Added (0)', '',
  `### Removed (${3 + extra.length})`, '', ...['_shared/parameters/PageSize.yaml', 'mission-status/openapi.yaml', 'mission-status/schemas/Mission.json'].map((p) => `- \`${p}\``), '',
  '### Changed (0)', '',
];

test('drift: the whole pinned tree removed upstream, with a new location named by upstream, exit 4', () => {
  const up = upstream({}, { 'contracts/fixtures/other.json': '{}\n', 'pins/read-service.source.yaml': READ_SERVICE_PIN });
  const r = run(project(pinFor(UPSTREAM)), up.url);
  outputs.push(r);
  assert.equal(r.code, 4);
  assert.equal(r.stdout, [
    ...removedHeader(up.head, 3),
    'New location named by upstream (`pins/read-service.source.yaml`): `open-kitty/spec-kitty-events` tag `service-v0.1.0-rc.5` '
      + '(commit `c4ae9879fb032518153be8c32b33fa591d7a1772`), the same `contracts/mission-status` and `contracts/_shared` layout.', '',
    ...removedList(),
  ].join('\n'));
});

test('drift: the whole pinned tree removed upstream and no new location named, exit 4', () => {
  const up = upstream({}, { 'contracts/fixtures/other.json': '{}\n' });
  const r = run(project(pinFor(UPSTREAM)), up.url);
  outputs.push(r);
  assert.equal(r.code, 4);
  assert.equal(r.stdout, [
    ...removedHeader(up.head, 3),
    'New location: upstream names none (no `pins/read-service.source.yaml` with a GitHub repository, a tag and a commit).', '',
    ...removedList(),
  ].join('\n'));
});

test('drift: an upstream pin file with values that are not a plain repository, tag and commit names no location', () => {
  const bad = READ_SERVICE_PIN.replace('https://github.com/open-kitty/spec-kitty-events', 'https://github.com/x/y`](javascript:alert(1))');
  const up = upstream({}, { 'contracts/fixtures/other.json': '{}\n', 'pins/read-service.source.yaml': bad });
  const r = run(project(pinFor(UPSTREAM)), up.url);
  outputs.push(r);
  assert.equal(r.code, 4);
  assert.equal(r.stdout.includes('javascript'), false);
  assert.equal(r.stdout.includes('New location: upstream names none'), true);
});

test('drift: some pinned files removed but not all is ordinary drift, exit 1', () => {
  const rest = { ...UPSTREAM };
  delete rest['mission-status/schemas/Mission.json'];
  const up = upstream(rest, { 'pins/read-service.source.yaml': READ_SERVICE_PIN });
  const r = run(project(pinFor(UPSTREAM)), up.url);
  outputs.push(r);
  assert.equal(r.code, 1);
  assert.equal(r.stdout, [
    '## Contract drift', '',
    `Upstream \`open-kitty/spec-kitty-events\` HEAD \`${up.head}\` compared with the pinned \`${PIN_SHA}\`.`, '',
    'Drift: 1 file differs from PIN.json. Review with `pnpm contract:update` and re-pin.', '',
    '### Added (0)', '', '### Removed (1)', '', '- `mission-status/schemas/Mission.json`', '', '### Changed (0)', '',
  ].join('\n'));
});

test('drift, tag pin: compares the newest release tag, not main; main moving alone is in sync, exit 0', () => {
  const up = upstream(UPSTREAM);
  commitTagged(up.url, {}, 'service-v0.1.0-rc.1');
  const rc2 = commitTagged(up.url, {}, 'service-v0.1.0-rc.2');
  commitTagged(up.url, { 'mission-status/openapi.yaml': 'openapi: 3.2.0\n' }, null);
  commitTagged(up.url, { 'mission-status/openapi.yaml': 'openapi: 9\n' }, 'v9.0.0');
  const r = run(project(tagPinFor(UPSTREAM, 'service-v0.1.0-rc.1')), up.url);
  outputs.push(r);
  assert.equal(r.code, 0, r.stdout);
  assert.equal(r.stdout, [
    '## Contract drift', '',
    `Upstream \`open-kitty/spec-kitty-events\` release \`service-v0.1.0-rc.2\` (\`${rc2}\`), the newest \`service-v*\` tag, `
      + `compared with the pinned \`service-v0.1.0-rc.1\` (\`${PIN_SHA}\`).`, '',
    'In sync: 3 files match PIN.json.', '',
  ].join('\n'));
});

test('drift, tag pin: a newer release that changes a file is drift, and a stable release says to re-pin, exit 1', () => {
  const up = upstream(UPSTREAM);
  commitTagged(up.url, {}, 'service-v0.1.0-rc.1');
  const ga = commitTagged(up.url, { 'mission-status/openapi.yaml': 'openapi: 3.1.1\n' }, 'service-v0.1.0');
  const r = run(project(tagPinFor(UPSTREAM, 'service-v0.1.0-rc.1')), up.url);
  outputs.push(r);
  assert.equal(r.code, 1, r.stdout);
  assert.equal(r.stdout, [
    '## Contract drift', '',
    `Upstream \`open-kitty/spec-kitty-events\` release \`service-v0.1.0\` (\`${ga}\`), the newest \`service-v*\` tag, `
      + `compared with the pinned \`service-v0.1.0-rc.1\` (\`${PIN_SHA}\`).`, '',
    stableLine('service-v0.1.0', 'service-v0.1.0-rc.1'), '',
    'Drift: 1 file differs from PIN.json. Review with `pnpm contract:update` and re-pin.', '',
    '### Added (0)', '', '### Removed (0)', '', '### Changed (1)', '', '- `mission-status/openapi.yaml`', '',
  ].join('\n'));
});

test('drift, tag pin: an upstream with no release tag is an error, exit 3, never "in sync"', () => {
  const up = upstream(UPSTREAM);
  const r = run(project(tagPinFor(UPSTREAM, 'service-v0.1.0-rc.1')), up.url);
  outputs.push(r);
  assert.equal(r.code, 3, r.stdout);
  assert.equal(r.stdout, ['## Contract drift', '', 'Error: upstream `open-kitty/spec-kitty-events` has no `service-v*` release tag to compare with.', ''].join('\n'));
});

// Phase 5 (US3, research R6): a stable release newer than an rc tag pin. The comparison line names the newest release
// tag; the stable-release line names the newest stable release above the pin.
const releaseLine = (tag, commit, pinTag) => `Upstream \`open-kitty/spec-kitty-events\` release \`${tag}\` (\`${commit}\`), the newest \`service-v*\` tag, `
  + `compared with the pinned \`${pinTag}\` (\`${PIN_SHA}\`).`;

test('drift, rc tag pin: a newer stable release with identical bytes exits 5, run after run, until the re-pin', () => {
  const up = upstream(UPSTREAM);
  commitTagged(up.url, {}, 'service-v0.1.0-rc.1');
  const ga = commitTagged(up.url, {}, 'service-v0.1.0');
  const root = project(tagPinFor(UPSTREAM, 'service-v0.1.0-rc.1'));
  const expected = [
    '## Contract drift', '',
    releaseLine('service-v0.1.0', ga, 'service-v0.1.0-rc.1'), '',
    stableLine('service-v0.1.0', 'service-v0.1.0-rc.1'), '',
    'In sync: 3 files match PIN.json.', '',
  ].join('\n');
  const runs = [1, 2].map(() => {
    const summary = join(temp('drift-summary-'), 'summary.md');
    const r = run(root, up.url, { summary });
    outputs.push(r);
    return { ...r, summary: readFileSync(summary, 'utf8') };
  });
  for (const r of runs) {
    assert.equal(r.code, 5);
    assert.equal(r.stdout, expected);
    assert.equal(r.summary, expected);
  }
});

test('drift, rc tag pin: a stable release that is not the newest tag (a newer rc is) still exits 5 and names it', () => {
  const up = upstream(UPSTREAM);
  commitTagged(up.url, {}, 'service-v0.1.0-rc.5');
  commitTagged(up.url, {}, 'service-v0.1.0');
  const rc = commitTagged(up.url, {}, 'service-v0.2.0-rc.1');
  const r = run(project(tagPinFor(UPSTREAM, 'service-v0.1.0-rc.5')), up.url);
  outputs.push(r);
  assert.equal(r.code, 5);
  assert.equal(r.stdout, [
    '## Contract drift', '',
    releaseLine('service-v0.2.0-rc.1', rc, 'service-v0.1.0-rc.5'), '',
    stableLine('service-v0.1.0', 'service-v0.1.0-rc.5'), '',
    'In sync: 3 files match PIN.json.', '',
  ].join('\n'));
});

test('drift, rc tag pin: with several newer stable releases the line names the newest of them, exit 5', () => {
  const up = upstream(UPSTREAM);
  commitTagged(up.url, {}, 'service-v0.1.0-rc.5');
  commitTagged(up.url, {}, 'service-v0.1.0');
  commitTagged(up.url, {}, 'service-v0.1.10');
  commitTagged(up.url, {}, 'service-v0.1.9');
  const rc = commitTagged(up.url, {}, 'service-v0.2.0-rc.1');
  const r = run(project(tagPinFor(UPSTREAM, 'service-v0.1.0-rc.5')), up.url);
  outputs.push(r);
  assert.equal(r.code, 5);
  assert.equal(r.stdout, [
    '## Contract drift', '',
    releaseLine('service-v0.2.0-rc.1', rc, 'service-v0.1.0-rc.5'), '',
    stableLine('service-v0.1.10', 'service-v0.1.0-rc.5'), '',
    'In sync: 3 files match PIN.json.', '',
  ].join('\n'));
});

test('drift, rc tag pin: only newer release candidates (and an older stable release) exit 0 with no stable line', () => {
  const up = upstream(UPSTREAM);
  commitTagged(up.url, {}, 'service-v0.0.9');
  commitTagged(up.url, {}, 'service-v0.1.0-rc.1');
  commitTagged(up.url, {}, 'service-v0.1.0-rc.2');
  const rc3 = commitTagged(up.url, {}, 'service-v0.1.0-rc.3');
  const r = run(project(tagPinFor(UPSTREAM, 'service-v0.1.0-rc.1')), up.url);
  outputs.push(r);
  assert.equal(r.code, 0);
  assert.equal(r.stdout, [
    '## Contract drift', '',
    releaseLine('service-v0.1.0-rc.3', rc3, 'service-v0.1.0-rc.1'), '',
    'In sync: 3 files match PIN.json.', '',
  ].join('\n'));
});

test('drift, stable tag pin: a newer stable release with identical bytes is unchanged, exit 0 with no stable line', () => {
  const up = upstream(UPSTREAM);
  commitTagged(up.url, {}, 'service-v0.1.0');
  const next = commitTagged(up.url, {}, 'service-v0.2.0');
  const r = run(project(tagPinFor(UPSTREAM, 'service-v0.1.0')), up.url);
  outputs.push(r);
  assert.equal(r.code, 0);
  assert.equal(r.stdout, [
    '## Contract drift', '',
    releaseLine('service-v0.2.0', next, 'service-v0.1.0'), '',
    'In sync: 3 files match PIN.json.', '',
  ].join('\n'));
});

test('drift, main pin: stable release tags upstream never exit 5; HEAD is compared, exit 0', () => {
  const up = upstream(UPSTREAM);
  commitTagged(up.url, {}, 'service-v0.1.0-rc.1');
  const head = commitTagged(up.url, {}, 'service-v0.1.0');
  const r = run(project(pinFor(UPSTREAM)), up.url);
  outputs.push(r);
  assert.equal(r.code, 0);
  assert.equal(r.stdout, [
    '## Contract drift', '',
    `Upstream \`open-kitty/spec-kitty-events\` HEAD \`${head}\` compared with the pinned \`${PIN_SHA}\`.`, '',
    'In sync: 3 files match PIN.json.', '',
  ].join('\n'));
});

test('drift, rc tag pin: drift (exit 1) wins over 5 and carries the stable line when the newest tag is a newer rc', () => {
  const up = upstream(UPSTREAM);
  commitTagged(up.url, {}, 'service-v0.1.0-rc.1');
  commitTagged(up.url, {}, 'service-v0.1.0');
  const rc = commitTagged(up.url, { 'mission-status/openapi.yaml': 'openapi: 3.1.1\n' }, 'service-v0.2.0-rc.1');
  const r = run(project(tagPinFor(UPSTREAM, 'service-v0.1.0-rc.1')), up.url);
  outputs.push(r);
  assert.equal(r.code, 1);
  assert.equal(r.stdout, [
    '## Contract drift', '',
    releaseLine('service-v0.2.0-rc.1', rc, 'service-v0.1.0-rc.1'), '',
    stableLine('service-v0.1.0', 'service-v0.1.0-rc.1'), '',
    'Drift: 1 file differs from PIN.json. Review with `pnpm contract:update` and re-pin.', '',
    '### Added (0)', '', '### Removed (0)', '', '### Changed (1)', '', '- `mission-status/openapi.yaml`', '',
  ].join('\n'));
});

test('drift, rc tag pin: the whole pinned tree removed (exit 4) wins over 5 and carries the stable line', () => {
  const up = upstream({}, { 'contracts/fixtures/other.json': '{}\n' });
  commitTagged(up.url, {}, 'service-v0.1.0-rc.1');
  commitTagged(up.url, {}, 'service-v0.1.0');
  const rc = commitTagged(up.url, {}, 'service-v0.2.0-rc.1');
  const r = run(project(tagPinFor(UPSTREAM, 'service-v0.1.0-rc.1')), up.url);
  outputs.push(r);
  assert.equal(r.code, 4);
  assert.equal(r.stdout, [
    '## Contract drift', '',
    releaseLine('service-v0.2.0-rc.1', rc, 'service-v0.1.0-rc.1'), '',
    stableLine('service-v0.1.0', 'service-v0.1.0-rc.1'), '',
    `Removed or relocated: every pinned file (3) is gone from upstream \`contracts/mission-status\` and \`contracts/_shared\`. `
      + 'This is not ordinary drift: upstream removed or moved the pinned contract tree. Re-pinning to a new source is an operator decision (docs/ci.md, "Contract drift").', '',
    'New location: upstream names none (no `pins/read-service.source.yaml` with a GitHub repository, a tag and a commit).', '',
    ...removedList(),
  ].join('\n'));
});

/**
 * Run drift() in-process with injected `releaseTags` and `fetchRef` (research R6). The real remote is a local stub
 * holding the same tags, and git may use local paths only, so not even a drift() that ignores the injection reaches
 * the network.
 */
function driftInProcess(fetchRef) {
  const up = upstream(UPSTREAM);
  const tags = {
    'service-v0.1.0-rc.1': commitTagged(up.url, {}, 'service-v0.1.0-rc.1'),
    'service-v0.1.0': commitTagged(up.url, {}, 'service-v0.1.0'),
    'service-v0.2.0-rc.1': commitTagged(up.url, {}, 'service-v0.2.0-rc.1'),
  };
  const root = project(tagPinFor(UPSTREAM, 'service-v0.1.0-rc.1'));
  const saved = Object.fromEntries(['CONTRACT_REMOTE_URL', 'CONTRACT_CORE_URL', 'GIT_ALLOW_PROTOCOL', 'TMPDIR'].map((k) => [k, process.env[k]]));
  Object.assign(process.env, {
    CONTRACT_REMOTE_URL: up.url, CONTRACT_CORE_URL: join(temp('drift-core-'), 'missing.git'), GIT_ALLOW_PROTOCOL: 'file', TMPDIR: temp('drift-tmp-'),
  });
  let listed = 0;
  const fetched = [];
  try {
    const r = drift(root, {
      releaseTags: () => {
        listed += 1;
        return { ...tags };
      },
      fetchRef: (ref) => {
        fetched.push(ref);
        return fetchRef(ref);
      },
    });
    outputs.push({ stdout: r.text, stderr: '' });
    return { ...r, listed, fetched };
  } finally {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}
const afterTagList = (line) => [
  '## Contract drift', '', line, '', stableLine('service-v0.1.0', 'service-v0.1.0-rc.1'), '',
].join('\n');

test('drift(), rc tag pin: a failed git fetch after the tag list keeps exit 2 and carries the stable line', () => {
  const r = driftInProcess((ref) => {
    throw Object.assign(new Error(`Command failed: git fetch -q --depth 1 upstream ${ref}\nfatal: unreachable`), { status: 128 });
  });
  assert.equal(r.code, 2);
  assert.equal(r.listed, 1);
  assert.deepEqual(r.fetched, ['refs/tags/service-v0.2.0-rc.1']);
  assert.equal(r.text, afterTagList('Upstream unreachable: the git fetch of `open-kitty/spec-kitty-events` failed, so nothing was compared.'));
});

test('drift(), rc tag pin: an error of the fetch after the tag list keeps exit 3 and carries the stable line', () => {
  const r = driftInProcess(() => {
    throw new Error('the fetch broke\nsecond line');
  });
  assert.equal(r.code, 3);
  assert.equal(r.listed, 1);
  assert.equal(r.text, afterTagList('Error: the fetch broke'));
});

test('drift(), rc tag pin: a failing reader after the fetch keeps exit 3 and carries the stable line', () => {
  let cleaned = 0;
  const r = driftInProcess(() => ({
    commit: 'c'.repeat(40),
    contractFiles: () => {
      throw new Error('cannot read the tree\nsecond line');
    },
    file: () => '',
    cleanup: () => {
      cleaned += 1;
    },
  }));
  assert.equal(r.code, 3);
  assert.equal(r.listed, 1);
  assert.equal(cleaned, 1);
  assert.equal(r.text, afterTagList('Error: cannot read the tree'));
});

test('classify: in sync, drift, or the whole pinned tree removed (never "in sync" when anything was removed)', () => {
  const none = { added: [], removed: [], changed: [] };
  assert.equal(classify(none, 2), 'in-sync');
  assert.equal(classify({ ...none, changed: ['a'] }, 2), 'drift');
  assert.equal(classify({ ...none, removed: ['a'] }, 2), 'drift');
  assert.equal(classify({ ...none, removed: ['a', 'b'] }, 2), 'removed');
  assert.equal(classify({ added: ['c'], removed: ['a', 'b'], changed: [] }, 2), 'removed');
  assert.equal(classify(none, 0), 'in-sync');
});

test('relocationFrom: reads repository, tag and commit from a pin lockfile; anything unexpected is null', () => {
  assert.deepEqual(relocationFrom(READ_SERVICE_PIN), {
    repo: 'open-kitty/spec-kitty-events', tag: 'service-v0.1.0-rc.5', commit: 'c4ae9879fb032518153be8c32b33fa591d7a1772',
  });
  assert.deepEqual(relocationFrom(READ_SERVICE_PIN.replace('spec-kitty-events\n', 'spec-kitty-events.git\n')).repo, 'open-kitty/spec-kitty-events');
  assert.equal(relocationFrom(null), null);
  assert.equal(relocationFrom(''), null);
  assert.equal(relocationFrom(READ_SERVICE_PIN.replace(/^tag: .*$/m, '')), null);
  assert.equal(relocationFrom(READ_SERVICE_PIN.replace(/^commit: .*$/m, 'commit: c4ae98')), null);
  assert.equal(relocationFrom(READ_SERVICE_PIN.replace('https://github.com/', 'https://example.com/')), null);
  assert.equal(relocationFrom(READ_SERVICE_PIN.replace('tag: service-v0.1.0-rc.5', 'tag: a b')), null);
});

test('the upstream is open-kitty/spec-kitty-events (the contract moved there from open-kitty/spec-kitty)', () => {
  assert.equal(REPO, 'open-kitty/spec-kitty-events');
  const saved = process.env.CONTRACT_REMOTE_URL;
  delete process.env.CONTRACT_REMOTE_URL;
  try {
    assert.equal(repoUrl(), 'https://github.com/open-kitty/spec-kitty-events.git');
  } finally {
    if (saved !== undefined) process.env.CONTRACT_REMOTE_URL = saved;
  }
});

test('drift: no run printed a contract plant token', () => {
  assert.equal(outputs.length, 24);
  for (const r of outputs) assertNoPlantToken(r);
  assert.equal(PLANT_TOKENS.length > 1, true);
});

test('comparePinnedFiles: added, removed and changed are sorted lists of contracts-relative paths', () => {
  const pin = { 'b.yaml': hash('b'), 'a.yaml': hash('a'), 'gone.yaml': hash('g'), 'z.yaml': hash('z') };
  const fetched = { 'z.yaml': Buffer.from('Z'), 'a.yaml': Buffer.from('a'), 'b.yaml': Buffer.from('B'), 'new2.yaml': Buffer.from('n'), 'new1.yaml': Buffer.from('n') };
  assert.deepEqual(comparePinnedFiles(pin, fetched), {
    added: ['new1.yaml', 'new2.yaml'], removed: ['gone.yaml'], changed: ['b.yaml', 'z.yaml'],
  });
  assert.deepEqual(comparePinnedFiles({ 'a.yaml': hash('a') }, { 'a.yaml': Buffer.from('a') }), { added: [], removed: [], changed: [] });
});

test('exitCodeFor: only a failed git fetch is unreachable; every other error is 3', () => {
  const failed = (cmd) => Object.assign(new Error(`Command failed: ${cmd}\nfatal: boom`), { status: 128 });
  assert.equal(exitCodeFor(failed('git fetch -q --depth 1 x HEAD')), 2);
  assert.equal(exitCodeFor(failed('git rev-parse FETCH_HEAD')), 3);
  assert.equal(exitCodeFor(Object.assign(new Error('spawnSync git ENOENT'), { code: 'ENOENT' })), 3);
  assert.equal(exitCodeFor(new SyntaxError('Unexpected token')), 3);
});

test('drift.mjs imports Node built-ins, common.mjs and remote.mjs only (F-41)', () => {
  const seen = new Set();
  const graph = new Set();
  const visit = (file) => {
    if (seen.has(file)) return;
    seen.add(file);
    const text = readFileSync(join(HERE, file), 'utf8');
    for (const m of text.matchAll(/^\s*(?:import|export)\s[^;]*?from\s*['"]([^'"]+)['"]|^\s*import\s*['"]([^'"]+)['"]|\bimport\(\s*['"]([^'"]+)['"]/gm)) {
      const spec = m[1] ?? m[2] ?? m[3];
      graph.add(spec);
      if (spec.startsWith('./')) visit(spec.slice(2));
    }
  };
  visit('drift.mjs');
  assert.deepEqual([...seen].sort(), ['common.mjs', 'drift.mjs', 'remote.mjs']);
  assert.deepEqual([...graph].sort(), [
    './common.mjs', './remote.mjs', 'node:child_process', 'node:crypto', 'node:fs', 'node:os', 'node:path', 'node:url',
  ]);
});
