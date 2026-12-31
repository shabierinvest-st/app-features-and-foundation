import { Download } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";

import { APP } from "./app";
import { Button } from "./button";
import { useTexts } from "./texts";
import { FoldPanel, Steps } from "./ui";

/**
 * Chrome and Edge ask once, soon after the page has loaded, whether the app should be installed. The button mounts much
 * later, so the question is caught here, and the root of the app must import this file. Safari never asks.
 */
type Offer = Event & { prompt: () => Promise<void> };
let offer: Offer | null = null;
const listeners = new Set<() => void>();
const set = (next: Offer | null) => {
  offer = next;
  listeners.forEach((l) => l());
};
if (typeof window !== "undefined")
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    set(e as Offer);
  });
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export type Phone = "installed" | "ios" | "android" | "other";

/** An iPad in desktop mode says it is a Mac, but it has a touch screen. A real Mac does not. */
export function phoneOf(env: {
  userAgent: string;
  platform: string;
  maxTouchPoints: number;
  standalone: boolean;
}): Phone {
  if (env.standalone) return "installed";
  if (/android/i.test(env.userAgent)) return "android";
  if (/iPhone|iPad|iPod/.test(env.userAgent)) return "ios";
  return env.platform === "MacIntel" && env.maxTouchPoints > 1 ? "ios" : "other";
}

function readPhone(): Phone {
  const nav = navigator as Navigator & { standalone?: boolean };
  return phoneOf({
    userAgent: nav.userAgent,
    platform: nav.platform,
    maxTouchPoints: nav.maxTouchPoints ?? 0,
    standalone:
      nav.standalone === true || window.matchMedia("(display-mode: standalone)").matches,
  });
}

/** How to put the app on the home screen, for the phone in hand. Not shown when it already runs from there. */
export function InstallApp({ open = true }: { open?: boolean }) {
  const t = useTexts();
  // Read after the first render: the server does not know the phone.
  const [phone, setPhone] = useState<Phone | null>(null);
  const waiting = useSyncExternalStore(
    subscribe,
    () => offer,
    () => null,
  );
  useEffect(() => {
    setPhone(readPhone());
    const installed = () => {
      set(null);
      setPhone("installed");
    };
    window.addEventListener("appinstalled", installed);
    return () => window.removeEventListener("appinstalled", installed);
  }, []);
  if (phone === null || phone === "installed") return null;
  const steps = phone === "ios" ? t.installIos : phone === "android" ? t.installAndroid : null;
  return (
    <FoldPanel title={t.installTitle} open={open}>
      <p>{waiting || steps ? t.installWhy(APP.name) : t.installOther}</p>
      {waiting ? (
        <Button
          onClick={() => {
            // The question can be used once.
            set(null);
            void waiting.prompt();
          }}
        >
          <Download /> {t.installButton}
        </Button>
      ) : (
        steps && (
          <Steps>
            {steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </Steps>
        )
      )}
    </FoldPanel>
  );
}

/**
 * The head tags that make the app installable. Give `themeColor` the colour of the header, the same as in
 * manifest.webmanifest. Left out on purpose: `viewport-fit=cover`, which puts the header under the clock on an iPhone.
 */
export const pwaHead = (themeColor: string) => ({
  meta: [
    { name: "theme-color", content: themeColor },
    { name: "mobile-web-app-capable", content: "yes" },
    { name: "apple-mobile-web-app-capable", content: "yes" },
    { name: "apple-mobile-web-app-title", content: APP.shortName },
    { name: "apple-mobile-web-app-status-bar-style", content: "black" },
  ],
  links: [
    { rel: "manifest", href: "/manifest.webmanifest" },
    { rel: "apple-touch-icon", href: "/icons/apple-touch-icon.png" },
  ],
});
