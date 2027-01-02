// manifest gate (FR-011): for each package of scripts/manifest-packages.mjs, regenerate the custom-elements manifest to a
// temp dir, require byte equality with the committed file, then assert the screen contract on the manifest and on the
// element source (every dispatchEvent is `new CustomEvent('<string literal>', ...)`).
// Known limitations (a source scan cannot be complete; recorded after the final fix round):
//  - Events dispatched by code outside packages/*/src, or from .d.ts files, are not seen.
//  - `class X extends Event` / `extends CustomEvent` subclasses and Event factories in other packages
//    are not followed (only `new Event` and `CustomEvent` references in packages/*/src are flagged).
//  - Events created by other constructors (MessageEvent, KeyboardEvent, ...) and dispatched directly are not
//    declared events; only Event/CustomEvent are policed.
//  - A @fires JSDoc tag with no matching dispatch is accepted (the analyzer declares it).
// The required `status` property applies to SCREENS only: a module under packages/*/src/screens/ (the analyzer globs cover it), or one whose source
// carries a `@screen` JSDoc line (scripts/manifest-screen.mjs). sk-mission-sample is marked `@screen`, so the sample
// template stays covered; reusable widgets under src/elements/ are not forced to carry a view state.
// The packages and the rules on their manifests are in scripts/manifest-packages.mjs, the literal-dispatch rule is in
// scripts/manifest-rules.mjs; both are side-effect free, so a test imports them.
// Sees untracked files: sources are listed with `git ls-files --cached --others --exclude-standard`.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PACKAGES, dispatchProblems, driftProblems, eventNames, manifestProblems } from './manifest-packages.mjs';
import { scanDispatches } from './manifest-rules.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const failures = [];

function regenerate(pkg) {
  const dir = mkdtempSync(join(tmpdir(), 'cem-'));
  try {
    execFileSync(
      'pnpm',
      ['--filter', pkg.name, 'exec', 'cem', 'analyze', '--config', 'custom-elements-manifest.config.mjs', '--outdir', relative(join(root, pkg.dir), dir)],
      { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] },
    );
    return readFileSync(join(dir, 'custom-elements.json'), 'utf8');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function listedFiles() {
  const out = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '--', 'packages'], {
    cwd: root,
    encoding: 'utf8',
  });
  return out.split('\n').filter((f) => /^packages\/[^/]+\/src\/.+/.test(f) && !f.endsWith('.d.ts'));
}

const SOURCE_EXT = /\.(ts|mts|cts|tsx|js|mjs|cjs|jsx)$/;

const declared = new Map();
for (const pkg of PACKAGES) {
  const committed = readFileSync(join(root, pkg.dir, 'custom-elements.json'), 'utf8');
  const fresh = regenerate(pkg);
  const manifest = JSON.parse(fresh);
  failures.push(...driftProblems(pkg, committed, fresh));
  failures.push(...manifestProblems(pkg, manifest, (path) => readFileSync(join(root, pkg.dir, path), 'utf8')));
  declared.set(pkg.dir, eventNames(manifest));
}

for (const file of listedFiles()) {
  if (!SOURCE_EXT.test(file)) continue;
  if (!file.endsWith('.ts')) {
    failures.push(`${file}: element packages are TypeScript only (.ts); other source extensions are not analysed`);
    continue;
  }
  const { names, problems } = scanDispatches(file, readFileSync(join(root, file), 'utf8'));
  failures.push(...problems, ...dispatchProblems(names.map((sent) => ({ file, ...sent })), declared));
}

if (failures.length > 0) {
  console.error(failures.join('\n'));
  console.error(`manifest gate: ${failures.length} problem(s)`);
  process.exit(1);
}
console.log('manifest gate: ok');
