import { Search } from "lucide-react";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";

import { Button } from "./button";
import { useTexts } from "./texts";

/**
 * A search button that rolls out into a field. The field gets the cursor in the same tap, otherwise iPhone does not
 * open the keyboard. Left empty it rolls back, unless it should always be open.
 */
export function ExpandingSearch({
  label,
  placeholder,
  value,
  onChange,
  onSearch,
  busy = false,
  alwaysOpen = false,
  minLength = 2,
}: {
  /** What is searched for: "Search customers". */
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  onSearch: (value: string) => void;
  busy?: boolean;
  alwaysOpen?: boolean;
  minLength?: number;
}) {
  const t = useTexts();
  const [unrolled, setUnrolled] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const open = alwaysOpen || unrolled || value !== "";
  const query = value.trim();
  return (
    <form
      role="search"
      className="fd-search"
      data-open={open}
      onSubmit={(e) => {
        e.preventDefault();
        if (open && query.length >= minLength) onSearch(query);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setUnrolled(false);
      }}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !unrolled) return;
        onChange("");
        setUnrolled(false);
        opener.current?.focus();
      }}
    >
      <input
        ref={input}
        type="search"
        enterKeyHint="search"
        aria-label={label}
        placeholder={placeholder}
        maxLength={120}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="fd-input"
      />
      <Button
        ref={opener}
        type={open ? "submit" : "button"}
        variant="outline"
        aria-label={open ? t.search : label}
        aria-expanded={open}
        disabled={open && (busy || query.length < minLength)}
        onClick={(e) => {
          if (open) return;
          // The button becomes a search button in the same tap, and this tap must not search.
          e.preventDefault();
          flushSync(() => setUnrolled(true));
          input.current?.focus();
        }}
      >
        <Search />
        {open ? t.search : label}
      </Button>
    </form>
  );
}
