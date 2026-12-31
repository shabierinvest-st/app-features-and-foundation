/**
 * Where the screen was last pressed. A dialog opened by the press grows from there instead of from nowhere. Opened by
 * something else, such as a link, there is no press and it is shown as usual.
 */
type Point = { x: number; y: number };
let last: (Point & { at: number }) | null = null;

if (typeof document !== "undefined")
  document.addEventListener(
    "click",
    (e) => {
      const el = e.target instanceof Element ? (e.target.closest("button, a, summary") ?? e.target) : null;
      if (!el) return;
      const box = el.getBoundingClientRect();
      last = { x: box.left + box.width / 2, y: box.top + box.height / 2, at: Date.now() };
    },
    true,
  );

/**
 * Lets a box grow from the last press. `center` is the middle of the box when it has arrived. Sets the variables of the
 * dialog here and of `animate-in`, so that it also works on the app's own shadcn dialog: call it in the content's ref.
 */
export function growFromPress(
  el: HTMLElement,
  center: Point = { x: window.innerWidth / 2, y: window.innerHeight / 2 },
) {
  if (!last || Date.now() - last.at > 1_000) return;
  const x = `${Math.round(last.x - center.x)}px`;
  const y = `${Math.round(last.y - center.y)}px`;
  for (const name of ["--fd-from", "--tw-enter", "--tw-exit"]) {
    el.style.setProperty(`${name}-translate-x`, x);
    el.style.setProperty(`${name}-translate-y`, y);
    el.style.setProperty(`${name}-scale`, "0.15");
  }
}
