import { useEffect, useRef } from "react";

type Node = { ox: number; oy: number; vx: number; vy: number };

const GAP = 48;
const RADIUS = 190;
const SPRING = 0.035;
const DAMPING = 0.88;

/** Fixed black grid whose lines and nodes bend and glow around the cursor. */
export function GlitchBackground() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mouse = { x: 0, y: 0, vx: 0, vy: 0, active: false };
    let nodes: Node[] = [];
    let cols = 0, rows = 0, w = 0, h = 0, raf = 0;

    const traceGrid = () => {
      ctx.beginPath();
      for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
        const n = nodes[r * cols + c]!, x = c * GAP + 0.5 + n.ox, y = r * GAP + n.oy;
        if (r === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const n = nodes[r * cols + c]!, x = c * GAP + n.ox, y = r * GAP + 0.5 + n.oy;
        if (c === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
    };

    const draw = () => {
      const speed = Math.hypot(mouse.vx, mouse.vy);
      const windy = mouse.active && !reduce && speed > 0.3;
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, w, h);

      // Air pressure bends nearby intersections; springs settle them back home.
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const n = nodes[r * cols + c]!;
        if (windy) {
          const dx = c * GAP - mouse.x, dy = r * GAP - mouse.y;
          const d = Math.hypot(dx, dy);
          if (d < RADIUS) {
            const force = (1 - d / RADIUS) ** 2 * 0.35;
            const outward = d > 0.01 ? Math.min(speed, 60) * 0.04 / d : 0;
            n.vx += (mouse.vx * 0.12 + dx * outward) * force;
            n.vy += (mouse.vy * 0.12 + dy * outward) * force;
          }
        }
        n.vx = (n.vx - n.ox * SPRING) * DAMPING;
        n.vy = (n.vy - n.oy * SPRING) * DAMPING;
        n.ox += n.vx;
        n.oy += n.vy;
      }

      traceGrid();
      ctx.strokeStyle = "rgba(255,255,255,0.08)";
      ctx.lineWidth = 1;
      ctx.stroke();

      if (mouse.active && !reduce) {
        // A restrained local light makes the disturbed patch easy to perceive.
        const glow = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, RADIUS);
        glow.addColorStop(0, "rgba(255,255,255,0.2)");
        glow.addColorStop(0.45, "rgba(255,255,255,0.08)");
        glow.addColorStop(1, "rgba(255,255,255,0)");
        traceGrid();
        ctx.strokeStyle = glow;
        ctx.stroke();

        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const n = nodes[r * cols + c]!;
          const x = c * GAP + n.ox, y = r * GAP + n.oy;
          const d = Math.hypot(x - mouse.x, y - mouse.y);
          if (d >= RADIUS) continue;
          const intensity = (1 - d / RADIUS) ** 2;
          ctx.fillStyle = `rgba(255,255,255,${intensity * 0.38})`;
          ctx.beginPath();
          ctx.arc(x, y, 0.7 + intensity * 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      mouse.vx *= 0.85;
      mouse.vy *= 0.85;
      if (!reduce) raf = requestAnimationFrame(draw);
    };

    const build = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / GAP) + 1;
      rows = Math.ceil(h / GAP) + 1;
      nodes = Array.from({ length: cols * rows }, () => ({ ox: 0, oy: 0, vx: 0, vy: 0 }));
      if (reduce) draw();
    };

    const onMove = (e: PointerEvent) => {
      if (reduce) return;
      if (mouse.active) {
        mouse.vx = e.clientX - mouse.x;
        mouse.vy = e.clientY - mouse.y;
      }
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
    };
    const onLeave = () => {
      mouse.active = false;
      mouse.vx = 0;
      mouse.vy = 0;
    };

    build();
    if (!reduce) raf = requestAnimationFrame(draw);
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
