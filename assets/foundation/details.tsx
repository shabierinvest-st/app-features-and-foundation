import { type PointerEvent, type ReactNode, useId, useRef } from "react";

/** The tick when something has succeeded: the ring closes and then the tick is drawn. The words stand beside it. */
export function CheckDraw() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="fd-check">
      <circle cx={12} cy={12} r={10} pathLength={1} transform="rotate(-90 12 12)" />
      <path d="m7.5 12.4 3.1 3.1 6-6.4" pathLength={1} />
    </svg>
  );
}

/** How far the button leans towards the mouse, in points. */
const REACH = 10;

/**
 * Pulls a button towards the mouse, and a text with the class `fd-magnet-label` a little more. Only for a mouse: a
 * finger has no place before it presses. The frame stands still and is what feels the mouse.
 */
export function Magnetic({ children }: { children: ReactNode }) {
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const el = e.currentTarget;
    const box = el.getBoundingClientRect();
    if (!box.width || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lean = (at: number, start: number, size: number) =>
      `${((((at - start) / size) * 2 - 1) * REACH).toFixed(1)}px`;
    el.style.setProperty("--pull-x", lean(e.clientX, box.left, box.width));
    el.style.setProperty("--pull-y", lean(e.clientY, box.top, box.height));
    el.dataset["pulled"] = "";
  };
  const letGo = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.style.removeProperty("--pull-x");
    e.currentTarget.style.removeProperty("--pull-y");
    delete e.currentTarget.dataset["pulled"];
  };
  return (
    <div className="fd-magnet" onPointerMove={move} onPointerLeave={letGo}>
      {children}
    </div>
  );
}

const HEART =
  "M12 20.6S3.4 15.6 3.4 9.2A4.7 4.7 0 0 1 12 6.6a4.7 4.7 0 0 1 8.6 2.6c0 6.4-8.6 11.4-8.6 11.4Z";
/** A wavy surface on something wide and deep, so that its edges are never seen when it sloshes. */
const LIQUID = "M-24 3q6-4.5 12 0t12 0t12 0t12 0t12 0t12 0V40H-24Z";

/** The heart that saves a favourite. It fills like a glass, only when it is pressed and not for what was saved before. */
export function LiquidHeart({
  saved,
  onToggle,
  label,
  disabled = false,
}: {
  saved: boolean;
  onToggle: () => void;
  label: string;
  disabled?: boolean;
}) {
  const clip = useId();
  const button = useRef<HTMLButtonElement>(null);
  return (
    <button
      ref={button}
      type="button"
      aria-pressed={saved}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={() => {
        if (button.current) button.current.dataset["poured"] = "";
        onToggle();
      }}
      className="fd-button fd-outline fd-icon fd-heart"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <clipPath id={clip}>
          <path d={HEART} />
        </clipPath>
        <g clipPath={`url(#${clip})`}>
          <g className="fd-level">
            <path d={LIQUID} className="fd-slosh" />
          </g>
        </g>
        <path d={HEART} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
