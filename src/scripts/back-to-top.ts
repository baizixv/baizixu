const SHOW_AFTER = 240;

let cleanup: (() => void) | undefined;

const setupBackToTop = () => {
  cleanup?.();

  const button = document.querySelector<HTMLButtonElement>("[data-back-to-top]");
  if (!button) return;

  const panels = [...document.querySelectorAll<HTMLElement>(".stage-panel")];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const activePanel = () => document.querySelector<HTMLElement>(".stage-panel.is-active");
  let frame = 0;

  const update = () => {
    frame = 0;
    const panel = activePanel();
    const scrollTop = panel ? panel.scrollTop : window.scrollY;
    button.hidden = scrollTop <= SHOW_AFTER;
  };
  const scheduleUpdate = () => {
    if (frame) return;
    frame = window.requestAnimationFrame(update);
  };
  const updateNow = () => {
    if (frame) window.cancelAnimationFrame(frame);
    update();
  };
  const onPanelChange = () => updateNow();
  const onClick = () => {
    const behavior: ScrollBehavior = reducedMotion.matches ? "auto" : "smooth";
    const panel = activePanel();
    if (panel) panel.scrollTo({ top: 0, behavior });
    else window.scrollTo({ top: 0, behavior });
  };

  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  panels.forEach((panel) => panel.addEventListener("scroll", scheduleUpdate, { passive: true }));
  window.addEventListener("bai:panelchange", onPanelChange);
  window.addEventListener("hashchange", onPanelChange);
  window.addEventListener("popstate", onPanelChange);
  button.addEventListener("click", onClick);
  update();

  cleanup = () => {
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
    window.removeEventListener("scroll", scheduleUpdate);
    panels.forEach((panel) => panel.removeEventListener("scroll", scheduleUpdate));
    window.removeEventListener("bai:panelchange", onPanelChange);
    window.removeEventListener("hashchange", onPanelChange);
    window.removeEventListener("popstate", onPanelChange);
    button.removeEventListener("click", onClick);
  };
};

document.addEventListener("astro:page-load", setupBackToTop);
setupBackToTop();

export {};
