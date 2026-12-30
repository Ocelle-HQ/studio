// The browser tests' support (plan D7): starts the gallery's Vite server and a Chromium, opens a story, and checks what
// every test needs checked. Any page error, console error or failed step makes `visit` fail. Without a browser
// `startGallery` fails and says why; nothing is skipped.
//
//   const gallery = await startGallery();
//   await gallery.visit({ story: 'screen-reading' }, { width: 390 }, async (page) => { … });
//   await gallery.close();
/* global window, URLSearchParams */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import axe from 'axe-core';
import { createServer } from 'vite';

const CONFIG = fileURLToPath(new URL('../../gallery/vite.config.ts', import.meta.url));

/**
 * The browsers to try, in this order. One without a path is Playwright's own.
 * @returns {{ from: string, executablePath?: string }[]}
 */
export function browserCandidates(env = process.env) {
  const found = [];
  if (env.STUDIO_CHROMIUM) found.push({ from: 'STUDIO_CHROMIUM', executablePath: env.STUDIO_CHROMIUM });
  found.push({ from: 'Playwright' });
  if (env.PLAYWRIGHT_BROWSERS_PATH) {
    found.push({ from: 'PLAYWRIGHT_BROWSERS_PATH', executablePath: join(env.PLAYWRIGHT_BROWSERS_PATH, 'chromium') });
  }
  return found;
}

/** Starts the first browser that starts, and prints its version. */
export async function launchBrowser(candidates = browserCandidates()) {
  const reasons = [];
  for (const { from, executablePath } of candidates) {
    try {
      const browser = await chromium.launch(executablePath === undefined ? {} : { executablePath });
      console.log(`browser: Chromium ${browser.version()} (${from})`);
      return browser;
    } catch (error) {
      reasons.push(`${from}: ${error.message.split('\n')[0]}`);
    }
  }
  throw new Error(`No Chromium started, so no browser test can run. Name one in STUDIO_CHROMIUM. Tried:\n${reasons.join('\n')}`);
}

/** @typedef {{ story: string } | { selfTest: string } | null} Target one story, one self-test page, or the list */

/** Starts the server and the browser. `candidates` is for the test that no browser is a failure. */
export async function startGallery({ candidates } = {}) {
  const browser = await launchBrowser(candidates);
  let server;
  try {
    server = await createServer({ configFile: CONFIG, logLevel: 'error', server: { hmr: false, watch: null } });
    await server.listen();
  } catch (error) {
    await server?.close();
    await browser.close();
    throw error;
  }
  const base = server.resolvedUrls.local[0];

  /**
   * Opens a page of the gallery, waits until it says `ready`, and calls `use` with Playwright's page. It fails if the
   * page says `failed`, and for every page or console error up to the end of `use`.
   * @param {Target} target
   */
  async function visit(target, { theme = 'light', width = 1280, height = 900, reducedMotion = 'reduce', ...context } = {}, use = async () => {}) {
    const query = new URLSearchParams({ theme });
    if (target?.story !== undefined) query.set('story', target.story);
    if (target?.selfTest !== undefined) query.set('self-test', target.selfTest);
    const name = target?.story ?? target?.selfTest ?? 'the list';
    const opened = await browser.newContext({ viewport: { width, height }, reducedMotion, ...context });
    try {
      const page = await opened.newPage();
      const problems = [];
      let firstProblem;
      const failed = new Promise((resolve) => {
        firstProblem = resolve;
      });
      const report = (problem) => {
        problems.push(problem);
        firstProblem();
      };
      page.on('pageerror', (error) => report(`page error: ${error.message}`));
      page.on('console', (message) => {
        if (message.type() === 'error') report(`console error: ${message.text()} (${new URL(message.location().url || base).pathname})`);
      });
      const check = () => {
        if (problems.length > 0) throw new Error(`${name}: ${problems.join('\n')}`);
      };
      await page.goto(`${base}?${query}`);
      // A page that fails while it loads never says anything, so its first error ends the wait.
      const said = page.waitForFunction(() => window.rulesGallery !== undefined && window.rulesGallery.state !== 'running', null, { timeout: 30_000 });
      said.catch(() => {});
      await Promise.race([said, failed]);
      check();
      const problem = await page.evaluate(() => window.rulesGallery.problem);
      if (problem !== null) throw new Error(`${name}: failed: ${problem}`);
      const result = await use(page);
      // One more trip to the page: an error that was thrown before it has arrived when it is back.
      await page.evaluate(() => new Promise((resolve) => window.setTimeout(resolve)));
      check();
      return result;
    } finally {
      await opened.close();
    }
  }

  return {
    browserVersion: browser.version(),
    visit,
    /** The ids of all stories, read from the page. */
    stories: () => visit(null, {}, (page) => page.evaluate(() => [...window.rulesGallery.stories])),
    async close() {
      await browser.close();
      await server.close();
    },
  };
}

/** Sets properties of the shown element, as a host does, and waits until the page is at rest. */
export const supply = (page, data) => page.evaluate((given) => window.rulesGallery.supply(given), data);

/** The `studio-` events that were sent since the page was opened: `{ name, detail, bubbles, composed, cancelable }`. */
export const sentEvents = (page) => page.evaluate(() => [...window.rulesGallery.events]);

/** The words that a person sees in the story. */
export const visibleWords = (page) => page.evaluate(() => window.rulesGallery.words());

/** The document and each element that can scroll sideways, in every open shadow root, that is wider inside than its box. */
export const tooWide = (page) => page.evaluate(() => window.rulesGallery.tooWide());

/**
 * Runs axe with its default rules and `target-size`. Results that axe calls incomplete are printed.
 * @returns {Promise<{ rule: string, element: string, why: string }[]>} the violations
 */
export async function axeProblems(page) {
  await page.evaluate(axe.source);
  const { violations, incomplete } = await page.evaluate(() =>
    window.axe.run(window.document, { rules: { 'target-size': { enabled: true } }, resultTypes: ['violations', 'incomplete'] }),
  );
  const flat = (results) =>
    results.flatMap(({ id, nodes }) => nodes.map((node) => ({ rule: id, element: node.target.flat().join(' > '), why: node.failureSummary ?? '' })));
  const search = new URL(page.url()).search;
  for (const { rule, element } of flat(incomplete)) console.log(`axe incomplete: ${rule} at ${element} (${search})`);
  return flat(violations);
}
