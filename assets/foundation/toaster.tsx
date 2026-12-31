import { useEffect, useState } from "react";
import { Toaster as Sonner, useSonner } from "sonner";

import { CheckDraw } from "./details";
import { useTexts } from "./texts";
import { useTheme } from "./theme";

/**
 * Short messages. Several at once lie in a pile with the latest on top and fan out when the pile is pointed at or
 * tapped. Mount it once, in place of the app's own sonner `<Toaster>`. They sit below the header, off the menu.
 */
export function Toaster() {
  const open = useTapToOpen();
  return (
    <Sonner
      className="fd-toaster"
      theme={useTheme()}
      richColors
      position="top-right"
      visibleToasts={4}
      gap={10}
      expand={open}
      // Whoever opened the pile with a tap gets longer to read. With a mouse it waits as long as it is pointed at.
      duration={open ? 9_000 : 4_000}
      containerAriaLabel={useTexts().messages}
      icons={{ success: <CheckDraw /> }}
    />
  );
}

/** Sonner opens the pile when the mouse is over it. A phone has no mouse, so there a tap on the pile opens it. */
function useTapToOpen(): boolean {
  const [open, setOpen] = useState(false);
  const few = useSonner().toasts.length < 2;
  useEffect(() => {
    if (few) setOpen(false);
  }, [few]);
  useEffect(() => {
    let from: { x: number; y: number } | null = null;
    const down = (e: PointerEvent) => {
      from = e.pointerType === "touch" ? { x: e.clientX, y: e.clientY } : null;
    };
    const up = (e: PointerEvent) => {
      // A swipe that pushes a message away is not a tap.
      if (!from || Math.hypot(e.clientX - from.x, e.clientY - from.y) > 10) return;
      setOpen(e.target instanceof Element && e.target.closest("[data-sonner-toaster]") != null);
    };
    // Not "click": Safari on iPhone sends no click for a box that is not a button.
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("pointerup", up, true);
    return () => {
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("pointerup", up, true);
    };
  }, []);
  return open;
}
