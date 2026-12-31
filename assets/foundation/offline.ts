/**
 * One saved page that opens without a network: registers `/sw.js` and loads the page once, unseen, so that its files are
 * on the phone before the network is gone. All of it is best effort: if something fails the app works as before.
 */
import { DAY } from "./time";

/** The same address as OFFLINE_PAGE in public/sw.js. */
export const OFFLINE_PATH = "/offline";
const BUILD_KEY = "app.offline.build";

/** The app's start file has a new name in every build, so it tells whether the build has changed. */
const buildId = () =>
  document.querySelector('script[type="module"][src^="/assets/"]')?.getAttribute("src") ?? null;

/** Loads the page in a hidden frame, as in a real visit, so that the worker saves it. */
function warmUp(): Promise<boolean> {
  return new Promise((resolve) => {
    const frame = document.createElement("iframe");
    frame.src = OFFLINE_PATH;
    frame.setAttribute("aria-hidden", "true");
    frame.tabIndex = -1;
    frame.style.cssText = "position:fixed;width:0;height:0;border:0;opacity:0;pointer-events:none";
    let settle: ReturnType<typeof setTimeout> | undefined;
    const finish = (ok: boolean) => {
      clearTimeout(giveUp);
      clearTimeout(settle);
      frame.remove();
      resolve(ok);
    };
    const giveUp = setTimeout(() => finish(false), 20_000);
    frame.addEventListener("load", () => {
      let href = "";
      try {
        href = frame.contentWindow?.location.href ?? "";
      } catch {
        return finish(false); // the browser shows its own error page
      }
      // The page fetches its own files after it has loaded: give it a moment.
      if (href !== "about:blank") settle = setTimeout(() => finish(true), 2_000);
    });
    document.body.appendChild(frame);
  });
}

/** Asks the worker to empty its cache. Never hangs. */
function resetCache(worker: ServiceWorker | null): Promise<void> {
  if (!worker) return Promise.resolve();
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const timer = setTimeout(resolve, 3_000);
    channel.port1.onmessage = () => {
      clearTimeout(timer);
      resolve();
    };
    worker.postMessage({ type: "reset-cache" }, [channel.port2]);
  });
}

/** Call once from the root of the app, in an effect. Does nothing in development or inside the hidden frame. */
export async function registerOfflineSupport(): Promise<void> {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator) || window.self !== window.top) return;
  try {
    await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    const { active } = await navigator.serviceWorker.ready;
    const build = buildId();
    if (!build || localStorage.getItem(BUILD_KEY) === build) return;
    await resetCache(active);
    // The build is remembered only when the page has loaded, so a failure is tried again at the next visit.
    if (await warmUp()) localStorage.setItem(BUILD_KEY, build);
  } catch {
    // Without storage or a worker the app works as before, only not without a network.
  }
}

/**
 * What the offline page shows: a copy of data the page has already fetched, on this phone only. Clear it on sign-out
 * (`keys` in signOutAndForget). `isValid` must check every field: the storage can hold anything, and an old version of
 * the app may have written it.
 */
export function savedCopy<T>(key: string, isValid: (value: unknown) => value is T) {
  return {
    key,
    /** `at` is when the data was fetched (`dataUpdatedAt`), not what the clock says now. */
    save(value: T, at: number) {
      try {
        localStorage.setItem(key, JSON.stringify({ at, value }));
      } catch {
        // Full storage or private mode must never take the page down.
      }
    },
    load(): { value: T; at: number; stale: boolean } | null {
      try {
        const saved = JSON.parse(localStorage.getItem(key) ?? "null") as {
          at?: unknown;
          value?: unknown;
        } | null;
        if (!saved || typeof saved.at !== "number" || !isValid(saved.value)) return null;
        return { value: saved.value, at: saved.at, stale: Date.now() - saved.at > DAY };
      } catch {
        return null;
      }
    },
  };
}
