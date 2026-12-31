// A clean child environment for the story tooling's own tests (plan D1, PLAN-CORRECTNESS-1-003). Every test that
// starts the runner, story-setup.sh, red.sh, tdd-check.sh, the missing-package hook or a fixture child builds the
// child's environment here: a copy of process.env without any STORY_* variable, NODE_OPTIONS or NODE_PATH, then the
// variables the test needs, set explicitly. So a test passes the same way when it runs inside a flow run (whose
// runner sets STORY_* variables and a NODE_OPTIONS hook for the test file itself) and when it runs by hand.
const DROPPED = new Set(['NODE_OPTIONS', 'NODE_PATH', 'NODE_TEST_CONTEXT']);

export function storyEnv(extra = {}) {
  const env = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (k.startsWith('STORY_') || DROPPED.has(k)) continue;
    env[k] = v;
  }
  return { ...env, ...extra };
}
