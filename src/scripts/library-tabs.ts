/** 首页外链面板：通过分类标签切换列表，一次只展示一个分类。 */
const section = document.querySelector<HTMLElement>('.library-section');

if (section) {
  const tabs = [...section.querySelectorAll<HTMLButtonElement>('[data-library-tab]')];
  const panels = [...section.querySelectorAll<HTMLElement>('[data-library-panel]')];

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
}
