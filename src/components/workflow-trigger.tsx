import { useEffect, useState, type MouseEvent } from "react";
import { ArrowRight, Bell, Check, Mail, Workflow, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import portrait from "@/assets/nikki_reference_portrait.jpg.asset.json";

const steps = [
  { kind: "Trigger", title: "Send Me a Message", description: "Client submits their request or inquiry.", icon: Mail },
  { kind: "Action", title: "Notify Me", description: "Instant alert sent to Nikki via email/Slack.", icon: Bell },
  { kind: "Action", title: "Build Custom Workflow", description: "Automation is tailored and built around what the client wants.", icon: Workflow },
  { kind: "Result", title: "Submitted for Approval", description: "Completed workflow is delivered to the client for review and sign-off.", icon: Check },
];

export function WorkflowTrigger({ onRipple }: { onRipple: (event: MouseEvent<HTMLElement>) => void }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!open || step > steps.length) return;
    const timer = window.setTimeout(() => setStep((value) => value + 1), step === 0 ? 250 : 850);
    return () => window.clearTimeout(timer);
  }, [open, step]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <div className="workflow-photo-stage relative mx-auto aspect-square w-full">
        <span className="orbit-ring pointer-events-none absolute inset-4 rounded-full" aria-hidden="true" />
        <DialogTrigger asChild>
        <Button variant="ghost" className="workflow-photo-trigger" aria-label="Trigger workflow: see how working with Nikki works"
          onClick={(event) => { onRipple(event); setStep(0); }}>
          <span className="trigger-pulse" aria-hidden="true" />
          <span className="trigger-pulse trigger-pulse-delayed" aria-hidden="true" />
          <span className="workflow-photo-clip">
            <img src={portrait.url} alt="Nikki B. Bassit" width={768} height={1029} className="workflow-portrait" />
          </span>
          <span className="lightning-badge" aria-hidden="true"><Zap /></span>
          <span className="workflow-prompt floaty"><Zap aria-hidden="true" /> Click to see how we work</span>
        </Button>
        </DialogTrigger>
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