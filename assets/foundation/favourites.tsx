import { useSyncExternalStore } from "react";

import { Button } from "./button";
import { LiquidHeart } from "./details";
import { useWords } from "./texts";

const WORDS = {
  sv: { favourite: (name: string) => `Favorit: ${name}` },
  en: { favourite: (name: string) => `Favourite: ${name}` },
};

/**
 * What someone has saved with the heart. It stays in the browser, only as ids. Give the key to `signOutAndForget`, so
 * that the next person on the same phone does not see it, and to `storage` in the legal facts.
 */
export const favouritesKey = (list: string) => `app.favourites.${list}`;

const NONE: string[] = [];
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((l) => l());
/** The last text read and its ids, so that the same list is the same array until it changes. */
const known = new Map<string, { text: string; ids: string[] }>();

function read(list: string): string[] {
  let text: string | null = null;
  try {
    text = localStorage.getItem(favouritesKey(list));
  } catch {
    return NONE;
  }
  if (!text) return NONE;
  const before = known.get(list);
  if (before?.text === text) return before.ids;
  let ids = NONE;
  try {
    const saved: unknown = JSON.parse(text);
    if (Array.isArray(saved)) ids = saved.filter((id): id is string => typeof id === "string");
  } catch {
    // Something else has written there: start over with an empty list.
  }
  known.set(list, { text, ids });
  return ids;
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", tell);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", tell);
  };
}

/** The favourites of a list, the latest first. All hearts on the page follow the same list. `max` drops the oldest. */
export function useFavourites(list: string, max = 100) {
  const ids = useSyncExternalStore(
    subscribe,
    () => read(list),
    () => NONE,
  );
  return {
    ids,
    has: (id: string) => ids.includes(id),
    toggle(id: string) {
      const now = read(list);
      const next = now.includes(id) ? now.filter((i) => i !== id) : [id, ...now].slice(0, max);
      try {
        localStorage.setItem(favouritesKey(list), JSON.stringify(next));
      } catch {
        // Nothing could be saved, and then the heart stays as it was, which is the truth.
      }
      tell();
    },
  };
}

/** The heart for one row, card or choice. */
export function FavouriteHeart({
  list,
  id,
  name,
  max,
}: {
  list: string;
  id: string;
  name: string;
  max?: number;
}) {
  const w = useWords(WORDS);
  const { has, toggle } = useFavourites(list, max);
  return <LiquidHeart saved={has(id)} label={w.favourite(name)} onToggle={() => toggle(id)} />;
}

/** The favourites as buttons above a search or a long list, so that the usual choice is one tap. */
export function FavouritePicks<T>({
  list,
  label,
  items,
  keyOf,
  nameOf,
  onPick,
  picked,
}: {
  list: string;
  label: string;
  items: readonly T[];
  keyOf: (item: T) => string;
  nameOf: (item: T) => string;
  onPick: (item: T) => void;
  /** The id that is chosen now. */
  picked?: string | null;
}) {
  const { ids } = useFavourites(list);
  // What no longer exists is not shown, but it stays saved: the list may not be fully loaded yet.
  const shown = ids.flatMap((id) => items.find((item) => keyOf(item) === id) ?? []);
  if (shown.length === 0) return null;
  return (
    <div role="group" aria-label={label} className="fd-actions">
      {shown.map((item) => (
        <Button
          key={keyOf(item)}
          variant={picked === keyOf(item) ? "primary" : "outline"}
          aria-pressed={picked === keyOf(item)}
          onClick={() => onPick(item)}
        >
          {nameOf(item)}
        </Button>
      ))}
    </div>
  );
}
