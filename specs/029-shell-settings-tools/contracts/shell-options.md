# Contract: shell mount options and stories added by this mission (`@moes-media/mission-shell/shell`)

`ShellOptions` (and `mountShell`) gain two optional members, and `setClient` gains an optional argument. No
`ShellHost` member is added (FR-030); none of these is a 030 contract field.

```ts
interface ShellOptions {
  // ...existing members unchanged
  settings?: {
    /** Offer the in-development sections (General, Appearance, Diagnostics, Project settings, Dashboard layout) with
     *  their placeholder content. Default false: a live build offers External tools only (FR-011). */
    inDevelopment?: boolean;
  };
  /** The open project's identity, bound to project-bound settings requests (030 request envelope). Absent: those
   *  requests are bound to none. Ignored while `client` is null. */
  projectId?: string;
}

interface MountedShell {
  // ...existing members unchanged
  /** A new client and its project identity, replaced together. */
  setClient(client: MissionStatusClient | null, route?: string, projectId?: string): void;
}
```

`ShellControllerOptions` has the same two members plus the controller-only `settingsPort?: SettingsPort`, which
`MissionShell.svelte` supplies like `afterRender`. So `ShellOptions` equals
`Omit<ShellControllerOptions, 'afterRender' | 'settingsPort'>` both ways. The pre-existing pins in
`test/shell/entry.test.ts` are amended as listed in research R13, each amendment of one of FR-004's three kinds
(FR-004, SC-003).

`@moes-media/mission-shell/testing` gains `createControllableSettingsHost(base: ShellHost)` (test and story support,
FR-026; not part of 030's contract).

## Shell stories (`packages/mission-shell/src/stories/settings.stories.ts`, title `Shell/Settings`)

Synthetic data, 030's fixture host (and the controllable host where named). Each story is tagged with its id; the
catalogue test `scripts/settings-story-catalogue.test.mjs` checks the ids and the count (research R14).

| Id | Story | Width tag | Phase |
|---|---|---|---|
| SET-S-20 | From a mission: top bar with the Settings action (not pressed) | `vw-1280` | 2 |
| SET-S-21 | Settings open on Appearance (in development), sidebar expanded, action pressed | `vw-1280` | 2 |
| SET-S-22 | Collapsed tier, settings flyout open | `vw-900` | 2 |
| SET-S-23 | Mobile tier, settings drawer open | `vw-390` | 2 |
| SET-S-24 | Entered from the project picker ("Back to projects") | `vw-1280` | 2 |
| SET-S-25 | Light theme, sidebar expanded | `vw-1280` | 2 |
| SET-S-26 | Dashboard: External tools read-only | `vw-1280` | 4 |
| SET-S-27 | Desktop editing on the controllable host (testing state held) | `vw-1280` | 4 |
