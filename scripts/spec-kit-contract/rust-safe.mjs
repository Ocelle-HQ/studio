// The construct check (research R9, FR-005): the schema may use only what the Rust structs express without custom code.
// Scaffold: the exported signatures only, no behaviour.
import { fileURLToPath } from 'node:url';

/** The construct problems of one JSON schema: `{ check, rule, file, pointer, message }[]`. */
export function rustSafeProblems(schema, { file = '', pointer = '' } = {}) {
  void [schema, file, pointer];
  return [];
}

/** The construct problems of a dereferenced OpenAPI bundle (every component schema). */
export function bundleConstructProblems(bundle, { file = '' } = {}) {
  void [bundle, file];
  return [];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = 0;
