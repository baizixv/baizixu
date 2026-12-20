/** 跟手贪吃蛇的物品表：普通金点 + 四种限时特殊物品（×10 光点 / 加速 / 减速 / 盲盒）。 */

export type ItemKind = "dot" | "x10" | "boost" | "slow" | "box";

export interface Item {
  x: number;
  y: number;
  /** 呼吸动画相位 */
  phase: number;
  kind: ItemKind;
  /** 特殊物品的游戏时钟到期时间（毫秒）；普通金点没有 */
  expiresAt?: number;
}

/** 特殊物品在场上停留时长（毫秒）。 */
export const SPECIAL_LIFETIME = 10_000;
/** 加速：持续时长、速度倍率、得分倍率。 */
export const BOOST_MS = 8_000;
export const BOOST_SPEED = 1.45;
export const BOOST_SCORE = 2;
/** 减速：持续时长、速度倍率。 */
export const SLOW_MS = 8_000;
export const SLOW_SPEED = 0.65;
/** 盲盒开出的加速 / 减速时长，以及缩身体节数。 */
export const BOX_BOOST_MS = 6_000;
export const BOX_BONUS = 15;
export const BOX_SHRINK = 4;
/** 吃掉 ×10 光点的收益。 */
export const X10_SCORE = 10;
export const X10_GROW = 2;
/** 每吃一个普通金点的加速度，以及速度的上下限。 */
export const SPEED_STEP = 5;
export const BASE_SPEED = 165;
export const MAX_SPEED = 400;

/** 速度模式：恒定（不吃快）/ 经典（越吃越快）/ 加速（起步更快、上限更高）。 */
export type SpeedMode = "constant" | "classic" | "fast";

export const SPEED_MODES: Record<SpeedMode, { base: number; step: number; max: number }> = {
  constant: { base: BASE_SPEED, step: 0, max: BASE_SPEED },
  classic: { base: BASE_SPEED, step: SPEED_STEP, max: MAX_SPEED },
  fast: { base: 245, step: 8, max: 520 },
};

export const isSpeedMode = (value: string): value is SpeedMode => value in SPEED_MODES;

/** 每种物品的碰撞 / 绘制半径（普通金点沿用 FOOD_R）。 */
export const ITEM_RADIUS: Record<ItemKind, number> = {
  dot: 7,
  x10: 10,
  boost: 9,
  slow: 9,
  box: 9,
};

/** 特殊物品权重：×10 最常见，盲盒最稀有。 */
const SPECIAL_WEIGHTS: { kind: ItemKind; weight: number }[] = [
  { kind: "x10", weight: 0.32 },
  { kind: "boost", weight: 0.25 },
  { kind: "slow", weight: 0.25 },
  { kind: "box", weight: 0.18 },
];

export const pickSpecialKind = (): ItemKind => {
  let roll = Math.random();
  for (const entry of SPECIAL_WEIGHTS) {
    roll -= entry.weight;
    if (roll <= 0) return entry.kind;
  }
  return "x10";
};

export type BoxOutcome = "score" | "boost" | "slow" | "shrink";

const BOX_OUTCOMES: BoxOutcome[] = ["score", "boost", "slow", "shrink"];

export const pickBoxOutcome = (): BoxOutcome =>
  BOX_OUTCOMES[Math.min(BOX_OUTCOMES.length - 1, Math.floor(Math.random() * BOX_OUTCOMES.length))];

/** 特殊物品第一次出现的游戏时钟（毫秒），之后每隔 9–14 秒再刷一个。 */
export const FIRST_SPECIAL_AT = 6_500;
export const nextSpecialDelay = () => 9_000 + Math.random() * 5_000;
