// A stand-in for playwright-core's chromium.launch, copied into fixture repositories by the story runner's own tests
// (tooling/speckit/test, specs/032 T001): it starts no browser. It resolves the headless shell's executable through
// PLAYWRIGHT_BROWSERS_PATH and the revision its browsers.json pins, exactly where Playwright looks, and runs it with
// --version (a fixture cache holds a shell script there). The file `behaviour` next to it picks a failure: throw (a
// spawn error), hang (never returns), crash (the process is killed); anything else launches.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const read = (name, fallback) => {
  try {
    return readFileSync(join(here, name), 'utf8').trim();
  } catch {
    return fallback;
  }
};
const browsers = JSON.parse(read('browsers.json', '{"browsers":[]}')).browsers;
const revision = browsers.find((b) => b.name === 'chromium-headless-shell')?.revision;

export const chromium = {
  async launch() {
    const behaviour = read('behaviour', 'launch');
    const dir = join(process.env.PLAYWRIGHT_BROWSERS_PATH ?? '', `chromium_headless_shell-${revision}`);
    const exe = join(dir, 'chrome-headless-shell-linux64', 'chrome-headless-shell');
    if (!existsSync(exe)) throw new Error(`browserType.launch: Executable doesn't exist at ${exe}`);
    try {
      // Playwright's own marker write, whose errors it ignores (specs/032 R-07).
      writeFileSync(join(dir, 'DEPENDENCIES_VALIDATED'), '');
    } catch {
      // a read-only cache
    }
    if (behaviour === 'throw') throw new Error(`browserType.launch: spawn ${realpathSync(exe)} EAGAIN`);
    if (behaviour === 'hang') {
      globalThis.setInterval(() => {}, 1000);
      await new Promise(() => {});
    }
    if (behaviour === 'crash') process.kill(process.pid, 'SIGKILL');
    const r = spawnSync(exe, ['--version'], { encoding: 'utf8' });
    if (r.error) throw new Error(`browserType.launch: spawn ${realpathSync(exe)} ${r.error.code}`);
    if (r.status !== 0) throw new Error(`browserType.launch: ${realpathSync(exe)} exited ${r.status}`);
    const version = r.stdout.trim().split(/\s+/).pop();
    return {
      newPage: async () => ({ goto: async () => null }),
      version: () => version,
      close: async () => {},
    };
  },
};
