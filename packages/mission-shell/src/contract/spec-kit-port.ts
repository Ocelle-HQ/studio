/**
 * The Spec Kit port's own vocabulary (018 contracts/client-port.md § Port, research R17), written by hand. This file is
 * the independent side of the FR-011 coverage test, whose other side is the generated schema: a list generated from the
 * schema would compare the schema with itself. Scaffold: the lists are empty until the port is written.
 */

/** Port method to operationId; `subscribe` is `streamChanges`. */
export const SPEC_KIT_CLIENT_OPERATIONS = {} as const;

/** The reads of the port: every method but `subscribe`. */
export const SPEC_KIT_READ_OPS = [] as const;

/** The reads that declare a 404 refusal. */
export const SPEC_KIT_NOT_FOUND_OPS = [] as const;

/** The kinds of a `SpecKitChange`: the schema's change event kinds and the port-only `failed`. */
export const SPEC_KIT_CHANGE_KINDS = [] as const;

/** The `type` of each `ResourceRef` the port knows. */
export const SPEC_KIT_RESOURCE_TYPES = [] as const;

/** The failure kinds of the stub's `fail` option. */
export const SPEC_KIT_FAILURE_KINDS = [] as const;
