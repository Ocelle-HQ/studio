// The packages whose element manifest the gate checks, and the rules of that check that need no TypeScript
// (specs/030-kiblet-rules-screens/contracts/manifest-check.md). scripts/check-manifest.mjs makes the manifests again and
// scans the sources. Plain Node, no dependencies.
import { isScreen } from './manifest-screen.mjs';

/** @typedef {{ dir: string, name: string, prefix: string }} ManifestPackage */

/** The packages with a manifest of their own, each with the prefix of its events. */
export const PACKAGES = Object.freeze([
  Object.freeze({ dir: 'packages/mission-ui', name: '@moes-media/mission-ui', prefix: 'sk-' }),
  Object.freeze({ dir: 'packages/studio-rules', name: '@ocelle/studio-rules', prefix: 'studio-' }),
]);

/**
 * The names of all events that a manifest declares.
 * @param {object} manifest the parsed custom-elements.json
 * @returns {Set<string>}
 */
export function eventNames(manifest) {
  const declarations = (manifest.modules ?? []).flatMap((mod) => mod.declarations ?? []);
  return new Set(declarations.flatMap((declaration) => declaration.events ?? []).map((event) => event.name));
}

/**
 * Rule 1: the committed manifest equals the one made again, byte for byte.
 * @param {ManifestPackage} pkg
 * @param {string} committed
 * @param {string} fresh
 * @returns {string[]} the problems
 */
export function driftProblems(pkg, committed, fresh) {
  if (committed === fresh) return [];
  const before = eventNames(JSON.parse(committed));
  const after = eventNames(JSON.parse(fresh));
  const file = `${pkg.dir}/custom-elements.json`;
  return [
    ...[...after].filter((name) => !before.has(name)).map((name) => `manifest drift: event '${name}' is in source but not in the committed manifest`),
    ...[...before].filter((name) => !after.has(name)).map((name) => `manifest drift: event '${name}' is in the committed manifest but not in source`),
    `manifest drift: ${file} differs from the regenerated output (run pnpm manifest:generate)`,
  ];
}

/**
 * Rules 2 and 3: the prefix of each event, and `status` on each screen.
 * @param {ManifestPackage} pkg
 * @param {object} manifest the parsed custom-elements.json
 * @param {(modulePath: string) => string} sourceOf the source of a module, by its path in the manifest
 * @returns {string[]} the problems
 */
export function manifestProblems(pkg, manifest, sourceOf) {
  const problems = [];
  for (const mod of manifest.modules ?? []) {
    for (const declaration of mod.declarations ?? []) {
      if (declaration.customElement !== true) continue;
      const hasStatus = (declaration.members ?? []).some((member) => member.kind === 'field' && member.name === 'status');
      if (isScreen(mod.path, sourceOf(mod.path)) && !hasStatus) problems.push(`${declaration.name}: screen-contract element must declare a 'status' property`);
      for (const { name } of declaration.events ?? []) {
        if (!name.startsWith(pkg.prefix) || name === pkg.prefix) problems.push(`${declaration.name}: event '${name}' must start with '${pkg.prefix}'`);
      }
    }
  }
  return problems;
}

/**
 * Rule 4: every event that a source sends is declared, in the manifest of its own package if that is listed, else in
 * mission-ui's.
 * @param {{ file: string, name: string, at: string }[]} dispatches what the scan of the sources found
 * @param {Map<string, Set<string>>} declared the declared names, by the `dir` of the package
 * @returns {string[]} the problems
 */
export function dispatchProblems(dispatches, declared) {
  return dispatches
    .filter(({ file, name }) => {
      const own = PACKAGES.find(({ dir }) => file.startsWith(`${dir}/`)) ?? PACKAGES[0];
      return !declared.get(own.dir)?.has(name);
    })
    .map(({ name, at }) => `${at}: event '${name}' is dispatched in source but not declared in the manifest`);
}
