// Licence field rule (specs/010-community-files-and-licence-check, US1, FR-001, FR-003, SC-001, research R1).
// Each case builds a throwaway git repository, writes its manifests there at test time (nothing is committed under a
// manifest name), lists its files as the gate does (`git ls-files -co --exclude-standard`) and calls
// `checkLicences(dir, files)` in-process: no npm package, no spawned gate script.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';

// The module under test is loaded so that its absence is an assertion failure, not a module error.
const mod = await import('./licence.mjs').catch(() => ({}));
const checkLicences = typeof mod.checkLicences === 'function'
  ? mod.checkLicences
  : () => assert.fail('licence.mjs does not export checkLicences');

const RULE = 'licence-field';
const APACHE_PKG = (extra = {}) => `${JSON.stringify({ name: 'x', private: true, license: 'Apache-2.0', ...extra }, null, 2)}\n`;
const PKG = (fields) => `${JSON.stringify({ name: 'x', ...fields }, null, 2)}\n`;
const WORKSPACE = '[workspace]\nresolver = "2"\nmembers = ["crates/a"]\n\n[workspace.package]\nedition = "2021"\nlicense = "Apache-2.0"\npublish = false\n';
const MEMBER = (licenceLines) => `[package]\nname = "a"\nversion = "0.0.0"\n${licenceLines}\n\n[dependencies]\n`;

// git is resolved from PATH: the same trust boundary as the node binary that runs the tests. Test-only code.
const git = (dir, ...a) => execFileSync('git', a, { cwd: dir, encoding: 'utf8' }); // NOSONAR S4036: PATH trusted as for node; test-only

/**
 * A throwaway repository: `tracked` is written and staged, `untracked` is written only, `ignore` becomes .gitignore.
 * Returns the findings of checkLicences over the gate's file list, and removes the directory.
 */
function scan({ tracked = {}, untracked = {}, ignore = '' } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'lic-'));
  try {
    git(dir, 'init', '-q');
    const put = (files) => {
      for (const [p, c] of Object.entries(files)) {
        mkdirSync(dirname(join(dir, p)), { recursive: true });
        writeFileSync(join(dir, p), c);
      }
    };
    if (ignore) put({ '.gitignore': ignore });
    put(tracked);
    git(dir, 'add', '-A');
    put(untracked);
    const files = git(dir, 'ls-files', '-co', '--exclude-standard', '-z').split('\0').filter(Boolean);
    const found = checkLicences(dir, files);
    assert.ok(Array.isArray(found), 'checkLicences returns an array');
    return found;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const files = (found) => found.map((f) => `${f.rule}|${f.file}`).sort();
const only = (found, file) => {
  assert.deepEqual(files(found), [`${RULE}|${file}`]);
  const [f] = found;
  assert.equal(typeof f.line, 'number');
  assert.equal(typeof f.message, 'string');
  assert.ok(!f.message.includes('\n'), 'one-line message');
  return f;
};

// The shape of the tree today: root package.json, three workspace packages, a workspace Cargo.toml and four crates
// that inherit the workspace licence.
const CURRENT = {
  'package.json': APACHE_PKG(),
  'apps/storybook/package.json': APACHE_PKG(),
  'packages/mission-shell/package.json': APACHE_PKG(),
  'packages/mission-ui/package.json': APACHE_PKG(),
  'Cargo.toml': WORKSPACE.replace('members = ["crates/a"]', 'members = ["crates/studio-core", "crates/studio-stub", "apps/desktop/src-tauri", "apps/dashboard/server"]'),
  'crates/studio-core/Cargo.toml': MEMBER('license.workspace = true'),
  'crates/studio-stub/Cargo.toml': MEMBER('license.workspace = true'),
  'apps/desktop/src-tauri/Cargo.toml': MEMBER('license.workspace = true'),
  'apps/dashboard/server/Cargo.toml': MEMBER('license.workspace = true'),
};

test('the current tree shape passes, and one package with another licence in it fails', () => {
  assert.deepEqual(scan({ tracked: CURRENT }), []);
  only(scan({ tracked: { ...CURRENT, 'packages/mission-ui/package.json': PKG({ license: 'MIT' }) } }), 'packages/mission-ui/package.json');
});

test('package.json: another licence string is a finding naming the file and the value', () => {
  const f = only(scan({ tracked: { 'packages/a/package.json': PKG({ license: 'MIT' }) } }), 'packages/a/package.json');
  assert.equal(f.message, 'license is "MIT", not Apache-2.0');
});

test('package.json: no license field is a finding', () => {
  const f = only(scan({ tracked: { 'package.json': PKG({ version: '0.0.0' }) } }), 'package.json');
  assert.equal(f.message, 'license is missing');
});

test('package.json: a private package with no license field is a finding', () => {
  const f = only(scan({ tracked: { 'apps/x/package.json': PKG({ private: true }) } }), 'apps/x/package.json');
  assert.equal(f.message, 'license is missing');
});

test('package.json: a non-string license value is a finding', () => {
  for (const license of [{ type: 'Apache-2.0' }, ['Apache-2.0'], 2, null, true]) {
    const f = only(scan({ tracked: { 'package.json': PKG({ license }) } }), 'package.json');
    assert.equal(f.message, 'license is not a string', JSON.stringify(license));
  }
});

test('package.json: an SPDX expression is not exactly Apache-2.0', () => {
  for (const license of ['Apache-2.0 OR MIT', '(Apache-2.0)', 'apache-2.0', 'Apache-2.0 ', 'Apache 2.0']) {
    const f = only(scan({ tracked: { 'package.json': PKG({ license }) } }), 'package.json');
    assert.match(f.message, /^license is ".*", not Apache-2\.0$/, license);
  }
});

test('package.json: a file that is not JSON fails closed', () => {
  const f = only(scan({ tracked: { 'package.json': '{ "license": "Apache-2.0", SECRET-TEXT\n' } }), 'package.json');
  assert.match(f.message, /^cannot read the licence safely: /);
  assert.ok(!f.message.includes('SECRET-TEXT'));
});

test('package.yaml and package.json5 are findings: only package.json manifests are read', () => {
  const found = scan({
    tracked: { 'packages/a/package.yaml': 'name: a\nlicense: Apache-2.0\n', 'packages/b/package.json5': "{ license: 'Apache-2.0' }\n" },
  });
  assert.deepEqual(files(found), [`${RULE}|packages/a/package.yaml`, `${RULE}|packages/b/package.json5`]);
  for (const f of found) assert.equal(f.message, 'only package.json manifests are allowed');
});

test('a manifest under another vendor directory is first-party and checked', () => {
  only(scan({ tracked: { 'vendor/other/package.json': PKG({ license: 'MIT' }) } }), 'vendor/other/package.json');
});

test('a manifest under a nested vendor directory is first-party and checked', () => {
  only(scan({ tracked: { 'packages/x/vendor/package.json': PKG({ license: 'MIT' }) } }), 'packages/x/vendor/package.json');
  only(scan({ tracked: { 'packages/x/vendor/ocelle/package.json': PKG({ license: 'MIT' }) } }), 'packages/x/vendor/ocelle/package.json');
});

test('a non-Apache manifest under vendor/ocelle/ is not checked, but one next to it is', () => {
  const found = scan({
    tracked: {
      'vendor/ocelle/styles/package.json': PKG({ license: 'MIT' }),
      'vendor/ocelle/Cargo.toml': '[package]\nname = "v"\nlicense = "MIT"\n',
      'vendor/ocelle-other/package.json': PKG({ license: 'MIT' }),
    },
  });
  assert.deepEqual(files(found), [`${RULE}|vendor/ocelle-other/package.json`]);
});

test('fixture and plant manifests are checked, tracked or untracked', () => {
  const found = scan({
    tracked: { 'gates/fixtures/a/package.json': PKG({ license: 'MIT' }), 'gates/plants/b/Cargo.toml': '[package]\nname = "b"\nlicense = "MIT"\n' },
    untracked: { 'gates/fixtures/c/Cargo.toml': '[package]\nname = "c"\nlicense = "MIT"\n', 'gates/plants/d/package.json': PKG({ license: 'MIT' }) },
  });
  assert.deepEqual(files(found), [
    `${RULE}|gates/fixtures/a/package.json`, `${RULE}|gates/fixtures/c/Cargo.toml`,
    `${RULE}|gates/plants/b/Cargo.toml`, `${RULE}|gates/plants/d/package.json`,
  ]);
});

test('a non-Apache manifest in a git-ignored node_modules is not listed, an untracked one elsewhere is', () => {
  const found = scan({
    ignore: 'node_modules/\n',
    tracked: { 'package.json': APACHE_PKG() },
    untracked: { 'node_modules/dep/package.json': PKG({ license: 'MIT' }), 'tools/y/package.json': PKG({ license: 'MIT' }) },
  });
  assert.deepEqual(files(found), [`${RULE}|tools/y/package.json`]);
});

test('Cargo.toml: both forms of workspace inheritance pass, inheritance turned off fails', () => {
  assert.deepEqual(scan({ tracked: { 'Cargo.toml': WORKSPACE, 'crates/a/Cargo.toml': MEMBER('license.workspace = true') } }), []);
  assert.deepEqual(scan({ tracked: { 'Cargo.toml': WORKSPACE, 'crates/a/Cargo.toml': MEMBER('license = { workspace = true }') } }), []);
  only(scan({ tracked: { 'Cargo.toml': WORKSPACE, 'crates/a/Cargo.toml': MEMBER('license = { workspace = false }') } }), 'crates/a/Cargo.toml');
});

test('Cargo.toml: a member crate with its own exact Apache-2.0 passes, with another licence fails', () => {
  assert.deepEqual(scan({ tracked: { 'Cargo.toml': WORKSPACE, 'crates/a/Cargo.toml': MEMBER('license = "Apache-2.0"') } }), []);
  const f = only(scan({ tracked: { 'Cargo.toml': WORKSPACE, 'crates/a/Cargo.toml': MEMBER('license = "MIT OR Apache-2.0"') } }), 'crates/a/Cargo.toml');
  assert.equal(f.message, 'license is "MIT OR Apache-2.0", not Apache-2.0');
});

test('Cargo.toml: a member crate with neither license nor inheritance fails', () => {
  const f = only(scan({ tracked: { 'Cargo.toml': WORKSPACE, 'crates/a/Cargo.toml': MEMBER('edition = "2021"') } }), 'crates/a/Cargo.toml');
  assert.equal(f.message, 'license is missing');
});

test('Cargo.toml: a member crate with only license-file fails', () => {
  const f = only(scan({ tracked: { 'Cargo.toml': WORKSPACE, 'crates/a/Cargo.toml': MEMBER('license-file = "LICENSE"') } }), 'crates/a/Cargo.toml');
  assert.equal(f.message, 'license is missing');
});

test('Cargo.toml: a non-string license value fails', () => {
  const f = only(scan({ tracked: { 'Cargo.toml': WORKSPACE, 'crates/a/Cargo.toml': MEMBER('license = 2') } }), 'crates/a/Cargo.toml');
  assert.equal(f.message, 'license is not a string');
});

test('Cargo.toml: a workspace whose [workspace.package] licence is not Apache-2.0 fails', () => {
  const found = scan({ tracked: { 'Cargo.toml': WORKSPACE.replace('license = "Apache-2.0"', 'license = "MIT"') } });
  const f = only(found, 'Cargo.toml');
  assert.equal(f.message, 'license is "MIT", not Apache-2.0');
});

test('Cargo.toml: a member that inherits from a non-Apache workspace fails too', () => {
  const found = scan({
    tracked: { 'Cargo.toml': WORKSPACE.replace('license = "Apache-2.0"', 'license = "MIT"'), 'crates/a/Cargo.toml': MEMBER('license.workspace = true') },
  });
  assert.deepEqual(files(found), [`${RULE}|Cargo.toml`, `${RULE}|crates/a/Cargo.toml`]);
});

// Constructs the line reader cannot read: each is a finding naming the construct, never the file's text.
const UNSAFE = {
  'a """ opener': MEMBER('license = "Apache-2.0"\ndescription = """\nSECRET-TEXT\n"""'),
  "a ''' opener": MEMBER("license = 'Apache-2.0'\ndescription = '''\nSECRET-TEXT\n'''"),
  'a repeated [package]': `${MEMBER('license = "Apache-2.0"')}\n[package]\nlicense = "SECRET-TEXT"\n`,
  'a second license key in one table': MEMBER('license = "Apache-2.0"\nlicense.workspace = true # SECRET-TEXT'),
  'a dotted package.license at the top': `package.license = "SECRET-TEXT"\n${MEMBER('license = "Apache-2.0"')}`,
  'an inline package table holding license': `package = { name = "a", license = "SECRET-TEXT" }\n`,
  'a [package.license] header': `${MEMBER('edition = "2021"')}\n[package.license]\nworkspace = true # SECRET-TEXT\n`,
  'a license key at the top': `license = "SECRET-TEXT"\n${MEMBER('license = "Apache-2.0"')}`,
};

for (const [construct, text] of Object.entries(UNSAFE)) {
  test(`Cargo.toml: ${construct} fails closed without the file's text`, () => {
    const f = only(scan({ tracked: { 'Cargo.toml': WORKSPACE, 'crates/a/Cargo.toml': text } }), 'crates/a/Cargo.toml');
    assert.match(f.message, /^cannot read the licence safely: \S/);
    assert.ok(!f.message.includes('SECRET-TEXT'), f.message);
  });
}

test('Cargo.toml: a repeated [workspace.package] fails closed', () => {
  const text = `${WORKSPACE}\n[workspace.package]\nlicense = "SECRET-TEXT"\n`;
  const f = only(scan({ tracked: { 'Cargo.toml': text } }), 'Cargo.toml');
  assert.match(f.message, /^cannot read the licence safely: \S/);
  assert.ok(!f.message.includes('SECRET-TEXT'));
});

test('Cargo.toml: a dotted workspace.package.license under [workspace] fails closed', () => {
  const text = '[workspace]\nmembers = []\npackage.license = "SECRET-TEXT"\n';
  const f = only(scan({ tracked: { 'Cargo.toml': text } }), 'Cargo.toml');
  assert.match(f.message, /^cannot read the licence safely: \S/);
  assert.ok(!f.message.includes('SECRET-TEXT'));
});

test('message: an untrusted value is one escaped line, cut to 40 characters, never a workflow command', () => {
  const value = `::error::x\nä${'y'.repeat(60)}`;
  const f = only(scan({ tracked: { 'package.json': PKG({ license: value }) } }), 'package.json');
  assert.ok(!f.message.startsWith('::'));
  assert.ok(!/[^\x20-\x7e]/.test(f.message), 'printable ASCII only');
  const m = /^license is (.*), not Apache-2\.0$/.exec(f.message);
  assert.ok(m, f.message);
  assert.ok(m[1].endsWith('...'), m[1]);
  assert.equal(m[1].length, 43, m[1]);
  assert.equal(m[1].slice(0, 40), JSON.stringify(value).replace(/[^\x20-\x7e]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`).slice(0, 40));
  assert.ok(m[1].includes('\\n'));
  assert.ok(m[1].includes('\\u00e4'));
});

test('message: a short value is shown whole, without the cut marker', () => {
  const f = only(scan({ tracked: { 'package.json': PKG({ license: 'BSD-3-Clause' }) } }), 'package.json');
  assert.equal(f.message, 'license is "BSD-3-Clause", not Apache-2.0');
});

// Review round 1 (R1-02): every error path of the Cargo.toml reader, each with its exact message, so that removing or
// loosening a branch of licence.mjs makes a case fail.
const SAFE = 'cannot read the licence safely: ';
const exact = (found, file, message) => {
  const f = only(found, file);
  assert.equal(f.message, message);
  assert.ok(!f.message.includes('SECRET-TEXT'), f.message);
  return f;
};

test('Cargo.toml: a manifest with neither [package] nor [workspace.package] is missing its licence', () => {
  exact(scan({ tracked: { 'Cargo.toml': '[workspace]\nresolver = "2"\nmembers = []\n' } }), 'Cargo.toml', 'license is missing');
  exact(scan({ tracked: { 'Cargo.toml': WORKSPACE, 'crates/a/Cargo.toml': '[dependencies]\nserde = "=1.0.0"\n' } }), 'crates/a/Cargo.toml', 'license is missing');
});

test('Cargo.toml: dotted license.workspace set to anything but true is a finding, not inheritance', () => {
  for (const value of ['false', '"true"', '1']) {
    exact(scan({ tracked: { 'Cargo.toml': WORKSPACE, 'crates/a/Cargo.toml': MEMBER(`license.workspace = ${value}`) } }), 'crates/a/Cargo.toml', 'license.workspace is not true');
  }
});

test('Cargo.toml: an inline table other than { workspace = true } is not a string', () => {
  for (const value of ['{ workspace = false }', '{ workspace = true, x = 1 }']) {
    exact(scan({ tracked: { 'Cargo.toml': WORKSPACE, 'crates/a/Cargo.toml': MEMBER(`license = ${value}`) } }), 'crates/a/Cargo.toml', 'license is not a string');
  }
});

test('Cargo.toml: inheriting from a workspace licence that is not Apache-2.0 names the inheritance', () => {
  const INHERITED = 'license is inherited, and the workspace licence is not Apache-2.0';
  const mit = WORKSPACE.replace('license = "Apache-2.0"', 'license = "MIT"');
  const noLicence = WORKSPACE.replace('license = "Apache-2.0"\n', '');
  const noWsPackage = '[workspace]\nresolver = "2"\nmembers = ["crates/a"]\n';
  for (const form of ['license.workspace = true', 'license = { workspace = true }']) {
    const found = scan({ tracked: { 'Cargo.toml': mit, 'crates/a/Cargo.toml': MEMBER(form) } });
    assert.deepEqual(files(found), [`${RULE}|Cargo.toml`, `${RULE}|crates/a/Cargo.toml`]);
    assert.equal(found.find((f) => f.file === 'crates/a/Cargo.toml').message, INHERITED, form);
    const root = scan({ tracked: { 'Cargo.toml': noWsPackage, 'crates/a/Cargo.toml': MEMBER(form) } });
    assert.deepEqual(root.map((f) => `${f.file}|${f.message}`).sort(), ['Cargo.toml|license is missing', `crates/a/Cargo.toml|${INHERITED}`], form);
    const noRoot = scan({ tracked: { 'crates/a/Cargo.toml': MEMBER(form) } });
    assert.equal(only(noRoot, 'crates/a/Cargo.toml').message, INHERITED, form);
  }
  // A root crate inherits from its own [workspace.package]: without a licence in it, both tables are findings.
  const found = scan({ tracked: { 'Cargo.toml': `${noLicence}\n${MEMBER('license.workspace = true')}` } });
  assert.deepEqual(found.map((f) => f.message).sort(), [INHERITED, 'license is missing']);
});

// Each construct beside an otherwise passing manifest, so that dropping its branch would let the manifest pass.
const UNSAFE_EXACT = {
  'an escaped key in a table header': [`${MEMBER('license = "Apache-2.0"')}\n["pack\\u0061ge"]\nlicense = "SECRET-TEXT"\n`, 'an escaped key'],
  'an escaped key in a key': [MEMBER('license = "Apache-2.0"\n"licens\\u0065" = "SECRET-TEXT"'), 'an escaped key'],
  'an unparsed table header': [`${MEMBER('license = "Apache-2.0"')}\n[package]SECRET-TEXT\nlicense = "SECRET-TEXT"\n`, 'an unparsed table header'],
  'an array of [package] tables': [`${MEMBER('license = "Apache-2.0"')}\n[[package]]\nlicense = "SECRET-TEXT"\n`, 'an array of [package] tables'],
  'an unparsed line in [package]': [MEMBER('license = "Apache-2.0"\nSECRET-TEXT'), 'an unparsed line'],
  'an unparsed line at the top level': [`SECRET-TEXT\n${MEMBER('license = "Apache-2.0"')}`, 'an unparsed line'],
};

for (const [construct, [text, what]] of Object.entries(UNSAFE_EXACT)) {
  test(`Cargo.toml: ${construct} fails closed with its own message`, () => {
    exact(scan({ tracked: { 'Cargo.toml': WORKSPACE, 'crates/a/Cargo.toml': text } }), 'crates/a/Cargo.toml', `${SAFE}${what}`);
  });
}

test('Cargo.toml: an array of [workspace.package] tables fails closed with its own message', () => {
  const text = `${WORKSPACE}\n[[workspace.package]]\nlicense = "SECRET-TEXT"\n`;
  exact(scan({ tracked: { 'Cargo.toml': text } }), 'Cargo.toml', `${SAFE}an array of [workspace.package] tables`);
});

test('a tracked manifest that cannot be read as a file fails closed', () => {
  // A tracked manifest replaced by a directory in the working tree: still listed, exists, and cannot be read.
  for (const file of ['packages/a/package.json', 'crates/a/Cargo.toml']) {
    const dir = mkdtempSync(join(tmpdir(), 'lic-'));
    try {
      git(dir, 'init', '-q');
      mkdirSync(dirname(join(dir, file)), { recursive: true });
      writeFileSync(join(dir, file), file.endsWith('.json') ? APACHE_PKG() : MEMBER('license = "Apache-2.0"'));
      git(dir, 'add', '-A');
      rmSync(join(dir, file));
      mkdirSync(join(dir, file));
      const listed = git(dir, 'ls-files', '-co', '--exclude-standard', '-z').split('\0').filter(Boolean);
      assert.deepEqual(listed, [file]);
      exact(checkLicences(dir, listed), file, `${SAFE}the file cannot be read`);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

// Review round 2 (R2-02, R2-03): the multi-line string guard, the second licence key in [workspace.package], and the
// metadata tables, each pinned so that removing its branch of licence.mjs makes a case fail.
const MULTI = `${SAFE}a multi-line string`;

test('Cargo.toml: a """ or \'\'\' string fails closed with its own message', () => {
  for (const text of [UNSAFE['a """ opener'], UNSAFE["a ''' opener"]]) {
    exact(scan({ tracked: { 'Cargo.toml': WORKSPACE, 'crates/a/Cargo.toml': text } }), 'crates/a/Cargo.toml', MULTI);
  }
});

test('Cargo.toml: a multi-line string that hides the only license line fails closed', () => {
  // Valid TOML: the license line is part of the description, so the [package] table has no license key at all.
  for (const q of ['"""', "'''"]) {
    const text = `[package]\nname = "a"\nversion = "0.1.0"\ndescription = ${q} SECRET-TEXT\nlicense = "Apache-2.0"\na = ${q}\n`;
    exact(scan({ tracked: { 'Cargo.toml': text } }), 'Cargo.toml', MULTI);
  }
});

test('Cargo.toml: a second license key in [workspace.package] fails closed with its own message', () => {
  const text = WORKSPACE.replace('license = "Apache-2.0"', 'license = "MIT" # SECRET-TEXT\nlicense = "Apache-2.0"');
  exact(scan({ tracked: { 'Cargo.toml': text } }), 'Cargo.toml', `${SAFE}a second license key in one table`);
});

test('Cargo.toml: a license key under [package.metadata] or [workspace.package.metadata] is not the licence', () => {
  const ws = `${WORKSPACE}\n[workspace.package.metadata]\nlicense = "MIT"\n\n[workspace.package.metadata.x]\nlicense = "MIT"\n`;
  assert.deepEqual(scan({ tracked: { 'Cargo.toml': ws } }), []);
  const member = `${MEMBER('license.workspace = true')}\n[package.metadata]\nlicense = "MIT"\n`;
  assert.deepEqual(scan({ tracked: { 'Cargo.toml': WORKSPACE, 'crates/a/Cargo.toml': member } }), []);
});
