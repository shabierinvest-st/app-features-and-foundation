import { type ReactNode, useEffect, useRef, useState } from "react";

import { Button, type ButtonProps } from "./button";
import { cx } from "./cx";

/** The shortest time the bar is seen, so that a quick answer does not only flicker. */
const MIN_BAR_MS = 450;
const FINISH_MS = 320;

/** Only the look. The answer, the message and what happens next never wait for it. */
function usePhase(pending: boolean) {
  const [phase, setPhase] = useState<"idle" | "running" | "finishing">("idle");
  const since = useRef(0);
  useEffect(() => {
    if (pending) {
      since.current = Date.now();
      setPhase("running");
      return undefined;
    }
    if (phase === "idle") return undefined;
    const wait =
      phase === "running" ? Math.max(0, MIN_BAR_MS - (Date.now() - since.current)) : FINISH_MS;
    const t = setTimeout(() => setPhase(phase === "running" ? "finishing" : "idle"), wait);
    return () => clearTimeout(t);
  }, [pending, phase]);
  return phase;
}

/**
 * A button that becomes a bar while something is saved and then a button again. The app does not know how much is left,
 * so the bar shows no percentage: it slows down and fills only when the answer has come. Screen readers, and anyone
 * with reduced motion, get `busyLabel` as text.
 */
export function ProgressButton({
  pending,
  busyLabel,
  disabled = false,
  className,
  children,
  ...props
}: Omit<ButtonProps, "variant"> & { pending: boolean; busyLabel: string; children: ReactNode }) {
  const phase = usePhase(pending);
  return (
    <Button
      {...props}
      disabled={disabled || pending}
      aria-busy={pending}
      data-phase={phase}
      className={cx("fd-progress", className)}
    >
      <span aria-hidden="true" className="fd-progress-skin">
        <span />
      </span>
      {/* The button's own text stays, unseen, so that the button does not change width. */}
      <span className="fd-progress-label">
        <span aria-hidden={pending || undefined} style={pending ? { visibility: "hidden" } : {}}>
          {children}
        </span>
        {pending && <span>{busyLabel}</span>}
      </span>
    </Button>
  );
}
