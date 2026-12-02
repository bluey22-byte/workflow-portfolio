import { useEffect, useRef } from "react";

type Bar = { x: number; y: number; w: number; h: number; speed: number; phase: number; alpha: number; shift: number };

/** Fixed, cursor-reactive black grid with white glitch scanline bars. */
export function GlitchBackground() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mouse = { x: -9999, y: -9999, tx: -9999, ty: -9999, energy: 0 };
    let bars: Bar[] = [];
    let w = 0, h = 0, raf = 0;

    const build = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bars = [];
      const clusters = Math.max(5, Math.round((w * h) / 140000));
      for (let c = 0; c < clusters; c++) {
        const cx = Math.random() * w, cy = Math.random() * h;
        const n = 4 + Math.floor(Math.random() * 9);
        for (let i = 0; i < n; i++) {
          bars.push({
            x: cx + (Math.random() - 0.5) * 160, y: cy + i * (3 + Math.random() * 6),
            w: 20 + Math.random() * 180, h: Math.random() < 0.7 ? 1 + Math.random() * 2 : 3 + Math.random() * 4,
            speed: (Math.random() - 0.5) * 0.25, phase: Math.random() * Math.PI * 2,
            alpha: 0.45 + Math.random() * 0.5, shift: 0,
          });
        }
      }
    };

    const draw = (t: number) => {
      mouse.x += (mouse.tx - mouse.x) * 0.12;
      mouse.y += (mouse.ty - mouse.y) * 0.12;
      mouse.energy *= 0.96;
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(255,255,255,0.08)"; ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0.5; x < w; x += 48) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
      for (let y = 0.5; y < h; y += 48) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
      ctx.stroke();
      for (const b of bars) {
        if (!reduce) { b.x += b.speed; if (b.x > w + 200) b.x = -200; if (b.x < -200) b.x = w + 200; }
        const dy = b.y - mouse.y, dx = b.x + b.w / 2 - mouse.x;
        const near = Math.max(0, 1 - Math.hypot(dx * 0.5, dy) / 220);
        const target = near * (40 + mouse.energy * 60) * Math.sin(b.y * 0.15 + t * 0.006) + (reduce ? 0 : Math.sin(t * 0.0008 + b.phase) * 6);
        b.shift += (target - b.shift) * 0.1;
        const flicker = reduce ? 1 : 0.85 + 0.15 * Math.sin(t * 0.004 + b.phase * 3);
        ctx.fillStyle = `rgba(255,255,255,${Math.min(1, (b.alpha + near * 0.5) * flicker) * 0.7})`;
        ctx.fillRect(b.x + b.shift, b.y, b.w * (1 + near * 0.6), b.h);
      }
      raf = requestAnimationFrame(draw);
    };

    const onMove = (e: PointerEvent) => {
      if (mouse.tx < -999) { mouse.x = e.clientX; mouse.y = e.clientY; }
      mouse.energy = Math.min(1, mouse.energy + Math.hypot(e.clientX - mouse.tx, e.clientY - mouse.ty) / 200);
      mouse.tx = e.clientX; mouse.ty = e.clientY;
    };
    const onLeave = () => { mouse.tx = -9999; mouse.ty = -9999; };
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
