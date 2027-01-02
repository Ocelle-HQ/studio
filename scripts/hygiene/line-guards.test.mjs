// Literal guards of the line rules (specs/028-hygiene-leg-cpu, plan D3 and D7, research R2). Each guarded regex of
// rules.mjs has an entry in LINE_GUARDS with a necessary condition `need`: whenever the regex matches the text it runs
// on, `need` holds on that text. The scanner skips a regex where `need` fails, so a wrong guard would hide a finding.
// This file holds its own lines, every value that would trip a rule built from fragments at run time, so it passes the
// gate it tests. It does not import the fixture builder. rules.mjs is imported as a namespace: a missing export fails
// by assertion, never by a module resolution error. Test titles avoid the bracketed rule ids.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as rules from './rules.mjs';

const H = '/' + 'home' + '/';
const U = '/' + 'Users' + '/';
const BS = '\\';
const A36 = 'A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8';
const AT = '@';

// [file, line, options]. Files are chosen so each helper's file scope applies; options as scanText takes them.
const PLAIN = 'notes/a.txt';
const OWN = [
  [PLAIN, 'x=' + 'gh' + 'p_' + A36],
  [PLAIN, 'x=' + 'gh' + 's_' + A36 + ' tail'],
  [PLAIN, 't=' + 'github' + '_pat_' + 'a1B2c3D4e5F6g7H8i9J0k1'],
  [PLAIN, 'n=' + 'np' + 'm_' + A36],
  [PLAIN, '//registry/:' + '_auth' + 'Token=abc123'],
  ['.npmrc', '_auth' + 'Token = ${NPM}'],
  [PLAIN, '{ "npmAuth' + 'Token' + '": "value-1" }'],
  [PLAIN, '{ "NPMAUTH' + 'TOKEN' + '": "value-2" }'],
  [PLAIN, 'Authorization' + ': Bearer abc.def'],
  [PLAIN, 'curl -H "authorization' + ':   bearer xyz"'],
  ['contracts/a.yaml', 'owner: person' + AT + 'corp.test'],
  ['kitty-specs/m/meta.json', '{"actor": "someone", "record_path": "' + BS + '/abs' + BS + '/p"}'],
  ['kitty-specs/m/status.events.jsonl', '{"feedback_path": "C:' + BS + BS + 'x"}'],
  ['kitty-specs/m/spec.md', 'by person' + AT + 'corp.test'],
  ['kitty-specs/m/spec.md', 'see ' + '#' + '12 and PR' + '#' + '7'],
  [PLAIN, 'org ' + 'moes' + '-media' + ' here'],
  [PLAIN, 'ORG ' + 'MOES' + '-MEDIA' + '/repo'],
  [PLAIN, 'see http' + '://build.inter' + 'nal/x and https' + '://example.com/a'],
  [PLAIN, 'db host.example' + ':8080 and 10.0.0.1' + ':22'],
  [PLAIN, 'remote git' + AT + 'host.example' + ':org/repo'],
  [PLAIN, '-----BEGIN RSA ' + 'PRIVATE ' + 'KEY-----'],
  [PLAIN, 'id=' + 'AK' + 'IA' + 'ABCDEFGHIJKLMNOP'],
  [PLAIN, 'id=' + 'AS' + 'IA' + 'QRSTUVWXYZ234567'],
  [PLAIN, 'tok ' + 'xo' + 'xb-' + '1234567890ab'],
  [PLAIN, 'https://' + 'hooks.' + 'slack.com/services/' + 'T123/B456/abcDEF'],
  [PLAIN, 'k=' + 'sk-' + 'ant-api03-' + 'A'.repeat(24)],
  [PLAIN, 'k=' + 'sk-' + 'proj-' + 'B'.repeat(24)],
  [PLAIN, 'k=' + 'sk-' + 'C'.repeat(48)],
  [PLAIN, 'k=' + 'AI' + 'za' + 'D'.repeat(35)],
  [PLAIN, 'k=' + 'sk' + '_live_' + 'E'.repeat(24)],
  [PLAIN, 'k=' + 'gl' + 'pat-' + 'F'.repeat(24)],
  [PLAIN, 'p=' + '/' + 'tmp/' + 'claude-' + '1234/x'],
  [PLAIN, 'p=' + '/' + 'root/' + '.claude/x'],
  [PLAIN, 'p=~/.' + 'claude/' + 'projects/abc'],
  [PLAIN, 'p=' + '/' + 'tmp/' + 'claude/x'],
  [PLAIN, 'p=' + '/' + 'var/' + 'folders/' + 'ab/xyz/T/'],
  [PLAIN, 'ref ' + 'S' + 'K-' + '1234'],
  // path rules: plain, JSON-escaped and Windows forms
  [PLAIN, 'p=' + H + 'someone/x'],
  [PLAIN, 'p=' + U + 'someone/x'],
  [PLAIN, 'p=C:' + BS + 'Users' + BS + 'someone'],
  [PLAIN, '"p": "C:' + BS + BS + 'Users' + BS + BS + 'someone"'],
  [PLAIN, '"p": "' + BS + '/' + 'home' + BS + '/someone' + BS + '/x"'],
  [PLAIN, '"p": "' + BS + '/' + 'Users' + BS + '/someone"'],
  // CI roots, flagged under strictCi (plain and escaped), stripped otherwise
  [PLAIN, 'w=' + H + 'runner/work', { strictCi: true }],
  [PLAIN, 'w="' + BS + '/' + 'home' + BS + '/runner' + BS + '/work"', { strictCi: true }],
  [PLAIN, 'w=' + '/github' + '/workspace/x', { strictCi: true }],
  [PLAIN, 'w=' + '/__' + 'w/' + 'x', { strictCi: true }],
  [PLAIN, 'w=' + '/github' + '/ho' + 'me/x', { strictCi: true }],
  [PLAIN, 'w=' + H + 'runner/work'],
];

// A line without strictCi in which stripping a CI root joins its neighbours into a home path (plan D3).
const JOIN_LINE = 'p=' + '/hom' + '/__' + 'w/' + 'e/someone/x';
const NEUTRAL = ['', 'plain words only', 'a b c d e f g', 'nothing to see in this line at all'];
const REWRITTEN = new Set(['user-path', 'ci-path', 'cli-absolute-path']);

const table = () => {
  assert.ok(Array.isArray(rules.LINE_GUARDS), 'rules.mjs exports LINE_GUARDS as an array');
  assert.equal(typeof rules.guardTexts, 'function', 'rules.mjs exports guardTexts(entry, file, line, options)');
  return rules.LINE_GUARDS;
};
const once = (re) => new RegExp(re.source, re.flags.replace('g', ''));
// The texts the entry's regex runs on for one own line, and those of them the regex matches.
const matched = (entry, [file, line, options = {}]) =>
  rules.guardTexts(entry, file, line, options).filter((t) => once(entry.pattern).test(t));

test('the guard table has one well-formed entry per guarded regex', () => {
  const guards = table();
  assert.ok(guards.length >= 30, `expected at least 30 guarded regexes, got ${guards.length}`);
  const names = guards.map((g) => g.regex);
  assert.equal(new Set(names).size, names.length, 'entries are keyed by guarded regex, each once');
  for (const g of guards) {
    assert.equal(typeof g.rule, 'string', g.regex);
    assert.equal(typeof g.regex, 'string');
    assert.ok(g.pattern instanceof RegExp, `${g.regex} carries its regex`);
    assert.equal(typeof g.need, 'function', `${g.regex} has a need function`);
    assert.ok(['line', 'path', 'kitty-path'].includes(g.on), `${g.regex} runs on a known text`);
    assert.ok(!g.pattern.flags.includes('u') || !g.pattern.flags.includes('i'), `${g.regex}: iu regexes stay unguarded`);
  }
});

test('the regexes of multi-regex rules each have their own entry', () => {
  const count = (rule) => table().filter((g) => g.rule === rule).length;
  assert.equal(count('credential-shape'), 10);
  assert.equal(count('plant-hygiene-token'), 3);
  assert.equal(count('sandbox-path'), 4);
  assert.equal(count('private-host'), 3);
  assert.equal(count('user-path'), 3);
  assert.equal(count('ci-path'), 4);
  assert.equal(table().filter((g) => g.rule === 'private-host').map((g) => g.regex).sort().join(','), 'HOST_PORT,SCP_REMOTE,URL_HOST');
});

test('every own line a guarded regex matches passes its guard on the text the regex runs on', () => {
  for (const g of table()) {
    for (const own of OWN) {
      for (const text of matched(g, own)) assert.ok(g.need(text), `${g.regex} matches but its guard fails: ${JSON.stringify(text)}`);
    }
  }
});

test('every table entry has at least one own line its regex matches', () => {
  const missing = table().filter((g) => !OWN.some((own) => matched(g, own).length > 0)).map((g) => g.regex);
  assert.deepEqual(missing, []);
});

test('lines without the needed literal fail every guard', () => {
  for (const g of table()) {
    for (const text of NEUTRAL) assert.equal(g.need(text), false, `${g.regex} passes on ${JSON.stringify(text)}`);
  }
});

test('the path rules, the CI roots and the record paths are guarded on the rewritten text only', () => {
  const guards = table();
  for (const g of guards.filter((x) => REWRITTEN.has(x.rule))) assert.notEqual(g.on, 'line', `${g.regex} must not be read off the raw line`);
  for (const g of guards.filter((x) => !REWRITTEN.has(x.rule))) assert.equal(g.on, 'line', g.regex);
  // JSON-escaped forms: the raw line lacks the literal, the unescaped text has it and the regex matches there.
  const escaped = OWN.find(([, l]) => l.startsWith('"p": "' + BS + '/' + 'home'));
  const home = guards.find((g) => g.rule === 'user-path' && g.pattern.source.includes('home'));
  assert.ok(home, 'a guarded home-path regex');
  assert.equal(matched(home, escaped).length, 1);
  assert.equal(home.need(escaped[1]), false, 'the raw escaped line holds no home literal');
  const kitty = guards.find((g) => g.on === 'kitty-path');
  assert.ok(kitty, 'a guarded record-path test');
  const record = OWN.find(([f]) => f === 'kitty-specs/m/meta.json');
  assert.ok(matched(kitty, record).includes('/abs/p'), 'the record path is unescaped before the test');
  assert.deepEqual(rules.scanText(record[0], record[1]).map((f) => f.rule).filter((r) => r === 'cli-absolute-path'), ['cli-absolute-path']);
});

test('a stripped CI root that joins its neighbours into a home path is still a user path', () => {
  const guards = table();
  const home = guards.find((g) => g.rule === 'user-path' && g.pattern.source.includes('home'));
  const texts = rules.guardTexts(home, PLAIN, JOIN_LINE, {});
  assert.equal(texts.length, 1);
  assert.ok(texts[0].includes(H), 'the rewritten text is a home path');
  assert.ok(home.need(texts[0]), 'the guard passes on the rewritten text');
  assert.equal(home.need(JOIN_LINE), false, 'a raw-line guard would have hidden it');
  assert.ok(!JOIN_LINE.includes('home'), 'the raw line holds no home literal at all');
  assert.ok(rules.scanText(PLAIN, JOIN_LINE).some((f) => f.rule === 'user-path'));
});

test('a case-insensitive guard folds through upper case, as its regex does', () => {
  const folded = table().filter((g) => g.pattern.flags.includes('i'));
  assert.ok(folded.length >= 5, 'the case-insensitive regexes are guarded');
  for (const g of folded) {
    for (const own of OWN) {
      for (const text of matched(g, own)) {
        for (const variant of [text.toLowerCase(), text.toUpperCase(), 'µ' + text, text + 'μ', 'ſ' + text.toLowerCase()]) {
          if (once(g.pattern).test(variant)) assert.ok(g.need(variant), `${g.regex} on ${JSON.stringify(variant)}`);
        }
      }
    }
  }
  // the regex engine's case folding maps µ and μ to each other; a lower-case comparison would not
  assert.ok(new RegExp('µ', 'i').test('μ'));
  assert.notEqual('µ'.toLowerCase(), 'μ'.toLowerCase());
  assert.equal('µ'.toUpperCase(), 'μ'.toUpperCase());
});
