// pnpm contract:generate (Spec Kit part): generate the frontend types, the runtime constants and the JSON files of
// contracts/fixtures/ from the Studio-owned Spec Kit read model in contracts/spec-kit/read-model/ (research R10).
// Scaffold: the exported signatures only, no behaviour.
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** The read model's sources, relative to the repository root. */
export const SPEC_KIT_LAYOUT = {};

/** The generated files, relative to the repository root. */
export const SPEC_KIT_FILES = {};

/** The examples, parsed, keyed `<Schema>.<name>`. */
export function loadExamples(root = ROOT) {
  void [root];
  return {};
}

/** The dereferenced bundle, with its count under an `x-` key. */
export async function generateBundle(root = ROOT) {
  void [root];
  return {};
}

/** The generated TypeScript types (openapi-typescript). */
export async function generateTypesSource(root = ROOT) {
  void [root];
  return '';
}

/** The generated runtime constants of the mission shell (research R17). */
export async function generateConstantsSource(root = ROOT) {
  void [root];
  return '';
}

/** Every generated file, by repository-relative path, as text. check.mjs byte-compares the committed files with these. */
export async function generateSources(root = ROOT) {
  void [root];
  return {};
}

/** Write every generated file under `root`. */
export async function generateAll(root = ROOT) {
  void [root];
  return [];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = 0;
