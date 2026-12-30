// A clean child environment for the story tooling's own tests (plan D1, PLAN-CORRECTNESS-1-003). Every test that
// starts the runner, story-setup.sh, red.sh, tdd-check.sh, the missing-package hook or a fixture child builds the
// child's environment here: a copy of process.env without any STORY_* variable, NODE_OPTIONS or NODE_PATH, then the
// variables the test needs, set explicitly. So a test passes the same way when it runs inside a flow run (whose
// runner sets STORY_* variables and a NODE_OPTIONS hook for the test file itself) and when it runs by hand.
// The browser cache passes through (specs/032 plan D10): STORY_BROWSER_CACHE, which the runner keeps in every suite's
// environment, and the caller's PLAYWRIGHT_BROWSERS_PATH, its only default, copied into STORY_BROWSER_CACHE when that
// is unset, so a real-browser fixture test started by the node suite can start the browser.
const DROPPED = new Set(['NODE_OPTIONS', 'NODE_PATH', 'NODE_TEST_CONTEXT']);
const KEPT = new Set(['STORY_BROWSER_CACHE']);

export function storyEnv(extra = {}) {
  const env = {};
  for (const [k, v] of Object.entries(process.env)) {
    if ((k.startsWith('STORY_') && !KEPT.has(k)) || DROPPED.has(k)) continue;
    env[k] = v;
  }
  if (!env.STORY_BROWSER_CACHE && env.PLAYWRIGHT_BROWSERS_PATH) env.STORY_BROWSER_CACHE = env.PLAYWRIGHT_BROWSERS_PATH;
  return { ...env, ...extra };
}
