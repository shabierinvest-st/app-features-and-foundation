import { useEffect, useState } from "react";

/**
 * The time now, for anything that counts up or down on the page. It ticks every half minute, and at once when someone
 * comes back to the app: a phone stops all clocks in a page that is not in front.
 */
export function useNow(every = 30_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, every);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [every]);
  return now;
}
