import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";

import { Button, type ButtonProps } from "./button";
import { cx } from "./cx";

/** How long a button is held to confirm. The same time as the fill in `.fd-hold` in foundation.css. */
const HOLD_MS = 900;

/**
 * A button that is held down to confirm something that cannot be undone. It fills while it is held and empties when it
 * is let go too early. The time is kept by a clock and not by the motion: with reduced motion the motion is done at
 * once, and then a single tap would be enough. Aids that can only click, such as voice control, send a click without
 * anything having been held, and that counts as a yes. Use it as the second step, never for something harmless.
 */
export function HoldButton({
  onHold,
  disabled = false,
  className,
  children,
  ...props
}: Omit<ButtonProps, "onClick" | "type"> & { onHold: () => void; children: ReactNode }) {
  const [phase, setPhase] = useState<"idle" | "holding" | "done">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Something was held down on the button, so the click that follows is not a yes of its own. */
  const pressed = useRef(false);

  const stop = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setPhase("idle");
  }, []);

  function start() {
    pressed.current = true;
    if (disabled || timer.current) return;
    setPhase("holding");
    timer.current = setTimeout(() => {
      timer.current = null;
      setPhase("done");
      onHold();
    }, HOLD_MS);
  }

  const release = () => {
    if (timer.current) stop();
  };

  useEffect(() => {
    if (disabled) {
      if (timer.current) stop();
      return undefined;
    }
    if (phase !== "done") return undefined;
    const t = setTimeout(() => setPhase("idle"), 600);
    return () => clearTimeout(t);
  }, [disabled, phase, stop]);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return (
    <Button
      variant="danger"
      {...props}
      disabled={disabled}
      data-hold={phase}
      className={cx("fd-hold", className)}
      onPointerDown={(e) => {
        if (e.button === 0) start();
      }}
      onPointerMove={(e) => {
        if (!timer.current) return;
        const box = e.currentTarget.getBoundingClientRect();
        const inside =
          e.clientX >= box.left &&
          e.clientX <= box.right &&
          e.clientY >= box.top &&
          e.clientY <= box.bottom;
        if (!inside) stop();
      }}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      onBlur={release}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        if (!e.repeat) start();
      }}
      onKeyUp={(e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        pressed.current = false;
        release();
      }}
      onClick={() => {
        const held = pressed.current;
        pressed.current = false;
        if (!held && !timer.current) onHold();
      }}
    >
      <span>{children}</span>
    </Button>
  );
}
