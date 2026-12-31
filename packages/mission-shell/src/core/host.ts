// The optional host interface and the only place a host member is called (plan IC-04, FR-012, NFR-007), except the seven
// settings members (mission 030 plan D12), which are called only from src/settings/host-settings.ts. Every member is
// optional and has a fallback. Each wrapper guards only the host call itself: a synchronous throw, or the rejection of the
// promise the member returned. The shell's own continuation runs outside every catch, so a shell bug still surfaces as an
// uncaught error and fails the harnesses (R5-11). Nothing is logged. Plain TypeScript: no Svelte, no runtime mission-ui
// (the settings types come from the side-effect-free deep path, by type import only).
import type { FolderEntry, ProjectEntry } from '@moes-media/mission-ui';
import type {
  BrowseRequest,
  BrowseValue,
  JsonValue,
  PreferencesPatch,
  PreferencesSnapshot,
  RequestEnvelope,
  SettingsResult,
  TestToolRequest,
  ToolInventory,
  ToolObservation,
} from '@moes-media/mission-ui/src/contract/settings/index';

export interface ShellHost {
  copyText?(text: string): Promise<'copied' | 'manual'>;
  /**
   * Open an external link. The shell has already checked that the scheme is exactly http, https or mailto
   * (case-insensitive). The href is still UNTRUSTED document content. The host MUST re-validate the scheme
   * (case-insensitively) before acting, MUST NOT navigate its own window or webview to it, and SHOULD show the
   * destination to the user before opening it (the sk-open-link obligations of sk-artifact-screen).
   *
   * Residual risks (spec 009 FR-012). The shell checks only the scheme; it does not inspect the rest of the URL. The
   * host handles each of these where it shows the destination:
   * - userinfo in the URL: `https://trusted@evil` opens the host `evil`, not `trusted`;
   * - IDN and homograph hosts: a host name that looks like another one (mixed scripts, look-alike letters);
   * - very long URLs: the part that matters may be pushed out of view.
   * When the host shows the destination before opening it, it shows the full destination with IDN hosts in punycode,
   * and it truncates only for display, never the URL it opens.
   */
  openExternalLink?(href: string): void;
  listRecentProjects?(): Promise<ProjectEntry[]>;
  openProject?(target: { key: string } | { location: string }): void;
  listFolders?(location: string): Promise<{ location: string; folders: FolderEntry[] }>;
  /** Subscribe to "the window became visible or focused again"; returns an unsubscribe function. */
  onWindowRefocus?(listener: () => void): () => void;
  /**
   * Called with the canonical route each time the shown route changes or is re-announced, and `change.replace` tells
   * a push from a replace (spec 009 US4). The shell always passes `change`; a host may ignore it. Call sites:
   * - `navigate` to another destination: `{ replace: false }` (push);
   * - `navigate` re-selecting the current destination (same route, its data re-read): `{ replace: true }`;
   * - `setRoute` with a route that was not canonical, or was coerced: `{ replace: true }`;
   * - `setClient` with a given route that was not canonical: `{ replace: true }`;
   * - `setClient` without a route, when the default route moves the host's screen: `{ replace: true }`;
   * - Refresh on `artifacts` or `ops`, once it has been requested: `{ replace: true }`;
   * - initial mount, when the `route` option was not canonical: `{ replace: true }`.
   * Never called for a host-set route that is already canonical.
   */
  routeChanged?(route: string, change?: { readonly replace: boolean }): void;

  // ---- Settings members (contracts/studio/settings/README.md § Entry points and failures; mission 030 plan D12) ----
  // Called only from src/settings/host-settings.ts, each behind its capability. Every answer is untrusted: the entry
  // point decodes and validates it, and a throw or a rejection is the host's failure. A host MUST also refuse any
  // request its own declared capabilities do not grant, answering `not-permitted` (FR-030).

  /** The capability document (a bare document, not a result; spec-gate answer SPEC-3-01 = A), or a promise of one. */
  capabilities?(): JsonValue | Promise<JsonValue>;
  /** The preferences snapshot for the envelope's project binding. */
  readPreferences?(envelope: RequestEnvelope): Promise<SettingsResult<PreferencesSnapshot>>;
  /** Store a validated patch. A project-scope patch carries the envelope's `projectId`. Success has no value. */
  applyPreferencesPatch?(envelope: RequestEnvelope, patch: PreferencesPatch): Promise<SettingsResult<never>>;
  /** The tool inventory. */
  readToolInventory?(envelope: RequestEnvelope): Promise<SettingsResult<ToolInventory>>;
  /** Test one tool and candidate; the observation is of `request.tool`. */
  testTool?(envelope: RequestEnvelope, request: TestToolRequest): Promise<SettingsResult<ToolObservation>>;
  /** Let the user pick an executable; the answer is an absolute location, or the failure `cancelled`. */
  browseExecutable?(envelope: RequestEnvelope, request: BrowseRequest): Promise<SettingsResult<BrowseValue>>;
  /** Rescan the tools; the answer is the new inventory. */
  rescanTools?(envelope: RequestEnvelope): Promise<SettingsResult<ToolInventory>>;
}

export type ProjectsListing = { readonly ok: true; readonly entries: ProjectEntry[] } | { readonly ok: false };
export type FoldersListing =
  | { readonly ok: true; readonly location: string; readonly folders: FolderEntry[] }
  | { readonly ok: false };

const FAILED = { ok: false } as const;
const noop = (): void => undefined;

/** A fire-and-forget member that returned a promise (the type says `void`, a host may still be async): its rejection is the host's. */
function absorbRejection(result: unknown): void {
  if (typeof result === 'object' && result !== null && 'then' in result) Promise.resolve(result).catch(noop);
}

/** `host.copyText(text)`; absent, throwing or rejecting is `'manual'`. */
export async function safeCopyText(host: ShellHost, text: string): Promise<'copied' | 'manual'> {
  let answer: unknown;
  try {
    answer = await host.copyText?.(text);
  } catch {
    return 'manual';
  }
  return answer === 'copied' ? 'copied' : 'manual';
}

/** `host.openExternalLink(href)`; absent or failing does nothing. The caller has checked the scheme. */
export function safeOpenExternalLink(host: ShellHost, href: string): void {
  try {
    absorbRejection(host.openExternalLink?.(href));
  } catch {
    // The host's failure; the fallback is nothing.
  }
}

/** `host.openProject(target)`; absent or failing does nothing. */
export function safeOpenProject(host: ShellHost, target: { key: string } | { location: string }): void {
  try {
    absorbRejection(host.openProject?.(target));
  } catch {
    // The host's failure; the fallback is nothing.
  }
}

/** `host.routeChanged(route, { replace })`; absent or failing does nothing. `replace` is required so no call site can omit it. */
export function safeRouteChanged(host: ShellHost, route: string, replace: boolean): void {
  try {
    absorbRejection(host.routeChanged?.(route, { replace }));
  } catch {
    // The host's failure; the fallback is nothing.
  }
}

/** `host.listRecentProjects()` (known limit: only the container shape is checked, not the elements; the typed contract owns those); absent, throwing, rejecting or answering a non-list is `{ ok: false }` (the Projects screen shows `error`). */
export async function safeListRecentProjects(host: ShellHost): Promise<ProjectsListing> {
  let answer: unknown;
  try {
    answer = await host.listRecentProjects?.();
  } catch {
    return FAILED;
  }
  return Array.isArray(answer) ? { ok: true, entries: answer as ProjectEntry[] } : FAILED;
}

/** `host.listFolders(location)` (same element-shape limit); absent, throwing, rejecting or answering a malformed listing is `{ ok: false }` (the dialog shows `error`). */
export async function safeListFolders(host: ShellHost, location: string): Promise<FoldersListing> {
  let answer: unknown;
  try {
    answer = await host.listFolders?.(location);
  } catch {
    return FAILED;
  }
  if (typeof answer !== 'object' || answer === null) return FAILED;
  const { location: answered, folders } = answer as { location?: unknown; folders?: unknown };
  return typeof answered === 'string' && Array.isArray(folders) ? { ok: true, location: answered, folders: folders as FolderEntry[] } : FAILED;
}

/**
 * `host.onWindowRefocus(listener)`; absent or throwing is a no-op unsubscribe (no refocus refresh). The unsubscribe is
 * wrapped as well. The `listener` is handed over as it is: if the host calls it and shell code throws, that is a shell
 * error and is not caught here.
 */
export function safeOnWindowRefocus(host: ShellHost, listener: () => void): () => void {
  let unsubscribe: unknown;
  try {
    unsubscribe = host.onWindowRefocus?.(listener);
  } catch {
    return noop;
  }
  if (typeof unsubscribe !== 'function') return noop;
  const stop = unsubscribe as () => void;
  return (): void => {
    try {
      stop();
    } catch {
      // The host's failure; the fallback is nothing.
    }
  };
}
