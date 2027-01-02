// The settings sidebar model (029 T016; research R6, data-model "Controller settings state"; US1, US6; FR-009, FR-010,
// FR-031b). The pure model of src/ui/settings-navigation.ts: the groups and their items per offer, the current item, the
// back item's label and route, the project group named from `projectName`. Every section item's `href` is `routeHref`
// of its destination (`#/settings/<section>`, never the bare `/settings/...`) and the back item's `href` is `#` followed
// by the close route, while the destination an item navigates to stays the canonical one.
import { TOOL_IDS } from '@moes-media/mission-ui/src/contract/settings/index';
import { describe, expect, it } from 'vitest';
import { createFixtureClient } from '../../src/client/fixture';
import { createShellController } from '../../src/controller/shell-controller';
import type { SectionOffer, SettingsPort } from '../../src/controller/settings-port';
import { formatRoute, routeHref, type Destination, type SettingsSection } from '../../src/core/routes';
import { settingsSidebarOf, type SettingsSidebarInput } from '../../src/ui/settings-navigation';
import { M } from '../support/expected-recording';
import { createFakeScheduler } from '../support/fake-scheduler';

const ALL: SectionOffer = ['general', 'appearance', 'tools', 'diagnostics', 'project', 'dashboard-layout'];
const APPLICATION: readonly SettingsSection[] = ['general', 'appearance', 'tools', 'diagnostics'];
const PROJECT: readonly SettingsSection[] = ['project', 'dashboard-layout'];
const NAMES: Readonly<Record<SettingsSection, string>> = {
  general: 'General',
  appearance: 'Appearance',
  tools: 'External tools',
  diagnostics: 'Diagnostics',
  project: 'Project settings',
  'dashboard-layout': 'Dashboard layout',
};

const settings = (section: SettingsSection, tool?: string): Destination =>
  (tool === undefined ? { screen: 'settings', section } : { screen: 'settings', section, tool }) as Destination;

function input(overrides: {
  destination?: Destination;
  offer?: SectionOffer | null;
  closeLabel?: 'missions' | 'projects';
  closeRoute?: string;
  projectName?: string | null;
}): SettingsSidebarInput {
  return {
    destination: overrides.destination ?? settings('appearance'),
    settings: {
      offer: overrides.offer === undefined ? ALL : overrides.offer,
      closeLabel: overrides.closeLabel ?? 'missions',
      closeRoute: overrides.closeRoute ?? '/missions',
      projectName: overrides.projectName === undefined ? 'Example project' : overrides.projectName,
    },
  };
}

const sectionsOf = (model: ReturnType<typeof settingsSidebarOf>): SettingsSection[][] => model.groups.map((group) => group.items.map((item) => item.section));

describe('groups and items per offer (FR-009)', () => {
  it('the full offer with a project open: Application then the project group, each in sidebar order', () => {
    const model = settingsSidebarOf(input({}));
    expect(model.groups.map((group) => group.id)).toEqual(['application', 'project']);
    expect(sectionsOf(model)).toEqual([APPLICATION, PROJECT]);
    expect(model.groups[0]?.heading).toBe('Application');
  });

  it('each item is named by its section and has a unique id', () => {
    const items = settingsSidebarOf(input({})).groups.flatMap((group) => group.items);
    expect(items.map((item) => [item.section, item.label])).toEqual(ALL.map((section) => [section, NAMES[section]]));
    expect(items.map((item) => item.id)).toEqual(ALL.map((section) => `settings-${section}`));
  });

  it('the live offer (External tools only) gives one Application group with one item', () => {
    const model = settingsSidebarOf(input({ offer: ['tools'], destination: settings('tools') }));
    expect(model.groups.map((group) => group.id)).toEqual(['application']);
    expect(sectionsOf(model)).toEqual([['tools']]);
  });

  it('without a project the project group is not shown, and no group is ever empty (FR-007)', () => {
    const model = settingsSidebarOf(input({ offer: APPLICATION, projectName: null }));
    expect(model.groups.map((group) => group.id)).toEqual(['application']);
    for (const group of model.groups) expect(group.items.length).toBeGreaterThan(0);
  });

  it('an offer of project sections only shows the project group alone', () => {
    const model = settingsSidebarOf(input({ offer: PROJECT, destination: settings('project') }));
    expect(model.groups.map((group) => group.id)).toEqual(['project']);
    expect(sectionsOf(model)).toEqual([PROJECT]);
  });

  it('an offer out of sidebar order is still shown in sidebar order', () => {
    const model = settingsSidebarOf(input({ offer: ['dashboard-layout', 'tools', 'general', 'project'] }));
    expect(sectionsOf(model)).toEqual([['general', 'tools'], ['project', 'dashboard-layout']]);
  });

  it('while the offer is pending no section is shown (FR-033), but the back item is', () => {
    const model = settingsSidebarOf(input({ offer: null }));
    expect(model.groups).toEqual([]);
    expect(model.back.label).toBe('Back to missions');
  });

  it('the landmark is named "Settings"', () => {
    expect(settingsSidebarOf(input({})).label).toBe('Settings');
  });
});

describe('the project group heading (FR-009, research R6)', () => {
  it('is the open project\'s full name, long names unshortened', () => {
    const long = 'An example project with a deliberately long name that has to wrap in the sidebar heading';
    const model = settingsSidebarOf(input({ projectName: long }));
    expect(model.groups.find((group) => group.id === 'project')?.heading).toBe(long);
  });

  it('is "Project" until the project read answers', () => {
    const model = settingsSidebarOf(input({ projectName: null }));
    expect(model.groups.find((group) => group.id === 'project')?.heading).toBe('Project');
  });
});

describe('the current item (FR-010)', () => {
  it('exactly the section shown is current', () => {
    for (const section of ALL) {
      const model = settingsSidebarOf(input({ destination: settings(section) }));
      const current = model.groups.flatMap((group) => group.items).filter((item) => item.current);
      expect(current.map((item) => item.section), section).toEqual([section]);
      expect(model.current).toBe(section);
    }
  });

  it('a tool in the route keeps its section current', () => {
    const tool = TOOL_IDS[0];
    for (const section of ['tools', 'diagnostics'] as const) {
      const model = settingsSidebarOf(input({ destination: settings(section, tool) }));
      expect(model.groups.flatMap((group) => group.items).filter((item) => item.current).map((item) => item.section)).toEqual([section]);
    }
  });

  it('outside Settings nothing is current', () => {
    const model = settingsSidebarOf(input({ destination: { screen: 'missions' } }));
    expect(model.current).toBeNull();
    expect(model.groups.flatMap((group) => group.items).some((item) => item.current)).toBe(false);
  });
});

describe('links stay in the # route space; destinations stay canonical (research R6)', () => {
  it('every section item\'s href is routeHref of its destination, #/settings/<section>', () => {
    const items = settingsSidebarOf(input({})).groups.flatMap((group) => group.items);
    expect(items).toHaveLength(ALL.length);
    for (const item of items) {
      expect(item.href).toBe(`#/settings/${item.section}`);
      expect(item.href).toBe(routeHref(item.destination));
      expect(item.href.startsWith('/')).toBe(false);
    }
  });

  it('the destination an item navigates to is the canonical section destination, without a tool', () => {
    const tool = TOOL_IDS[0];
    const items = settingsSidebarOf(input({ destination: settings('tools', tool) })).groups.flatMap((group) => group.items);
    for (const item of items) {
      expect(item.destination).toEqual({ screen: 'settings', section: item.section });
      expect(formatRoute(item.destination)).toBe(`/settings/${item.section}`);
    }
  });
});

describe('the back item (FR-031b)', () => {
  it('reads "Back to missions" and links to # followed by the close route', () => {
    const route = formatRoute({ screen: 'pipeline', missionId: M });
    const back = settingsSidebarOf(input({ closeLabel: 'missions', closeRoute: route })).back;
    expect(back).toEqual({ label: 'Back to missions', href: `#${route}`, route });
  });

  it('reads "Back to projects" when closing goes to the picker', () => {
    const back = settingsSidebarOf(input({ closeLabel: 'projects', closeRoute: '/projects' })).back;
    expect(back).toEqual({ label: 'Back to projects', href: '#/projects', route: '/projects' });
  });
});

describe('from a real controller snapshot', () => {
  // A minimal SettingsPort stand-in: a resolved offer, project sections only with a project, nothing else.
  const port = (offer: SectionOffer): SettingsPort => ({
    isKnownTool: (id) => (TOOL_IDS as readonly string[]).includes(id),
    offer: (state) => offer.filter((section) => state.projectOpen || !PROJECT.includes(section)),
    onOfferChange: () => () => undefined,
    subscribe: () => () => undefined,
    destroy: () => undefined,
  });

  it('entered from a mission destination: the back item returns there, the entered section is current', () => {
    const scheduler = createFakeScheduler();
    const route = formatRoute({ screen: 'work-packages', missionId: M });
    const controller = createShellController({
      client: createFixtureClient({ scheduler }),
      mode: 'desktop',
      route,
      scheduler,
      settings: { inDevelopment: true },
      settingsPort: port(ALL),
    });
    controller.toggleSettings();
    const model = settingsSidebarOf(controller.snapshot());
    expect(model.back).toEqual({ label: 'Back to missions', href: `#${route}`, route });
    expect(model.current).toBe('general');
    expect(sectionsOf(model)).toEqual([APPLICATION, PROJECT]);
    controller.destroy();
  });

  it('entered from the picker on the desktop: "Back to projects", no project group', () => {
    const scheduler = createFakeScheduler();
    const controller = createShellController({
      client: null,
      mode: 'desktop',
      route: '/projects',
      scheduler,
      settings: { inDevelopment: true },
      settingsPort: port(ALL),
    });
    controller.toggleSettings();
    const model = settingsSidebarOf(controller.snapshot());
    expect(model.back).toEqual({ label: 'Back to projects', href: '#/projects', route: '/projects' });
    expect(model.groups.map((group) => group.id)).toEqual(['application']);
    controller.destroy();
  });
});
