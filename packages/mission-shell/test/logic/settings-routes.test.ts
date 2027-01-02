// Settings routes (029 T002; contracts/settings-routes.md, data-model "Destination", FR-001 to FR-003, US2 AS1 and
// AS2): the grammar of every section, the optional tool of External tools and Diagnostics, the `settings` marker of the
// non-canonical forms, a syntactically invalid tool segment resolving like an unknown id, the round trip, and the
// malformed-route corpus. Pure core: no controller, no offer.
import { describe, expect, it } from 'vitest';
import {
  LAYOUT,
  formatRoute,
  isValidDestination,
  normaliseRoute,
  parseRoute,
  routeHref,
  type Destination,
  type SettingsSection,
} from '../../src/core/routes';

const SECTIONS: readonly SettingsSection[] = ['general', 'appearance', 'tools', 'diagnostics', 'project', 'dashboard-layout'];
const settings = (section: SettingsSection, tool?: string): Destination =>
  (tool === undefined ? { screen: 'settings', section } : { screen: 'settings', section, tool }) as Destination;

interface Row {
  readonly destination: Destination;
  readonly route: string;
}

const CANONICAL: readonly Row[] = [
  ...SECTIONS.map((section) => ({ destination: settings(section), route: `/settings/${section}` })),
  { destination: settings('tools', 'git'), route: '/settings/tools/git' },
  { destination: settings('tools', 'spec-kitty'), route: '/settings/tools/spec-kitty' },
  { destination: settings('diagnostics', 'mission-status'), route: '/settings/diagnostics/mission-status' },
  { destination: settings('diagnostics', 'specify'), route: '/settings/diagnostics/specify' },
  // A syntactically valid id that is not a known tool is kept by core; the controller checks membership (FR-003).
  { destination: settings('tools', 'not-a-tool'), route: '/settings/tools/not-a-tool' },
];

describe('settings grammar: canonical routes (FR-001)', () => {
  it('the settings screen has the settings layout', () => {
    expect((LAYOUT as Record<string, string>)['settings']).toBe('settings');
  });

  it('formats every settings destination to its literal route', () => {
    for (const { destination, route } of CANONICAL) expect(formatRoute(destination), route).toBe(route);
    expect(routeHref(settings('tools', 'git'))).toBe('#/settings/tools/git');
  });

  it('parses every canonical route to its destination, canonical and without a marker', () => {
    for (const { destination, route } of CANONICAL) {
      expect(parseRoute(route, 'desktop'), route).toEqual(destination);
      expect(parseRoute(route, 'dashboard'), route).toEqual(destination);
      const normalised = normaliseRoute(route, 'desktop');
      expect(normalised.destination, route).toEqual(destination);
      expect(normalised.canonical, route).toBe(true);
      expect(normalised.route, route).toBe(route);
      expect('settings' in normalised, route).toBe(false);
    }
  });

  it('round-trips every valid settings destination (US2 AS1)', () => {
    let ran = 0;
    for (const { destination } of CANONICAL) {
      expect(isValidDestination(destination), formatRoute(destination)).toBe(true);
      expect(parseRoute(formatRoute(destination), 'desktop')).toEqual(destination);
      ran += 1;
    }
    expect(ran).toBe(CANONICAL.length);
  });
});

describe('settings grammar: the tool segment (FR-003)', () => {
  it('a tool is valid only on External tools and Diagnostics, and only with the tool syntax', () => {
    expect(isValidDestination(settings('tools', 'git'))).toBe(true);
    expect(isValidDestination(settings('diagnostics', 'git'))).toBe(true);
    expect(isValidDestination(settings('tools', 'a'.repeat(64)))).toBe(true);
    for (const section of ['general', 'appearance', 'project', 'dashboard-layout'] as const) {
      expect(isValidDestination(settings(section, 'git')), section).toBe(false);
    }
    for (const tool of ['Git', 'a_b', '1git', '-git', '', 'a'.repeat(65), 'git/x', 'git tool']) {
      expect(isValidDestination(settings('tools', tool)), JSON.stringify(tool)).toBe(false);
    }
    expect(isValidDestination({ screen: 'settings', section: 'nope' } as unknown as Destination)).toBe(false);
  });

  it('a tool segment failing the syntax gives the section without a tool, non-canonical, marker section', () => {
    for (const [route, section] of [
      ['/settings/tools/Git', 'tools'],
      ['/settings/tools/a_b', 'tools'],
      ['/settings/tools/9lives', 'tools'],
      [`/settings/tools/${'a'.repeat(65)}`, 'tools'],
      ['/settings/diagnostics/Git', 'diagnostics'],
      ['/settings/diagnostics/a%20b', 'diagnostics'],
    ] as const) {
      const normalised = normaliseRoute(route, 'desktop');
      expect(normalised.destination, route).toEqual(settings(section));
      expect(normalised.canonical, route).toBe(false);
      expect(normalised.settings, route).toBe('section');
      expect(normalised.route, route).toBe(`/settings/${section}`);
      expect(parseRoute(route, 'desktop'), route).toEqual(settings(section));
    }
  });

  it('a percent-encoded valid tool decodes to the tool and is not canonical', () => {
    const normalised = normaliseRoute('/settings/tools/%67it', 'desktop');
    expect(normalised.destination).toEqual(settings('tools', 'git'));
    expect(normalised.canonical).toBe(false);
    expect(normalised.route).toBe('/settings/tools/git');
  });
});

/** Routes under `/settings` that resolve to the landing section (US2 AS2). */
const LANDING_CORPUS: readonly string[] = [
  '/settings',
  '/settings/',
  '/settings/unknown',
  '/settings/General',
  '/settings/general/',
  '/settings/general/extra',
  '/settings/appearance/git',
  '/settings/project/x',
  '/settings/tools/git/extra',
  '/settings/tools/',
  '/settings//tools',
  '/settings/%E0%A4%A',
  '/settings/tools/%E0%A4%A',
  '/settings/%',
  '/settings/constructor',
  '/settings/__proto__',
];

describe('settings grammar: the landing marker (FR-002, US2 AS2)', () => {
  it('every malformed route under /settings gives the provisional landing destination, non-canonical, marker landing', () => {
    for (const route of LANDING_CORPUS) {
      let normalised: ReturnType<typeof normaliseRoute> | undefined;
      expect(() => (normalised = normaliseRoute(route, 'desktop')), route).not.toThrow();
      expect(normalised?.destination, route).toEqual(settings('general'));
      expect(normalised?.canonical, route).toBe(false);
      expect(normalised?.settings, route).toBe('landing');
      expect(parseRoute(route, 'dashboard'), route).toEqual(settings('general'));
    }
  });

  it('routes outside /settings keep their results and carry no marker', () => {
    for (const [route, destination] of [
      ['/settingsx', { screen: 'missions' }],
      ['/setting', { screen: 'missions' }],
      ['/missions/settings', { screen: 'missions' }],
      ['settings/general', { screen: 'missions' }],
      ['/ops', { screen: 'ops' }],
      ['/projects', { screen: 'projects' }],
    ] as const) {
      const normalised = normaliseRoute(route, 'desktop');
      expect(normalised.destination, route).toEqual(destination);
      expect('settings' in normalised, route).toBe(false);
    }
    // The positive half of the same assertion: the one prefix that is a settings route.
    expect(normaliseRoute('/settings/ops', 'desktop').settings).toBe('landing');
  });

  it('parsing never throws on hostile input under /settings', () => {
    const hostile = ['/settings/\u0000', '/settings/\uD800', '/settings/tools/\uDC00', `/settings/${'x/'.repeat(500)}`, '/settings/%00'];
    for (const route of hostile) {
      expect(() => parseRoute(route, 'desktop'), JSON.stringify(route)).not.toThrow();
      expect(parseRoute(route, 'desktop').screen, JSON.stringify(route)).toBe('settings');
    }
  });
});
