import { useLayoutEffect, useRef } from "react";

import { useTexts } from "./texts";

/**
 * When the real content arrives, a picture of the skeleton stays on top and is wiped away by the shine, so that the
 * content appears under it. The picture takes no taps: everything under it works at once and nothing waits.
 */
function useWipeAway() {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    return () => {
      if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const box = el.getBoundingClientRect();
      const copy = el.cloneNode(true) as HTMLElement;
      copy.removeAttribute("role");
      copy.setAttribute("aria-hidden", "true");
      copy.classList.add("fd-skeleton-wipe");
      Object.assign(copy.style, {
        left: `${box.left}px`,
        top: `${box.top}px`,
        width: `${box.width}px`,
        // Down to the edge of the screen: the page is often longer than the skeleton.
        height: `${Math.max(box.height, window.innerHeight - box.top)}px`,
      });
      queueMicrotask(() => {
        // The skeleton is still there when React only rehearses the effect in development.
        if (el.isConnected) return;
        document.querySelector("body > .fd-skeleton-wipe")?.remove();
        document.body.append(copy);
        copy.addEventListener("animationend", () => copy.remove());
        // In case the motion never ends, for example in a tab in the background.
        setTimeout(() => copy.remove(), 1_200);
      });
    };
  }, []);
  return ref;
}

/** A page waiting for its data: the `pendingComponent` of a route, or the fallback while a query loads. */
export function PageSkeleton() {
  const ref = useWipeAway();
  return (
    <div ref={ref} role="status" className="fd-skeleton">
      <span className="fd-sr">{useTexts().loading}</span>
      <div aria-hidden="true">
        <i style={{ width: "12rem", height: "2rem" }} />
        <i style={{ maxWidth: "24rem", height: "1rem" }} />
        <i style={{ height: "16rem" }} />
        <div>
          <i style={{ height: "9rem" }} />
          <i style={{ height: "9rem" }} />
        </div>
      </div>
    </div>
  );
}
