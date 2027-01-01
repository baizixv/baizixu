/** 通用分类标签切换：一次只展示一个分类面板，支持点击与方向键。 */
const initCategoryTabs = (root: HTMLElement) => {
  if (root.dataset.categoryTabsReady === 'true') return;
  root.dataset.categoryTabsReady = 'true';
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[data-category-tab]')];
  const panels = [...root.querySelectorAll<HTMLElement>('[data-category-panel]')];
  if (tabs.length === 0) return;
  const syncUrl = root.hasAttribute('data-category-sync');
  const param = root.dataset.categoryParam ?? 'category';

  const activate = (index: number, focusTab = false) => {
    tabs.forEach((tab, tabIndex) => {
      const active = tabIndex === index;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      if (active && focusTab) tab.focus();
    });
    panels.forEach((panel, panelIndex) => {
      panel.hidden = panelIndex !== index;
    });
  };

  const syncCategory = (index: number) => {
    const key = tabs[index]?.dataset.categoryKey;
    if (!syncUrl || !key) return;
    const url = new URL(location.href);
    url.searchParams.set(param, key);
    history.replaceState(history.state, '', `${url.pathname}${url.search}${url.hash}`);
  };

  const requested = syncUrl ? new URLSearchParams(location.search).get(param) : null;
  const initialIndex = requested ? tabs.findIndex((tab) => tab.dataset.categoryKey === requested) : -1;
  activate(initialIndex >= 0 ? initialIndex : 0);

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      activate(index);
      syncCategory(index);
    });
    tab.addEventListener('keydown', (event) => {
      const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
      if (!keys.includes(event.key)) return;
      event.preventDefault();
      const offset = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + offset + tabs.length) % tabs.length;
      activate(next, true);
      syncCategory(next);
    });
  });
};

document.querySelectorAll<HTMLElement>('[data-category-tabs]').forEach(initCategoryTabs);
