// The no-copy check (contracts/no-copy.md, research R12, FR-017): the fixture corpus under contracts/spec-kit/fixtures/
// copies no feature name and no document body from Studio's own specs/, ops/ and triage/. Plain text only: it
// tokenizes no Markdown and finds no headings or tasks. Tracked files only (git ls-files).
//   node scripts/spec-kit-contract/no-copy.mjs [<root>]
// Exit 0 with `no-copy: 0 findings (...)`, 1 on a finding, 2 when a side or the stock set is empty (fail closed).
//
// Every side's list checkboxes are unticked first (`- [x]` reads as `- [ ]`; review R1-02, operator answer A), so the
// ticked stock checklist a generated spec carries is stock text too.
//
// Method (informative in contracts/no-copy.md): every 200-character window of each normalized text is hashed with a
// rolling hash. The corpus windows go into a set; the Studio windows are looked up in it; every hit whose window also
// occurs in the stock set is dropped; the hits left are checked character by character and merged into runs. The
// corpus files of the stock set are never a body-copy source: each of their windows is a stock window.
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { trackedFiles } from './no-parse.mjs';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** The shortest shared run, in normalized characters, that is a body copy (contracts/no-copy.md § Findings). */
export const NO_COPY_WINDOW = 200;

const CORPUS = 'contracts/spec-kit/fixtures/';
const STUDIO = ['specs/', 'ops/', 'triage/'];
const STUDIO_STOCK = '.specify/templates/';
/** A raw tree's stock directories: `contracts/spec-kit/fixtures/raw/<situation>/.specify/` and `.../.agent-commands/`. */
const RAW_STOCK = /^contracts\/spec-kit\/fixtures\/raw\/[^/]+\/(\.specify|\.agent-commands)\//;
// contracts/no-copy.md's pattern, `^(\d{3,}|\d{8}-\d{6})-(.+)$`, with its two prefixes tried timestamp first: tried in the
// written order, `\d{3,}` takes the date alone and the slug keeps the time (`143022-user-auth`), which R12's "without
// its leading NNN- or timestamp prefix" rules out. Both orders match the same segments.
const SLUG = /^(\d{8}-\d{6}|\d{3,})-(.+)$/;

/** A ticked list checkbox at the start of a line: `- [x]` or `- [X]` (also `*` and `+` items). */
const TICKED = /^([ \t]*[-*+][ \t]+)\[[xX]\]/gm;

/**
 * Every ticked list checkbox as the unticked stock form `[ ]` (review R1-02, operator answer A). The stock
 * /speckit.specify prompt tells the agent to tick each quality-checklist item it validates, so a generated checklist
 * holds `- [x]` where the stock set holds `- [ ]`; without this, the stock checklist text every Studio spec repeats
 * would be a body copy. Applied to every side before the whitespace normalization (the line starts are gone after
 * it); the length is kept, so a run's character count is unchanged.
 */
export function uncheck(text) {
  return String(text).replace(TICKED, '$1[ ]');
}

/** Normalize a text as both sides are: checkboxes unticked, CRLF to LF, every whitespace run to one space, trimmed; case kept. */
export function normalize(text) {
  return uncheck(text).replace(/\r\n/g, '\n').replace(/\s+/g, ' ').trim();
}

/** The slug of a path segment `NNN-slug` or `YYYYMMDD-HHMMSS-slug` (`.md` dropped), or null. */
export function slugOf(segment) {
  const m = SLUG.exec(String(segment).replace(/\.md$/, ''));
  return m ? m[2] : null;
}

// The tracked files come from no-parse.mjs's trackedFiles, which runs git from a fixed location, never from PATH.

// ---- rolling hash over 200-character windows --------------------------------------------------------------------
// The scanner normalizes on the fly (it yields exactly the characters of normalize(text), in order) and keeps two
// 32-bit polynomial hashes of the last 200 of them in a ring buffer, so the large Studio side is never copied into a
// normalized string. A window's key combines both hashes into one safe integer; a key is only a candidate, and every
// finding is confirmed character by character before it is reported.
const B1 = 0x01000193;
const B2 = 0x5bd1e995;
const powImul = (base, exp) => {
  let r = 1;
  for (let i = 0; i < exp; i += 1) r = Math.imul(r, base);
  return r;
};
const OUT1 = powImul(B1, NO_COPY_WINDOW - 1);
const OUT2 = powImul(B2, NO_COPY_WINDOW - 1);

/** The characters `\s` matches in a JavaScript regular expression, as normalize() treats them. */
const WHITESPACE = new Set([0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x20, 0xa0, 0x1680, 0x2028, 0x2029, 0x202f, 0x205f, 0x3000, 0xfeff]);
for (let c = 0x2000; c <= 0x200a; c += 1) WHITESPACE.add(c);

/** A window's key: both 32-bit hashes in one safe integer. */
const keyOf = (h1, h2) => (h1 >>> 0) * 2097152 + (h2 >>> 11);

/**
 * Calls `visit(h1, h2, start)` for every window of normalize(text), in order: its two hashes (keyOf makes the key) and
 * its offset in the normalized text. With a `filter` (a bit per value of the first hash's low 27 bits), a window
 * whose bit is clear is skipped without a call.
 */
function eachWindow(text, visit, filter = null) {
  const ring = new Uint16Array(NO_COPY_WINDOW);
  let count = 0;
  let slot = 0;
  let h1 = 0;
  let h2 = 0;
  let pending = false;
  for (let i = 0; i < text.length; i += 1) {
    const c = text.charCodeAt(i);
    if (c <= 0x20 ? c === 0x20 || (c >= 0x09 && c <= 0x0d) : c >= 0xa0 && WHITESPACE.has(c)) {
      pending = count > 0;
      continue;
    }
    // Emit a pending space, then the character: one or two turns of the same rolling step.
    for (let turn = pending ? 0 : 1; turn < 2; turn += 1) {
      const ch = turn === 0 ? 0x20 : c;
      if (count >= NO_COPY_WINDOW) {
        const out = ring[slot];
        h1 = (Math.imul(h1 - Math.imul(out, OUT1), B1) + ch) | 0;
        h2 = (Math.imul(h2 - Math.imul(out, OUT2), B2) + ch) | 0;
      } else {
        h1 = (Math.imul(h1, B1) + ch) | 0;
        h2 = (Math.imul(h2, B2) + ch) | 0;
      }
      ring[slot] = ch;
      slot = slot === NO_COPY_WINDOW - 1 ? 0 : slot + 1;
      count += 1;
      if (count < NO_COPY_WINDOW) continue;
      if (filter !== null && (filter[(h1 >>> 5) & 0x3fffff] & (1 << (h1 & 31))) === 0) continue;
      visit(h1, h2, count - NO_COPY_WINDOW);
    }
    pending = false;
  }
}

// ---- the check ----------------------------------------------------------------------------------------------------
function nameFindings(corpus, studio) {
  const slugs = new Map();
  for (const path of studio) {
    const top = path.split('/').slice(0, 2).join('/');
    const slug = slugOf(top.split('/')[1]);
    if (slug && !slugs.has(slug)) slugs.set(slug, new Set());
    if (slug) slugs.get(slug).add(top);
  }
  const out = [];
  for (const path of corpus) {
    const seen = new Set();
    for (const segment of path.split('/')) {
      for (const source of slugs.get(slugOf(segment)) ?? []) {
        if (seen.has(source)) continue;
        seen.add(source);
        out.push({ kind: 'name', corpus: path, studio: source });
      }
    }
  }
  return out;
}

function bodyFindings(root, corpus, studio, stock) {
  const read = (path) => normalize(readFileSync(join(root, path), 'utf8'));
  const stockFiles = new Set(stock);
  const texts = new Map(corpus.filter((p) => !stockFiles.has(p)).map((p) => [p, read(p)]));

  // The corpus keys, and a 2^27-bit filter on their first hash that rejects most Studio windows without a set lookup.
  const corpusKeys = new Set();
  const filter = new Int32Array(1 << 22);
  for (const text of texts.values()) {
    eachWindow(text, (h1, h2) => {
      corpusKeys.add(keyOf(h1, h2));
      filter[(h1 >>> 5) & 0x3fffff] |= 1 << (h1 & 31);
    });
  }
  if (corpusKeys.size === 0) return [];

  // Studio windows found in the corpus: key -> { studio, start } of the first occurrence.
  const hits = new Map();
  for (const path of studio) {
    const visit = (h1, h2, start) => {
      const key = keyOf(h1, h2);
      if (corpusKeys.has(key) && !hits.has(key)) hits.set(key, { studio: path, start });
    };
    eachWindow(uncheck(readFileSync(join(root, path), 'utf8')), visit, filter);
  }
  if (hits.size === 0) return [];
  for (const path of stock) eachWindow(uncheck(readFileSync(join(root, path), 'utf8')), (h1, h2) => hits.delete(keyOf(h1, h2)));
  if (hits.size === 0) return [];

  const studioTexts = new Map();
  const studioText = (path) => {
    if (!studioTexts.has(path)) studioTexts.set(path, read(path));
    return studioTexts.get(path);
  };
  const out = [];
  for (const [path, text] of texts) {
    // Consecutive verified windows from the same Studio file form one run; keep the longest run per Studio file.
    const longest = new Map();
    let run = null;
    eachWindow(text, (h1, h2, start) => {
      const hit = hits.get(keyOf(h1, h2));
      const same = hit && text.slice(start, start + NO_COPY_WINDOW) === studioText(hit.studio).slice(hit.start, hit.start + NO_COPY_WINDOW);
      if (!same) {
        run = null;
        return;
      }
      if (run && run.studio === hit.studio && run.end === start - 1) run.end = start;
      else run = { studio: hit.studio, end: start, begin: start };
      const chars = run.end - run.begin + NO_COPY_WINDOW;
      if ((longest.get(run.studio) ?? 0) < chars) longest.set(run.studio, chars);
    });
    for (const [source, chars] of longest) out.push({ kind: 'body', corpus: path, studio: source, chars });
  }
  return out;
}

/**
 * Run the check over the tracked files of `root`: `{ code, findings, lines, counts }`. `code` is the exit code,
 * `findings` is `[{ kind: 'name' | 'body', corpus, studio, chars? }]`, and `lines` is what the CLI prints.
 */
export function runNoCopy({ root = ROOT } = {}) {
  const files = trackedFiles(root);
  const corpus = files.filter((p) => p.startsWith(CORPUS));
  const studio = files.filter((p) => STUDIO.some((dir) => p.startsWith(dir)));
  const stock = files.filter((p) => RAW_STOCK.test(p) || p.startsWith(STUDIO_STOCK));
  const counts = { corpus: corpus.length, studio: studio.length, stock: stock.length };
  const empty = [[corpus, 'the corpus (contracts/spec-kit/fixtures/) has no tracked file'], [studio, 'the Studio side (specs/, ops/, triage/) has no tracked file'], [stock, 'the stock set has no tracked file']];
  for (const [side, why] of empty) {
    if (side.length === 0) return { code: 2, findings: [], counts, lines: [`no-copy: fail closed: ${why}`] };
  }
  const findings = [...nameFindings(corpus, studio), ...bodyFindings(root, corpus, studio, stock)];
  const lines = findings.map((f) =>
    f.kind === 'name'
      ? `no-copy: ${f.corpus}: feature name copied from ${f.studio}`
      : `no-copy: ${f.corpus}: text copied from ${f.studio} (${f.chars} chars)`,
  );
  if (findings.length) return { code: 1, findings, counts, lines: [...lines, `no-copy: ${findings.length} finding(s)`] };
  return { code: 0, findings, counts, lines: [`no-copy: 0 findings (${counts.corpus} corpus files, ${counts.studio} Studio files, ${counts.stock} stock-set files)`] };
}

/** The CLI: prints the lines and returns the exit code. */
export function main(argv = process.argv.slice(2), out = process.stdout) {
  const root = argv[0] ? resolve(argv[0]) : ROOT;
  try {
    const { code, lines } = runNoCopy({ root });
    for (const line of lines) out.write(`${line}\n`);
    return code;
  } catch (err) {
    out.write(`no-copy: fail closed: ${err.message}\n`);
    return 2;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = main();
