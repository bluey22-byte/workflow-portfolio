import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent as ReactPointerEvent } from "react";
import { ArrowRight, Bell, Bot, Check, ChevronLeft, ChevronRight, Mail, Workflow, Zap } from "lucide-react";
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
  const [turn, setTurn] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  const drag = useRef({ startX: 0, delta: 0, moved: false });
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
    if (open || hovered || dragging || reduceMotion) return;
    const timer = window.setInterval(() => setTurn((value) => value + 1), 4200);
    return () => window.clearInterval(timer);
  }, [open, hovered, dragging, reduceMotion]);

  const activeFace = ((turn % cubeFaces.length) + cubeFaces.length) % cubeFaces.length;

  const onPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    drag.current = { startX: event.clientX, delta: 0, moved: false };
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!dragging) return;
    const delta = event.clientX - drag.current.startX;
    drag.current.delta = delta;
    if (Math.abs(delta) > 6) drag.current.moved = true;
    setDragOffset(delta * 0.45);
  };

  const finishDrag = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!dragging) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (Math.abs(drag.current.delta) > 32) setTurn((value) => value + (drag.current.delta < 0 ? 1 : -1));
    setDragOffset(0);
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
              aria-label="Open Nikki's four-step workflow. Drag or use the arrows to rotate the cube."
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={finishDrag}
              onPointerCancel={finishDrag}
              onKeyDown={(event) => {
                if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
                  event.preventDefault();
                  setTurn((value) => value + (event.key === "ArrowRight" ? 1 : -1));
                }
              }}
              onClickCapture={(event) => {
                if (drag.current.moved) {
                  event.preventDefault();
                  event.stopPropagation();
                  suppressClick.current = true;
                  drag.current.moved = false;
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
                  data-face={activeFace}
                  style={{ "--cube-rotation": `${-turn * 90 + dragOffset}deg` } as CSSProperties}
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

          <button type="button" className="workflow-cube-arrow workflow-cube-previous" aria-label="Show previous cube side" onClick={() => setTurn((value) => value - 1)}>
            <ChevronLeft />
          </button>
          <button type="button" className="workflow-cube-arrow workflow-cube-next" aria-label="Show next cube side" onClick={() => setTurn((value) => value + 1)}>
            <ChevronRight />
          </button>
          <span className="lightning-badge" aria-hidden="true"><Zap /></span>
          <span className="workflow-cube-count" aria-hidden="true">{activeFace + 1} / {cubeFaces.length}</span>
        </div>
        <span className="workflow-prompt floaty"><Zap aria-hidden="true" /> Click to see how we work</span>
        <span className="workflow-drag-hint" aria-hidden="true">Drag or use arrows to rotate</span>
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
