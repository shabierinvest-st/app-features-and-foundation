import { Trash2 } from "lucide-react";
import { type ReactNode, useState } from "react";
import { toast } from "sonner";

import { Button } from "./button";
import { HoldButton } from "./hold-button";
import { FoldRows, SwipeRow } from "./lists";
import { useWords } from "./texts";

const WORDS = {
  sv: {
    remove: "Ta bort",
    removeOne: (name: string) => `Ta bort ${name}`,
    hold: "Håll för att ta bort",
    cancel: "Avbryt",
    failed: "Det gick inte att ta bort. Försök igen.",
  },
  en: {
    remove: "Remove",
    removeOne: (name: string) => `Remove ${name}`,
    hold: "Hold to remove",
    cancel: "Cancel",
    failed: "It could not be removed. Try again.",
  },
};

/**
 * A list where rows can be removed, with everything in place: a swipe or the bin asks, holding the button removes, and
 * the row folds away. Nothing is removed by a swipe or a single tap.
 */
export function RemovableRows<T>({
  items,
  keyOf,
  nameOf,
  onRemove,
  removeLabel,
  holdLabel,
  children,
}: {
  items: readonly T[];
  keyOf: (item: T) => string;
  nameOf: (item: T) => string;
  /** Removes it for real. The row leaves when it is no longer in `items`. If it throws, the row stays and says so. */
  onRemove: (item: T) => Promise<unknown>;
  /** Another word than "Remove", such as "Leave", and then also what the button to hold says. */
  removeLabel?: string;
  holdLabel?: string;
  children: (item: T) => ReactNode;
}) {
  const w = useWords(WORDS);
  const [asking, setAsking] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function remove(item: T) {
    setBusy(true);
    try {
      await onRemove(item);
      setAsking(null);
    } catch {
      toast.error(w.failed);
    } finally {
      setBusy(false);
    }
  }
  return (
    <ul className="fd-rows">
      <FoldRows items={items} keyOf={keyOf}>
        {(item) => {
          const key = keyOf(item);
          return (
            <SwipeRow
              label={removeLabel ?? w.remove}
              icon={Trash2}
              onAction={() => setAsking(key)}
              className="fd-row"
              disabled={busy || asking === key}
            >
              <div>{children(item)}</div>
              {asking === key ? (
                <div className="fd-actions">
                  <HoldButton disabled={busy} onHold={() => void remove(item)}>
                    {holdLabel ?? w.hold}
                  </HoldButton>
                  <Button variant="outline" disabled={busy} onClick={() => setAsking(null)}>
                    {w.cancel}
                  </Button>
                </div>
              ) : (
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={busy}
                  aria-label={removeLabel ? `${removeLabel}: ${nameOf(item)}` : w.removeOne(nameOf(item))}
                  onClick={() => setAsking(key)}
                >
                  <Trash2 />
                </Button>
              )}
            </SwipeRow>
          );
        }}
      </FoldRows>
    </ul>
  );
}
