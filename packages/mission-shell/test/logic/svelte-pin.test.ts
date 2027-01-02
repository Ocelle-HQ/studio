// Op 018 / triage 033 / #203: CODE-BOUNDARY-004 (the shell's svelte peer equals the workspace pin) in the Node
// `logic` project, so the required `Gate: mission-shell` job (`test:logic`) catches a drift that the dormant `unit`
// copy in `test/package.test.ts` did not. When the root svelte moves (for example Dependabot #165), mission-shell's
// peer pin and `pnpm-lock.yaml` must move with it.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';

interface Manifest {
  readonly dependencies?: Record<string, string>;
  readonly devDependencies?: Record<string, string>;
  readonly peerDependencies?: Record<string, string>;
}

interface LockDependency {
  readonly specifier?: string;
  readonly version?: string;
}

interface Lockfile {
  readonly importers?: Record<string, { readonly dependencies?: Record<string, LockDependency> }>;
  readonly packages?: Record<string, unknown>;
  readonly snapshots?: Record<string, unknown>;
}

function read(relative: string): string {
  return readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8');
}

const shell = JSON.parse(read('../../package.json')) as Manifest;
const root = JSON.parse(read('../../../../package.json')) as Manifest;
const storybook = JSON.parse(read('../../../../apps/storybook/package.json')) as Manifest;
const lock = parse(read('../../../../pnpm-lock.yaml')) as Lockfile;

const rootPin = root.devDependencies?.svelte;

/** Package name of a lockfile key such as `svelte@5.60.2(@typescript-eslint/types@8.75.0)` or `@scope/name@1.0.0`. */
function packageName(key: string): string {
  const bare = key.split('(')[0] ?? key;
  return bare.slice(0, bare.lastIndexOf('@'));
}

function svelteKeys(map: Record<string, unknown> | undefined): string[] {
  return Object.keys(map ?? {})
    .filter((key) => packageName(key) === 'svelte')
    .sort();
}

describe('svelte pin (CODE-BOUNDARY-004)', () => {
  it("mission-shell's svelte peer pin equals the root pin and is exact", () => {
    expect(rootPin, 'root devDependencies.svelte').toMatch(/^\d+\.\d+\.\d+$/);
    expect(shell.peerDependencies, 'mission-shell package.json has no peerDependencies').toBeDefined();
    const peer = shell.peerDependencies?.svelte;
    expect(peer, 'mission-shell peerDependencies.svelte').toMatch(/^\d+\.\d+\.\d+$/);
    expect(peer, 'mission-shell peerDependencies.svelte vs root devDependencies.svelte').toBe(rootPin);
  });

  it("the lockfile's packages/mission-shell importer links svelte at the root pin", () => {
    const importer = lock.importers?.['packages/mission-shell'];
    expect(importer, 'pnpm-lock.yaml has no packages/mission-shell importer').toBeDefined();
    const svelte = importer?.dependencies?.svelte;
    expect(svelte, 'packages/mission-shell importer has no svelte dependency').toBeDefined();
    expect(svelte?.specifier, 'packages/mission-shell importer svelte specifier').toBe(rootPin);
  });

  it('the lockfile holds exactly one svelte package, at the root pin', () => {
    expect(svelteKeys(lock.packages), 'svelte keys of pnpm-lock.yaml packages').toEqual([`svelte@${rootPin}`]);
    const snapshots = svelteKeys(lock.snapshots);
    expect(snapshots.length, 'pnpm-lock.yaml snapshots has no svelte entry').toBeGreaterThan(0);
    const stray = snapshots.filter((key) => key !== `svelte@${rootPin}` && !key.startsWith(`svelte@${rootPin}(`));
    expect(stray, 'svelte keys of pnpm-lock.yaml snapshots not at the root pin').toEqual([]);
  });

  it("apps/storybook's svelte equals the root pin (guard)", () => {
    expect(storybook.dependencies?.svelte, 'apps/storybook dependencies.svelte vs root pin').toBe(rootPin);
  });
});
