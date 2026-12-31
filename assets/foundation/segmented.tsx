import { useLayoutEffect, useRef } from "react";

import { cx } from "./cx";

/**
 * The mark behind the chosen item in a row. It glides: the leading edge first and the trailing edge after, so that it
 * stretches on the way. Put it in a positioned frame where the chosen item has `data-glide="on"`.
 */
export function GlidePill({ at }: { at: string | number | null }) {
  const ref = useRef<HTMLSpanElement>(null);
  /** Where it was last. Null the first time, when it is only put in place. */
  const last = useRef<number | null>(null);
  const room = useRef(0);

  useLayoutEffect(() => {
    const pill = ref.current;
    const frame = pill?.parentElement;
    if (!pill || !frame) return undefined;
    const place = (glide: boolean) => {
      const on = frame.querySelector<HTMLElement>('[data-glide="on"]');
      pill.hidden = !on;
      if (!on) {
        last.current = null;
        return;
      }
      const start = on.offsetLeft;
      room.current = frame.clientWidth;
      if (last.current === null || !glide) pill.dataset["dir"] = "none";
      else if (start !== last.current) pill.dataset["dir"] = start > last.current ? "end" : "start";
      pill.style.left = `${start}px`;
      pill.style.right = `${room.current - start - on.offsetWidth}px`;
      last.current = start;
    };
    place(true);
    // The frame can change size, for example when the phone is turned. Then the mark moves without gliding.
    const sizes = new ResizeObserver(() => {
      if (frame.clientWidth !== room.current) place(false);
    });
    sizes.observe(frame);
    return () => sizes.disconnect();
  }, [at]);

  return <span ref={ref} aria-hidden="true" data-dir="none" className="fd-glide" />;
}

/** T, but never what T is guessed from: otherwise `onChange={setView}` confuses a project without `strict`. */
type Chosen<T> = [T][T extends unknown ? 0 : never];

/** Choose one of a few alternatives, for example a period. */
export function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  /** Null when none of them applies. */
  value: T | null;
  onChange: (value: Chosen<T>) => void;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cx("fd-segmented", className)}>
      <GlidePill at={value} />
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          data-glide={value === o.value ? "on" : undefined}
          onClick={() => onChange(o.value as Chosen<T>)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
