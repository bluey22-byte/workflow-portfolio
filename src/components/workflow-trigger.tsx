import { useEffect, useRef, useState, type MouseEvent, type PointerEvent as ReactPointerEvent } from "react";
import { ArrowRight, Bell, Bot, Check, Mail, Workflow, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import portrait from "@/assets/nikki_reference_portrait.jpg.asset.json";

const steps = [
  { kind: "Trigger", title: "Send Me a Message", description: "Client submits their request or inquiry.", icon: Mail },
  { kind: "Action", title: "Notify Me", description: "Instant alert sent to Nikki via email/Slack.", icon: Bell },
  { kind: "Action", title: "Build Custom Workflow", description: "Automation is tailored and built around what the client wants.", icon: Workflow },
  { kind: "Result", title: "Submitted for Approval", description: "Completed workflow is delivered to the client for review and sign-off.", icon: Check },
];

const cubeFaces = [
  { kicker: "Operations VA", title: "Nikki B. Bassit", icon: null },
  { kicker: "Automation stack", title: "Zapier • Make • n8n", icon: Workflow },
  { kicker: "CRM + AI", title: "GoHighLevel & AI Systems", icon: Bot },
  { kicker: "Ready when you are", title: "Click to Launch Workflow", icon: Zap },
];

export function WorkflowTrigger({ onRipple }: { onRipple: (event: MouseEvent<HTMLElement>) => void }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [activeFace, setActiveFace] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const cubeRef = useRef<HTMLSpanElement>(null);
  // Free-rotation physics: angle/tilt follow the pointer, then inertia decays and a spring settles on the nearest face.
  const phys = useRef({ angle: 0, tilt: -7, vel: 0, tiltVel: 0, target: 0, lastX: 0, lastY: 0, startX: 0, startY: 0, moved: false, dragging: false });
  const suppressClick = useRef(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduceMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!open || step > steps.length) return;
    const timer = window.setTimeout(() => setStep((value) => value + 1), step === 0 ? 250 : 850);
    return () => window.clearTimeout(timer);
  }, [open, step]);

  useEffect(() => {
    let frame = 0;
    const tick = () => {
      const p = phys.current;
      if (!p.dragging) {
        if (Math.abs(p.vel) > 0.25) {
          p.angle += p.vel;
          p.vel *= 0.94;
          p.target = Math.round(p.angle / 90) * 90;
        } else {
          p.vel = 0;
          p.angle += (p.target - p.angle) * (reduceMotion ? 1 : 0.1);
        }
        p.tilt += (-7 - p.tilt) * 0.1;
      }
      if (cubeRef.current) cubeRef.current.style.transform = `rotateX(${p.tilt}deg) rotateY(${p.angle}deg)`;
      const face = ((Math.round(-p.angle / 90) % 4) + 4) % 4;
      setActiveFace((prev) => (prev === face ? prev : face));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [reduceMotion]);

  useEffect(() => {
    if (open || hovered || dragging || reduceMotion) return;
    const timer = window.setInterval(() => { phys.current.target -= 90; }, 4200);
    return () => window.clearInterval(timer);
  }, [open, hovered, dragging, reduceMotion]);

  const rotateBy = (faces: number) => { const p = phys.current; p.vel = 0; p.target = Math.round(p.angle / 90) * 90 - faces * 90; };

  const onPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    const p = phys.current;
    Object.assign(p, { startX: event.clientX, startY: event.clientY, lastX: event.clientX, lastY: event.clientY, moved: false, dragging: true, vel: 0 });
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const p = phys.current;
    if (!p.dragging) return;
    const dx = event.clientX - p.lastX;
    const dy = event.clientY - p.lastY;
    p.lastX = event.clientX; p.lastY = event.clientY;
    if (Math.abs(event.clientX - p.startX) > 6 || Math.abs(event.clientY - p.startY) > 6) p.moved = true;
    p.angle += dx * 0.6;
    p.vel = p.vel * 0.5 + dx * 0.6 * 0.5;
    p.tilt = Math.max(-28, Math.min(20, p.tilt - dy * 0.3));
  };

  const finishDrag = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const p = phys.current;
    if (!p.dragging) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    p.dragging = false;
    p.target = Math.round(p.angle / 90) * 90;
    setDragging(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <div
        className="workflow-photo-stage relative mx-auto flex w-full items-center justify-center"
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => { if (!dragging) setHovered(false); }}
      >
        <div className="workflow-cube-wrap relative">
          <DialogTrigger asChild>
            <Button
              variant="ghost"
              className="workflow-photo-trigger"
              aria-label="Open Nikki's four-step workflow. Drag to rotate the cube."
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={finishDrag}
              onPointerCancel={finishDrag}
              onKeyDown={(event) => {
                if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
                  event.preventDefault();
                  rotateBy(event.key === "ArrowRight" ? 1 : -1);
                }
              }}
              onClickCapture={(event) => {
                if (phys.current.moved) {
                  event.preventDefault();
                  event.stopPropagation();
                  suppressClick.current = true;
                  phys.current.moved = false;
                }
              }}
              onClick={(event) => {
                if (suppressClick.current) { suppressClick.current = false; return; }
                onRipple(event);
                setStep(0);
              }}
            >
              <span className="workflow-cube-scene" aria-hidden="true">
                <span
                  className="workflow-cube"
                  ref={cubeRef}
                  data-face={activeFace}
                >
                  {cubeFaces.map((face, index) => {
                    const Icon = face.icon;
                    return (
                      <span
                        key={face.title}
                        className={`workflow-cube-face ${index === 0 ? "workflow-cube-front" : "workflow-cube-detail"}`}
                        style={{ transform: `rotateY(${index * 90}deg) translateZ(var(--cube-depth))` }}
                      >
                        {index === 0 ? (
                          <>
                            <img src={portrait.url} alt="" width={768} height={1029} className="workflow-portrait" />
                            <span className="workflow-cube-name"><span>{face.kicker}</span><strong>{face.title}</strong></span>
                          </>
                        ) : (
                          <>
                            {Icon && <Icon className="workflow-cube-icon" />}
                            <span className="workflow-cube-kicker">{face.kicker}</span>
                            <strong>{face.title}</strong>
                            {index === 3 && <span className="workflow-cube-action">Open the 4-step popup <ArrowRight /></span>}
                          </>
                        )}
                      </span>
                    );
                  })}
                </span>
              </span>
            </Button>
          </DialogTrigger>

          <span className="lightning-badge" aria-hidden="true"><Zap /></span>
          <span className="workflow-cube-count" aria-hidden="true">{activeFace + 1} / {cubeFaces.length}</span>
        </div>
        <span className="workflow-prompt floaty"><Zap aria-hidden="true" /> Click to see how we work</span>
        <span className="workflow-drag-hint" aria-hidden="true">Drag or swipe to rotate</span>
      </div>

      <DialogContent className="workflow-dialog max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-lg bg-card p-6 sm:p-8">
        <DialogHeader>
          <p className="font-mono text-xs text-primary">workflow / work-with-nikki</p>
          <DialogTitle className="text-2xl leading-snug">How we’ll work together</DialogTitle>
          <DialogDescription className="sr-only">Four steps from your first message to your completed workflow.</DialogDescription>
        </DialogHeader>
        <p role="status" className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="h-2 w-2 rounded-full bg-primary" />
          {step > steps.length ? "Workflow complete" : `Running step ${Math.max(step, 1)} of ${steps.length}`}
        </p>
        <ol className="workflow-popup-steps">
          {steps.map((item, index) => (
            <li key={item.title} data-active={step > index}>
              <span className="workflow-step-icon"><item.icon className="h-5 w-5" /></span>
              <div>
                <p className="text-xs text-primary">{index + 1}. {item.kind}</p>
                <h3 className="mt-1 font-semibold">{item.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{item.description}</p>
              </div>
              <Check className="workflow-step-check h-4 w-4 text-primary" aria-hidden="true" />
            </li>
          ))}
        </ol>
        <Button asChild className="h-auto whitespace-normal rounded-full px-5 py-3 text-center">
          <a href="#contact" onClick={() => setOpen(false)}>Start this workflow — send me a message <ArrowRight /></a>
        </Button>
      </DialogContent>
    </Dialog>
  );
}
