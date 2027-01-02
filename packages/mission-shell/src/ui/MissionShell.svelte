<script lang="ts">
  // The one component a host mounts (plan IC-06). It owns the controller's lifetime, mirrors the snapshot into runes and
  // renders exactly one root element, <sk-mission-shell>, so stories and hosts get that element itself (R-07). Every
  // decision is the controller's; this file renders the snapshot and forwards intents.
  import '@moes-media/mission-ui';
  import type { SkMissionShell } from '@moes-media/mission-ui';
  import { onDestroy, tick, untrack } from 'svelte';
  import type { MissionStatusClient } from '../client/port';
  import { createShellController } from '../controller/shell-controller';
  import type { ShellCopyOverrides } from '../core/connection';
  import { formatRoute } from '../core/routes';
  import { bindIntents } from './bind-intents';
  import ConnectionBanner from './ConnectionBanner.svelte';
  import { UI_COPY } from './copy';
  import { createFocusReturn, restoreAfterRender } from './focus-return';
  import { navigationOf } from './navigation';
  import type { ShellOptions } from './options';
  import RefreshButton from './RefreshButton.svelte';
  import ArtifactScreen from './screens/ArtifactScreen.svelte';
  import DriftScreen from './screens/DriftScreen.svelte';
  import MissionsScreen from './screens/MissionsScreen.svelte';
  import OpsScreen from './screens/OpsScreen.svelte';
  import PipelineScreen from './screens/PipelineScreen.svelte';
  import ProjectsScreen from './screens/ProjectsScreen.svelte';
  import WorkPackageScreen from './screens/WorkPackageScreen.svelte';
  import { createSettingsSession } from '../settings/session';
  import SettingsAction from './SettingsAction.svelte';
  import SettingsPlaceholder from './SettingsPlaceholder.svelte';
  import SettingsSidebar from './SettingsSidebar.svelte';
  import { mirrorSnapshot } from './shell-state.svelte';
  import Trees from './Trees.svelte';

  const options: ShellOptions = $props();

  // The screen each destination shows. One entry per line (plant P-7 anchors on the drift line).
  const SCREENS = {
    missions: MissionsScreen,
    drift: DriftScreen,
    ops: OpsScreen,
    pipeline: PipelineScreen,
    'work-packages': WorkPackageScreen,
    artifacts: ArtifactScreen,
    projects: ProjectsScreen,
    settings: SettingsPlaceholder,
  } as const;

  // The controller takes the options once, at creation; later changes of `client`, `route` and `copy` are forwarded below.
  // The settings session is created beside it from the same host and passed as the controller-only `settingsPort`
  // (029 research R2), so a Svelte host that renders MissionShell gets Settings exactly as mountShell does.
  const settingsSession = untrack(() => createSettingsSession(options.host ?? {}));
  const controller = untrack(() => createShellController({ ...options, afterRender: () => tick(), settingsPort: settingsSession }));
  const mirror = mirrorSnapshot(controller);
  // Focus return of Settings (029 research R5): every snapshot is observed synchronously, so the element focused when a
  // new return point appears is recorded before the DOM changes; the planned move is made once the view has flushed and
  // the frame has finished its update (so after the frame's own overlay focus, phase-2 R1-01). The fallback, and the
  // target of a section switch, is the frame's main content region.
  let frame: SkMissionShell | undefined = $state();
  const focusReturn = createFocusReturn({ focusContent: () => frame?.focusContent() });
  const releaseFocus = controller.subscribe((next) => {
    focusReturn.observe(next);
    void restoreAfterRender(focusReturn, { flush: () => tick(), frameUpdated: () => frame?.updateComplete });
  });
  let lastClient = untrack(() => options.client);
  let lastRoute = untrack(() => options.route);
  let lastCopy = untrack(() => options.copy);

  export function setRoute(route: string): void {
    lastRoute = route;
    controller.setRoute(route);
  }

  export function setClient(client: MissionStatusClient | null, route?: string, projectId?: string): void {
    lastClient = client;
    if (route !== undefined) lastRoute = route;
    controller.setClient(client, route, projectId);
  }

  export function setCopy(copy: ShellCopyOverrides): void {
    lastCopy = copy;
    controller.setCopy(copy);
  }

  // A Svelte host that changes its props keeps working: only a changed value reaches the controller.
  // The client effect is declared first: a client and a route changed in the same tick must read the new screen on the new client.
  $effect(() => {
    const client = options.client;
    // The route goes with the client only when it changed since the last value forwarded, untracked: a client and a route
    // changed in the same tick make one step to the new route on the new client (ARCH-009). A client-only change passes
    // none, so the new project opens at its default route, as the handle's setClient does (ARCH-001).
    if (client !== lastClient) {
      const route = untrack(() => options.route);
      // The project identity goes with its client (029 research R4).
      setClient(client, route !== lastRoute ? route : undefined, untrack(() => options.projectId));
    }
  });
  $effect(() => {
    const copy = options.copy;
    if (copy === lastCopy) return;
    lastCopy = copy;
    controller.setCopy(copy ?? {});
  });
  $effect(() => {
    const route = options.route;
    if (route === undefined || route === lastRoute) return;
    // A host that echoes routeChanged back into its route prop sends the canonical route of the screen already shown: not a
    // navigation. Compared raw, so a non-canonical route still reaches the controller and is announced canonically.
    if (route === formatRoute(untrack(() => controller.snapshot().destination))) {
      lastRoute = route;
      return;
    }
    setRoute(route);
  });

  onDestroy(() => {
    releaseFocus();
    mirror.release();
    controller.destroy();
    settingsSession.destroy();
  });

  const snapshot = $derived(mirror.snapshot);
  const navigation = $derived(navigationOf(snapshot));
  const Screen = $derived(SCREENS[snapshot.destination.screen]);
  // The External tools screen's data while External tools is shown (029 FR-035); other sections keep the placeholder.
  const tools = $derived(snapshot.settings.tools);
</script>

<sk-mission-shell
  bind:this={frame}
  use:bindIntents={{ tag: 'sk-mission-shell', controller }}
  layout={snapshot.layout}
  current={navigation.current}
  railCurrent={navigation.railCurrent}
  navItems={navigation.navItems}
  railItems={navigation.railItems}
  footerItem={navigation.footerItem}
  project={snapshot.chrome.project}
  mission={snapshot.chrome.mission}
  status={snapshot.chrome.status}
  errorMessage={snapshot.chrome.errorMessage}
  drawerOpen={snapshot.session.drawerOpen}
  flyoutOpen={snapshot.session.flyoutOpen}
>
  <span slot="brand">{UI_COPY.brand[snapshot.mode]}</span>
  <SettingsAction settings={snapshot.settings} {controller} />
  <RefreshButton {snapshot} {controller} />
  {#if snapshot.destination.screen === 'settings'}
    <SettingsSidebar {snapshot} {controller} />
  {/if}
  <Trees {snapshot} />
  <ConnectionBanner {snapshot} />
  {#if tools !== null}
    <!-- External tools (029 phase 4): one element per visit, kept across route changes within the section. -->
    <studio-external-tools-screen
      use:bindIntents={{ tag: 'studio-external-tools-screen', controller }}
      status={tools.status}
      inventory={tools.inventory}
      saved={tools.saved}
      capabilities={tools.capabilities}
      rows={tools.rows}
      rescanPending={tools.rescanPending}
      patchPending={tools.patchPending}
      notice={tools.notice}
      expandTool={tools.expandTool}
      expandSeq={tools.expandSeq}
      diagnosticsLink={tools.diagnosticsLink}
      announcements={tools.announcements}
    ></studio-external-tools-screen>
  {:else}
    <Screen {snapshot} {controller} />
  {/if}
</sk-mission-shell>
