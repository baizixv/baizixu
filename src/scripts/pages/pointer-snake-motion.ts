/** 跟手贪吃蛇的运动学：食物落点、身体采样、边界反弹。纯函数，不碰 DOM。 */

import { ITEM_RADIUS, type Item, type ItemKind } from "./pointer-snake-items";
import { clamp, mix, type Point } from "./pointer-snake-render";

/** 相邻两节身体中心点的间距。 */
export const SPACING = 11;
/** 鼠标停住多久之后不再转向，改为沿当前方向继续前进。 */
export const POINTER_IDLE_MS = 260;
/** 每秒最大转向弧度。 */
export const TURN_RATE = 7;
const BOUNCE_JITTER = 0.22;
/** 撞墙反弹时保留的最小切向分量，避免正撞时 180° 原路返回、直接撞上自己的身体。 */
const MIN_TANGENT = 0.45;

/** 普通金点：随机落点，避开蛇头附近。 */
export const spawnDot = (width: number, height: number, head: Point): Item => {
  const margin = 34;
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const point = {
      x: margin + Math.random() * Math.max(1, width - margin * 2),
      y: margin + Math.random() * Math.max(1, height - margin * 2),
      phase: Math.random() * Math.PI * 2,
    };
    if (Math.hypot(point.x - head.x, point.y - head.y) > 70) return { ...point, kind: "dot" };
  }
  return { x: width / 2, y: height / 2, phase: 0, kind: "dot" };
};

/** 特殊物品：离蛇头更远一点、避开边界，并带到期时间。 */
export const spawnSpecial = (
  width: number,
  height: number,
  head: Point,
  elapsed: number,
  kind: ItemKind,
  lifetime: number,
): Item => {
  const margin = ITEM_RADIUS[kind] + 26;
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const point = {
      x: margin + Math.random() * Math.max(1, width - margin * 2),
      y: margin + Math.random() * Math.max(1, height - margin * 2),
    };
    if (Math.hypot(point.x - head.x, point.y - head.y) > 110) {
      return { ...point, phase: Math.random() * Math.PI * 2, kind, expiresAt: elapsed + lifetime };
    }
  }
  return { x: width / 2, y: height / 2, phase: 0, kind, expiresAt: elapsed + lifetime };
};

/** 把蛇头与历史轨迹按固定间距采样成身体各节坐标。 */
export const sampleBody = (head: Point, trail: Point[], segments: number): Point[] => {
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

/** 丢掉超出身体所需长度的旧轨迹点（原地截断）。 */
export const trimTrail = (head: Point, trail: Point[], segments: number): void => {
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

/** 撞墙后沿墙擦出去：保留切向分量、法向反向；切向太小时提到最小值。 */
export const reflectOffWall = (
  tangent: number,
  inwardSign: number,
  vertical: boolean,
): number => {
  let along = tangent + (Math.random() - 0.5) * BOUNCE_JITTER;
  if (Math.abs(along) < MIN_TANGENT) along = (along < 0 ? -1 : 1) * MIN_TANGENT;
  along = clamp(along, -0.9, 0.9);
  const normal = Math.sqrt(1 - along * along) * inwardSign;
  return vertical ? Math.atan2(along, normal) : Math.atan2(normal, along);
};
