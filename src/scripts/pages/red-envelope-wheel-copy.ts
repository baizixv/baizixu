/** 红包轮盘的中英文案：页面组件与游戏脚本共用，避免两处各写一份。 */
export interface WheelCopy {
  pageTitle: string;
  description: string;
  back: string;
  eyebrow: string;
  headingTop: string;
  headingAccent: string;
  lede: string;
  boardLabel: string;
  discLabel: string;
  hubText: string;
  spin: string;
  spinning: string;
  reset: string;
  hintLine: string;
  spinsLabel: string;
  winsLabel: string;
  totalLabel: string;
  readyTitle: string;
  readyNote: string;
  winTitle: string;
  winNote: string;
  loseTitle: string;
  loseNote: string;
  labelAmount: (amount: number) => string;
  labelThanks: string;
  rulesEyebrow: string;
  rulesTop: string;
  rulesAccent: string;
  rules: string[];
}

const zh: WheelCopy = {
  pageTitle: "红包轮盘 · 白子诩",
  description: "过年发红包用的轮盘：10 个金额（5—300 元）加上谢谢参与，打开页面时乱序一次，之后保持同一顺序。",
  back: "返回游戏介绍",
  eyebrow: "GAME LAB / LUCKY WHEEL",
  headingTop: "过年",
  headingAccent: "红包轮盘",
  lede: "过年发红包前先转一下：10 个金额（5 元到 300 元）加上 1 个「谢谢参与」，转盘等分成 11 块。打开页面时打乱一次顺序，之后不再变化；指针停在哪一块，全凭运气。",
  boardLabel: "红包轮盘",
  discLabel: "点击轮盘开始抽奖",
  hubText: "福",
  spin: "转一下",
  spinning: "转动中…",
  reset: "清空记录",
  hintLine: "点轮盘或按钮都能转 · 11 个等分扇形",
  spinsLabel: "已抽",
  winsLabel: "中红包",
  totalLabel: "累计",
  readyTitle: "轮盘已就绪",
  readyNote: "点「转一下」，看看今年的手气。",
  winTitle: "恭喜！抽到 {amount} 元红包",
  winNote: "记下这份好运，红包记得发出去。",
  loseTitle: "谢谢参与",
  loseNote: "这次没转中，再来一次吧。",
  labelAmount: (amount) => `${amount} 元`,
  labelThanks: "谢谢参与",
  rulesEyebrow: "HOW TO PLAY",
  rulesTop: "转盘怎么转，",
  rulesAccent: "红包怎么发。",
  rules: [
    "转盘等分成 11 块：10 个金额分别是 5、10、20、30、50、66、88、100、150、300 元，另外 1 块是「谢谢参与」。点轮盘本身或者下面的按钮都可以开始转动，轮盘会先快后慢地停下来。",
    "打开页面时 11 个奖项会随机打乱一次顺序，之后整个页面保持这个顺序，不会在每次抽奖前重新洗牌。结果由随机数决定，指针落在每一块的概率都是 1/11，约 9.09%。",
    "抽到金额会记入本页的累计统计：已抽次数、中红包次数和累计金额，只保存在你自己的浏览器里，不会上传。",
    "转盘只是过年发红包时的小道具：金额和概率都是公开的，抽到什么发什么，图个热闹。",
  ],
};

const en: WheelCopy = {
  pageTitle: "Red Envelope Wheel · Baizixu",
  description: "A Lunar New Year lucky wheel: ten amounts from 5 to 300 yuan plus a no-prize slice, shuffled once when the page loads.",
  back: "Back to the game",
  eyebrow: "GAME LAB / LUCKY WHEEL",
  headingTop: "Red envelope",
  headingAccent: "lucky wheel",
  lede: "Spin before handing out New Year red envelopes: ten amounts from ¥5 to ¥300 plus one “no prize” slice, split into 11 equal wedges. The order is shuffled once when the page loads and stays the same afterwards — where the pointer lands is pure luck.",
  boardLabel: "Red envelope wheel",
  discLabel: "Click the wheel to spin",
  hubText: "福",
  spin: "Spin",
  spinning: "Spinning…",
  reset: "Clear record",
  hintLine: "Click the wheel or the button · 11 equal wedges",
  spinsLabel: "Spins",
  winsLabel: "Wins",
  totalLabel: "Total",
  readyTitle: "Wheel is ready",
  readyNote: "Press Spin and see how your luck runs this year.",
  winTitle: "You won ¥{amount}!",
  winNote: "Note down your luck — and hand out the envelope.",
  loseTitle: "No prize this time",
  loseNote: "The pointer missed — give it another spin.",
  labelAmount: (amount) => `¥${amount}`,
  labelThanks: "No prize",
  rulesEyebrow: "HOW TO PLAY",
  rulesTop: "How the wheel spins,",
  rulesAccent: "how the money goes.",
  rules: [
    "The wheel is split into 11 equal wedges: ten amounts — 5, 10, 20, 30, 50, 66, 88, 100, 150 and 300 yuan — plus one “no prize” wedge. Click the wheel itself or the button below to spin: it starts fast and slows down gradually before stopping.",
    "The eleven prizes are shuffled once when the page loads and keep the same order for the whole visit — they are not reshuffled before each spin. The result still comes from a random number: each wedge has a 1/11 chance, about 9.09%.",
    "Wins are tallied on this page — spins, wins and total amount — and stored only in your own browser. Nothing is uploaded.",
    "The wheel is just a prop for handing out New Year red envelopes: the amounts and odds are public, and whatever it lands on is the envelope you give.",
  ],
};

export const redEnvelopeCopy = (isEn: boolean): WheelCopy => (isEn ? en : zh);
