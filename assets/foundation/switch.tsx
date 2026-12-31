import * as Radix from "@radix-ui/react-switch";
import { useEffect, useRef } from "react";

/** The knob glides with the leading edge first, so that it stretches on the way, and lands round. */
export function Switch({
  checked,
  onCheckedChange,
  label,
  disabled = false,
  id,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  /** What it switches. Leave it out only when a `<label htmlFor={id}>` says so. */
  label?: string;
  disabled?: boolean;
  id?: string;
}) {
  const thumb = useRef<HTMLSpanElement>(null);
  const before = useRef(checked);
  useEffect(() => {
    if (before.current === checked) return;
    before.current = checked;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    thumb.current?.animate?.(
      [{ scale: "1 1" }, { scale: "1 0.8", offset: 0.35 }, { scale: "1 1" }],
      { duration: 380, easing: "ease-out" },
    );
  }, [checked]);
  return (
    <Radix.Root
      {...(id && { id })}
      aria-label={label}
      checked={checked}
      onCheckedChange={onCheckedChange}
      disabled={disabled}
      className="fd-switch"
    >
      <Radix.Thumb ref={thumb} />
    </Radix.Root>
  );
}
