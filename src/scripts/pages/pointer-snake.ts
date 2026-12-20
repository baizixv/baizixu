import { readStorage, writeStorage } from "../../lib/storage";
import { snakeCopy } from "./pointer-snake-copy";
import { clamp, drawScene, HEAD_R, FOOD_R, mix, radiusAt, type Food, type Point } from "./pointer-snake-render";

/** 跟手贪吃蛇：蛇头始终朝鼠标指针爬，撞到自己就结束。无键盘操作，适合随手玩两分钟。 */

const BEST_KEY = "bai-pointer-snake-best";
const SPACING = 11;
const BASE_SPEED = 165;
const MAX_SPEED = 400;
const SPEED_STEP = 5;
const START_SEGMENTS = 6;
const FOOD_COUNT = 3;
const NECK_SKIP = 5;

type State = "idle" | "running" | "paused" | "over";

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
  let hasPointer = false;
  let best = readStorage<number>(BEST_KEY, 0);

  const render = (now: number) =>
    drawScene(ctx, { width, height, dpr, head, body, foods, segments, facing }, now);

  const syncStats = () => {
    if (scoreOutput) scoreOutput.textContent = String(score);
    if (bestOutput) bestOutput.textContent = String(best);
    if (lengthOutput) lengthOutput.textContent = String(segments);
  };

  const spawnFood = (): Food => {
    const margin = 34;
    for (let attempt = 0; attempt < 40; attempt += 1) {
      const point = {
        x: margin + Math.random() * Math.max(1, width - margin * 2),
        y: margin + Math.random() * Math.max(1, height - margin * 2),
        phase: Math.random() * Math.PI * 2,
      };
      if (Math.hypot(point.x - head.x, point.y - head.y) > 70) return point;
    }
    return { x: width / 2, y: height / 2, phase: 0 };
  };

  /** 把蛇头与历史轨迹按固定间距采样成身体各节坐标。 */
  const sampleBody = (): Point[] => {
    const points: Point[] = [{ x: head.x, y: head.y }];
    let walked = 0;
    let needed = SPACING;
    let prev = head;
    for (let i = 0; i < trail.length && points.length < segments; i += 1) {
      const current = trail[i];
      const step = Math.hypot(current.x - prev.x, current.y - prev.y);
      if (step <= 1e-6) continue;
      while (walked + step >= needed && points.length < segments) {
        const t = (needed - walked) / step;
        points.push({ x: mix(prev.x, current.x, t), y: mix(prev.y, current.y, t) });
        needed += SPACING;
      }
      walked += step;
      prev = current;
    }
    while (points.length < segments) points.push({ ...points[points.length - 1] });
    return points;
  };

  const trimTrail = () => {
    const limit = segments * SPACING + 60;
    let walked = 0;
    let prev = head;
    for (let i = 0; i < trail.length; i += 1) {
      walked += Math.hypot(trail[i].x - prev.x, trail[i].y - prev.y);
      prev = trail[i];
      if (walked > limit) {
        trail.length = i + 1;
        return;
      }
    }
  };

  const resetSnake = () => {
    segments = START_SEGMENTS;
    score = 0;
    speed = BASE_SPEED;
    head = { x: width * 0.5, y: height * 0.55 };
    if (!hasPointer) target = { x: head.x + 1, y: head.y };
    trail = Array.from({ length: 160 }, (_, i) => ({ x: head.x - i * 3, y: head.y }));
    facing = { x: 1, y: 0 };
    foods = [];
    for (let i = 0; i < FOOD_COUNT; i += 1) foods.push(spawnFood());
    body = sampleBody();
    syncStats();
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

  const stopLoop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    lastTime = 0;
  };

  const step = (dt: number) => {
    const dx = target.x - head.x;
    const dy = target.y - head.y;
    const distance = Math.hypot(dx, dy);
    if (distance > 0.6) {
      const move = Math.min(speed * dt, distance);
      facing = { x: dx / distance, y: dy / distance };
      head.x += facing.x * move;
      head.y += facing.y * move;
    }
    head.x = clamp(head.x, HEAD_R, width - HEAD_R);
    head.y = clamp(head.y, HEAD_R, height - HEAD_R);
    trail.unshift({ x: head.x, y: head.y });
    trimTrail();
    body = sampleBody();

    for (let i = 0; i < foods.length; i += 1) {
      if (Math.hypot(foods[i].x - head.x, foods[i].y - head.y) < HEAD_R + FOOD_R) {
        score += 1;
        segments += 1;
        speed = Math.min(MAX_SPEED, BASE_SPEED + score * SPEED_STEP);
        foods[i] = spawnFood();
        if (score > best) {
          best = score;
          writeStorage(BEST_KEY, best);
        }
        body = sampleBody();
        syncStats();
      }
    }

    for (let i = NECK_SKIP; i < body.length; i += 1) {
      if (Math.hypot(body[i].x - head.x, body[i].y - head.y) < HEAD_R * 0.72 + radiusAt(segments, i)) {
        state = "over";
        stopLoop();
        showState();
        return;
      }
    }
  };

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = lastTime ? Math.min(0.04, (now - lastTime) / 1000) : 0;
    lastTime = now;
    if (state === "running") step(dt);
    if (state === "running" || state === "over") render(now);
  };

  const startLoop = () => {
    stopLoop();
    raf = requestAnimationFrame(frame);
  };

  const begin = () => {
    if (state === "over" || state === "idle") resetSnake();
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
      body = sampleBody();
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

  stage.addEventListener("pointermove", (event) => {
    if (state === "paused" || state === "over") return;
    target = pointAt(event);
    hasPointer = true;
    if (state === "idle") begin();
  });
  stage.addEventListener("pointerdown", (event) => {
    if ((event.target as HTMLElement).closest("button")) return;
    target = pointAt(event);
    hasPointer = true;
    if (state === "idle") begin();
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
  document.addEventListener("visibilitychange", () => {
    lastTime = 0;
    if (document.hidden && state === "running") togglePause();
  });
  new ResizeObserver(resize).observe(canvas);
  resize();
  showState();
  syncStats();
}
