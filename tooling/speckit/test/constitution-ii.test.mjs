// Guard for the two amendments of principle II and for Addition 1 of the Kiblet decision record. "021" is
// specs/021-constitution-ii-spec-kit-reader (the Spec Kit reader), "029" is specs/029-constitution-kiblet-boundary
// (the limits for Kiblet), "034" is specs/034-kiblet-new-actions (Addition 1 of the record of 029). Decision and
// plan numbers name their mission; the constants D7 and D8 are decisions of 021. The guard pins the full text of
// principle II, its single sentences from 021, principle I, the "What this replaces" text, the version line, the
// principle headings, the derived guidance (029 plan P2, 034 plan P2), the decision record of 029 with Addition 1,
// and its text from before 034.
// Every expected text is a literal in this file, copied from the plans and the decision records. No expected text is
// read at run time, so a later edit of a spec cannot move a pin; G13 and G14 read the record of 029 only to compare it.
// Run: node --test tooling/speckit/test/constitution-ii.test.mjs
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const constitution = readFileSync(resolve(root, '.specify/memory/constitution.md'), 'utf8');
const rustRandy = readFileSync(resolve(root, '.claude/agents/rust-randy.md'), 'utf8');
const architectureReview = readFileSync(resolve(root, 'tooling/speckit/architecture-review.md'), 'utf8');
const classes = JSON.parse(readFileSync(resolve(root, 'tooling/speckit/governance/classes.json'), 'utf8'));

// Collapse every whitespace run (line breaks included) to one space, so the hard wrapping never affects a check.
const norm = (s) => s.replace(/\s+/g, ' ').trim();

// Raw sections keyed by their heading line ("## ..." or "### ..."); each value runs from the heading line up to, not
// including, the next heading line.
function sections(text) {
  const out = new Map();
  let heading = null;
  let lines = [];
  for (const line of text.split('\n')) {
    if (/^#{2,3} /.test(line)) {
      if (heading !== null) out.set(heading, lines.join('\n'));
      heading = line;
      lines = [line];
    } else if (heading !== null) {
      lines.push(line);
    }
  }
  if (heading !== null) out.set(heading, lines.join('\n'));
  return out;
}

const bySection = sections(constitution);
function section(heading) {
  const s = bySection.get(heading);
  assert.ok(s !== undefined, `constitution has no section headed "${heading}"`);
  return s;
}
// The section body without its heading line, whitespace collapsed.
const body = (heading) => norm(section(heading).split('\n').slice(1).join('\n'));

const PRINCIPLE_I = '### I. Screens perform no I/O';
const PRINCIPLE_II = '### II. Explicit host and app boundaries';
const REPLACES = '## What this replaces';

const SPEC_KITTY =
  "The hosts read Spec Kitty state only through published contracts and documented `--json` CLI verbs, never by parsing another tool's files, worktrees or logs.";
const D8 =
  "Spec Kit, which has no status service, is the one tool whose files a host may read: only the Spec Kit reader adapter reads, watches and calls the `specify` CLI's documented `--json` verbs for a project's `.specify/` directory and feature folders, read-only, and never executes the project's content.";
const D7 =
  "The read rules above bind the product hosts and their adapters, not Studio's own development flow tooling.";
const OTHER_II = [
  'I/O lives only in adapters under `apps/*` and `crates/*`.',
  'Every host server binds `127.0.0.1` only and enforces its own Host and Origin checks; the desktop webview makes no network requests, and credentials never reach a webview.',
  'A change that moves a responsibility across the screen, shell, host or core boundary is an **architectural** change and says so in its plan.',
];
const PRINCIPLE_I_TEXT = [
  '### I. Screens perform no I/O',
  '',
  'Screens and pattern elements take **data in through properties** (typed from the published contracts) and the view',
  'state in as a property (`loading`, `error`, `empty`, `ready`). They send **user intents out as CustomEvents**',
  '(`bubbles`, `composed`). They perform no I/O: no fetch, XHR, WebSocket, Tauri APIs, timers that poll, or browser',
  'storage. Fetching, routing and refresh belong to the hosts. Every package under `packages/*` is held to this rule,',
  'the shell included, which depends only on a client port. The no-I/O gate enforces it; a review that finds I/O in a',
  'screen blocks.',
  '',
].join('\n');
const REPLACES_NEW = '(II, VII; II now also allows the Spec Kit reader and sets the limits for Kiblet)';
const REPLACES_OLD = '(II, VII; II now also allows the Spec Kit reader)';
// The three lenses as they were at the base of 029, and the strings that 029 plan P2 and then 034 plan P2 add, each
// after one space.
const RUST_HOST_LENS =
  'Rust and Tauri/axum hosts: loopback binding, Host and Origin checks, supervision and panics, error paths; red tests live in tests/. Principle II read rules: hosts read Spec Kitty state only through published contracts and documented --json CLI verbs, never by parsing kitty-specs/, .kittify/, Spec Kitty worktrees or logs; only the Spec Kit reader adapter reads a Spec Kit project\'s .specify/ directory and feature folders, read-only, and never executes the project\'s content; no other adapter reads Spec Kit files; checking that a .specify/ or .kittify/ marker exists is not reading state, and any adapter may do it. At the reader\'s spawn site, check that it calls only specify --json verbs that report state (never workflow run or workflow resume) and that it sets the child\'s environment and working directory itself (SPECIFY_INIT_DIR is set or cleared, never inherited).';
const LIT_LENS =
  'Lit and Svelte: screens perform no I/O, data in through properties, intents out through studio-* events, Ocelle elements and tokens, no hand-rolled primitives. Lit (packages/mission-ui and packages/studio-rules): no I/O in screens or pattern elements, properties in and events out (bubbles, composed) with every event and payload asserted by a test, accessibility basics (keyboard path, visible focus, accessible names), a story per view state and visual baselines that would fail on a regression.';
const SVELTE_LENS =
  'Lit and Svelte: screens perform no I/O, data in through properties, intents out through studio-* events, Ocelle elements and tokens, no hand-rolled primitives. Svelte (packages/mission-shell): Svelte 5 runes, svelte-check clean, the intent table maps every studio-* event the screens send, no I/O in the shell, which reaches the hosts only through the client port.';
const RUST_HOST_KIBLET =
  "Principle II Kiblet rule, binding with the decision record in specs/029-constitution-kiblet-boundary/spec.md: in the Studio app only the Kiblet adapter in studio-core talks to Kiblet, only through its published owner interface, only for the actions in the record's table, directly and only over HTTPS with a checked certificate, never through a web proxy or a redirect; the dashboard does not use the adapter; every write needs an explicit act of the person for exactly that one item and is never repeated by itself; only after a refusal because a sign-in or a fresh proof was missing may the same act send it again, directly after the password; the password is typed only in a desktop-host window without a webview and is forgotten directly after the request that needs it (or after the sign-in and the fresh proof that directly follows it); the sign-in secret, also an ended one, is kept only in memory, never in the secure storage of the operating system; neither ever reaches a webview, an event or command payload, a log, a fixture, a diagnostic report, a file, an address, a process argument or an environment variable.";
const LIT_SVELTE_KIBLET =
  'Principle II Kiblet rule (specs/029-constitution-kiblet-boundary/spec.md): in the Studio app an intent that changes a rule or a question comes only from a press of the person for exactly that one item, with a confirmation for reject, stop and leave out, never from a timer, a start-up, a default or a loop; before every yes the page shows every field of the item in full with hidden characters marked; the page has no password field and no choice of a certificate file.';
const RUST_HOST_ADDITION_1 =
  "Addition 1 of that record (corrections and the map): only the actions in its table are added; the new writes are separating the corrections of a proposal, joining or separating an entry, and saying that a joined group needs no rule; each is sent only after an act of the person for exactly that one item: a press and a confirmation in Studio's screen for the first and the last, one press for an entry; one press never answers several entries, Studio never joins or separates by itself, and a yes for a rule is never part of joining; a write names exactly what was shown and not left out, also the corrections inside a group or a proposal and those that the owner joined to it (an identifier alone is not enough), and at least two parts of an entry; an action whose published operation cannot be held to exactly that is not connected and goes back to the operator; the answer that corrections do not belong together is not connected for an entry with three or more parts or with a group until #214 has checked what it does there; if the proposal, the entry (also a part that was left out) or the group is known to have changed since it was shown, nothing is sent and the new state is shown; the text of corrections and groups, the text and reason of a proposal that comes from them, a rule written from them until it is sent, the data of the map, and the words and results of a search stay in memory and never reach a log, an event for diagnostics, a diagnostic report, a crash message or a file, and fixtures hold made-up text only; Studio passes none of it to an agent, another program or another server, and only what an allowed action needs goes to the connected Kiblet.";
const LIT_SVELTE_ADDITION_1 =
  'Addition 1 of that record (corrections and the map): an intent that joins or separates corrections, or says that a joined group needs no rule, comes only from a press of the person for exactly that one item, names exactly what was shown and not left out, and never approves a rule; one press answers one entry; separating the corrections of a proposal and saying that no rule is needed also need a confirmation; before each of these the page shows in full, with hidden characters marked and each with its project, every text of the proposal (also of corrections that the owner joined to it), of the entry (also of a part that was left out) or of the group: what was said or found, and the general sentence of the agent; a text in a closed section or not loaded yet does not count as shown; before separating it says exactly what is lasting (for a proposal: these corrections never come into one group again; for an entry: this pair is not shown again); only whole parts of an entry are left out, never one correction of a group, at least two parts stay, and leaving one out sends nothing and needs no confirmation (it is not the leave out of a question); if the proposal, the entry (also a part that was left out) or the group is known to have changed since it was shown, nothing is sent and the new state is shown; the text of corrections and groups, the text and reason of a proposal that comes from them, a rule written from them until it is sent, the data of the map, and the words and results of a search stay in memory and never reach a log, an event for diagnostics, a diagnostic report, a crash message or a file, and fixtures hold made-up text only; Studio passes none of it to an agent, another program or another server, and only what an allowed action needs goes to the connected Kiblet.';
// The whole body of principle II: the sentences of 021 with the settled text of 029 (D15) at its place.
const PRINCIPLE_II_TEXT =
  "I/O lives only in adapters under `apps/*` and `crates/*`. The hosts read Spec Kitty state only through published contracts and documented `--json` CLI verbs, never by parsing another tool's files, worktrees or logs. Spec Kit, which has no status service, is the one tool whose files a host may read: only the Spec Kit reader adapter reads, watches and calls the `specify` CLI's documented `--json` verbs for a project's `.specify/` directory and feature folders, read-only, and never executes the project's content. Every host server binds `127.0.0.1` only and enforces its own Host and Origin checks; the desktop webview makes no network requests, and credentials never reach a webview. Only the Kiblet adapter in `studio-core` talks to Kiblet, only through Kiblet's published owner interface and only over HTTPS with a checked certificate. It changes a rule or a question there only after an explicit act of the person for exactly that one item, never by itself and never for an agent. The Kiblet password is typed only in a window of the desktop host that holds no webview. The decision record in `specs/029-constitution-kiblet-boundary/spec.md` lists the allowed actions and hosts and is binding. A change that moves a responsibility across the screen, shell, host or core boundary is an **architectural** change and says so in its plan. The read rules above bind the product hosts and their adapters, not Studio's own development flow tooling.";
const PROFILE_BULLET = [
  '- Kiblet: in the Studio app, only the Kiblet adapter in `studio-core` talks to it, within the limits of constitution II',
  '  and the decision record in `specs/029-constitution-kiblet-boundary/spec.md`. Test the refusals too: a write without an',
  '  act of the person, a write for several items, a failed certificate check, a redirect, and a secret in an event, log or',
  '  file.',
].join('\n');
const CRATES_RULE =
  'In the Studio app, only the Kiblet adapter in `studio-core` talks to Kiblet; the dashboard does not use it.';
const CRATES_SOURCE = 'Constitution II, III; `specs/029-constitution-kiblet-boundary/spec.md`';
const HOSTS_RULE =
  'The Kiblet password is typed only in a desktop-host window without a webview; the dashboard does not use the Kiblet adapter.';
const HOSTS_SOURCE = 'Constitution II; `specs/029-constitution-kiblet-boundary/spec.md`';
const DECISION_RECORD = 'specs/029-constitution-kiblet-boundary/spec.md';
// The record with Addition 1 (034), and the record from before 034.
const DECISION_RECORD_SHA256 = '9c48d2a84db772cdf881390f20ba34ad6185a2dddd8f2c22dc531f496a1adcf0';
const DECISION_RECORD_BEFORE_034_SHA256 = '9749ec2756be3611efbe0c0229bfb2143e4b30b275f69f24c5d7a21cd634370e';
// Edit 1 of 034 (one line after the status line) and the heading that starts edit 2 (up to the end of the file).
const ADDITION_1_POINTER =
  '**Extended**: 2026-12-31, by "Addition 1" at the end. It belongs to this record and adds terms, actions and limits.';
const ADDITION_1_HEADING = '## Addition 1: corrections and the map (2026-12-31)';
const APPROVAL = "changes only in a governance-security pull request with the operator's approval";
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

// The comparison of G10, also used by G11: only white space may differ from the literal.
function assertPrincipleII(text) {
  assert.equal(norm(text), PRINCIPLE_II_TEXT, `the text of principle II ${APPROVAL}`);
}

const sha256 = (data) => createHash('sha256').update(data).digest('hex');

// The record without the two edits of 034, each with the empty line before it. Each edit must be there exactly once.
function withoutAddition1(record) {
  for (const edit of [ADDITION_1_POINTER, ADDITION_1_HEADING]) {
    assert.equal(record.split(edit).length - 1, 1, `${DECISION_RECORD} does not have exactly once: ${edit}`);
  }
  const earlier = record.slice(0, record.indexOf(`\n${ADDITION_1_HEADING}\n`));
  return earlier.replace(`\n${ADDITION_1_POINTER}\n`, '');
}

// The cells of the one table row whose first cell starts with `unit`.
function architectureRow(unit) {
  const rows = architectureReview.split('\n').filter((l) => l.startsWith(`| ${unit}`));
  assert.equal(rows.length, 1, `architecture-review.md does not have exactly one row for ${unit}`);
  return rows[0].split('|').slice(1, -1).map((cell) => cell.trim());
}

test('G1: principle II keeps the Spec Kitty sentence word for word', () => {
  assert.ok(body(PRINCIPLE_II).includes(norm(SPEC_KITTY)), 'principle II lost or changed the Spec Kitty sentence');
});

test('G2: the sentence right after the Spec Kitty sentence is the operator 021 D8 text', () => {
  assert.ok(
    body(PRINCIPLE_II).includes(`${norm(SPEC_KITTY)} ${norm(D8)}`),
    'principle II does not have the 021 D8 sentence immediately after the Spec Kitty sentence',
  );
});

test('G3: the last sentence of principle II is the operator 021 D7 scoping sentence', () => {
  assert.ok(body(PRINCIPLE_II).endsWith(` ${norm(D7)}`), 'principle II does not end with the 021 D7 scoping sentence');
});

test('G4: the other sentences of principle II are unchanged', () => {
  const ii = body(PRINCIPLE_II);
  for (const sentence of OTHER_II) {
    assert.ok(ii.includes(norm(sentence)), `principle II lost or changed: ${sentence}`);
  }
});

test('G5: principle I is byte-identical to its text at the mission base', () => {
  assert.equal(section(PRINCIPLE_I), PRINCIPLE_I_TEXT);
});

test('G6: "What this replaces" names the Spec Kit reader and the limits for Kiblet', () => {
  const text = body(REPLACES);
  assert.ok(text.includes(norm(REPLACES_NEW)), `"What this replaces" lacks "${REPLACES_NEW}"`);
  assert.ok(!text.includes(REPLACES_OLD), `"What this replaces" still has "${REPLACES_OLD}"`);
});

test('G7: Last Amended is an ISO date no earlier than 2026-12-30 and the version is at least 1.2.0', () => {
  const m = constitution.match(
    /^\*\*Version\*\*: (\d+)\.(\d+)\.(\d+) .*\*\*Last Amended\*\*: (\d{4}-\d{2}-\d{2})\s*$/m,
  );
  assert.ok(m, 'no version line with an x.y.z version and an ISO Last Amended date');
  const [major, minor] = [Number(m[1]), Number(m[2])];
  assert.ok(major > 1 || (major === 1 && minor >= 2), `version ${m[1]}.${m[2]}.${m[3]} is lower than 1.2.0`);
  assert.ok(m[4] >= '2026-12-30', `Last Amended ${m[4]} is earlier than 2026-12-30`);
});

test('G8: the rust-host, lit and svelte lenses are the exact texts of 029 plan P2 and 034 plan P2', () => {
  const { 'rust-host': rustHost, lit, svelte } = classes.lenses;
  assert.deepEqual(
    { rustHost, lit, svelte },
    {
      rustHost: `${RUST_HOST_LENS} ${RUST_HOST_KIBLET} ${RUST_HOST_ADDITION_1}`,
      lit: `${LIT_LENS} ${LIT_SVELTE_KIBLET} ${LIT_SVELTE_ADDITION_1}`,
      svelte: `${SVELTE_LENS} ${LIT_SVELTE_KIBLET} ${LIT_SVELTE_ADDITION_1}`,
    },
    'a lens is not its text at the base of 029 plus the strings of 029 plan P2 and 034 plan P2',
  );
});

test('G9: the constitution still has ten principle headings, I to X', () => {
  const headings = constitution.split('\n').filter((l) => l.startsWith('### '));
  assert.equal(headings.length, 10);
  assert.deepEqual(
    headings.map((h) => h.match(/^### ([IVX]+)\. /)?.[1]),
    ROMAN,
  );
});

test('G10: principle II is the pinned text, word for word', () => {
  assertPrincipleII(section(PRINCIPLE_II).split('\n').slice(1).join('\n'));
});

test('G11: the comparison of G10 fails for an added, a removed and a changed sentence, not for line breaks', () => {
  const trials = {
    added: `${PRINCIPLE_II_TEXT} Any adapter may also parse \`kitty-specs/\`.`,
    removed: PRINCIPLE_II_TEXT.replace(` ${OTHER_II[1]}`, ''),
    changed: PRINCIPLE_II_TEXT.replace('never by itself and never for an agent', 'never by itself'),
  };
  for (const [name, trial] of Object.entries(trials)) {
    assert.throws(() => assertPrincipleII(trial), assert.AssertionError, `the comparison passes with a sentence ${name}`);
  }
  assert.doesNotThrow(() => assertPrincipleII(`\n${PRINCIPLE_II_TEXT.replaceAll(' ', '\n')}\n`));
});

test('G12: the Rust profile and the architecture units hold their 029 plan P2 texts', () => {
  const hostBoundaries = rustRandy.split(/^(?=### |<!-- )/m).find((s) => s.startsWith('### Host boundaries'));
  assert.ok(hostBoundaries, 'rust-randy.md has no section "Host boundaries"');
  const bullets = hostBoundaries.split(/^(?=- )/m).map(norm);
  assert.ok(bullets.includes(norm(PROFILE_BULLET)), 'rust-randy.md, "Host boundaries", lacks the Kiblet bullet');

  const [, cratesRule, cratesSource] = architectureRow('`crates/`');
  assert.ok(cratesRule.endsWith(` ${CRATES_RULE}`), 'the crates/ row does not end with its Kiblet sentence');
  assert.equal(cratesSource, CRATES_SOURCE);
  const [, hostsRule, hostsSource] = architectureRow('`apps/desktop`');
  assert.ok(hostsRule.endsWith(` ${HOSTS_RULE}`), 'the hosts row does not end with its Kiblet sentence');
  assert.equal(hostsSource, HOSTS_SOURCE);
});

test('G13: the decision record of 029 with Addition 1 of 034 has the pinned digest', () => {
  const digest = sha256(readFileSync(resolve(root, DECISION_RECORD)));
  assert.equal(digest, DECISION_RECORD_SHA256, `the decision record ${DECISION_RECORD} ${APPROVAL}`);
});

test('G14: without the two edits of 034 the decision record of 029 has its digest from before 034', () => {
  const earlier = withoutAddition1(readFileSync(resolve(root, DECISION_RECORD), 'utf8'));
  assert.equal(
    sha256(earlier),
    DECISION_RECORD_BEFORE_034_SHA256,
    `the text of ${DECISION_RECORD} from before 034 ${APPROVAL}`,
  );
});
