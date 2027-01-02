/**
 * 首页舞台与左侧 dock 共用的导航配置。
 * 每个入口对应一个 `data-panel`，首页通过 hash（如 /#projects）直达对应面板。
 */
export const navigation = [
  { panel: 'now', key: 'nav.now', href: '/#now' },
  { panel: 'projects', key: 'nav.projects', href: '/#projects' },
  { panel: 'games', key: 'nav.games', href: '/#games' },
  { panel: 'library', key: 'nav.library', href: '/#library' },
  { panel: 'tools', key: 'nav.tools', href: '/#tools' },
  { panel: 'bookmarks', key: 'nav.bookmarks', href: '/#bookmarks' },
  { panel: 'writing', key: 'nav.writing', href: '/#writing' },
  { panel: 'journal', key: 'nav.journal', href: '/#journal' },
  { panel: 'ideas', key: 'nav.ideas', href: '/#ideas' },
  { panel: 'about', key: 'nav.about', href: '/#about' },
] as const;

export type PanelId = (typeof navigation)[number]['panel'];

export const panelIds = navigation.map((item) => item.panel);

/** 非首页路由与 dock 面板的对应关系，用于刷新或直接访问内页时保持激活态。 */
export const routeToPanel: Record<string, PanelId> = {
  '/projects': 'projects',
  '/games': 'games',
  '/library': 'library',
  '/links': 'bookmarks',
  '/tools': 'tools',
  '/articles': 'writing',
  '/journal': 'journal',
  '/ideas': 'ideas',
  '/about': 'about',
  '/support': 'about',
};

const normalizeBasePath = (pathname: string) => pathname.replace(/^\/en(?=\/|$)/, '') || '/';

export const panelForPath = (pathname: string): PanelId | undefined => {
  const base = normalizeBasePath(pathname);
  if (base === '/') return 'now';
  const match = Object.entries(routeToPanel).find(([prefix]) => base === prefix || base.startsWith(`${prefix}/`));
  return match?.[1];
};
