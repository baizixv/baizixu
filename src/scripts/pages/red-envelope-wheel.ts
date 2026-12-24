import { readStorage, writeStorage } from "../../lib/storage";
import { redEnvelopeCopy } from "./red-envelope-wheel-copy";

/** 红包轮盘：10 个金额 + 1 个谢谢参与，共 11 个等分扇形。 */
const AMOUNTS = [5, 10, 20, 30, 50, 66, 88, 100, 150, 300];
const THANKS = -1;
type Item = number;

const STORAGE_KEY = "bai-red-envelope-wheel";
const SIZE = 640;
const COLORS = ["#c8321f", "#f0a323", "#8f1f14"];
const TURNS = 8;
const SPIN_MS = 5200;
/** 先快后慢：easeOutExpo，最后阶段几乎是在慢慢蹭停。 */
const SPIN_EASING = "cubic-bezier(0.16, 1, 0.3, 1)";

interface WheelStats {
  spins: number;
  wins: number;
  total: number;
}

const canvas = document.querySelector<HTMLCanvasElement>("#wheel-canvas");
const disc = document.querySelector<HTMLElement>("#wheel-disc");
const spinButton = document.querySelector<HTMLButtonElement>("#wheel-spin");
const spinLabel = document.querySelector<HTMLElement>("#wheel-spin-label");
const resetButton = document.querySelector<HTMLButtonElement>("#wheel-reset");
const result = document.querySelector<HTMLElement>("#wheel-result");
const resultTitle = document.querySelector<HTMLElement>("#wheel-result-title");
const resultNote = document.querySelector<HTMLElement>("#wheel-result-note");
const spinsEl = document.querySelector<HTMLElement>("#wheel-spins");
const winsEl = document.querySelector<HTMLElement>("#wheel-wins");
const totalEl = document.querySelector<HTMLElement>("#wheel-total");

if (canvas && spinButton) {
  const copy = redEnvelopeCopy(document.documentElement.lang === "en");
  const ctx = canvas.getContext("2d");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const spinMs = reduced ? 450 : SPIN_MS;

  const readStats = (): WheelStats => {
    const raw = readStorage<Partial<WheelStats> | null>(STORAGE_KEY, null);
    if (!raw || typeof raw !== "object") return { spins: 0, wins: 0, total: 0 };
    const num = (value: unknown) => (typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0);
    return { spins: num(raw.spins), wins: num(raw.wins), total: num(raw.total) };
  };

  let stats: WheelStats = readStats();
  let items: Item[] = shuffle([...AMOUNTS, THANKS]);
  let rotation = 0;
  let spinning = false;
  let timer = 0;

  function shuffle<T>(list: T[]): T[] {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  const labelFor = (item: Item) => (item === THANKS ? copy.labelThanks : copy.labelAmount(item));

  const sizeCanvas = () => {
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = SIZE * dpr;
    canvas.height = SIZE * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const drawWheel = () => {
    if (!ctx) return;
    sizeCanvas();
    const center = SIZE / 2;
    const radius = center - 8;
    const seg = (Math.PI * 2) / items.length;
    ctx.clearRect(0, 0, SIZE, SIZE);
    items.forEach((item, i) => {
      const start = -Math.PI / 2 + i * seg;
      const end = start + seg;
      const colorIndex = i % COLORS.length;
      ctx.beginPath();
      ctx.moveTo(center, center);
      ctx.arc(center, center, radius, start, end);
      ctx.closePath();
      ctx.fillStyle = COLORS[colorIndex];
      ctx.fill();
      ctx.strokeStyle = "#2a0d0a";
      ctx.lineWidth = 3;
      ctx.stroke();

      // 左半边的文字翻转 180°，避免倒着读。
      const mid = start + seg / 2;
      const midDeg = ((((mid * 180) / Math.PI) % 360) + 360) % 360;
      const flipped = midDeg > 90 && midDeg < 270;
      ctx.save();
      ctx.translate(center, center);
      ctx.rotate(flipped ? mid + Math.PI : mid);
      ctx.fillStyle = colorIndex === 1 ? "#2a1608" : "#fff4dc";
      ctx.font = '800 26px "Manrope", "Noto Sans SC", sans-serif';
      ctx.textAlign = flipped ? "left" : "right";
      ctx.textBaseline = "middle";
      ctx.fillText(labelFor(item), flipped ? -(radius - 26) : radius - 26, 0);
      ctx.restore();
    });
    // 外圈金边与小圆点
    ctx.beginPath();
    ctx.arc(center, center, radius, 0, Math.PI * 2);
    ctx.strokeStyle = "#f3ca51";
    ctx.lineWidth = 10;
    ctx.stroke();
    items.forEach((_, i) => {
      const angle = -Math.PI / 2 + i * seg;
      const x = center + Math.cos(angle) * (radius - 13);
      const y = center + Math.sin(angle) * (radius - 13);
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fillStyle = "#fff1c2";
      ctx.fill();
    });
  };

  const renderStats = () => {
    if (spinsEl) spinsEl.textContent = String(stats.spins);
    if (winsEl) winsEl.textContent = String(stats.wins);
    if (totalEl) totalEl.textContent = `¥${stats.total}`;
  };

  const saveStats = () => writeStorage(STORAGE_KEY, stats);

  const setResult = (kind: "ready" | "win" | "lose") => {
    if (!result) return;
    result.dataset.state = kind;
  };

  const setBusy = (busy: boolean) => {
    spinning = busy;
    spinButton.disabled = busy;
    spinButton.setAttribute("aria-busy", String(busy));
    disc?.setAttribute("aria-busy", String(busy));
    disc?.setAttribute("aria-disabled", String(busy));
    if (spinLabel) spinLabel.textContent = busy ? copy.spinning : copy.spin;
  };

  const finish = (item: Item) => {
    stats.spins += 1;
    if (item !== THANKS) {
      stats.wins += 1;
      stats.total += item;
    }
    saveStats();
    renderStats();
    if (item === THANKS) {
      setResult("lose");
      if (resultTitle) resultTitle.textContent = copy.loseTitle;
      if (resultNote) resultNote.textContent = copy.loseNote;
    } else {
      setResult("win");
      if (resultTitle) resultTitle.textContent = copy.winTitle.replace("{amount}", String(item));
      if (resultNote) resultNote.textContent = copy.winNote;
    }
    setBusy(false);
  };

  const spin = () => {
    if (spinning) return;
    setBusy(true);
    items = shuffle([...AMOUNTS, THANKS]);
    drawWheel();
    const target = Math.floor(Math.random() * items.length);
    const segDeg = 360 / items.length;
    const targetAngle = (((-(target * segDeg + segDeg / 2)) % 360) + 360) % 360;
    const current = ((rotation % 360) + 360) % 360;
    const delta = (((targetAngle - current) % 360) + 360) % 360;
    rotation += (reduced ? 0 : TURNS) * 360 + delta;
    canvas.style.transition = `transform ${spinMs}ms ${SPIN_EASING}`;
    canvas.style.transform = `rotate(${rotation}deg)`;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => finish(items[target]), spinMs + 80);
  };

  const resetStats = () => {
    stats = { spins: 0, wins: 0, total: 0 };
    saveStats();
    renderStats();
    setResult("ready");
    if (resultTitle) resultTitle.textContent = copy.readyTitle;
    if (resultNote) resultNote.textContent = copy.readyNote;
  };

  spinButton.addEventListener("click", spin);
  disc?.addEventListener("click", spin);
  disc?.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    spin();
  });
  resetButton?.addEventListener("click", resetStats);
  drawWheel();
  renderStats();
}
