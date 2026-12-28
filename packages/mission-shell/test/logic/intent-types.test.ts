// The intent commands are typed by the screens' exported detail types (FR-003, research R1). For every IntentCommands method
// that consumes a detail: its parameter equals the detail type the screen exports, a call with that type compiles, and the
// same call with one field renamed is a type error. The type tests are checked by `pnpm typecheck` (svelte-check over
// test/**); every `@ts-expect-error` has a positive twin. At run time nothing here calls a command: each `calls` function is
// only constructed, so the file passes in the `logic` project.
// The read sites are pinned too (review R1-01, R1-02): the controller's `field` and `text` accept only a name that every
// member of the detail type has, so a field renamed in one member of a union detail is a type error at the read, and a
// member's own field is read only after `member` has narrowed the detail on its `target`. Those accessors run here.
import { describe, expect, expectTypeOf, it } from 'vitest';
import type {
  RetryLoadDetail,
  ShellNavigateDetail,
  SkArtifactRetryLoadDetail,
  SkBrowseFolderDetail,
  SkConfirmOpenProjectDetail,
  SkCopyCommandDetail,
  SkDriftRetryLoadDetail,
  SkFilterChangeDetail,
  SkLoadMoreDetail,
  SkOpenArtifactDetail,
  SkOpenLinkDetail,
  SkOpenMissionDetail,
  SkOpenProjectDetail,
  SkOpsRetryLoadDetail,
  SkRescanDriftDetail,
  SkRetryLoadDetail,
  SkSearchDetail,
  SkSelectArtifactDetail,
  SkSelectFindingDetail,
  SkSelectWorkPackageDetail,
  SkViewArtifactsDetail,
  ToggleDrawerDetail,
  ToggleFlyoutDetail,
  TreeToggleDetail,
} from '@moes-media/mission-ui';
import type { IntentCommands } from '../../src/controller/shell-controller';
import { field, member, text } from '../../src/controller/shell-controller';

describe('shell chrome commands', () => {
  it('navigateHref takes ShellNavigateDetail', () => {
    const detail: ShellNavigateDetail = { id: 'ops', href: '#/ops' };
    const calls = (c: IntentCommands): void => {
      c.navigateHref(detail);
      // @ts-expect-error `hfer` is not a field of ShellNavigateDetail
      c.navigateHref({ id: 'ops', hfer: '#/ops' });
    };
    expectTypeOf(calls).toBeFunction();
    expectTypeOf<IntentCommands['navigateHref']>().parameter(0).toEqualTypeOf<ShellNavigateDetail>();
  });

  it('toggleFolder takes TreeToggleDetail', () => {
    const detail: TreeToggleDetail = { id: 'm-1', expanded: true };
    const calls = (c: IntentCommands): void => {
      c.toggleFolder(detail);
      // @ts-expect-error `expandd` is not a field of TreeToggleDetail
      c.toggleFolder({ id: 'm-1', expandd: true });
    };
    expectTypeOf(calls).toBeFunction();
    expectTypeOf<IntentCommands['toggleFolder']>().parameter(0).toEqualTypeOf<TreeToggleDetail>();
  });

  it('toggleDrawer takes ToggleDrawerDetail', () => {
    const detail: ToggleDrawerDetail = { open: true, reason: 'hamburger' };
    const calls = (c: IntentCommands): void => {
      c.toggleDrawer(detail);
      // @ts-expect-error `opn` is not a field of ToggleDrawerDetail
      c.toggleDrawer({ opn: true, reason: 'hamburger' });
    };
    expectTypeOf(calls).toBeFunction();
    expectTypeOf<IntentCommands['toggleDrawer']>().parameter(0).toEqualTypeOf<ToggleDrawerDetail>();
  });

  it('toggleFlyout takes ToggleFlyoutDetail', () => {
    const detail: ToggleFlyoutDetail = { open: false, reason: 'escape' };
    const calls = (c: IntentCommands): void => {
      c.toggleFlyout(detail);
      // @ts-expect-error `opn` is not a field of ToggleFlyoutDetail
      c.toggleFlyout({ opn: false, reason: 'escape' });
    };
    expectTypeOf(calls).toBeFunction();
    expectTypeOf<IntentCommands['toggleFlyout']>().parameter(0).toEqualTypeOf<ToggleFlyoutDetail>();
  });
});

describe('navigation commands', () => {
  it('openMission takes SkOpenMissionDetail', () => {
    const detail: SkOpenMissionDetail = { missionId: 'M-1', slug: 'm-1' };
    const calls = (c: IntentCommands): void => {
      c.openMission(detail);
      // @ts-expect-error `missionID` is not a field of SkOpenMissionDetail
      c.openMission({ missionID: 'M-1', slug: 'm-1' });
    };
    expectTypeOf(calls).toBeFunction();
    expectTypeOf<IntentCommands['openMission']>().parameter(0).toEqualTypeOf<SkOpenMissionDetail>();
  });

  it('openArtifacts takes SkViewArtifactsDetail', () => {
    const detail: SkViewArtifactsDetail = { missionId: 'M-1' };
    const calls = (c: IntentCommands): void => {
      c.openArtifacts(detail);
      // @ts-expect-error `mission` is not a field of SkViewArtifactsDetail
      c.openArtifacts({ mission: 'M-1' });
    };
    expectTypeOf(calls).toBeFunction();
    expectTypeOf<IntentCommands['openArtifacts']>().parameter(0).toEqualTypeOf<SkViewArtifactsDetail>();
  });

  it('openArtifact takes SkSelectArtifactDetail and SkOpenArtifactDetail', () => {
    const selected: SkSelectArtifactDetail = { missionId: 'M-1', path: 'spec.md', kind: 'spec' };
    const opened: SkOpenArtifactDetail = { missionId: 'M-1', path: 'plan.md', kind: 'plan' };
    const calls = (c: IntentCommands): void => {
      c.openArtifact(selected);
      c.openArtifact(opened);
      // @ts-expect-error `pth` is not a field of either artifact detail
      c.openArtifact({ missionId: 'M-1', pth: 'spec.md', kind: 'spec' });
    };
    expectTypeOf(calls).toBeFunction();
    expectTypeOf<IntentCommands['openArtifact']>().parameter(0).toEqualTypeOf<SkSelectArtifactDetail | SkOpenArtifactDetail>();
  });

  it('openWorkPackage takes SkSelectWorkPackageDetail', () => {
    const detail: SkSelectWorkPackageDetail = { missionId: 'M-1', wpId: 'WP01' };
    const calls = (c: IntentCommands): void => {
      c.openWorkPackage(detail);
      // @ts-expect-error `wpid` is not a field of SkSelectWorkPackageDetail
      c.openWorkPackage({ missionId: 'M-1', wpid: 'WP01' });
    };
    expectTypeOf(calls).toBeFunction();
    expectTypeOf<IntentCommands['openWorkPackage']>().parameter(0).toEqualTypeOf<SkSelectWorkPackageDetail>();
  });

  it('openLink takes SkOpenLinkDetail', () => {
    const detail: SkOpenLinkDetail = { href: 'https://example.org/' };
    const calls = (c: IntentCommands): void => {
      c.openLink(detail);
      // @ts-expect-error `url` is not a field of SkOpenLinkDetail
      c.openLink({ url: 'https://example.org/' });
    };
    expectTypeOf(calls).toBeFunction();
    expectTypeOf<IntentCommands['openLink']>().parameter(0).toEqualTypeOf<SkOpenLinkDetail>();
  });
});

describe('list commands', () => {
  it('search takes SkSearchDetail', () => {
    const detail: SkSearchDetail = { query: 'drift' };
    const calls = (c: IntentCommands): void => {
      c.search(detail);
      // @ts-expect-error `qurey` is not a field of SkSearchDetail
      c.search({ qurey: 'drift' });
    };
    expectTypeOf(calls).toBeFunction();
    expectTypeOf<IntentCommands['search']>().parameter(0).toEqualTypeOf<SkSearchDetail>();
  });

  it('filterChange takes SkFilterChangeDetail', () => {
    const detail: SkFilterChangeDetail = { filter: 'active' };
    const calls = (c: IntentCommands): void => {
      c.filterChange(detail);
      // @ts-expect-error `filtr` is not a field of SkFilterChangeDetail
      c.filterChange({ filtr: 'active' });
    };
    expectTypeOf(calls).toBeFunction();
    expectTypeOf<IntentCommands['filterChange']>().parameter(0).toEqualTypeOf<SkFilterChangeDetail>();
  });

  it('loadMoreMissions takes SkLoadMoreDetail', () => {
    const detail: SkLoadMoreDetail = { cursor: 'c-1' };
    const calls = (c: IntentCommands): void => {
      c.loadMoreMissions(detail);
      // @ts-expect-error `cursr` is not a field of SkLoadMoreDetail
      c.loadMoreMissions({ cursr: 'c-1' });
    };
    expectTypeOf(calls).toBeFunction();
    expectTypeOf<IntentCommands['loadMoreMissions']>().parameter(0).toEqualTypeOf<SkLoadMoreDetail>();
  });

  it('loadMoreOps takes SkLoadMoreDetail', () => {
    const detail: SkLoadMoreDetail = { cursor: 'c-2' };
    const calls = (c: IntentCommands): void => {
      c.loadMoreOps(detail);
      // @ts-expect-error `cursr` is not a field of SkLoadMoreDetail
      c.loadMoreOps({ cursr: 'c-2' });
    };
    expectTypeOf(calls).toBeFunction();
    expectTypeOf<IntentCommands['loadMoreOps']>().parameter(0).toEqualTypeOf<SkLoadMoreDetail>();
  });
});

describe('retry commands', () => {
  it('retryWorkPackage takes SkRetryLoadDetail', () => {
    const detail: SkRetryLoadDetail = { missionId: 'M-1', wpId: 'WP01', target: 'work-package' };
    const calls = (c: IntentCommands): void => {
      c.retryWorkPackage(detail);
      // @ts-expect-error `wpid` is not a field of SkRetryLoadDetail
      c.retryWorkPackage({ missionId: 'M-1', wpid: 'WP01', target: 'work-package' });
    };
    expectTypeOf(calls).toBeFunction();
    expectTypeOf<IntentCommands['retryWorkPackage']>().parameter(0).toEqualTypeOf<SkRetryLoadDetail>();
  });

  it('retryArtifact takes SkArtifactRetryLoadDetail', () => {
    const detail: SkArtifactRetryLoadDetail = { missionId: 'M-1', target: 'content', path: 'spec.md' };
    const calls = (c: IntentCommands): void => {
      c.retryArtifact(detail);
      // @ts-expect-error `pth` is not a field of SkArtifactRetryLoadDetail
      c.retryArtifact({ missionId: 'M-1', target: 'content', pth: 'spec.md' });
    };
    expectTypeOf(calls).toBeFunction();
    expectTypeOf<IntentCommands['retryArtifact']>().parameter(0).toEqualTypeOf<SkArtifactRetryLoadDetail>();
  });

  it('retryDrift takes SkDriftRetryLoadDetail', () => {
    const detail: SkDriftRetryLoadDetail = { missionId: null, target: 'drift-report' };
    const calls = (c: IntentCommands): void => {
      c.retryDrift(detail);
      // @ts-expect-error `mission` is not a field of SkDriftRetryLoadDetail
      c.retryDrift({ mission: null, target: 'drift-report' });
    };
    expectTypeOf(calls).toBeFunction();
    expectTypeOf<IntentCommands['retryDrift']>().parameter(0).toEqualTypeOf<SkDriftRetryLoadDetail>();
  });

  it('retryOps takes SkOpsRetryLoadDetail', () => {
    const detail: SkOpsRetryLoadDetail = { target: 'ops-page', cursor: 'c-3' };
    const calls = (c: IntentCommands): void => {
      c.retryOps(detail);
      // @ts-expect-error `cursr` is not a field of SkOpsRetryLoadDetail
      c.retryOps({ target: 'ops-page', cursr: 'c-3' });
    };
    expectTypeOf(calls).toBeFunction();
    expectTypeOf<IntentCommands['retryOps']>().parameter(0).toEqualTypeOf<SkOpsRetryLoadDetail>();
  });

  it('retryProjects takes RetryLoadDetail', () => {
    const detail: RetryLoadDetail = { target: 'projects' };
    const calls = (c: IntentCommands): void => {
      void c.retryProjects(detail);
      // @ts-expect-error `targte` is not a field of RetryLoadDetail
      void c.retryProjects({ targte: 'projects' });
    };
    expectTypeOf(calls).toBeFunction();
    expectTypeOf<IntentCommands['retryProjects']>().parameter(0).toEqualTypeOf<RetryLoadDetail>();
  });

  it('retryFolders takes RetryLoadDetail', () => {
    const detail: RetryLoadDetail = { target: 'folders' };
    const calls = (c: IntentCommands): void => {
      void c.retryFolders(detail);
      // @ts-expect-error `targte` is not a field of RetryLoadDetail
      void c.retryFolders({ targte: 'folders' });
    };
    expectTypeOf(calls).toBeFunction();
    expectTypeOf<IntentCommands['retryFolders']>().parameter(0).toEqualTypeOf<RetryLoadDetail>();
  });
});

describe('drift commands', () => {
  it('selectFinding takes SkSelectFindingDetail', () => {
    const detail: SkSelectFindingDetail = { missionId: 'M-1', kind: 'missing', artifactPath: 'spec.md' };
    const calls = (c: IntentCommands): void => {
      c.selectFinding(detail);
      // @ts-expect-error `artifact` is not a field of SkSelectFindingDetail
      c.selectFinding({ missionId: 'M-1', kind: 'missing', artifact: 'spec.md' });
    };
    expectTypeOf(calls).toBeFunction();
    expectTypeOf<IntentCommands['selectFinding']>().parameter(0).toEqualTypeOf<SkSelectFindingDetail>();
  });

  it('rescanDrift takes SkRescanDriftDetail', () => {
    const detail: SkRescanDriftDetail = { missionId: null };
    const calls = (c: IntentCommands): void => {
      c.rescanDrift(detail);
      // @ts-expect-error `mission` is not a field of SkRescanDriftDetail
      c.rescanDrift({ mission: null });
    };
    expectTypeOf(calls).toBeFunction();
    expectTypeOf<IntentCommands['rescanDrift']>().parameter(0).toEqualTypeOf<SkRescanDriftDetail>();
  });

  it('copyCommand takes SkCopyCommandDetail', () => {
    const detail: SkCopyCommandDetail = { text: 'spec-kitty fix', missionId: 'M-1', remedy: 'fix' };
    const calls = (c: IntentCommands): void => {
      void c.copyCommand(detail);
      // @ts-expect-error `txt` is not a field of SkCopyCommandDetail
      void c.copyCommand({ txt: 'spec-kitty fix', missionId: 'M-1', remedy: 'fix' });
    };
    expectTypeOf(calls).toBeFunction();
    expectTypeOf<IntentCommands['copyCommand']>().parameter(0).toEqualTypeOf<SkCopyCommandDetail>();
  });
});

describe('desktop picker commands', () => {
  it('openProject takes SkOpenProjectDetail', () => {
    const detail: SkOpenProjectDetail = { key: 'p-1' };
    const calls = (c: IntentCommands): void => {
      c.openProject(detail);
      // @ts-expect-error `ky` is not a field of SkOpenProjectDetail
      c.openProject({ ky: 'p-1' });
    };
    expectTypeOf(calls).toBeFunction();
    expectTypeOf<IntentCommands['openProject']>().parameter(0).toEqualTypeOf<SkOpenProjectDetail>();
  });

  it('browseFolder takes SkBrowseFolderDetail', () => {
    const detail: SkBrowseFolderDetail = { location: 'projects' };
    const calls = (c: IntentCommands): void => {
      void c.browseFolder(detail);
      // @ts-expect-error `loc` is not a field of SkBrowseFolderDetail
      void c.browseFolder({ loc: 'projects' });
    };
    expectTypeOf(calls).toBeFunction();
    expectTypeOf<IntentCommands['browseFolder']>().parameter(0).toEqualTypeOf<SkBrowseFolderDetail>();
  });

  it('confirmOpenProject takes SkConfirmOpenProjectDetail', () => {
    const detail: SkConfirmOpenProjectDetail = { location: 'projects/studio' };
    const calls = (c: IntentCommands): void => {
      c.confirmOpenProject(detail);
      // @ts-expect-error `loc` is not a field of SkConfirmOpenProjectDetail
      c.confirmOpenProject({ loc: 'projects/studio' });
    };
    expectTypeOf(calls).toBeFunction();
    expectTypeOf<IntentCommands['confirmOpenProject']>().parameter(0).toEqualTypeOf<SkConfirmOpenProjectDetail>();
  });
});

describe('detail field reads (the read sites of FR-003)', () => {
  it('a name that is not a field of the detail is rejected at the read', () => {
    const detail: SkLoadMoreDetail = { cursor: 'c-1' };
    expect(text(detail, 'cursor')).toBe('c-1');
    // @ts-expect-error `cursr` is not a field of SkLoadMoreDetail
    expect(text(detail, 'cursr')).toBeUndefined();
    // @ts-expect-error `cursr` is not a field of SkLoadMoreDetail
    expect(field(detail, 'cursr')).toBeUndefined();
  });

  it('a field renamed in one member of a union detail is rejected at the read', () => {
    type Renamed = { missionId: string; path: string } | { missionId: string; pathRenamed: string };
    const detail = { missionId: 'm-1', path: 'a.md' } as Renamed;
    expect(text(detail, 'missionId')).toBe('m-1');
    // @ts-expect-error `path` was renamed in the second member, so not every member has it
    expect(text(detail, 'path')).toBe('a.md');
    // @ts-expect-error `path` was renamed in the second member, so not every member has it
    expect(field(detail, 'path')).toBe('a.md');
  });

  it('a field of one member of SkArtifactRetryLoadDetail is read only after narrowing on target', () => {
    const detail = { missionId: 'm-1', target: 'content', path: 'a.md' } as SkArtifactRetryLoadDetail;
    expect(text(detail, 'missionId')).toBe('m-1');
    expect(text(detail, 'target')).toBe('content');
    // @ts-expect-error `path` is a field of the `content` member only
    expect(text(detail, 'path')).toBe('a.md');
    const content = member(detail, 'content');
    expectTypeOf(content).toEqualTypeOf<Extract<SkArtifactRetryLoadDetail, { target: 'content' }> | undefined>();
    expect(content === undefined ? undefined : text(content, 'path')).toBe('a.md');
    expect(member(detail, 'listing')).toBeUndefined();
    // @ts-expect-error `contents` is not a target of SkArtifactRetryLoadDetail
    expect(member(detail, 'contents')).toBeUndefined();
  });

  it('the Work Package fields of RetryLoadDetail are read only after narrowing on target', () => {
    const detail = { missionId: 'm-1', wpId: 'WP01', target: 'detail' } as RetryLoadDetail;
    expect(text(detail, 'target')).toBe('detail');
    // @ts-expect-error `wpId` is a field of the Work Package members only
    expect(text(detail, 'wpId')).toBe('WP01');
    // @ts-expect-error `missionId` is a field of the Work Package members only
    expect(text(detail, 'missionId')).toBe('m-1');
    const target = text(detail, 'target');
    const wp = target === 'work-package' || target === 'detail' ? member(detail, target) : undefined;
    expectTypeOf(wp).toEqualTypeOf<Extract<RetryLoadDetail, { target: 'work-package' | 'detail' }> | undefined>();
    expect(wp === undefined ? undefined : [text(wp, 'missionId'), text(wp, 'wpId')]).toEqual(['m-1', 'WP01']);
    expect(member(detail, 'work-package')).toBeUndefined();
  });

  it('the reads stay tolerant of an untrusted detail', () => {
    expect(text(null as unknown as SkSearchDetail, 'query')).toBeUndefined();
    expect(text({ query: 3 } as unknown as SkSearchDetail, 'query')).toBeUndefined();
    expect(field({ query: 3 } as unknown as SkSearchDetail, 'query')).toBe(3);
    expect(field('query' as unknown as SkSearchDetail, 'query')).toBeUndefined();
    expect(member(undefined as unknown as RetryLoadDetail, 'projects')).toBeUndefined();
    expect(member({ target: 'projects' } as RetryLoadDetail, 'projects')).toEqual({ target: 'projects' });
  });
});
