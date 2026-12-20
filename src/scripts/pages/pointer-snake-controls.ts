/** 分段按钮（模式 / 速度）的绑定与选中态同步。 */

export const wireSegments = (
  selector: string,
  dataKey: string,
  onPick: (value: string) => void,
): HTMLButtonElement[] => {
  const buttons = [...document.querySelectorAll<HTMLButtonElement>(selector)];
  for (const button of buttons) {
    button.addEventListener("click", () => onPick(button.dataset[dataKey] ?? ""));
  }
  return buttons;
};

export const syncSegments = (buttons: HTMLButtonElement[], dataKey: string, active: string) => {
  for (const button of buttons) {
    button.setAttribute("aria-pressed", button.dataset[dataKey] === active ? "true" : "false");
  }
};
