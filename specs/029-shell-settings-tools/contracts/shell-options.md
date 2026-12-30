# Contract: shell mount options added by this mission (`@moes-media/mission-shell/shell`)

`ShellOptions` (and `mountShell`) gain one optional member; no `ShellHost` member is added (FR-030).

```ts
interface ShellOptions {
  // ...existing members unchanged
  settings?: {
    /** Offer the in-development sections (General, Appearance, Diagnostics, Project settings, Dashboard layout) with
     *  their placeholder content. Default false: a live build offers External tools only (FR-011). */
    inDevelopment?: boolean;
  };
}
```

`test/shell/entry.test.ts` (ShellOptions equals controller options minus `afterRender`) is updated for the new member.
`@moes-media/mission-shell/testing` gains `createControllableSettingsHost(base: ShellHost)` (test and story support,
FR-026; not part of 030's contract).
