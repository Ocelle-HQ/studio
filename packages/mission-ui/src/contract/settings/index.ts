/**
 * The Studio settings vocabulary (contracts/studio/settings/README.md): re-exports only. Node code reaches it through
 * this side-effect-free deep path (`@moes-media/mission-ui/src/contract/settings/index`); screens also through the
 * mission-ui root.
 */
export * from './constants.js';
export type * from './types.js';
export * from './canonical.js';
export * from './decode.js';
export * from './rules.js';
export * from './validate.js';
