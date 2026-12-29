/**
 * 氛围层里的流萤粒子。纯 Canvas，不依赖第三方库；
 * 跟随主题变量取色，尊重系统的“减少动态效果”设置。
 */
type Firefly = {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  twinkle: number;
  phase: number;
  rise: number;
  alt: boolean;
};

let started = false;

const startAmbient = () => {
  if (started) return;
  const canvas = document.querySelector<HTMLCanvasElement>("#firefly-canvas");
  const ctx = canvas?.getContext("2d");
  if (!canvas || !ctx) return;
  started = true;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let palette = { warm: "244, 196, 122", cool: "156, 219, 190" };
  let width = 0;
  let height = 0;
  let dpr = 1;
  let particles: Firefly[] = [];
  let raf = 0;
  let last = 0;

  const readPalette = () => {
    const styles = getComputedStyle(document.documentElement);
    palette = {
      warm: styles.getPropertyValue("--firefly-rgb").trim() || palette.warm,
      cool: styles.getPropertyValue("--firefly-alt-rgb").trim() || palette.cool,
    };
  };

  const makeParticle = (seed = false): Firefly => {
    const alt = Math.random() < 0.28;
    return {
      x: Math.random() * width,
      y: seed ? Math.random() * height : height + 20 + Math.random() * height * 0.25,
      r: 0.7 + Math.random() * 2.1,
      vx: (Math.random() - 0.5) * 0.12,
      vy: -(0.06 + Math.random() * 0.2),
      alpha: 0.18 + Math.random() * 0.5,
      twinkle: 0.4 + Math.random() * 0.9,
      phase: Math.random() * Math.PI * 2,
      rise: 12 + Math.random() * 30,
      alt,
    };
  };

  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.max(26, Math.min(84, Math.round((width * height) / 21000)));
    particles = Array.from({ length: count }, () => makeParticle(true));
  };

  const draw = (time = 0) => {
    ctx.clearRect(0, 0, width, height);
    for (const p of particles) {
      const rgb = p.alt ? palette.cool : palette.warm;
      const pulse = 0.62 + 0.38 * Math.sin(time * 0.001 * p.twinkle + p.phase);
      const alpha = p.alpha * pulse;
      const dx = Math.sin(time * 0.00045 + p.phase) * p.rise;
      const x = p.x + dx;
      const y = p.y;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, p.r * 7);
      glow.addColorStop(0, `rgba(${rgb}, ${alpha})`);
      glow.addColorStop(0.35, `rgba(${rgb}, ${alpha * 0.35})`);
      glow.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, p.r * 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(${rgb}, ${Math.min(1, alpha * 1.9)})`;
      ctx.beginPath();
      ctx.arc(x, y, p.r * 0.62, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const step = (now: number) => {
    if (!last) last = now;
    const delta = Math.min(48, now - last);
    last = now;
    for (const p of particles) {
      p.x += p.vx * delta * 0.06;
      p.y += p.vy * delta * 0.06;
      if (p.y < -24 || p.x < -40 || p.x > width + 40) {
        const next = makeParticle(false);
        next.x = Math.random() * width;
        Object.assign(p, next);
      }
    }
    draw(now);
    raf = window.requestAnimationFrame(step);
  };

  const start = () => {
    window.cancelAnimationFrame(raf);
    if (document.hidden || reduceMotion.matches) {
      draw(performance.now());
      return;
    }
    last = 0;
    raf = window.requestAnimationFrame(step);
  };

  const onVisibility = () => {
    if (document.hidden) window.cancelAnimationFrame(raf);
    else start();
  };
  const onResize = () => {
    resize();
    start();
  };
  const onReducedMotion = () => start();
  const onSkin = () => readPalette();

  readPalette();
  resize();
  start();
  window.addEventListener("resize", onResize, { passive: true });
  window.addEventListener("bai:skin", onSkin);
  document.addEventListener("visibilitychange", onVisibility);
  reduceMotion.addEventListener?.("change", onReducedMotion);
};

document.addEventListener("astro:page-load", startAmbient);
startAmbient();

export {};
