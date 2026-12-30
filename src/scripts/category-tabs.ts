/** 通用分类标签切换：一次只展示一个分类面板，支持点击与方向键。 */
const initCategoryTabs = (root: HTMLElement) => {
  if (root.dataset.categoryTabsReady === 'true') return;
  root.dataset.categoryTabsReady = 'true';
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[data-category-tab]')];
  const panels = [...root.querySelectorAll<HTMLElement>('[data-category-panel]')];
  if (tabs.length === 0) return;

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

  activate(0);

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activate(index));
    tab.addEventListener('keydown', (event) => {
      const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
      if (!keys.includes(event.key)) return;
      event.preventDefault();
      const offset = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + offset + tabs.length) % tabs.length;
      activate(next, true);
    });
  });
};

document.querySelectorAll<HTMLElement>('[data-category-tabs]').forEach(initCategoryTabs);
