import { useEffect, useRef } from "react";

type Puff = { x: number; y: number; vx: number; vy: number; born: number; radius: number; phase: number; sprite: HTMLCanvasElement };
const LIFETIME = 1500;

/** Decorative, mouse-only overlay; sleeps once the last point has faded. */
export function CursorTrail() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const allowed = window.matchMedia("(min-width: 768px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    let puffs: Puff[] = [];
    let previous: { x: number; y: number; time: number } | null = null;
    let frame = 0;
    let lastFrame = 0;
    let width = 0;
    let height = 0;
    const styles = getComputedStyle(canvas);
    // Cache feathered puffs once: no per-frame gradients, filters or shadow passes.
    const sprites = ["--cursor-smoke-mist", "--cursor-smoke-white", "--cursor-trail-color"].map((token) => {
      const sprite = document.createElement("canvas");
      sprite.width = sprite.height = 96;
      const brush = sprite.getContext("2d");
      if (brush) {
        const gradient = brush.createRadialGradient(44, 43, 0, 48, 48, 48);
        const color = styles.getPropertyValue(token).trim();
        gradient.addColorStop(0, color);
        gradient.addColorStop(0.25, `color-mix(in srgb, ${color} 70%, transparent)`);
        gradient.addColorStop(0.6, `color-mix(in srgb, ${color} 20%, transparent)`);
        gradient.addColorStop(1, "transparent");
        brush.fillStyle = gradient;
        brush.fillRect(0, 0, 96, 96);
      }
      return sprite;
    });

    const clear = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      puffs = [];
      previous = null;
      ctx.clearRect(0, 0, width, height);
    };
    const resize = () => {
      clear();
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const draw = (now: number) => {
      frame = 0;
      ctx.clearRect(0, 0, width, height);
      if (!allowed.matches) { clear(); return; }
      const delta = Math.min(now - lastFrame, 32) / 16.67;
      lastFrame = now;
      puffs = puffs.filter((puff) => now - puff.born < LIFETIME);
      for (const puff of puffs) {
        const age = (now - puff.born) / LIFETIME;
        const curl = age * 7 + puff.phase;
        puff.x += (puff.vx + Math.sin(curl) * 0.45) * delta;
        puff.y += (puff.vy - 0.45 + Math.cos(curl) * 0.2) * delta;
        puff.vx *= Math.exp(-0.025 * delta);
        puff.vy *= Math.exp(-0.025 * delta);
        const radius = puff.radius + age * 38;
        ctx.globalAlpha = Math.min(1, age * 18) * (1 - age) ** 1.5 * 0.28;
        ctx.drawImage(puff.sprite, puff.x - radius, puff.y - radius * 0.8, radius * 2, radius * 1.6);
      }
      ctx.globalAlpha = 1;
      if (puffs.length) frame = requestAnimationFrame(draw);
      else previous = null;
    };
    const move = (event: PointerEvent) => {
      if (!allowed.matches || event.pointerType !== "mouse") return;
      const now = performance.now();
      const x = event.clientX;
      const y = event.clientY;
      const from = previous && now - previous.time < 150 ? previous : { x, y, time: now };
      const dx = x - from.x;
      const dy = y - from.y;
      const distance = Math.hypot(dx, dy);
      if (previous && distance < 5 && now - previous.time < 30) return;
      const count = Math.min(8, Math.max(1, Math.ceil(distance / 9)));
      for (let i = 1; i <= count; i++) {
        const sprite = sprites[Math.floor(Math.random() * sprites.length)];
        if (!sprite) continue;
        puffs.push({ x: from.x + dx * i / count, y: from.y + dy * i / count,
          vx: Math.max(-1.2, Math.min(1.2, dx * 0.025)) + (Math.random() - 0.5) * 0.6,
          vy: Math.max(-0.8, Math.min(0.8, dy * 0.02)) - Math.random() * 0.35,
          born: now, radius: 16 + Math.random() * 12, phase: Math.random() * Math.PI * 2, sprite });
      }
      puffs = puffs.slice(-100);
      previous = { x, y, time: now };
      if (!frame) {
        lastFrame = now;
        frame = requestAnimationFrame(draw);
      }
    };
    const visibility = () => { if (document.hidden) clear(); };
    resize();
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("resize", resize);
    window.addEventListener("blur", clear);
    document.addEventListener("pointerleave", clear);
    document.addEventListener("visibilitychange", visibility);
    allowed.addEventListener("change", clear);
    return () => {
      clear();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("resize", resize);
      window.removeEventListener("blur", clear);
      document.removeEventListener("pointerleave", clear);
      document.removeEventListener("visibilitychange", visibility);
      allowed.removeEventListener("change", clear);
    };
  }, []);

  return <canvas ref={ref} className="cursor-trail" aria-hidden="true" data-testid="cursor-trail" />;
}