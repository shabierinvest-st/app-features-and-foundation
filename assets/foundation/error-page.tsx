import { Component, type ReactNode, useEffect, useState } from "react";

import { APP } from "./app";
import { Button, buttonClass } from "./button";
import type { savedCopy } from "./offline";
import { AppLink } from "./router";
import { useWords } from "./texts";
import { fmtWhen } from "./time";
import { Notice } from "./ui";

const WORDS = {
  sv: {
    title: "Sidan kunde inte laddas",
    text: "Uppgifterna kunde inte hämtas. Kontrollera att du har nät och försök igen.",
    retry: "Försök igen",
    saved: "Visa det som är sparat i telefonen",
    savedAt: (when: string) => `Sparat i telefonen ${when}. Det visas utan nät.`,
    old: "Det är mer än ett dygn gammalt och kan ha ändrats.",
    nothing: "Inget är sparat i den här telefonen än. Öppna appen när du har nät.",
    missing: "Sidan finns inte",
    missingText: "Det du letar efter finns inte, eller så har du inte tillgång till det.",
    home: "Till startsidan",
  },
  en: {
    title: "The page could not be loaded",
    text: "The data could not be fetched. Check that you have a connection and try again.",
    retry: "Try again",
    saved: "Show what is saved on this phone",
    savedAt: (when: string) => `Saved on this phone ${when}. Shown without a connection.`,
    old: "It is more than a day old and may have changed.",
    nothing: "Nothing is saved on this phone yet. Open the app when you have a connection.",
    missing: "There is no such page",
    missingText: "What you are looking for does not exist, or you do not have access to it.",
    home: "To the start page",
  },
};

/** What `savedCopy` (offline.ts) has saved, with the time: the whole offline page, or below an `ErrorPage`. */
export function SavedCopy<T>({
  copy,
  children,
}: {
  copy: ReturnType<typeof savedCopy<T>>;
  children: (value: T) => ReactNode;
}) {
  const w = useWords(WORDS);
  // Read after the first render: a server cannot see what is saved on the phone.
  const [saved, setSaved] = useState<ReturnType<typeof copy.load> | "reading">("reading");
  useEffect(() => setSaved(copy.load()), [copy]);
  if (saved === "reading") return null;
  if (!saved) return <Notice tone="neutral">{w.nothing}</Notice>;
  return (
    <>
      <Notice tone={saved.stale ? "warning" : "neutral"}>
        {w.savedAt(fmtWhen(saved.at, Date.now()))} {saved.stale && w.old}
      </Notice>
      {children(saved.value)}
    </>
  );
}

/**
 * Shown when a page could not get its data. Import it from the root of the app and never lazily: without a network it
 * can no longer be fetched. If the page someone opened has a saved copy, show `SavedCopy` right under this.
 */
export function ErrorPage({ onRetry, savedPage }: { onRetry: () => void; savedPage?: string }) {
  const w = useWords(WORDS);
  return (
    <section role="alert" className="fd-panel fd-empty">
      <h1 className="fd-title">{w.title}</h1>
      <p className="fd-lead">{w.text}</p>
      <Button size="lg" onClick={onRetry}>
        {w.retry}
      </Button>
      {/* A plain link: the page is loaded anew and can then come from the phone's own copy. */}
      {savedPage && (
        <a href={savedPage} className="fd-link">
          {w.saved}
        </a>
      )}
    </section>
  );
}

export function NotFoundPage({ home = APP.home }: { home?: string }) {
  const w = useWords(WORDS);
  return (
    <section className="fd-panel fd-empty">
      <h1 className="fd-title">{w.missing}</h1>
      <p className="fd-lead">{w.missingText}</p>
      <AppLink to={home} className={buttonClass({ variant: "outline", size: "lg" })}>
        {w.home}
      </AppLink>
    </section>
  );
}

/** For a router without error pages of its own: wrap `<Routes>` in it. A TanStack route has `errorComponent` instead. */
export class ErrorBoundary extends Component<
  { children: ReactNode; savedPage?: string },
  { failed: boolean }
> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    if (!this.state.failed) return this.props.children;
    const { savedPage } = this.props;
    return (
      <ErrorPage onRetry={() => this.setState({ failed: false })} {...(savedPage && { savedPage })} />
    );
  }
}
