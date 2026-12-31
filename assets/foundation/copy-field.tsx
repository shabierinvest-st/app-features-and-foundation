import { Copy } from "lucide-react";
import { useId } from "react";
import { toast } from "sonner";

import { Button } from "./button";
import { useWords } from "./texts";

const WORDS = {
  sv: {
    copy: "Kopiera",
    copied: "Kopierat.",
    failed: "Det gick inte att kopiera. Markera texten och kopiera den själv.",
  },
  en: {
    copy: "Copy",
    copied: "Copied.",
    failed: "It could not be copied. Select the text and copy it yourself.",
  },
};

/** Something to paste somewhere else: an address, a code, a key. */
export function CopyField({ label, value }: { label: string; value: string }) {
  const w = useWords(WORDS);
  const id = useId();
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(w.copied);
    } catch {
      toast.error(w.failed);
    }
  }
  return (
    <div className="fd-field">
      <label htmlFor={id}>{label}</label>
      <div className="fd-copy">
        <input
          id={id}
          readOnly
          value={value}
          className="fd-input"
          onFocus={(e) => e.currentTarget.select()}
        />
        <Button variant="outline" aria-label={`${w.copy}: ${label}`} onClick={() => void copy()}>
          <Copy /> {w.copy}
        </Button>
      </div>
    </div>
  );
}
