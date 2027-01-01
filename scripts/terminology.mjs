// C-009 terminology rule: the word "feature" (whole word, case-insensitive) never appears in package sources, stories,
// fixtures or the mission quickstart. The canonical term is "mission".
// Exception (018 research R18): Spec Kit's upstream term is allowed only in SPEC_KIT_UPSTREAM_TERM_PATHS.
// CLI: `node scripts/terminology.mjs` scans the repository and exits 1 on any finding.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const FORBIDDEN = /\bfeature\b/i;
export const QUICKSTART = 'kitty-specs/missions-and-pipeline-screens-01M40SKZ/quickstart.md';
/**
 * 018 research R18 (C-009 exception, operator-approved option A): Spec Kit's upstream term is allowed only in these exact
 * paths, root-relative with `/` separators. A file entry matches that path only; the one directory entry (ending in `/`)
 * matches every file below it. Widening this list is a reviewed change; the exception sunsets as R18 records.
 */
export const SPEC_KIT_UPSTREAM_TERM_PATHS = Object.freeze([
  'packages/mission-ui/src/contract/spec-kit.types.generated.ts',
  'packages/mission-shell/src/contract/spec-kit.generated.ts',
  'packages/mission-shell/src/contract/spec-kit-port.ts',
  'packages/mission-shell/src/client/spec-kit/',
  'crates/studio-core/src/spec_kit.rs',
  'crates/studio-core/tests/spec_kit_wire.rs',
]);

/** Whether the root-relative path `rel` (`/` separators) falls under the R18 exception. */
function isSpecKitUpstreamPath(rel) {
  return SPEC_KIT_UPSTREAM_TERM_PATHS.some((entry) => (entry.endsWith('/') ? rel.startsWith(entry) : rel === entry));
}

const SOURCE_EXTENSIONS = new Set(['.ts', '.mts', '.cts', '.js', '.mjs', '.cjs', '.css', '.json', '.md', '.svelte']);
/** Directories never walked: dependencies everywhere, and Cargo build output under crates/ (F-48). */
const PACKAGE_SKIPPED_DIRS = new Set(['node_modules']);
const CRATE_SKIPPED_DIRS = new Set(['node_modules', 'target']);

/** Lines of `text` that contain the forbidden word, as `{ line, text }` (1-based line numbers). */
export function findForbidden(text) {
  const found = [];
  text.split('\n').forEach((content, index) => {
    if (FORBIDDEN.test(content)) found.push({ line: index + 1, text: content.trim() });
  });
  return found;
}

function* walk(dir, skipped = PACKAGE_SKIPPED_DIRS) {
  for (const entry of readdirSync(dir)) {
    if (skipped.has(entry)) continue;
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) yield* walk(path, skipped);
    else yield path;
  }
}

/**
 * The files the rule covers under `root`: every source file of `packages/*\/src` (Svelte components included), every `.rs`
 * file under a `src` or `tests` directory of `crates/` (F-48; `target/` is skipped), plus the quickstart.
 */
export function scannedFiles(root) {
  const files = [];
  const packages = join(root, 'packages');
  for (const name of readdirSync(packages)) {
    const src = join(packages, name, 'src');
    try {
      if (!statSync(src).isDirectory()) continue;
    } catch {
      continue;
    }
    for (const file of walk(src)) {
      const dot = file.lastIndexOf('.');
      if (SOURCE_EXTENSIONS.has(file.slice(dot))) files.push(file);
    }
  }
  const crates = join(root, 'crates');
  let hasCrates = false;
  try {
    hasCrates = statSync(crates).isDirectory();
  } catch {
    // A tree without crates/ has no Rust sources to scan.
  }
  if (hasCrates) {
    for (const file of walk(crates, CRATE_SKIPPED_DIRS)) {
      const segments = relative(crates, file).split(sep);
      if (file.endsWith('.rs') && segments.slice(0, -1).some((s) => s === 'src' || s === 'tests')) files.push(file);
    }
  }
  try {
    statSync(join(root, QUICKSTART));
    files.push(join(root, QUICKSTART));
  } catch {
    // A tree without the mission directory has no quickstart to scan.
  }
  return files;
}

/** Every finding under `root` as `{ file, line, text }` with `file` relative to `root`. */
export function scan(root) {
  const findings = [];
  for (const file of scannedFiles(root)) {
    if (isSpecKitUpstreamPath(relative(root, file).split(sep).join('/'))) continue;
    for (const hit of findForbidden(readFileSync(file, 'utf8'))) {
      findings.push({ file: relative(root, file), ...hit });
    }
  }
  return findings;
}

const here = dirname(fileURLToPath(import.meta.url));
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(here, '..');
  const findings = scan(root);
  for (const hit of findings) console.error(`terminology: ${hit.file}:${hit.line}: "feature" (use "mission"): ${hit.text}`);
  console.log(`terminology: ${scannedFiles(root).length} file(s) scanned, ${findings.length} finding(s)`);
  process.exit(findings.length === 0 ? 0 : 1);
}
