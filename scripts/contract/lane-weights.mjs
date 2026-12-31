// The producer's lane weights, network-free: where Spec Kitty core keeps them, how they are read from that file and how
// they compare with PRODUCER_LANE_WEIGHTS. Used by contract:update (before it writes a pin) and contract:verify-remote.
// check.mjs never imports this module (it imports PRODUCER_LANE_WEIGHTS from there; no cycle).
import { PRODUCER_LANE_WEIGHTS } from './check.mjs';

/** The file of Spec Kitty core that holds DEFAULT_LANE_WEIGHTS. */
export const PROGRESS_PY = 'src/specify_cli/status/progress.py';

const NINE = Object.keys(PRODUCER_LANE_WEIGHTS);

/**
 * Pure: the nine lane weights of `DEFAULT_LANE_WEIGHTS` in the text of src/specify_cli/status/progress.py.
 * Throws when the dict or any of the nine lanes is missing. (`genesis` and `uninitialized` are not display lanes.)
 */
export function extractLaneWeights(pythonText) {
  const dict = /DEFAULT_LANE_WEIGHTS[^=\n]*=\s*\{([^}]*)\}/.exec(pythonText);
  if (!dict) throw new Error('DEFAULT_LANE_WEIGHTS not found in progress.py');
  const out = {};
  for (const lane of NINE) {
    const m = new RegExp(`["']${lane}["']\\s*:\\s*([0-9]*\\.?[0-9]+)`).exec(dict[1]);
    if (!m) throw new Error(`DEFAULT_LANE_WEIGHTS has no weight for the lane ${lane}`);
    out[lane] = Number(m[1]);
  }
  return out;
}

/** Pure: the lanes whose extracted weight differs from PRODUCER_LANE_WEIGHTS, as `{ lane, ours, theirs }`. */
export function differingLanes(extracted) {
  return NINE.filter((lane) => extracted[lane] !== PRODUCER_LANE_WEIGHTS[lane])
    .map((lane) => ({ lane, ours: PRODUCER_LANE_WEIGHTS[lane], theirs: extracted[lane] }));
}

/** Pure: the lanes whose extracted weight differs from PRODUCER_LANE_WEIGHTS, as messages. */
export function compareLaneWeights(extracted) {
  return differingLanes(extracted).map(({ lane, ours, theirs }) => `lane weight ${lane}: producer ${theirs}, PRODUCER_LANE_WEIGHTS ${ours}`);
}
