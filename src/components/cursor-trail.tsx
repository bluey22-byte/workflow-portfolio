import { useEffect, useRef } from "react";

type TrailPoint = { x: number; y: number; time: number };
const LIFETIME = 550;

/** Decorative, mouse-only overlay; sleeps once the last point has faded. */
export function CursorTrail() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const allowed = window.matchMedia("(min-width: 768px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    let points: TrailPoint[] = [];
    let head: TrailPoint | null = null;
    let target: TrailPoint | null = null;
    let frame = 0;
    let lastFrame = 0;
    let width = 0;
    let height = 0;
    const color = getComputedStyle(canvas).getPropertyValue("--cursor-trail-color").trim();

    const clear = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      points = [];
      head = target = null;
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
      const delta = Math.min(now - lastFrame, 32);
      lastFrame = now;
      if (head && target && now - target.time < 100) {
        const easing = 1 - Math.exp(-delta / 28);
        head.x += (target.x - head.x) * easing;
        head.y += (target.y - head.y) * easing;
        points.push({ x: head.x, y: head.y, time: now });
      }
      points = points.filter((point) => now - point.time < LIFETIME).slice(-80);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 8;
      for (let i = 1; i < points.length; i++) {
        const from = points[i - 1];
        const to = points[i];
        if (!from || !to) continue;
        const freshness = Math.max(0, 1 - (now - from.time) / LIFETIME);
        ctx.globalAlpha = freshness ** 1.7 * 0.65;
        ctx.lineWidth = 0.2 + freshness * 2;
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (points.length) frame = requestAnimationFrame(draw);
      else head = target = null;
    };
    const move = (event: PointerEvent) => {
      if (!allowed.matches || event.pointerType !== "mouse") return;
      const now = performance.now();
      target = { x: event.clientX, y: event.clientY, time: now };
      if (!head) head = { ...target };
      if (!frame) {
        points.push({ ...head, time: now });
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