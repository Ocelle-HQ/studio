#!/usr/bin/env node
// Deterministic rewrite of bare issue references imported from the former private tracker (Studio #2).
// Node built-ins only. Driven by the explicit tables below; kitty-specs/LEGACY-REFERENCES.md documents every entry.
//
// Usage: node scripts/hygiene/legacy-refs.mjs [--write] [--root dir]
//   Without --write it reports what it would change and exits 1 when anything would change (a check).
//
// Two modes, chosen by path:
//   records (kitty-specs/, .kittify/): every bare `#N` becomes `legacy#N`, `spec-kitty#N` or `spec-kitty-design#N`.
//     A bare number in none of the tables is an error: extend the table, never guess.
//   code (CODE_FILES below): a legacy number becomes a description of the mission it named; #20, #21 and #22 stay (the
//     current Studio issues carry the same titles); upstream numbers are namespaced. Quoted literals are data and stay,
//     and so does an explicit `Studio #N`.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bareIssueRefs } from './rules.mjs';

/** Legacy (former private tracker) numbers. `studio` is the verified current Studio issue, or null. */
export const LEGACY = Object.freeze({
  2: { meaning: 'app shell mission', record: 'kitty-specs/app-shell-01M3V82X', studio: null, code: 'the app shell mission' },
  4: { meaning: 'Missions and Pipeline screens mission', record: 'kitty-specs/missions-and-pipeline-screens-01M40SKZ', studio: null, code: 'the Missions and Pipeline screens mission' },
  5: { meaning: 'Work Package screen mission', record: 'kitty-specs/work-package-screen-01M44DSJ', studio: null, code: 'the Work Package screen mission' },
  7: { meaning: 'Artifact Viewer screen mission', record: 'kitty-specs/artifact-viewer-screen-01M47VP5', studio: null, code: 'the Artifact Viewer screen mission' },
  9: { meaning: 'Projects screen mission', record: 'kitty-specs/projects-screen-01M4C939', studio: null, code: 'the Projects screen mission' },
  10: { meaning: 'Drift screen mission', record: 'kitty-specs/drift-screen-01M4C93T', studio: null, code: 'the Drift screen mission' },
  11: { meaning: 'Ops screen mission', record: 'kitty-specs/ops-screen-01M4C92P', studio: null, code: 'the Ops screen mission' },
  16: { meaning: 'Phase 0 epic', record: null, studio: 18, code: 'the Phase 0 epic' },
  17: { meaning: 'M1 Phase 0 bootstrap mission', record: 'kitty-specs/phase0-bootstrap-01M4V5KK', studio: null, code: 'the Phase 0 bootstrap mission' },
  18: { meaning: 'M2 mission-shell mission', record: 'kitty-specs/mission-shell-01M50D2J', studio: null, code: 'the mission-shell mission' },
  19: { meaning: 'M3 kitty-core mission', record: 'kitty-specs/kitty-core-01M50D10', studio: null, code: 'the kitty-core mission' },
  20: { meaning: 'Desktop host', record: null, studio: 20, code: null },
  21: { meaning: 'Dashboard host', record: null, studio: 21, code: null },
  22: { meaning: 'Real-service integration', record: null, studio: 22, code: null },
  27: { meaning: 'docs(charter): admit the host applications', record: null, studio: null, code: 'the charter amendment admitting the hosts' },
  28: { meaning: 'pnpm minimumReleaseAge age-gate', record: null, studio: 4, code: 'the supply-chain age-gate (Studio #4)' },
  29: { meaning: 'remote.mjs fetchRef temp-dir leak', record: null, studio: 26, code: 'Studio #26' },
  30: { meaning: 'workspace checks / Cargo default-members', record: null, studio: 27, code: 'Studio #27' },
  31: { meaning: 'mission-shell tests follow-ups', record: null, studio: 28, code: 'Studio #28' },
  32: { meaning: 'M1 bootstrap pull request', record: 'kitty-specs/phase0-bootstrap-01M4V5KK', studio: null, code: 'the Phase 0 bootstrap pull request' },
  36: { meaning: 'mission-ui follow-ups', record: null, studio: 29, code: 'Studio #29' },
  37: { meaning: 'mission-shell follow-ups', record: null, studio: 30, code: 'Studio #30' },
  38: { meaning: 'kitty-core follow-ups', record: null, studio: 31, code: 'Studio #31' },
});

/** Upstream `spec-kitty/spec-kitty` issues and pull requests cited by the records. */
export const SPEC_KITTY = Object.freeze([957, 5528, 5529, 5531, 5533, 5558, 5625, 5776, 5881]);
/** Upstream `spec-kitty/spec-kitty-design` issues cited by the records: #450 and #492 to #529. */
export const SPEC_KITTY_DESIGN = Object.freeze([450, ...Array.from({ length: 38 }, (_, i) => 492 + i)]);

/** Code, test, lint-config and README files that carried legacy numbers in the imported snapshot. */
export const CODE_FILES = Object.freeze([
  'apps/desktop/src-tauri/Cargo.toml',
  'apps/desktop/src-tauri/src/main.rs',
  'crates/studio-core/src/discovery.rs',
  'crates/studio-core/src/forward.rs',
  'crates/studio-workspace-check/tests/members.rs',
  'crates/studio-stub/src/main.rs',
  'eslint.config.mjs',
  'eslint.data-driven.config.mjs',
  'gates/data-driven.selftest.ts',
  'packages/mission-shell/src/Shell.svelte',
  'packages/mission-shell/src/contract/stream.ts',
  'packages/mission-ui/src/defaults/artifact-refusals.ts',
  'packages/mission-ui/src/elements/sk-projects-screen/state-parts.ts',
  'packages/mission-ui/src/elements/sk-work-package-screen/sk-work-package-screen.ts',
  'packages/mission-ui/src/logic/artifact-status.ts',
  'packages/mission-ui/test/drift-part-selectors.test.ts',
  'packages/mission-ui/test/ops-copy.test.ts',
  'packages/mission-ui/test/retry-types.test.ts',
  'packages/mission-ui/test/sk-projects-screen.perf.test.ts',
  'packages/mission-ui/test/sk-projects-screen.states.test.ts',
  'packages/mission-ui/test/wp-defaults.test.ts',
  'scripts/artifact-story-catalogue.test.mjs',
  'scripts/stylelint-exceptions.test.mjs',
  'stylelint.config.mjs',
]);

/** Prefixes by which the records named the former tracker (`Mission-ui#4`, `ui#9`); they become `legacy`. */
export const LEGACY_PREFIXES = Object.freeze(['mission-ui', 'ui']);

const RECORD_ROOTS = ['kitty-specs/', '.kittify/'];
const SKIP_RECORD = new Set(['kitty-specs/LEGACY-REFERENCES.md']);
const SK = new Set(SPEC_KITTY);
const SKD = new Set(SPEC_KITTY_DESIGN);

function namespaceFor(n) {
  if (Object.hasOwn(LEGACY, n)) return 'legacy';
  if (SK.has(n)) return 'spec-kitty';
  if (SKD.has(n)) return 'spec-kitty-design';
  return null;
}

const DESIGN_LIBRARY = 'design-library ';

const COMMENT_MARKERS = new Set(['', '//', '//!', '/*', '/**', '*', '#']);

/** Whether text placed after `before` starts a sentence: only a comment marker before it, or a full stop and a space. */
function sentenceStart(before) {
  const trimmed = before.trimEnd();
  return COMMENT_MARKERS.has(trimmed.trimStart()) || (trimmed.length < before.length && /[.!?]$/.test(trimmed));
}

/** A description that reads in its sentence: no doubled article, a capital at a sentence or comment start. */
function describe(code, before) {
  let text = /\bthe $/i.test(before) && code.startsWith('the ') ? code.slice(4) : code;
  if (sentenceStart(before)) text = text[0].toUpperCase() + text.slice(1);
  return text;
}

function splice(line, edits) {
  let out = line;
  for (const e of [...edits].sort((a, b) => b.index - a.index)) out = out.slice(0, e.index) + e.text + out.slice(e.index + e.length);
  return out;
}

/** Records mode. Returns `{ text, unknown }`; `unknown` lists the line numbers holding a number in no table. */
export function rewriteRecordText(text) {
  const unknown = [];
  const lines = text.split('\n').map((line, i) => {
    const edits = [];
    for (const r of bareIssueRefs(line)) {
      const ns = namespaceFor(r.number);
      if (r.prefix !== null) {
        // a prefixed reference is rewritten only when the prefix is a known name of the former tracker
        if (ns === 'legacy' && LEGACY_PREFIXES.includes(r.prefix.toLowerCase())) {
          edits.push({ index: r.prefixStart, length: r.prefix.length, text: 'legacy' });
        } else unknown.push({ line: i + 1, number: r.number });
      } else if (ns === null) unknown.push({ line: i + 1, number: r.number });
      else edits.push({ index: r.index, length: 0, text: ns });
    }
    return splice(line, edits);
  });
  return { text: lines.join('\n'), unknown };
}

/** Code mode. Legacy numbers become descriptions; #20-#22 and numbers in no table stay; quoted literals stay. */
export function rewriteCodeText(text) {
  return text.split('\n').map((line) => {
    const edits = [];
    for (const r of bareIssueRefs(line)) {
      const before = line.slice(0, r.index);
      if (before.endsWith("'") || before.endsWith('"')) continue;
      // `Studio #N` is already a current reference (it is what the descriptions below produce): idempotence.
      if (/\bStudio $/.test(before)) continue;
      if (r.prefix !== null) continue;
      const ns = namespaceFor(r.number);
      if (ns === 'spec-kitty' || ns === 'spec-kitty-design') {
        edits.push({ index: r.index, length: 0, text: ns });
        // `design-library #501` would read `design-library spec-kitty-design#501`: the namespace says it already
        if (ns === 'spec-kitty-design' && before.endsWith(DESIGN_LIBRARY)) {
          edits.push({ index: r.index - DESIGN_LIBRARY.length, length: DESIGN_LIBRARY.length, text: '' });
        }
      } else if (ns === 'legacy' && LEGACY[r.number].code) {
        edits.push({ index: r.index, length: r.length, text: describe(LEGACY[r.number].code, before) });
      }
    }
    return splice(line, edits);
  }).join('\n');
}

function trackedRecords(root) {
  const out = execFileSync('git', ['ls-files', '-z', '--', ...RECORD_ROOTS], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 });
  return out.split('\0').filter(Boolean).filter((f) => !SKIP_RECORD.has(f));
}

function main(argv) {
  const write = argv.includes('--write');
  const rootIdx = argv.indexOf('--root');
  const root = rootIdx >= 0 ? resolve(argv[rootIdx + 1]) : resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
  let changed = 0;
  let errors = 0;
  const apply = (file, next, current) => {
    if (next === current) return;
    changed += 1;
    console.log(`${write ? 'rewrote' : 'would rewrite'} ${file}`);
    if (write) writeFileSync(join(root, file), next);
  };
  for (const file of trackedRecords(root)) {
    const current = readFileSync(join(root, file), 'utf8');
    const { text, unknown } = rewriteRecordText(current);
    for (const u of unknown) {
      errors += 1;
      console.log(`UNKNOWN ${file}:${u.line}: #${u.number} is in no table; add it to legacy-refs.mjs and LEGACY-REFERENCES.md`);
    }
    apply(file, text, current);
  }
  for (const file of CODE_FILES) {
    let current;
    try {
      current = readFileSync(join(root, file), 'utf8');
    } catch {
      continue;
    }
    apply(file, rewriteCodeText(current), current);
  }
  console.log(`legacy-refs: ${changed} file(s) ${write ? 'rewritten' : 'to rewrite'}, ${errors} unknown reference(s)`);
  if (errors > 0) return 2;
  return !write && changed > 0 ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
