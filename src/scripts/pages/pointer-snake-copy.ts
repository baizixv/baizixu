/** 跟手贪吃蛇的界面文案（按 html lang 切换）。 */

export interface SnakeCopy {
  idleTitle: string;
  idleNote: string;
  idleScore: string;
  start: string;
  paused: string;
  pausedNote: string;
  pausedScore: string;
  resume: string;
  over: string;
  overNote: string;
  again: string;
  scoreWord: string;
  bestWord: string;
}

const zh: SnakeCopy = {
  idleTitle: "移动鼠标，蛇就跟着走",
  idleNote: "蛇头会一直朝光标爬，吃到光点变长变快。空格暂停。",
  idleScore: "不需要键盘",
  start: "开始",
  paused: "已暂停",
  pausedNote: "蛇停住了。按空格或点按钮继续。",
  pausedScore: "慢慢来",
  resume: "继续",
  over: "撞到自己了",
  overNote: "下次绕开自己的身体，转大一点的弯。",
  again: "再来一局",
  scoreWord: "分数",
  bestWord: "最佳",
};

const en: SnakeCopy = {
  idleTitle: "Move the pointer to start",
  idleNote: "The head keeps crawling toward the cursor. Space pauses the run.",
  idleScore: "No keyboard needed",
  start: "Start",
  paused: "Paused",
  pausedNote: "The snake is holding still. Space resumes.",
  pausedScore: "Take your time",
  resume: "Resume",
  over: "You bit yourself",
  overNote: "Steer wide around your own tail next time.",
  again: "Play again",
  scoreWord: "Score",
  bestWord: "Best",
};

export const snakeCopy = (isEn: boolean): SnakeCopy => (isEn ? en : zh);
