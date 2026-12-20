import { readStorage, writeStorage } from "../../lib/storage";
import { snakeCopy } from "./pointer-snake-copy";
import { POINTER_IDLE_MS, reflectOffWall, sampleBody, spawnFood, trimTrail, TURN_RATE } from "./pointer-snake-motion";
import { clamp, drawScene, HEAD_R, FOOD_R, radiusAt, type Food, type Point } from "./pointer-snake-render";

/** 跟手贪吃蛇：蛇头一直向前爬，鼠标只管转向；默认经典模式，可切到不死模式（撞到只停住）。 */

const BEST_KEY = "bai-pointer-snake-best";
const MODE_KEY = "bai-pointer-snake-mode";
const BASE_SPEED = 165;
const MAX_SPEED = 400;
const SPEED_STEP = 5;
const START_SEGMENTS = 6;
const FOOD_COUNT = 3;
const NECK_SKIP = 5;

type State = "idle" | "running" | "paused" | "over";
type Mode = "death" | "noDeath";

const stage = document.querySelector<HTMLElement>("#snake-stage");
const canvas = document.querySelector<HTMLCanvasElement>("#snake-canvas");
const overlay = document.querySelector<HTMLElement>("#snake-overlay");
const overlayTitle = document.querySelector<HTMLElement>("#snake-overlay-title");
const overlayNote = document.querySelector<HTMLElement>("#snake-overlay-note");
const overlayScore = document.querySelector<HTMLElement>("#snake-overlay-score");
const actionButton = document.querySelector<HTMLButtonElement>("#snake-action");
const scoreOutput = document.querySelector<HTMLElement>("#snake-score");
const bestOutput = document.querySelector<HTMLElement>("#snake-best");
const lengthOutput = document.querySelector<HTMLElement>("#snake-length");
const stallNotice = document.querySelector<HTMLElement>("#snake-stall");
const modeButtons = [...document.querySelectorAll<HTMLButtonElement>("[data-snake-mode]")];
const ctx = canvas?.getContext("2d") ?? null;

if (stage && canvas && ctx && overlay) {
  const copy = snakeCopy(document.documentElement.lang === "en");
  let width = 0;
  let height = 0;
  let dpr = 1;
  let state: State = "idle";
  let raf = 0;
  let lastTime = 0;
  let head: Point = { x: 0, y: 0 };
  let target: Point = { x: 0, y: 0 };
  let trail: Point[] = [];
  let body: Point[] = [];
  let foods: Food[] = [];
  let segments = START_SEGMENTS;
  let score = 0;
  let speed = BASE_SPEED;
  let facing: Point = { x: 1, y: 0 };
  let angle = 0;
  let pointerAt = -Infinity;
  let hasPointer = false;
  let stalled = false;
  let best = readStorage<number>(BEST_KEY, 0);
  let mode: Mode = readStorage<Mode>(MODE_KEY, "death") === "noDeath" ? "noDeath" : "death";

  const syncModeButtons = () => {
    for (const button of modeButtons) {
      button.setAttribute("aria-pressed", button.dataset.snakeMode === mode ? "true" : "false");
    }
  };

  const render = (now: number) =>
    drawScene(ctx, { width, height, dpr, head, body, foods, segments, facing }, now);

  const syncStats = () => {
    if (scoreOutput) scoreOutput.textContent = String(score);
    if (bestOutput) bestOutput.textContent = String(best);
    if (lengthOutput) lengthOutput.textContent = String(segments);
  };

  const spawn = () => spawnFood(width, height, head);
  const rebuildBody = () => sampleBody(head, trail, segments);
  const pruneTrail = () => trimTrail(head, trail, segments);

  const resetSnake = () => {
    segments = START_SEGMENTS;
    score = 0;
    speed = BASE_SPEED;
    head = { x: width * 0.5, y: height * 0.55 };
    if (!hasPointer) target = { x: head.x + 1, y: head.y };
    trail = Array.from({ length: 160 }, (_, i) => ({ x: head.x - i * 3, y: head.y }));
    angle = 0;
    facing = { x: 1, y: 0 };
    foods = [];
    for (let i = 0; i < FOOD_COUNT; i += 1) foods.push(spawn());
    body = rebuildBody();
    syncStats();
    setStalled(false);
  };

  const setOverlay = (title: string, note: string, hint: string, action: string) => {
    if (overlayTitle) overlayTitle.textContent = title;
    if (overlayNote) overlayNote.textContent = note;
    if (overlayScore) overlayScore.textContent = hint;
    if (actionButton) actionButton.textContent = action;
    overlay.hidden = false;
  };

  const showState = () => {
    if (state === "running") {
      overlay.hidden = true;
      return;
    }
    if (state === "idle") setOverlay(copy.idleTitle, copy.idleNote, copy.idleScore, copy.start);
    else if (state === "paused") setOverlay(copy.paused, copy.pausedNote, copy.pausedScore, copy.resume);
    else setOverlay(copy.over, copy.overNote, `${copy.scoreWord} ${score} · ${copy.bestWord} ${best}`, copy.again);
  };

  /** 不死模式：撞到自己时只是停下来，不结束游戏。 */
  const setStalled = (next: boolean) => {
    if (stalled === next) return;
    stalled = next;
    if (stallNotice) stallNotice.hidden = !next;
  };

  const stopLoop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    lastTime = 0;
  };

  const step = (dt: number, now: number) => {
    // 鼠标移动时朝指针转向；鼠标停下后不再转向，蛇保持当前方向一直向前。
    if (now - pointerAt < POINTER_IDLE_MS) {
      const desired = Math.atan2(target.y - head.y, target.x - head.x);
      const turn = Math.atan2(Math.sin(desired - angle), Math.cos(desired - angle));
      angle += clamp(turn, -TURN_RATE * dt, TURN_RATE * dt);
    }
    const from = { x: head.x, y: head.y };
    head.x += Math.cos(angle) * speed * dt;
    head.y += Math.sin(angle) * speed * dt;
    // 边界反弹：保留沿墙分量，法向反向，避免正撞时原路返回咬到自己。
    if (head.x < HEAD_R || head.x > width - HEAD_R) {
      angle = reflectOffWall(Math.sin(angle), head.x < HEAD_R ? 1 : -1, true);
      head.x = clamp(head.x, HEAD_R, width - HEAD_R);
    }
    if (head.y < HEAD_R || head.y > height - HEAD_R) {
      angle = reflectOffWall(Math.cos(angle), head.y < HEAD_R ? 1 : -1, false);
      head.y = clamp(head.y, HEAD_R, height - HEAD_R);
    }
    facing = { x: Math.cos(angle), y: Math.sin(angle) };

    // 撞到自己的身体：不死模式退回去原地停住；经典模式结束本局。
    const blocked = body.some((point, index) => {
      if (index < NECK_SKIP) return false;
      return Math.hypot(point.x - head.x, point.y - head.y) < HEAD_R * 0.72 + radiusAt(segments, index);
    });
    if (blocked) {
      head.x = from.x;
      head.y = from.y;
      if (mode === "noDeath") setStalled(true);
      else {
        state = "over";
        stopLoop();
        showState();
      }
      return;
    }
    setStalled(false);

    trail.unshift({ x: head.x, y: head.y });
    pruneTrail();
    body = rebuildBody();

    for (let i = 0; i < foods.length; i += 1) {
      if (Math.hypot(foods[i].x - head.x, foods[i].y - head.y) < HEAD_R + FOOD_R) {
        score += 1;
        segments += 1;
        speed = Math.min(MAX_SPEED, BASE_SPEED + score * SPEED_STEP);
        foods[i] = spawn();
        if (score > best) {
          best = score;
          writeStorage(BEST_KEY, best);
        }
        body = rebuildBody();
        syncStats();
      }
    }
  };

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = lastTime ? Math.min(0.04, (now - lastTime) / 1000) : 0;
    lastTime = now;
    if (state === "running") step(dt, now);
    if (state === "running" || state === "over") render(now);
  };

  const startLoop = () => {
    stopLoop();
    raf = requestAnimationFrame(frame);
  };

  const begin = () => {
    if (state === "idle" || state === "over") resetSnake();
    state = "running";
    showState();
    startLoop();
  };

  const togglePause = () => {
    if (state === "running") {
      state = "paused";
      stopLoop();
      showState();
      render(performance.now());
    } else if (state === "paused") {
      state = "running";
      showState();
      startLoop();
    }
  };

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const nextWidth = Math.max(240, Math.round(rect.width));
    const nextHeight = Math.max(240, Math.round(rect.height));
    if (nextWidth === width && nextHeight === height) return;
    const prevWidth = width;
    const prevHeight = height;
    width = nextWidth;
    height = nextHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    if (prevWidth && prevHeight) {
      const sx = width / prevWidth;
      const sy = height / prevHeight;
      const scale = (point: Point): Point => ({ x: point.x * sx, y: point.y * sy });
      head = scale(head);
      target = scale(target);
      trail = trail.map(scale);
      foods = foods.map((food) => ({ ...scale(food), phase: food.phase }));
      body = rebuildBody();
    } else {
      resetSnake();
    }
    render(performance.now());
  };

  const pointAt = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: clamp(event.clientX - rect.left, HEAD_R, width - HEAD_R),
      y: clamp(event.clientY - rect.top, HEAD_R, height - HEAD_R),
    };
  };

  const followPointer = (event: PointerEvent) => {
    target = pointAt(event);
    pointerAt = performance.now();
    hasPointer = true;
    if (state === "idle") begin();
  };
  stage.addEventListener("pointermove", (event) => {
    if (state !== "paused" && state !== "over") followPointer(event);
  });
  stage.addEventListener("pointerdown", (event) => {
    if (!(event.target as HTMLElement).closest("button")) followPointer(event);
  });
  actionButton?.addEventListener("click", () => {
    if (state === "paused") togglePause();
    else begin();
  });
  window.addEventListener("keydown", (event) => {
    if (event.code !== "Space") return;
    event.preventDefault();
    if (state === "over") begin();
    else togglePause();
  });
  // 切换模式：立即重开一局，用同一套蛇头参数避免遗留上次的碰撞状态。
  for (const button of modeButtons) {
    button.addEventListener("click", () => {
      const next: Mode = button.dataset.snakeMode === "noDeath" ? "noDeath" : "death";
      if (next === mode) return;
      mode = next;
      writeStorage(MODE_KEY, mode);
      syncModeButtons();
      if (state === "idle") return;
      resetSnake();
      state = state === "paused" ? "paused" : "running";
      showState();
      if (state === "running") startLoop();
      else render(performance.now());
    });
  }
  document.addEventListener("visibilitychange", () => {
    lastTime = 0;
    if (document.hidden && state === "running") togglePause();
  });
  new ResizeObserver(resize).observe(canvas);
  if (stallNotice) stallNotice.textContent = copy.stalled;
  resize();
  syncModeButtons();
  showState();
  syncStats();
}
