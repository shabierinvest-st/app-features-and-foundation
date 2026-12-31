import { useSyncExternalStore } from "react";

/**
 * Light or dark. The choice belongs to the phone, not the account: it stays in the browser and survives signing out.
 * The app is light until someone chooses dark. The mode is the class `dark` on <html>.
 */
export type Theme = "light" | "dark";
type Point = { x: number; y: number };

export const THEME_KEY = "app.theme";

/** Runs in <head> before the page is painted, so that whoever chose dark never sees a white flash. */
export const THEME_SCRIPT = `try{if(localStorage.getItem("${THEME_KEY}")==="dark")document.documentElement.classList.add("dark")}catch(e){}`;

const listeners = new Set<() => void>();
const current = (): Theme =>
  document.documentElement.classList.contains("dark") ? "dark" : "light";

function show(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  listeners.forEach((l) => l());
}

export function applyTheme(theme: Theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Private mode or full storage: the choice lasts until the page is reloaded.
  }
  show(theme);
}

function onStorage(e: StorageEvent) {
  if (e.key === THEME_KEY) show(e.newValue === "dark" ? "dark" : "light");
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

/** The mode shown now. The server cannot know the choice and always draws light. */
export const useTheme = (): Theme => useSyncExternalStore(subscribe, current, () => "light");

const CORNERS = 72;
/** How far the wave has come and how uneven its edge is, step by step. The last step is outside the screen. */
const STEPS = [
  { reach: 0, wobble: 0 },
  { reach: 0.3, wobble: 0.1 },
  { reach: 0.65, wobble: 0.075 },
  { reach: 1.12, wobble: 0.05 },
];

/** The shapes of the ink: a blot with an uneven edge that grows from the button until it covers the screen. */
export function inkFrames(origin: Point, screen: { width: number; height: number }): string[] {
  const reach = Math.hypot(
    Math.max(origin.x, screen.width - origin.x),
    Math.max(origin.y, screen.height - origin.y),
  );
  return STEPS.map((step, i) => {
    const corners = Array.from({ length: CORNERS }, (_, n) => {
      const angle = (n / CORNERS) * 2 * Math.PI;
      const edge = (Math.sin(3 * angle + i) + Math.sin(5 * angle - 1.7 * i)) / 2;
      const r = reach * step.reach * (1 + step.wobble * edge);
      return `${(origin.x + r * Math.cos(angle)).toFixed(1)}px ${(origin.y + r * Math.sin(angle)).toFixed(1)}px`;
    });
    return `polygon(${corners.join(", ")})`;
  });
}

type Transition = { ready: Promise<void>; finished: Promise<void>; skipTransition: () => void };
type WithTransition = { startViewTransition?: (update: () => void) => Transition };

/** Switches the mode and lets the new one spread like ink from `origin`, the middle of the button. */
export function switchTheme(theme: Theme, origin: Point) {
  const root = document.documentElement;
  const doc = document as unknown as WithTransition;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (calm || typeof doc.startViewTransition !== "function") return applyTheme(theme);

  root.classList.add("fd-theme-wipe");
  const transition = doc.startViewTransition(() => applyTheme(theme));
  transition.ready
    .then(() =>
      root.animate(
        { clipPath: inkFrames(origin, { width: window.innerWidth, height: window.innerHeight }) },
        {
          duration: 560,
          easing: "cubic-bezier(0.4, 0, 0.2, 1)",
          pseudoElement: "::view-transition-new(root)",
        },
      ),
    )
    // The browser skips the motion when the page is hidden. The mode has changed anyway.
    .catch(() => {});
  // During the wave a picture of the page lies on top and takes no taps. A tap ends the wave so that it gets through.
  const stop = () => transition.skipTransition();
  window.addEventListener("pointerdown", stop, { capture: true, once: true });
  transition.finished
    .catch(() => {})
    .then(() => {
      window.removeEventListener("pointerdown", stop, { capture: true });
      root.classList.remove("fd-theme-wipe");
    });
}
