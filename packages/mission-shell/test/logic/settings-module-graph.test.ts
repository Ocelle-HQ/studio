// The runtime module graph of the settings session (029 T006; research R1, R2): walked from src/settings/session.ts
// and src/client/settings-controllable.ts along runtime edges only (`import type`, `export type` and type-only
// specifiers are erased at compile time and skipped). The session reads capabilities through 030's guarded entry point
// and the section table, reaches mission-ui only through the deep contract path, and reaches no src/ui/** module, no
// Svelte file, no elements/ module, no lit and no @spec-kitty/* package. Planted sources prove the walk skips a
// type-only edge and follows a runtime one.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as settings from '@moes-media/mission-ui/src/contract/settings/index';

const ROOT = new URL('../../../../', import.meta.url);
const SHELL_SRC = new URL('packages/mission-shell/src/', ROOT);
const UI_SRC = new URL('packages/mission-ui/src/', ROOT);
const CONTRACT = new URL('contract/settings/', UI_SRC);

/** The runtime specifiers of a TypeScript source: type-only declarations and specifiers are skipped. */
function runtimeSpecifiers(text: string): string[] {
  const found: string[] = [];
  const clause = /(?:^|[;\n])\s*(import|export)\s+(type\s+)?((?:\{[^}]*\}|\*(?:\s+as\s+\w+)?|\w+)(?:\s*,\s*(?:\{[^}]*\}|\*\s+as\s+\w+))?)\s+from\s+['"]([^'"]+)['"]/g;
  for (const match of text.matchAll(clause)) {
    const typeOnly = match[2] !== undefined;
    const names = match[3] ?? '';
    const specifier = match[4] ?? '';
    if (typeOnly) continue;
    const braces = /\{([^}]*)\}/.exec(names);
    const outside = names.replace(/\{[^}]*\}/, '').replace(/,/g, '').trim();
    if (braces !== null && outside === '') {
      const items = (braces[1] ?? '').split(',').map((item) => item.trim()).filter((item) => item !== '');
      // `import { type A, type B } from` is erased; `import {} from` still loads the module.
      if (items.length > 0 && items.every((item) => item.startsWith('type '))) continue;
    }
    found.push(specifier);
  }
  for (const match of text.matchAll(/(?:^|[;\n])\s*import\s+['"]([^'"]+)['"]/g)) found.push(match[1] ?? '');
  for (const match of text.matchAll(/\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g)) found.push(match[1] ?? '');
  return found;
}

const DEEP_PREFIX = '@moes-media/mission-ui/src/';

/** The file a specifier names, or the bare specifier itself. */
function resolve(specifier: string, from: URL, exists: (url: URL) => boolean): URL | string {
  let target: URL;
  if (specifier.startsWith('.')) target = new URL(specifier, from);
  else if (specifier.startsWith(DEEP_PREFIX)) target = new URL(specifier.slice(DEEP_PREFIX.length), UI_SRC);
  else return specifier;
  const href = target.href.replace(/\.js$/, '');
  for (const candidate of [href, `${href}.ts`, `${href}/index.ts`]) {
    const url = new URL(candidate);
    if ((candidate.endsWith('.ts') || candidate.endsWith('.svelte') || candidate.endsWith('.json')) && exists(url)) return url;
  }
  return new URL(`${href}.ts`);
}

interface Walk {
  readonly files: Set<string>;
  readonly bare: Set<string>;
  /** Every runtime edge whose specifier is the deep mission-ui path, as `specifier`. */
  readonly deep: Set<string>;
}

function walk(starts: readonly URL[], read: (url: URL) => string, exists: (url: URL) => boolean): Walk {
  const files = new Set<string>();
  const bare = new Set<string>();
  const deep = new Set<string>();
  const pending = [...starts];
  while (pending.length > 0) {
    const file = pending.pop();
    if (file === undefined || files.has(file.href)) continue;
    files.add(file.href);
    if (!file.href.endsWith('.ts')) continue;
    for (const specifier of runtimeSpecifiers(read(file))) {
      if (specifier.startsWith(DEEP_PREFIX)) deep.add(specifier);
      const target = resolve(specifier, file, exists);
      if (typeof target === 'string') bare.add(target);
      else pending.push(target);
    }
  }
  return { files, bare, deep };
}

const disk = { read: (url: URL): string => readFileSync(url, 'utf8'), exists: (url: URL): boolean => existsSync(url) };

describe('settings module graph (research R1, R2)', () => {
  it('the walk skips type-only edges and follows runtime ones (planted), then the session graph holds', () => {
    // Planted control: one type-only edge to an elements/ module of each form, one runtime edge.
    const planted = new Map<string, string>([
      [
        'file:///plant/a.ts',
        [
          "import type { X } from './elements/x';",
          "import { type Y, type Z } from './elements/y';",
          "export type { Q } from './elements/q';",
          "import { run, type R } from './runtime';",
          "import './side-effect';",
        ].join('\n'),
      ],
      ['file:///plant/runtime.ts', "export { done } from './elements/reached';"],
      ['file:///plant/side-effect.ts', ''],
      ['file:///plant/elements/reached.ts', "import { html } from 'lit';"],
    ]);
    const plant = walk(
      [new URL('file:///plant/a.ts')],
      (url) => planted.get(url.href) ?? '',
      (url) => planted.has(url.href),
    );
    expect([...plant.files].sort()).toEqual([
      'file:///plant/a.ts',
      'file:///plant/elements/reached.ts',
      'file:///plant/runtime.ts',
      'file:///plant/side-effect.ts',
    ]);
    expect([...plant.bare]).toEqual(['lit']);

    // The real graph from the session and the controllable host.
    const graph = walk([new URL('settings/session.ts', SHELL_SRC), new URL('client/settings-controllable.ts', SHELL_SRC)], disk.read, disk.exists);
    const shellFiles = [...graph.files].filter((href) => href.startsWith(SHELL_SRC.href)).map((href) => href.slice(SHELL_SRC.href.length));
    const uiFiles = [...graph.files].filter((href) => href.startsWith(UI_SRC.href));
    // The session reads capabilities through 030's guarded entry point and offers sections from the table.
    expect(shellFiles).toContain('settings/host-settings.ts');
    expect(shellFiles).toContain('settings/sections.ts');
    expect(shellFiles.filter((file) => file.startsWith('ui/') || file.endsWith('.svelte'))).toEqual([]);
    // mission-ui only through the deep contract path, and only the contract modules.
    expect([...graph.deep]).toEqual(['@moes-media/mission-ui/src/contract/settings/index']);
    expect(uiFiles.filter((href) => !href.startsWith(CONTRACT.href))).toEqual([]);
    // Exactly the contract's runtime modules: `export type * from './types.js'` is erased, so types.ts is not reached.
    expect(uiFiles.map((href) => href.slice(CONTRACT.href.length)).sort()).toEqual(['canonical.ts', 'constants.ts', 'decode.ts', 'index.ts', 'rules.ts', 'validate.ts']);
    expect([...graph.bare].filter((s) => s === 'lit' || s.startsWith('lit/') || s.startsWith('@spec-kitty/') || s.startsWith('@moes-media/mission-ui') || s === 'svelte' || s.startsWith('svelte/'))).toEqual([]);
    expect([...graph.files].filter((href) => href.includes('/elements/'))).toEqual([]);
  });
});

// ---- The External tools modules (029 T030; research R1, R2, R7; data-model "Where types live") ----

const VIEW_TYPES = '@moes-media/mission-ui/src/logic/external-tools-types';

/** The specifiers of the type-only import and export declarations of a TypeScript source. */
function typeOnlySpecifiers(text: string): string[] {
  return [...text.matchAll(/(?:^|[;\n])\s*(?:import|export)\s+type\s+[^;]*?\s+from\s+['"]([^'"]+)['"]/g)].map((match) => match[1] ?? '');
}

describe('settings module graph: the External tools modules', () => {
  it('the session reaches external-tools.ts, subjects.ts and the late-result helper at runtime, and the view types never', () => {
    const graph = walk([new URL('settings/session.ts', SHELL_SRC)], disk.read, disk.exists);
    const shellFiles = [...graph.files].filter((href) => href.startsWith(SHELL_SRC.href)).map((href) => href.slice(SHELL_SRC.href.length));
    expect(shellFiles).toContain('settings/external-tools.ts');
    expect(shellFiles).toContain('settings/subjects.ts');
    expect(shellFiles).toContain('core/late-results.ts');
    expect(shellFiles.filter((file) => file.startsWith('ui/') || file.startsWith('controller/') || file.endsWith('.svelte'))).toEqual([]);
    expect([...graph.files].filter((href) => href.includes('/logic/'))).toEqual([]);
    expect([...graph.deep]).toEqual(['@moes-media/mission-ui/src/contract/settings/index']);
    expect([...graph.files].filter((href) => href.includes('/elements/'))).toEqual([]);
  });

  it('the view types are reached type-only by their deep path, from the session and from the controller', () => {
    for (const path of ['settings/external-tools.ts', 'settings/session.ts', 'controller/settings-port.ts', 'controller/snapshot.ts']) {
      const text = disk.read(new URL(path, SHELL_SRC));
      expect(typeOnlySpecifiers(text), path).toContain(VIEW_TYPES);
      expect(runtimeSpecifiers(text).filter((specifier) => specifier.startsWith('@moes-media/mission-ui') && !specifier.endsWith('/contract/settings/index')), path).toEqual([]);
    }
    // The types module itself has no runtime edge: it reaches the contract vocabulary by type only.
    const types = disk.read(new URL('logic/external-tools-types.ts', UI_SRC));
    expect(runtimeSpecifiers(types)).toEqual([]);
    expect(typeOnlySpecifiers(types)).toEqual(['../contract/settings/index.js']);
  });
});

// ---- Settings literals only from mission-ui's contract/settings/ (plan Constraints; architecture note ARCH-002 of
// phase 3). The data-driven gate does not check the settings vocabulary and 030's surface scan lists its own files, so
// this 029-owned scan covers the External tools modules. The allow-list holds this mission's own view words that
// coincide with 030 words (data-model RowFailure.kind, RowState.pending, SavedLocations, ScreenNotice.kind). ----

/** Every string value (and object key) held by the non-function exports of the settings constants. */
function settingsVocabulary(): Set<string> {
  const words = new Set<string>();
  const collect = (value: unknown): void => {
    if (typeof value === 'string') words.add(value);
    else if (Array.isArray(value)) value.forEach(collect);
    else if (typeof value === 'object' && value !== null) {
      for (const [key, inner] of Object.entries(value)) {
        words.add(key);
        collect(inner);
      }
    }
  };
  for (const value of Object.values(settings)) if (typeof value !== 'function') collect(value);
  return words;
}

/** The string literals of a TypeScript source (quoted and template text), comments excluded. */
function stringLiterals(text: string): string[] {
  const literals: string[] = [];
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    const next = text[i + 1];
    if (c === '/' && next === '/') {
      i = text.indexOf('\n', i);
      if (i < 0) break;
    } else if (c === '/' && next === '*') {
      i = text.indexOf('*/', i + 2) + 2;
      if (i < 2) break;
    } else if (c === "'" || c === '"' || c === '`') {
      let j = i + 1;
      let value = '';
      while (j < text.length && text[j] !== c) {
        if (text[j] === '\\') {
          value += text[j + 1] ?? '';
          j += 2;
        } else if (c === '`' && text[j] === '$' && text[j + 1] === '{') {
          literals.push(value);
          value = '';
          j = text.indexOf('}', j) + 1;
        } else {
          value += text[j];
          j += 1;
        }
      }
      literals.push(value);
      i = j + 1;
    } else {
      i += 1;
    }
  }
  return literals;
}

/** This mission's own view vocabulary that coincides with 030 words. */
const VIEW_WORDS: ReadonlySet<string> = new Set(['test', 'browse', 'unknown', 'kind']);

/** The settings literals a source spells, the allow-listed view words excepted. */
const spelledSettingsLiterals = (text: string, words: ReadonlySet<string>): string[] =>
  stringLiterals(text).filter((literal) => words.has(literal) && !VIEW_WORDS.has(literal));

describe('settings literals: the External tools modules spell none (plan Constraints)', () => {
  it('the scan finds a planted settings literal and passes the allow-listed view words (positive control)', () => {
    const words = settingsVocabulary();
    for (const word of ['tools.observe', 'capability-missing', 'not-available', 'test', 'browse', 'unknown', 'kind']) expect(words.has(word), word).toBe(true);
    const planted = [
      "// 'tools.scan' in a comment is not spelled",
      "const capability = 'tools.observe';",
      'const code = `capability-missing`;',
      "const row = { kind: 'test', pending: 'browse', saved: 'unknown' };",
    ].join('\n');
    expect(spelledSettingsLiterals(planted, words)).toEqual(['tools.observe', 'capability-missing']);
  });

  it.each(['settings/external-tools.ts', 'settings/subjects.ts', 'settings/session.ts', 'controller/settings-port.ts'])(
    '%s spells no settings literal',
    (path) => {
      expect(spelledSettingsLiterals(disk.read(new URL(path, SHELL_SRC)), settingsVocabulary())).toEqual([]);
    },
  );
});

// ---- The External tools screen's pure modules in mission-ui (029 T040; research R1, R7; contracts/external-tools-
// screen.md § Events). The row model and the copy table are Node-importable by their file paths: their runtime graph
// is the two modules and 030's contract runtime modules, reached by a relative path, with no lit, no Ocelle, no DOM
// module and no element. The row model builds every intent detail from 030's constants and decides controls with 030's
// rules; the copy table takes the viewing impact from 030's rules. Neither spells an intent name, a capability, a scope
// or the location field's parts; the copy table names no tool id (the Spec Kit CLI is 030's constant). ----

const LOGIC = new URL('logic/', UI_SRC);

describe('settings module graph: the External tools logic modules in mission-ui', () => {
  it.each(['external-tools-row.ts', 'external-tools-copy.ts'])('%s reaches only itself and 030’s contract runtime modules', (file) => {
    const graph = walk([new URL(file, LOGIC)], disk.read, disk.exists);
    const reached = [...graph.files].filter((href) => href !== new URL(file, LOGIC).href);
    expect(reached.filter((href) => !href.startsWith(CONTRACT.href))).toEqual([]);
    expect([...graph.bare]).toEqual([]);
    expect([...graph.deep]).toEqual([]);
    expect([...graph.files].filter((href) => href.includes('/elements/'))).toEqual([]);
  });

  it('the row model reaches 030’s constants and rules at runtime (intent details, offerAction)', () => {
    const graph = walk([new URL('external-tools-row.ts', LOGIC)], disk.read, disk.exists);
    const contract = [...graph.files].filter((href) => href.startsWith(CONTRACT.href)).map((href) => href.slice(CONTRACT.href.length));
    expect(contract).toContain('constants.ts');
    expect(contract).toContain('rules.ts');
  });

  it('the copy table reaches 030’s rules at runtime (viewingImpact)', () => {
    const graph = walk([new URL('external-tools-copy.ts', LOGIC)], disk.read, disk.exists);
    const contract = [...graph.files].filter((href) => href.startsWith(CONTRACT.href)).map((href) => href.slice(CONTRACT.href.length));
    expect(contract).toContain('rules.ts');
  });

  it('neither spells an intent name, a capability, a scope or the location field parts; the copy table no tool id', () => {
    const shared = new Set<string>([...settings.INTENT_NAMES, ...settings.CAPABILITIES, ...settings.SCOPES, settings.LOCATION_FIELD_PREFIX, settings.LOCATION_FIELD_SUFFIX]);
    const row = stringLiterals(disk.read(new URL('external-tools-row.ts', LOGIC)));
    const copy = stringLiterals(disk.read(new URL('external-tools-copy.ts', LOGIC)));
    expect(row.filter((literal) => shared.has(literal))).toEqual([]);
    expect(copy.filter((literal) => shared.has(literal) || (settings.TOOL_IDS as readonly string[]).includes(literal))).toEqual([]);
    // Positive control: the scan sees a planted intent name and tool id.
    expect(stringLiterals("const a = 'studio-tool-test'; const b = `specify`;").filter((literal) => shared.has(literal) || literal === 'specify')).toEqual(['studio-tool-test', 'specify']);
  });
});
