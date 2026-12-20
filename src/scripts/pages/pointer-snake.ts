import { readStorage, writeStorage } from "../../lib/storage";
import { syncSegments, wireSegments } from "./pointer-snake-controls";
import { snakeCopy } from "./pointer-snake-copy";
import { applyItem, createStats, recalcSpeed, type SnakeStats } from "./pointer-snake-effects";
import { createHud } from "./pointer-snake-hud";
import {
  BOOST_SPEED,
  FIRST_SPECIAL_AT,
  ITEM_RADIUS,
  isSpeedMode,
  nextSpecialDelay,
  pickSpecialKind,
  SLOW_SPEED,
  SPECIAL_LIFETIME,
  type Item,
  type ItemKind,
  type SpeedMode,
} from "./pointer-snake-items";
import { POINTER_IDLE_MS, reflectOffWall, sampleBody, spawnDot, spawnSpecial, trimTrail, TURN_RATE } from "./pointer-snake-motion";
import { clamp, drawScene, HEAD_R, radiusAt, type Point } from "./pointer-snake-render";

/** 跟手贪吃蛇：蛇头一直向前爬，鼠标只管转向；可切经典/不死、恒定/经典/加速。 */

const BEST_KEY = "bai-pointer-snake-best";
const MODE_KEY = "bai-pointer-snake-mode";
const SPEED_KEY = "bai-pointer-snake-speed";
const DOT_COUNT = 3;
const NECK_SKIP = 5;

type State = "idle" | "running" | "paused" | "over";
type Mode = "death" | "noDeath";

const stage = document.querySelector<HTMLElement>("#snake-stage");
const canvas = document.querySelector<HTMLCanvasElement>("#snake-canvas");
const overlay = document.querySelector<HTMLElement>("#snake-overlay");
const actionButton = document.querySelector<HTMLButtonElement>("#snake-action");
const resetButton = document.querySelector<HTMLButtonElement>("#snake-reset");
const ctx = canvas?.getContext("2d") ?? null;

if (stage && canvas && ctx && overlay) {
  const copy = snakeCopy(document.documentElement.lang === "en");
  const hud = createHud(copy);
  let width = 0;
  let height = 0;
  let dpr = 1;
  let state: State = "idle";
  let raf = 0;
  let lastTime = 0;
  let elapsed = 0;
  let nextSpecialAt = FIRST_SPECIAL_AT;
  let stats: SnakeStats = createStats();
  let head: Point = { x: 0, y: 0 };
  let target: Point = { x: 0, y: 0 };
  let trail: Point[] = [];
  let body: Point[] = [];
  let items: Item[] = [];
  let facing: Point = { x: 1, y: 0 };
  let angle = 0;
  let pointerAt = -Infinity;
  let hasPointer = false;
  let best = readStorage<number>(BEST_KEY, 0);
  let mode: Mode = readStorage<Mode>(MODE_KEY, "death") === "noDeath" ? "noDeath" : "death";
  const storedSpeed = readStorage<string>(SPEED_KEY, "classic");
  let speedMode: SpeedMode = isSpeedMode(storedSpeed) ? storedSpeed : "classic";
  stats = createStats(speedMode);

  const render = (now: number) =>
    drawScene(ctx, { width, height, dpr, head, body, items, segments: stats.segments, facing, elapsed }, now);
  const spawnDotAt = () => spawnDot(width, height, head);
  const rebuildBody = () => sampleBody(head, trail, stats.segments);

  const resetSnake = () => {
    stats = createStats(speedMode);
    elapsed = 0;
    nextSpecialAt = FIRST_SPECIAL_AT;
    head = { x: width * 0.5, y: height * 0.55 };
    if (!hasPointer) target = { x: head.x + 1, y: head.y };
    trail = Array.from({ length: 160 }, (_, i) => ({ x: head.x - i * 3, y: head.y }));
    angle = 0;
    facing = { x: 1, y: 0 };
    items = Array.from({ length: DOT_COUNT }, spawnDotAt);
    body = rebuildBody();
    hud.syncStats(stats.score, best, stats.segments);
    hud.setStalled(false);
    hud.syncEffects(elapsed, stats.boostUntil, stats.slowUntil);
  };

  const eatItem = (kind: ItemKind) => {
    const toastKey = applyItem(kind, stats, elapsed);
    if (stats.score > best) {
      best = stats.score;
      writeStorage(BEST_KEY, best);
    }
    if (toastKey) hud.showToast(copy[toastKey], elapsed);
    hud.syncStats(stats.score, best, stats.segments);
  };

  const stopLoop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    lastTime = 0;
  };

  const step = (dt: number, now: number) => {
    elapsed += dt * 1000;
    // 特殊物品：一次只存在一个，到期自动消失；吃掉后重新计时再刷。
    const special = items.find((item) => item.kind !== "dot");
    if (special && special.expiresAt !== undefined && elapsed >= special.expiresAt) {
      items = items.filter((item) => item !== special);
    }
    if (!special && elapsed >= nextSpecialAt) {
      items.push(spawnSpecial(width, height, head, elapsed, pickSpecialKind(), SPECIAL_LIFETIME));
      nextSpecialAt = elapsed + nextSpecialDelay();
    }
    if (now - pointerAt < POINTER_IDLE_MS) {
      const desired = Math.atan2(target.y - head.y, target.x - head.x);
      const turn = Math.atan2(Math.sin(desired - angle), Math.cos(desired - angle));
      angle += clamp(turn, -TURN_RATE * dt, TURN_RATE * dt);
    }
    const speedMultiplier =
      (elapsed < stats.boostUntil ? BOOST_SPEED : 1) * (elapsed < stats.slowUntil ? SLOW_SPEED : 1);
    const from = { x: head.x, y: head.y };
    head.x += Math.cos(angle) * stats.speed * speedMultiplier * dt;
    head.y += Math.sin(angle) * stats.speed * speedMultiplier * dt;
    if (head.x < HEAD_R || head.x > width - HEAD_R) {
      angle = reflectOffWall(Math.sin(angle), head.x < HEAD_R ? 1 : -1, true);
      head.x = clamp(head.x, HEAD_R, width - HEAD_R);
    }
    if (head.y < HEAD_R || head.y > height - HEAD_R) {
      angle = reflectOffWall(Math.cos(angle), head.y < HEAD_R ? 1 : -1, false);
      head.y = clamp(head.y, HEAD_R, height - HEAD_R);
    }
    facing = { x: Math.cos(angle), y: Math.sin(angle) };

    // 撞到自己的身体：不死模式原地停住；经典模式结束本局。
    const blocked = body.some((point, index) => {
      if (index < NECK_SKIP) return false;
      return Math.hypot(point.x - head.x, point.y - head.y) < HEAD_R * 0.72 + radiusAt(stats.segments, index);
    });
    if (blocked) {
      head.x = from.x;
      head.y = from.y;
      if (mode === "noDeath") hud.setStalled(true);
      else {
        state = "over";
        stopLoop();
        hud.renderState(state, stats.score, best);
      }
      return;
    }
    hud.setStalled(false);
    trail.unshift({ x: head.x, y: head.y });
    trimTrail(head, trail, stats.segments);
    body = rebuildBody();

    for (let i = items.length - 1; i >= 0; i -= 1) {
      const item = items[i];
      if (Math.hypot(item.x - head.x, item.y - head.y) >= HEAD_R + ITEM_RADIUS[item.kind]) continue;
      eatItem(item.kind);
      if (item.kind === "dot") items[i] = spawnDotAt();
      else items.splice(i, 1);
      body = rebuildBody();
    }
    hud.syncEffects(elapsed, stats.boostUntil, stats.slowUntil);
    hud.syncToast(elapsed);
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
    hud.renderState(state, stats.score, best);
    startLoop();
  };

  const restart = () => {
    resetSnake();
    if (state === "idle") {
      hud.renderState(state, stats.score, best);
      render(performance.now());
      return;
    }
    state = "running";
    hud.renderState(state, stats.score, best);
    startLoop();
  };

  const togglePause = () => {
    if (state === "running") {
      state = "paused";
      stopLoop();
      hud.renderState(state, stats.score, best);
      render(performance.now());
    } else if (state === "paused") {
      state = "running";
      hud.renderState(state, stats.score, best);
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
      items = items.map((item) => ({ ...item, ...scale(item) }));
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

  const setPlayMode = (value: string) => {
    const next: Mode = value === "noDeath" ? "noDeath" : "death";
    if (next === mode) return;
    mode = next;
    writeStorage(MODE_KEY, mode);
    syncSegments(modeButtons, "snakeMode", mode);
    if (state !== "idle") restart();
  };
  const setSpeedMode = (value: string) => {
    if (!isSpeedMode(value) || value === speedMode) return;
    speedMode = value;
    writeStorage(SPEED_KEY, speedMode);
    stats.speedMode = speedMode;
    recalcSpeed(stats);
    syncSegments(speedButtons, "snakeSpeed", speedMode);
  };
  const modeButtons = wireSegments("[data-snake-mode]", "snakeMode", setPlayMode);
  const speedButtons = wireSegments("[data-snake-speed]", "snakeSpeed", setSpeedMode);

  stage.addEventListener("pointermove", (event) => {
    if (state !== "paused" && state !== "over") followPointer(event);
  });
  stage.addEventListener("pointerdown", (event) => {
    if (!(event.target as HTMLElement).closest("button")) followPointer(event);
  });
  actionButton?.addEventListener("click", () => (state === "paused" ? togglePause() : begin()));
  resetButton?.addEventListener("click", restart);
  window.addEventListener("keydown", (event) => {
    if (event.code === "KeyR") return restart();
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
  syncSegments(modeButtons, "snakeMode", mode);
  syncSegments(speedButtons, "snakeSpeed", speedMode);
  hud.renderState(state, stats.score, best);
  hud.syncStats(stats.score, best, stats.segments);
}
