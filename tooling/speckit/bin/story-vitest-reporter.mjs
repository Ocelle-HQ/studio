// The story runner's second vitest reporter (specs/014 plan D14, PLAN-FRESH-2-002, R-12): vitest's JSON report has no
// field for the run's unhandled errors (an unhandled rejection alone leaves every file `passed`), so story-test.sh
// passes this module as a second --reporter of the mission-shell `logic` run. vitest 4 calls onTestRunEnd with the
// run's unhandled errors; this writes their messages as {"unhandled":["<message>", ...]} to the file named by
// STORY_VITEST_UNHANDLED (the runner's temporary file; the runner strips the worktree's path from each message and
// records them as the result file's logic.unhandled[], any entry making `logic` 2). It changes nothing else in the
// run. When vitest never calls it, the runner finds no record and fails closed.
import { writeFileSync } from 'node:fs';

export default class StoryVitestReporter {
  onTestRunEnd(_testModules, unhandledErrors) {
    const out = process.env.STORY_VITEST_UNHANDLED;
    if (!out) return;
    const errors = Array.isArray(unhandledErrors) ? unhandledErrors : [];
    writeFileSync(out, `${JSON.stringify({ unhandled: errors.map((e) => String(e?.message ?? e)) })}\n`);
  }
}
