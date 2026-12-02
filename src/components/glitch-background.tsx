import { useEffect, useRef } from "react";

type Bar = { hx: number; hy: number; ox: number; oy: number; vx: number; vy: number; w: number; h: number; drift: number; phase: number; alpha: number };
type Node = { ox: number; oy: number; vx: number; vy: number };
type Wisp = { x: number; y: number; vx: number; vy: number; life: number; spin: number };

const GAP = 48;
const RADIUS = 200;
const SPRING = 0.035;
const DAMPING = 0.88;

/** Fixed black grid with white glitch bars that the cursor pushes like a gust of wind. */
export function GlitchBackground() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mouse = { x: 0, y: 0, vx: 0, vy: 0, active: false };
    let bars: Bar[] = [];
    let nodes: Node[] = [];
    let wisps: Wisp[] = [];
    let cols = 0, rows = 0, w = 0, h = 0, raf = 0;

    const build = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / GAP) + 1; rows = Math.ceil(h / GAP) + 1;
      nodes = Array.from({ length: cols * rows }, () => ({ ox: 0, oy: 0, vx: 0, vy: 0 }));
      bars = [];
      const clusters = Math.max(5, Math.round((w * h) / 140000));
      for (let c = 0; c < clusters; c++) {
        const cx = Math.random() * w, cy = Math.random() * h;
        const n = 4 + Math.floor(Math.random() * 9);
        for (let i = 0; i < n; i++) {
          bars.push({
            hx: cx + (Math.random() - 0.5) * 160, hy: cy + i * (3 + Math.random() * 6), ox: 0, oy: 0, vx: 0, vy: 0,
            w: 20 + Math.random() * 180, h: Math.random() < 0.7 ? 1 + Math.random() * 2 : 3 + Math.random() * 4,
            drift: (Math.random() - 0.5) * 0.25, phase: Math.random() * Math.PI * 2, alpha: 0.45 + Math.random() * 0.5,
          });
        }
      }
    };

    // Wind push: along the cursor's motion, plus a little outward pressure, fading with distance.
    const gust = (px: number, py: number, scale: number) => {
      const dx = px - mouse.x, dy = py - mouse.y;
      const d = Math.hypot(dx, dy);
      if (d > RADIUS) return null;
      const f = (1 - d / RADIUS) ** 2 * scale;
      const speed = Math.min(Math.hypot(mouse.vx, mouse.vy), 60);
      const out = d > 0.01 ? speed * 0.04 : 0;
      return { fx: (mouse.vx * 0.12 + (dx / (d || 1)) * out) * f, fy: (mouse.vy * 0.12 + (dy / (d || 1)) * out) * f };
    };

    const draw = (t: number) => {
      const windy = mouse.active && !reduce && Math.hypot(mouse.vx, mouse.vy) > 0.3;
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, w, h);

      // Gridlines bend with the air, then spring back.
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const n = nodes[r * cols + c]!;
        if (windy) { const g = gust(c * GAP, r * GAP, 0.35); if (g) { n.vx += g.fx; n.vy += g.fy; } }
        n.vx = (n.vx - n.ox * SPRING) * DAMPING; n.vy = (n.vy - n.oy * SPRING) * DAMPING;
        n.ox += n.vx; n.oy += n.vy;
      }
      ctx.strokeStyle = "rgba(255,255,255,0.08)"; ctx.lineWidth = 1;
      ctx.beginPath();
      for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
        const n = nodes[r * cols + c]!, x = c * GAP + 0.5 + n.ox, y = r * GAP + n.oy;
        if (r === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const n = nodes[r * cols + c]!, x = c * GAP + n.ox, y = r * GAP + 0.5 + n.oy;
        if (c === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Glitch bars get blown along the wake and settle back home.
      for (const b of bars) {
        if (!reduce) { b.hx += b.drift; if (b.hx > w + 200) b.hx = -200; if (b.hx < -200) b.hx = w + 200; }
        const cx = b.hx + b.ox + b.w / 2, cy = b.hy + b.oy;
        if (windy) { const g = gust(cx, cy, 1); if (g) { b.vx += g.fx * 1.4; b.vy += g.fy * 0.6; } }
        b.vx = (b.vx - b.ox * SPRING) * DAMPING; b.vy = (b.vy - b.oy * SPRING) * DAMPING;
        b.ox += b.vx; b.oy += b.vy;
        const stretch = Math.min(Math.abs(b.vx) * 0.04, 0.8);
        const flicker = reduce ? 1 : 0.85 + 0.15 * Math.sin(t * 0.004 + b.phase * 3);
        const idle = reduce ? 0 : Math.sin(t * 0.0008 + b.phase) * 6;
        ctx.fillStyle = `rgba(255,255,255,${Math.min(1, b.alpha * flicker) * 0.7})`;
        ctx.fillRect(b.hx + b.ox + idle - (b.vx < 0 ? b.w * stretch : 0), b.hy + b.oy, b.w * (1 + stretch), b.h);
      }

      // Faint air wisps that swirl and fade along the cursor's path.
      if (wisps.length) {
        ctx.lineWidth = 1; ctx.lineCap = "round";
        wisps = wisps.filter((p) => (p.life -= 0.018) > 0);
        for (const p of wisps) {
          const a = Math.atan2(p.vy, p.vx) + p.spin;
          const s = Math.hypot(p.vx, p.vy) * 0.96;
          p.vx = Math.cos(a) * s; p.vy = Math.sin(a) * s;
          const x0 = p.x, y0 = p.y; p.x += p.vx; p.y += p.vy;
          ctx.strokeStyle = `rgba(255,255,255,${p.life * 0.12})`;
          ctx.beginPath(); ctx.moveTo(x0 - p.vx * 3, y0 - p.vy * 3); ctx.lineTo(p.x, p.y); ctx.stroke();
        }
      }

      mouse.vx *= 0.85; mouse.vy *= 0.85;
      raf = requestAnimationFrame(draw);
    };

    const onMove = (e: PointerEvent) => {
      if (mouse.active) { mouse.vx = e.clientX - mouse.x; mouse.vy = e.clientY - mouse.y; }
      mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true;
      const speed = Math.hypot(mouse.vx, mouse.vy);
      if (!reduce && speed > 4 && wisps.length < 90) {
        for (let i = 0; i < 2; i++) wisps.push({
          x: mouse.x + (Math.random() - 0.5) * 20, y: mouse.y + (Math.random() - 0.5) * 20,
          vx: mouse.vx * 0.3 + (Math.random() - 0.5), vy: mouse.vy * 0.3 + (Math.random() - 0.5),
          life: 1, spin: (Math.random() - 0.5) * 0.08,
        });
      }
    };
    const onLeave = () => { mouse.active = false; mouse.vx = 0; mouse.vy = 0; };
    build();
    raf = requestAnimationFrame(draw);
    window.addEventListener("resize", build);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", build);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas ref={ref} className="glitch-backdrop" aria-hidden="true" data-testid="glitch-background" />;
}
