/** 跟手贪吃蛇的计分与道具效果结算：只改传进来的 stats，不碰 DOM。 */

import type { SnakeCopy } from "./pointer-snake-copy";
import {
  BASE_SPEED,
  BOOST_MS,
  BOOST_SCORE,
  BOX_BONUS,
  BOX_BOOST_MS,
  BOX_SHRINK,
  MAX_SPEED,
  SLOW_MS,
  SPEED_STEP,
  X10_GROW,
  X10_SCORE,
  pickBoxOutcome,
  type ItemKind,
} from "./pointer-snake-items";

export interface SnakeStats {
  score: number;
  segments: number;
  speed: number;
  /** 加速 / 减速到期的游戏时钟（毫秒） */
  boostUntil: number;
  slowUntil: number;
}

export type ToastKey = Extract<
  keyof SnakeCopy,
  "toastX10" | "toastBoost" | "toastSlow" | "boxScore" | "boxBoost" | "boxSlow" | "boxShrink"
>;

export const createStats = (): SnakeStats => ({
  score: 0,
  segments: 6,
  speed: BASE_SPEED,
  boostUntil: 0,
  slowUntil: 0,
});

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
    stats.speed = Math.min(MAX_SPEED, BASE_SPEED + stats.score * SPEED_STEP);
    return null;
  }
  if (kind === "x10") {
    stats.score += X10_SCORE * multiplier;
    stats.segments += X10_GROW;
    stats.speed = Math.min(MAX_SPEED, BASE_SPEED + stats.score * SPEED_STEP);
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
