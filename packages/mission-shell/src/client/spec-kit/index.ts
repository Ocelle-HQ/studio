/**
 * The Spec Kit port as the `.` entry exposes it (018 contracts/client-port.md § Where each piece lives): the port's types,
 * `checkEnvelope`, `createSeqTracker`, the connection-state mapping and the port's own lists. Never the stub, which is
 * reached only through `./testing`.
 */
export * from './port';
export {
  SPEC_KIT_CHANGE_KINDS,
  SPEC_KIT_CLIENT_OPERATIONS,
  SPEC_KIT_FAILURE_KINDS,
  SPEC_KIT_NOT_FOUND_OPS,
  SPEC_KIT_READ_OPS,
  SPEC_KIT_RESOURCE_TYPES,
} from '../../contract/spec-kit-port';
