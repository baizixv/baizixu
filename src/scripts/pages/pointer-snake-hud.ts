/** 跟手贪吃蛇的 DOM 层：分数、遮罩、卡住提示、效果倒计时与盲盒提示。 */

import type { SnakeCopy } from "./pointer-snake-copy";

const q = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector);

export const createHud = (copy: SnakeCopy) => {
  const overlay = q<HTMLElement>("#snake-overlay");
  const overlayTitle = q<HTMLElement>("#snake-overlay-title");
  const overlayNote = q<HTMLElement>("#snake-overlay-note");
  const overlayScore = q<HTMLElement>("#snake-overlay-score");
  const actionButton = q<HTMLButtonElement>("#snake-action");
  const scoreOutput = q<HTMLElement>("#snake-score");
  const bestOutput = q<HTMLElement>("#snake-best");
  const lengthOutput = q<HTMLElement>("#snake-length");
  const stallNotice = q<HTMLElement>("#snake-stall");
  const toast = q<HTMLElement>("#snake-toast");
  const boostChip = q<HTMLElement>("#snake-effect-boost");
  const boostTime = q<HTMLElement>("#snake-effect-boost-time");
  const slowChip = q<HTMLElement>("#snake-effect-slow");
  const slowTime = q<HTMLElement>("#snake-effect-slow-time");

  let stalled = false;
  let toastUntil = 0;
  let shownBoost = "";
  let shownSlow = "";

  if (stallNotice) stallNotice.textContent = copy.stalled;

  const syncStats = (score: number, best: number, segments: number) => {
    if (scoreOutput) scoreOutput.textContent = String(score);
    if (bestOutput) bestOutput.textContent = String(best);
    if (lengthOutput) lengthOutput.textContent = String(segments);
  };

  const setStalled = (next: boolean) => {
    if (stalled === next) return;
    stalled = next;
    if (stallNotice) stallNotice.hidden = !next;
  };

  const showOverlay = (title: string, note: string, hint: string, action: string) => {
    if (!overlay) return;
    if (overlayTitle) overlayTitle.textContent = title;
    if (overlayNote) overlayNote.textContent = note;
    if (overlayScore) overlayScore.textContent = hint;
    if (actionButton) actionButton.textContent = action;
    overlay.hidden = false;
  };

  const hideOverlay = () => {
    if (overlay) overlay.hidden = true;
  };

  const renderState = (state: "idle" | "running" | "paused" | "over", score: number, best: number) => {
    if (state === "running") {
      hideOverlay();
      return;
    }
    if (state === "idle") showOverlay(copy.idleTitle, copy.idleNote, copy.idleScore, copy.start);
    else if (state === "paused") showOverlay(copy.paused, copy.pausedNote, copy.pausedScore, copy.resume);
    else showOverlay(copy.over, copy.overNote, `${copy.scoreWord} ${score} · ${copy.bestWord} ${best}`, copy.again);
  };

  const showToast = (text: string, elapsed: number, duration = 1_800) => {
    if (!toast) return;
    toast.textContent = text;
    toast.hidden = false;
    toastUntil = elapsed + duration;
  };

  const syncToast = (elapsed: number) => {
    if (toast && !toast.hidden && elapsed >= toastUntil) toast.hidden = true;
  };

  /** 效果倒计时：只在显示文本变化时写 DOM（每帧调用也便宜）。 */
  const syncEffects = (elapsed: number, boostUntil: number, slowUntil: number) => {
    const boostLeft = Math.max(0, boostUntil - elapsed);
    const slowLeft = Math.max(0, slowUntil - elapsed);
    const boostText = boostLeft > 0 ? `${(boostLeft / 1000).toFixed(1)}s` : "";
    const slowText = slowLeft > 0 ? `${(slowLeft / 1000).toFixed(1)}s` : "";
    if (boostChip && boostText !== shownBoost) {
      shownBoost = boostText;
      boostChip.hidden = !boostText;
      if (boostTime) boostTime.textContent = boostText;
    }
    if (slowChip && slowText !== shownSlow) {
      shownSlow = slowText;
      slowChip.hidden = !slowText;
      if (slowTime) slowTime.textContent = slowText;
    }
  };

  return { syncStats, setStalled, renderState, showToast, syncToast, syncEffects };
};

export type SnakeHud = ReturnType<typeof createHud>;
