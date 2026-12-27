// Guard for the principle II amendment (specs/021-constitution-ii-spec-kit-reader, plan.md P1): pins the Spec Kitty
// sentence, the operator's Spec Kit allowance (D8) and scoping sentence (D7), the rest of principle II, principle I,
// the "What this replaces" text, the Last Amended date, the principle headings and the rust-host review lens.
// Every expected string is a literal copied from plan.md P1/P2 and the spec's decision record; the spec is never read
// at run time, so a later edit of the spec cannot move the pin.
// Run: node --test tooling/speckit/test/constitution-ii.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const constitution = readFileSync(resolve(root, '.specify/memory/constitution.md'), 'utf8');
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
const REPLACES_NEW = '(II, VII; II now also allows the Spec Kit reader)';
const REPLACES_OLD = '(II, VII),';
const RUST_HOST_LENS =
  'Rust and Tauri/axum hosts: loopback binding, Host and Origin checks, supervision and panics, error paths; red tests live in tests/. Principle II read rules: hosts read Spec Kitty state only through published contracts and documented --json CLI verbs, never by parsing kitty-specs/, .kittify/, Spec Kitty worktrees or logs; only the Spec Kit reader adapter reads a Spec Kit project\'s .specify/ directory and feature folders, read-only, and never executes the project\'s content; no other adapter reads Spec Kit files; checking that a .specify/ or .kittify/ marker exists is not reading state, and any adapter may do it. At the reader\'s spawn site, check that it calls only specify --json verbs that report state (never workflow run or workflow resume) and that it sets the child\'s environment and working directory itself (SPECIFY_INIT_DIR is set or cleared, never inherited).';
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

test('G1: principle II keeps the Spec Kitty sentence word for word', () => {
  assert.ok(body(PRINCIPLE_II).includes(norm(SPEC_KITTY)), 'principle II lost or changed the Spec Kitty sentence');
});

test('G2: the sentence right after the Spec Kitty sentence is the operator D8 text', () => {
  assert.ok(
    body(PRINCIPLE_II).includes(`${norm(SPEC_KITTY)} ${norm(D8)}`),
    'principle II does not have the D8 sentence immediately after the Spec Kitty sentence',
  );
});

test('G3: the last sentence of principle II is the operator D7 scoping sentence', () => {
  assert.ok(body(PRINCIPLE_II).endsWith(` ${norm(D7)}`), 'principle II does not end with the D7 scoping sentence');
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

test('G6: "What this replaces" says II now also allows the Spec Kit reader', () => {
  const text = body(REPLACES);
  assert.ok(text.includes(norm(REPLACES_NEW)), `"What this replaces" lacks "${REPLACES_NEW}"`);
  assert.ok(!text.includes(REPLACES_OLD), `"What this replaces" still has "${REPLACES_OLD}"`);
});

test('G7: Last Amended is an ISO date no earlier than 2026-12-22', () => {
  const m = constitution.match(/^\*\*Version\*\*:.*\*\*Last Amended\*\*: (\d{4}-\d{2}-\d{2})\s*$/m);
  assert.ok(m, 'no version line with an ISO Last Amended date');
  assert.ok(m[1] >= '2026-12-22', `Last Amended ${m[1]} is earlier than 2026-12-22`);
});

test('G8: the rust-host lens is the exact plan.md P2 text', () => {
  assert.equal(classes.lenses['rust-host'], RUST_HOST_LENS);
});

test('G9: the constitution still has ten principle headings, I to X', () => {
  const headings = constitution.split('\n').filter((l) => l.startsWith('### '));
  assert.equal(headings.length, 10);
  assert.deepEqual(
    headings.map((h) => h.match(/^### ([IVX]+)\. /)?.[1]),
    ROMAN,
  );
});
