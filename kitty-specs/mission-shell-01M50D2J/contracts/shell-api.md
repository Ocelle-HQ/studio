# Contract: the shell's public surface (`@moes-media/mission-shell/shell`)

This is what legacy#20 (Kitty Desktop) and legacy#21 (Kitty Dashboard) mount. SC-005 requires that they can do so with only their
adapter and host interface, with 0 changes to this surface.

**Entries** (operator ruling, decision `01M50K4K059HSWKGA56KV7KNJC`):

| Entry | Contents |
|---|---|
| `.` (`src/index.ts`) | **unchanged and port-only**: `MissionStatusClient` and its types, `CLIENT_OPERATIONS`, `CONNECTION_STATES`, `CHANGE_KINDS`, `READ_OPS`, `toStreamCursorString` |
| `./shell` (`src/shell.ts`) | **new, additive**: everything below |
| `./testing` | unchanged |

`package.json` `exports` becomes `{ ".", "./testing", "./shell" }`, and `test/package.test.ts` expects exactly these
three.

```ts
// @moes-media/mission-shell/shell
import type { MissionStatusClient } from '@moes-media/mission-shell';
import type { ProjectEntry, FolderEntry } from '@moes-media/mission-ui';

export type ShellMode = 'desktop' | 'dashboard';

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
   * Called with the canonical route; `change.replace` tells a history push from a replace (studio#30). The shell
   * always passes `change`; a host may ignore it. Call sites and their `replace` value:
   * - navigation the shell makes itself, to another destination: `false` (push);
   * - navigation re-selecting the current destination (same route, its data re-read like Refresh): `true`;
   * - `setRoute` with a route that was not canonical, or was coerced: `true`;
   * - `setClient` with a given route that was not canonical: `true`;
   * - `setClient` without a route, when the default route moves the host's screen: `true`;
   * - Refresh on `artifacts` or `ops`: `true`;
   * - initial mount, when the `route` option was not canonical: `true`.
   * Never called for a host-set route that is already canonical.
   */
  routeChanged?(route: string, change?: { readonly replace: boolean }): void;
}

/** Declared once here; structurally identical to the fixture adapter's Scheduler (a type test asserts both ways). */
export interface ShellScheduler {
  setTimeout(fn: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
}

export interface ShellCopyOverrides {
  serviceMissing?: { title: string; body: string };
  contractMismatch?: { title: string; body: string };
}

export interface ShellOptions {
  /** One client per project (SO-DES-013). null on the desktop shows the picker. null on the dashboard shows the
   * project layout in error ("No project is open."), with no reads and no throw. */
  client: MissionStatusClient | null;
  host?: ShellHost;
  mode: ShellMode;
  route?: string;
  scheduler?: ShellScheduler;
  clock?: () => Date;
  copy?: ShellCopyOverrides;
}

export { default as MissionShell } from './ui/MissionShell.svelte'; // props: ShellOptions

export function mountShell(target: Element, options: ShellOptions): {
  setRoute(route: string): void;
  /** A new project: releases the old subscriptions, drops all state, subscribes the new client, and optionally sets
   * the route in the same step. Without a route it resets to the default route for (client, mode): `/missions`, or
   * `/projects` for a null client on the desktop, and fires `routeChanged` when that differs from the screen shown.
   * (Pre-merge fold ARCH-001.) */
  setClient(client: MissionStatusClient | null, route?: string): void;
  /** Replaces the degraded-banner overrides (not a merge; `{}` restores the defaults). The banner updates on the
   * next render. A no-op after destroy. (Pre-merge fold ARCH-003, operator-approved.) */
  setCopy(copy: ShellCopyOverrides): void;
  destroy(): void;
};

export function formatRoute(destination: Destination): string;
export function parseRoute(route: string, mode: ShellMode): Destination;
export type { Destination } from './core/routes';
```

## Host prerequisites (R4-02)

- `@spec-kitty/tokens` CSS is loaded, and its fonts can be resolved.
- `document.documentElement` carries `data-theme`.
- The host's bundler compiles Svelte for the `./shell` entry, for example Vite with `@sveltejs/vite-plugin-svelte`.
- The `sk-*` library elements need no action from the host. The shell imports `@moes-media/mission-ui` at top level,
  and mission-ui's element modules import `@spec-kitty/elements`. The shell relies on that registration and declares
  no direct dependency on the library.

## Behaviour a host can rely on

- **No I/O.** The shell calls the port, the `ShellHost` members and the scheduler, and nothing else (C-001: the no-io
  gate, plus the shell ESLint block of `plan.md` IC-07).
- **Subscriptions.** Exactly one unscoped `client.subscribe`, one `client.connection.onChange`, and one
  `host.onWindowRefocus` (when the member exists). All three are released on `destroy` and on `setClient`.
  - After a refused stream, the shell never subscribes again before a client change.
  - Each later reconnect is a shell-side resync.
- **Null client on the desktop.** The only destination is `projects`: an initial route, `setRoute`, `navigate` and
  `setClient` are coerced to it, and the coerced route is announced through `routeChanged`.
- **Canonical destinations only.** A destination built from an intent detail must match the id patterns (Mission id,
  WP id, artifact path, with no lone UTF-16 surrogates); an invalid one is dropped with no read, host call or
  `routeChanged`. `parseRoute(formatRoute(d))` deep-equals every destination the shell shows.
- **The `copy` prop** of `MissionShell` is watched: a new object replaces the overrides, `undefined` restores the
  defaults. An override is shown as given; the "Data that was already loaded stays visible." rule (CP-1 A2) applies to
  the default text only.
- **Never throws** (NFR-007). A host member's throw or rejection becomes its fallback. Dashboard intents of the picker
  or dialog do nothing.
- **Not part of this surface**: adapters (legacy#20, legacy#21), `kitty-core`, any write path, and a per-parameter fixture
  selector.
