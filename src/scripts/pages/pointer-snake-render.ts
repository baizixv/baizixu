/** 跟手贪吃蛇的绘制层：只依赖传入的视图状态，不读写游戏逻辑。 */

import { ITEM_RADIUS, type Item } from "./pointer-snake-items";

export type Point = { x: number; y: number };

export interface SnakeView {
  width: number;
  height: number;
  dpr: number;
  head: Point;
  body: Point[];
  items: Item[];
  segments: number;
  facing: Point;
  /** 游戏时钟（受暂停影响），用于特殊物品剩余时间。 */
  elapsed: number;
}

export const HEAD_R = 11;
export const TAIL_R = 5;
const HEAD_COLOR = [196, 250, 206];
const TAIL_COLOR = [28, 132, 96];

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const radiusAt = (segments: number, index: number) =>
  mix(HEAD_R, TAIL_R, segments > 1 ? index / (segments - 1) : 1);

const shade = (from: number[], to: number[], t: number) =>
  `rgb(${Math.round(mix(from[0], to[0], t))},${Math.round(mix(from[1], to[1], t))},${Math.round(mix(from[2], to[2], t))})`;

const drawGrid = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
  ctx.fillStyle = "rgba(244, 241, 235, 0.07)";
  for (let x = 30; x < width; x += 40) {
    for (let y = 30; y < height; y += 40) ctx.fillRect(x, y, 2, 2);
  }
};

const circle = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, glow?: string) => {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (glow) {
    ctx.shadowColor = glow;
    ctx.shadowBlur = 22;
  }
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.shadowBlur = 0;
};

const label = (ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, fill: string) => {
  ctx.font = `700 ${size}px "Manrope", Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
};

/** 加速道具：橙色圆 + 闪电。 */
const drawBoost = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  circle(ctx, x, y, r, "#ff8a3d", "rgba(255, 138, 61, 0.8)");
  ctx.beginPath();
  ctx.moveTo(x + r * 0.1, y - r * 0.62);
  ctx.lineTo(x - r * 0.42, y + r * 0.08);
  ctx.lineTo(x - r * 0.02, y + r * 0.08);
  ctx.lineTo(x - r * 0.16, y + r * 0.62);
  ctx.lineTo(x + r * 0.44, y - r * 0.12);
  ctx.lineTo(x + r * 0.04, y - r * 0.12);
  ctx.closePath();
  ctx.fillStyle = "#2b1405";
  ctx.fill();
};

/** 减速道具：冰蓝圆 + 雪花。 */
const drawSlow = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  circle(ctx, x, y, r, "#4ea7f0", "rgba(78, 167, 240, 0.8)");
  ctx.strokeStyle = "#f4f1eb";
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  for (let i = 0; i < 3; i += 1) {
    const angle = (Math.PI / 3) * i;
    const dx = Math.cos(angle) * r * 0.62;
    const dy = Math.sin(angle) * r * 0.62;
    ctx.beginPath();
    ctx.moveTo(x - dx, y - dy);
    ctx.lineTo(x + dx, y + dy);
    ctx.stroke();
  }
};

/** 盲盒：浅色方块 + 问号。 */
const drawBox = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  const side = r * 2;
  ctx.beginPath();
  ctx.roundRect(x - r, y - r, side, side, 4);
  ctx.shadowColor = "rgba(244, 241, 235, 0.6)";
  ctx.shadowBlur = 18;
  ctx.fillStyle = "#f4f1eb";
  ctx.fill();
  ctx.shadowBlur = 0;
  label(ctx, "?", x, y + 0.5, r * 1.5, "#12151a");
};

const drawItem = (ctx: CanvasRenderingContext2D, item: Item, pulse: number) => {
  const x = item.x;
  const y = item.y;
  if (item.kind === "dot") {
    circle(ctx, x, y, ITEM_RADIUS.dot * pulse, "#f3ca51", "rgba(243, 202, 81, 0.85)");
    return;
  }
  if (item.kind === "x10") {
    const r = ITEM_RADIUS.x10 * pulse;
    circle(ctx, x, y, r, "#ffd54a", "rgba(255, 213, 74, 0.9)");
    ctx.beginPath();
    ctx.arc(x, y, r + 4, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255, 213, 74, 0.6)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    label(ctx, "×10", x, y + 0.5, r * 0.95, "#2b1d00");
    return;
  }
  if (item.kind === "boost") drawBoost(ctx, x, y, ITEM_RADIUS.boost * pulse);
  else if (item.kind === "slow") drawSlow(ctx, x, y, ITEM_RADIUS.slow * pulse);
  else drawBox(ctx, x, y, ITEM_RADIUS.box * pulse);
};

const drawItems = (ctx: CanvasRenderingContext2D, items: Item[], elapsed: number, now: number) => {
  for (const item of items) {
    if (item.expiresAt !== undefined) {
      const remaining = item.expiresAt - elapsed;
      // 最后 3 秒开始闪烁，提示快消失了。
      if (remaining < 3000 && Math.floor(remaining / 160) % 2 === 0) continue;
    }
    drawItem(ctx, item, 1 + Math.sin(now / 280 + item.phase) * 0.16);
  }
};

const drawSnake = (ctx: CanvasRenderingContext2D, view: SnakeView) => {
  for (let i = view.body.length - 1; i >= 0; i -= 1) {
    const point = view.body[i];
    ctx.beginPath();
    ctx.arc(point.x, point.y, radiusAt(view.segments, i), 0, Math.PI * 2);
    ctx.fillStyle = shade(HEAD_COLOR, TAIL_COLOR, view.segments > 1 ? i / (view.segments - 1) : 0);
    ctx.fill();
  }
};

const drawEyes = (ctx: CanvasRenderingContext2D, view: SnakeView) => {
  const offset = radiusAt(view.segments, 0) * 0.42;
  const sideX = -view.facing.y;
  const sideY = view.facing.x;
  for (const sign of [-1, 1]) {
    const ex = view.head.x + view.facing.x * offset * 1.2 + sideX * offset * sign;
    const ey = view.head.y + view.facing.y * offset * 1.2 + sideY * offset * sign;
    ctx.beginPath();
    ctx.arc(ex, ey, 2.4, 0, Math.PI * 2);
    ctx.fillStyle = "#0b1a14";
    ctx.fill();
  }
};

export const drawScene = (ctx: CanvasRenderingContext2D, view: SnakeView, now: number) => {
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  ctx.clearRect(0, 0, view.width, view.height);
  drawGrid(ctx, view.width, view.height);
  drawItems(ctx, view.items, view.elapsed, now);
  drawSnake(ctx, view);
  drawEyes(ctx, view);
};
