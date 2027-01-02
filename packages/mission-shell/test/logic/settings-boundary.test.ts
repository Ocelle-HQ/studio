// The settings fixture boundary (FR-007; mission 030 plan D12). The settings fixtures of contracts/studio/settings/fixtures
// are reachable only through the ./testing entry, by way of src/client/settings-fixture.ts. This test walks imports
// transitively from an entry file, JSON imports included, and has a positive control: the walk from src/testing.ts must
// reach the fixtures, and only through settings-fixture.ts, so a walker that finds nothing cannot pass the guard.
// The lint half of the boundary is eslint.config.mjs (SHELL_BOUNDARY_PATTERNS).
import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const ROOT = new URL('../../../../', import.meta.url);
const SHELL_SRC = new URL('packages/mission-shell/src/', ROOT);
const UI_ROOT = new URL('packages/mission-ui/', ROOT);
const FIXTURES = new URL('contracts/studio/settings/fixtures/', ROOT);
const SETTINGS_FIXTURE_MODULE = new URL('client/settings-fixture.ts', SHELL_SRC);

const SPECIFIER = /(?:\bfrom\s*|\bimport\s*\(?\s*)['"]([^'"]+)['"]/g;

const isFile = (url: URL): boolean => existsSync(url) && statSync(url).isFile();

/** The file a specifier names, by the bundler's rules for this repository, or undefined (a bare package elsewhere). */
function resolve(specifier: string, from: URL): URL | undefined {
  let base: URL;
  if (specifier.startsWith('.')) base = new URL(specifier, from);
  else if (specifier === '@moes-media/mission-ui') base = new URL('src/index.ts', UI_ROOT);
  else if (specifier.startsWith('@moes-media/mission-ui/')) base = new URL(specifier.slice('@moes-media/mission-ui/'.length), UI_ROOT);
  else if (specifier === '@moes-media/mission-shell') base = new URL('index.ts', SHELL_SRC);
  else if (specifier.startsWith('@moes-media/mission-shell/')) base = new URL(`${specifier.slice('@moes-media/mission-shell/'.length)}.ts`, SHELL_SRC);
  else return undefined;
  const href = base.href;
  const candidates = [href, href.replace(/\.js$/, '.ts'), `${href}.ts`, `${href}.svelte.ts`, `${href}/index.ts`];
  for (const candidate of candidates) {
    const url = new URL(candidate);
    if (isFile(url)) return url;
  }
  return undefined;
}

/** Every file reachable from `entry` by import, export-from and dynamic import, never entering a file in `skip`. */
function walk(entry: URL, skip: readonly URL[] = []): Set<string> {
  const skipped = new Set(skip.map((url) => url.href));
  const reached = new Set<string>();
  const pending = [entry];
  while (pending.length > 0) {
    const file = pending.pop();
    if (file === undefined || reached.has(file.href) || skipped.has(file.href)) continue;
    reached.add(file.href);
    if (file.pathname.endsWith('.json')) continue;
    const text = readFileSync(file, 'utf8');
    for (const match of text.matchAll(SPECIFIER)) {
      const target = resolve(match[1] ?? '', file);
      if (target !== undefined) pending.push(target);
    }
  }
  return reached;
}

const fixturesIn = (reached: Set<string>): string[] => [...reached].filter((href) => href.startsWith(FIXTURES.href));

describe('settings boundary: the fixtures are reached only through ./testing (FR-007)', () => {
  it('positive control: src/testing.ts reaches contracts/studio/settings/fixtures through src/client/settings-fixture.ts', () => {
    const fromTesting = walk(new URL('testing.ts', SHELL_SRC));
    expect(fromTesting.has(SETTINGS_FIXTURE_MODULE.href), 'testing.ts reaches settings-fixture.ts').toBe(true);
    expect(fixturesIn(fromTesting).length, 'testing.ts reaches the settings fixture JSON').toBeGreaterThanOrEqual(3);
    expect(fixturesIn(fromTesting).every((href) => href.endsWith('.json'))).toBe(true);
    // Only through settings-fixture.ts: without it, the walk from testing.ts reaches no settings fixture.
    expect(fixturesIn(walk(new URL('testing.ts', SHELL_SRC), [SETTINGS_FIXTURE_MODULE]))).toEqual([]);
  });

  it.each([
    ['mission-shell src/index.ts', new URL('index.ts', SHELL_SRC)],
    ['mission-shell src/shell.ts', new URL('shell.ts', SHELL_SRC)],
    ['mission-ui src/index.ts', new URL('src/index.ts', UI_ROOT)],
  ])('guard: %s does not reach the settings fixtures', (_name, entry) => {
    const reached = walk(entry);
    expect(reached.size, 'the walk follows imports').toBeGreaterThan(3);
    expect(fixturesIn(reached)).toEqual([]);
    expect(reached.has(SETTINGS_FIXTURE_MODULE.href)).toBe(false);
  });
});
