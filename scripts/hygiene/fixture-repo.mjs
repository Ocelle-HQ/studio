// Test support for the hygiene gate's end-to-end tests, shared by hygiene.test.mjs and dependabot-ignores.test.mjs.
// Not a test file: `node --test scripts/hygiene` loads index.js, which imports the test files only.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

// A throwaway git repository under os.tmpdir(): `files` maps repository paths to contents, all staged. The caller
// removes the directory.
export function repo(prefix, files) {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  const git = (...a) => execFileSync('git', a, { cwd: dir, stdio: 'ignore' });
  git('init', '-q');
  mkdirSync(join(dir, 'gates/plants'), { recursive: true });
  for (const [p, c] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, p)), { recursive: true });
    writeFileSync(join(dir, p), c);
  }
  git('add', '-A');
  return dir;
}
