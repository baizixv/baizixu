/** 跟手贪吃蛇的绘制层：只依赖传入的视图状态，不读写游戏逻辑。 */

export type Point = { x: number; y: number };
export type Food = Point & { phase: number };

export interface SnakeView {
  width: number;
  height: number;
  dpr: number;
  head: Point;
  body: Point[];
  foods: Food[];
  segments: number;
  facing: Point;
}

export const HEAD_R = 11;
export const TAIL_R = 5;
export const FOOD_R = 7;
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

const drawFoods = (ctx: CanvasRenderingContext2D, foods: Food[], now: number) => {
  for (const food of foods) {
    const pulse = 1 + Math.sin(now / 280 + food.phase) * 0.16;
    ctx.beginPath();
    ctx.arc(food.x, food.y, FOOD_R * pulse, 0, Math.PI * 2);
    ctx.fillStyle = "#f3ca51";
    ctx.shadowColor = "rgba(243, 202, 81, 0.85)";
    ctx.shadowBlur = 22;
    ctx.fill();
    ctx.shadowBlur = 0;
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
  drawFoods(ctx, view.foods, now);
  drawSnake(ctx, view);
  drawEyes(ctx, view);
};
