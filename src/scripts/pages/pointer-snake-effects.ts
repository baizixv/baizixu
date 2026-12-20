/** 跟手贪吃蛇的计分与道具效果结算：只改传进来的 stats，不碰 DOM。 */

import type { SnakeCopy } from "./pointer-snake-copy";
import {
  BOOST_MS,
  BOOST_SCORE,
  BOX_BONUS,
  BOX_BOOST_MS,
  BOX_SHRINK,
  SLOW_MS,
  SPEED_MODES,
  X10_GROW,
  X10_SCORE,
  pickBoxOutcome,
  type ItemKind,
  type SpeedMode,
} from "./pointer-snake-items";

export interface SnakeStats {
  score: number;
  segments: number;
  speed: number;
  speedMode: SpeedMode;
  /** 加速 / 减速到期的游戏时钟（毫秒） */
  boostUntil: number;
  slowUntil: number;
}

export type ToastKey = Extract<
  keyof SnakeCopy,
  "toastX10" | "toastBoost" | "toastSlow" | "boxScore" | "boxBoost" | "boxSlow" | "boxShrink"
>;

export const createStats = (speedMode: SpeedMode = "classic"): SnakeStats => ({
  score: 0,
  segments: 6,
  speed: SPEED_MODES[speedMode].base,
  speedMode,
  boostUntil: 0,
  slowUntil: 0,
});

/** 根据当前分数与速度模式重算基础速度（恒定模式始终是同一个值）。 */
export const recalcSpeed = (stats: SnakeStats) => {
  const profile = SPEED_MODES[stats.speedMode];
  stats.speed = Math.min(profile.max, profile.base + stats.score * profile.step);
};

/** 吃掉一个物品后的结算，返回需要弹出的提示文案键（没有提示时为 null）。 */
export const applyItem = (kind: ItemKind, stats: SnakeStats, elapsed: number): ToastKey | null => {
  const multiplier = elapsed < stats.boostUntil ? BOOST_SCORE : 1;
  const boost = (ms: number) => {
    stats.boostUntil = elapsed + ms;
    stats.slowUntil = 0;
  };
  const slow = (ms: number) => {
    stats.slowUntil = elapsed + ms;
    stats.boostUntil = 0;
  };

  if (kind === "dot") {
    stats.score += multiplier;
    stats.segments += 1;
    recalcSpeed(stats);
    return null;
  }
  if (kind === "x10") {
    stats.score += X10_SCORE * multiplier;
    stats.segments += X10_GROW;
    recalcSpeed(stats);
    return "toastX10";
  }
  if (kind === "boost") {
    boost(BOOST_MS);
    return "toastBoost";
  }
  if (kind === "slow") {
    slow(SLOW_MS);
    return "toastSlow";
  }

  // 盲盒：四种结果等概率。
  const outcome = pickBoxOutcome();
  if (outcome === "score") {
    stats.score += BOX_BONUS * multiplier;
    return "boxScore";
  }
  if (outcome === "boost") {
    boost(BOX_BOOST_MS);
    return "boxBoost";
  }
  if (outcome === "slow") {
    slow(BOX_BOOST_MS);
    return "boxSlow";
  }
  stats.segments = Math.max(4, stats.segments - BOX_SHRINK);
  return "boxShrink";
};
