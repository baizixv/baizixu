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
  stalled: string;
}

const zh: SnakeCopy = {
  idleTitle: "移动鼠标，蛇就跟着走",
  idleNote: "蛇头会一直朝光标爬，吃到光点变长变快。鼠标停下它也会继续向前。空格可以暂停。",
  idleScore: "不需要键盘",
  start: "开始",
  paused: "已暂停",
  pausedNote: "蛇停住了。按空格或点按钮继续。",
  pausedScore: "慢慢来",
  resume: "继续",
  stalled: "卡住了 · 移动鼠标带它出来",
};

const en: SnakeCopy = {
  idleTitle: "Move the pointer to start",
  idleNote: "The head chases the cursor, and keeps crawling forward when the pointer rests. Space pauses.",
  idleScore: "No keyboard needed",
  start: "Start",
  paused: "Paused",
  pausedNote: "The snake is holding still. Space resumes.",
  pausedScore: "Take your time",
  resume: "Resume",
  stalled: "Stuck · move the pointer to lead it out",
};

export const snakeCopy = (isEn: boolean): SnakeCopy => (isEn ? en : zh);
