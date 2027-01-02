<script lang="ts">
  // The content of a settings section in this phase (029 FR-011): its name and static placeholder text, for every
  // section. While a settings route waits for the capability resolution (FR-033) it renders no section: the frame's
  // status region shows the loading state (the chrome status is `loading`).
  import { UI_COPY } from './copy';
  import type { ScreenProps } from './screens/props';

  let { snapshot }: ScreenProps = $props();
  const slice = $derived(snapshot.screen.screen === 'settings' ? snapshot.screen : undefined);
</script>

{#if slice !== undefined && slice.status !== 'loading'}
  <section aria-labelledby="settings-section-title">
    <h1 id="settings-section-title">{UI_COPY.settings.sections[slice.section]}</h1>
    <p>{UI_COPY.settings.placeholder}</p>
  </section>
{/if}
