// The settings surface of @moes-media/mission-shell/shell (mission 030 plan D12; FR-009, FR-010, SC-003). The ./shell
// entry loads Svelte components, which the Node project cannot import, so src/shell.ts is read as text and each value is
// imported from its own module. Guards: the pre-existing ShellHost members and safe* wrappers keep their signatures, no
// mount path references a settings entry point, no decision module mentions the host label (FR-009), and no phase 4
// shell source spells a settings literal (plan § Constraints, data-driven rule; the gate itself does not check the
// settings vocabulary, architecture note ARCH-013, so this test does).
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as settings from '@moes-media/mission-ui/src/contract/settings/index';
import { createLateResults } from '../../src/core/late-results';
import {
  safeApplyPreferencesPatch,
  safeBrowseExecutable,
  safeCapabilities,
  safeReadPreferences,
  safeReadToolInventory,
  safeRescanTools,
  safeTestTool,
} from '../../src/settings/host-settings';

const ROOT = new URL('../../../../', import.meta.url);
const SHELL = new URL('packages/mission-shell/', ROOT);
const SRC = new URL('src/', SHELL);
const read = (url: URL): string => readFileSync(url, 'utf8');

/** The names `src/shell.ts` exported before mission 030, with the module each comes from. */
const PRE_EXISTING: Record<string, string> = {
  MissionShell: './ui/MissionShell.svelte',
  mountShell: './ui/mount',
  MountedShell: './ui/mount',
  formatRoute: './core/routes',
  parseRoute: './core/routes',
  Destination: './core/routes',
  ShellMode: './core/routes',
  ShellHost: './core/host',
  ShellScheduler: './core/scheduler',
  ShellCopyOverrides: './core/connection',
  ShellOptions: './ui/options',
};

const HOST_SETTINGS = './settings/host-settings';
const LATE_RESULTS = './core/late-results';
const DEEP_PATH = '@moes-media/mission-ui/src/contract/settings/index';

/** The plan D12 values, each with its module. */
const D12_VALUES: Record<string, string> = {
  safeCapabilities: HOST_SETTINGS,
  safeReadPreferences: HOST_SETTINGS,
  safeApplyPreferencesPatch: HOST_SETTINGS,
  safeReadToolInventory: HOST_SETTINGS,
  safeTestTool: HOST_SETTINGS,
  safeBrowseExecutable: HOST_SETTINGS,
  safeRescanTools: HOST_SETTINGS,
  createLateResults: LATE_RESULTS,
};

/** The plan D12 types, each with its module. */
const D12_TYPES: Record<string, string> = {
  SettingsResult: DEEP_PATH,
  RequestEnvelope: DEEP_PATH,
  PatchDetail: DEEP_PATH,
  TestToolRequest: DEEP_PATH,
  BrowseRequest: DEEP_PATH,
  CapabilitySet: DEEP_PATH,
  LateResults: LATE_RESULTS,
};

/** Every name `src/shell.ts` re-exports, with its module and whether the clause is type-only. */
function shellExports(): Map<string, { from: string; typeOnly: boolean }> {
  const text = read(new URL('shell.ts', SRC));
  const names = new Map<string, { from: string; typeOnly: boolean }>();
  for (const match of text.matchAll(/export\s+(type\s+)?\{([^}]*)\}\s*from\s*'([^']+)'/g)) {
    const typeOnly = match[1] !== undefined;
    const from = match[3] ?? '';
    for (const part of (match[2] ?? '').split(',')) {
      const clause = part.trim();
      if (clause === '') continue;
      const itemType = clause.startsWith('type ');
      const exported = clause.replace(/^type\s+/, '').split(/\s+as\s+/).pop() ?? '';
      expect(names.has(exported), `${exported} is exported once`).toBe(false);
      names.set(exported, { from, typeOnly: typeOnly || itemType });
    }
  }
  return names;
}

describe('settings surface: src/shell.ts re-exports exactly the plan D12 names', () => {
  it('pins the names, their modules and type-only clauses for the types', () => {
    const names = shellExports();
    const expected = { ...PRE_EXISTING, ...D12_VALUES, ...D12_TYPES };
    expect([...names.keys()].sort()).toEqual(Object.keys(expected).sort());
    for (const [name, from] of Object.entries(D12_VALUES)) {
      expect(names.get(name), name).toEqual({ from, typeOnly: false });
    }
    for (const [name, from] of Object.entries(D12_TYPES)) {
      expect(names.get(name), name).toEqual({ from, typeOnly: true });
    }
    for (const [name, from] of Object.entries(PRE_EXISTING)) {
      expect(names.get(name)?.from, name).toBe(from);
    }
  });

  it('each value is a function of its module', () => {
    const values: Record<string, unknown> = {
      safeCapabilities,
      safeReadPreferences,
      safeApplyPreferencesPatch,
      safeReadToolInventory,
      safeTestTool,
      safeBrowseExecutable,
      safeRescanTools,
      createLateResults,
    };
    expect(Object.keys(values).sort()).toEqual(Object.keys(D12_VALUES).sort());
    for (const [name, value] of Object.entries(values)) expect(typeof value, name).toBe('function');
  });
});

// ---- Guards (not part of the red claim) ---------------------------------------------------------------------------

/** The lines of src/core/host.ts that declared the pre-existing members and wrappers before mission 030. */
const PRE_EXISTING_SIGNATURES = [
  "  copyText?(text: string): Promise<'copied' | 'manual'>;",
  '  openExternalLink?(href: string): void;',
  '  listRecentProjects?(): Promise<ProjectEntry[]>;',
  '  openProject?(target: { key: string } | { location: string }): void;',
  '  listFolders?(location: string): Promise<{ location: string; folders: FolderEntry[] }>;',
  '  onWindowRefocus?(listener: () => void): () => void;',
  '  routeChanged?(route: string, change?: { readonly replace: boolean }): void;',
  "export async function safeCopyText(host: ShellHost, text: string): Promise<'copied' | 'manual'> {",
  'export function safeOpenExternalLink(host: ShellHost, href: string): void {',
  'export function safeOpenProject(host: ShellHost, target: { key: string } | { location: string }): void {',
  'export function safeRouteChanged(host: ShellHost, route: string, replace: boolean): void {',
  'export async function safeListRecentProjects(host: ShellHost): Promise<ProjectsListing> {',
  'export async function safeListFolders(host: ShellHost, location: string): Promise<FoldersListing> {',
  'export function safeOnWindowRefocus(host: ShellHost, listener: () => void): () => void {',
];

/** Every file under `dir` (recursively). */
function filesUnder(dir: URL): URL[] {
  return readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile())
    .map((entry) => new URL(`${entry.parentPath}/${entry.name}`, 'file://'));
}

const SETTINGS_REFERENCES = [
  ...Object.keys(D12_VALUES),
  'host-settings',
  'late-results',
  'settings-fixture',
  'contract/settings',
];

describe('settings surface: guards', () => {
  it('SC-003: the pre-existing ShellHost members and safe* wrappers keep their signatures', () => {
    const lines = read(new URL('core/host.ts', SRC)).split('\n');
    for (const signature of PRE_EXISTING_SIGNATURES) expect(lines, signature).toContain(signature);
  });

  it('SC-003 (mount half): no Shell.svelte, src/ui/** or src/controller/** source references a settings entry point', () => {
    const files = [new URL('Shell.svelte', SRC), ...filesUnder(new URL('ui/', SRC)), ...filesUnder(new URL('controller/', SRC))];
    expect(files.length, 'the scan reaches the mount path').toBeGreaterThan(10);
    const hits = files.flatMap((file) => {
      const text = read(file);
      return SETTINGS_REFERENCES.filter((name) => text.includes(name)).map((name) => `${file.pathname}: ${name}`);
    });
    expect(hits).toEqual([]);
  });

  it('FR-009: host-settings.ts, late-results.ts and mission-ui rules.ts never mention the host label', () => {
    for (const path of [
      'packages/mission-shell/src/settings/host-settings.ts',
      'packages/mission-shell/src/core/late-results.ts',
      'packages/mission-ui/src/contract/settings/rules.ts',
    ]) {
      expect(read(new URL(path, ROOT)), path).not.toMatch(/hostLabel/i);
    }
  });
});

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

describe('settings surface: no phase 4 shell source spells a settings literal (ARCH-013)', () => {
  it('the vocabulary is collected from the constants module', () => {
    const words = settingsVocabulary();
    for (const word of ['settings.read', 'tools.edit-path', 'capability-missing', 'not-available', 'host-failed', 'readPreferences', 'project', 'git']) {
      expect(words.has(word), word).toBe(true);
    }
  });

  it('the scanner sees quoted and template literals and skips comments', () => {
    expect(stringLiterals("// 'a'\n/* \"b\" */ const x = 'c' + \"d\" + `e${f}g`;")).toEqual(['c', 'd', 'e', 'g']);
  });

  it.each([
    'src/core/host.ts',
    'src/core/late-results.ts',
    'src/settings/host-settings.ts',
    'src/client/settings-fixture.ts',
    'src/shell.ts',
    'src/testing.ts',
  ])('%s spells no settings literal', (path) => {
    const words = settingsVocabulary();
    const spelled = stringLiterals(read(new URL(path, SHELL))).filter((literal) => words.has(literal));
    expect(spelled).toEqual([]);
  });
});
