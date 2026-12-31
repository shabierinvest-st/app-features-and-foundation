import { Moon, Sun } from "lucide-react";

import { cx } from "./cx";
import { useTexts } from "./texts";
import { switchTheme, useTheme } from "./theme";

/** Switches between light and dark. The new mode spreads from the button. */
export function ThemeToggle({ className }: { className?: string }) {
  const t = useTexts();
  const dark = useTheme() === "dark";
  return (
    <button
      type="button"
      aria-label={t.darkMode}
      aria-pressed={dark}
      title={dark ? t.toLight : t.toDark}
      className={cx("fd-button fd-ghost fd-icon fd-theme-toggle", className)}
      onClick={(e) => {
        // The middle of the button and not the pointer, which is missing when a key is pressed.
        const r = e.currentTarget.getBoundingClientRect();
        switchTheme(dark ? "light" : "dark", {
          x: r.left + r.width / 2,
          y: r.top + r.height / 2,
        });
      }}
    >
      {/* The icon follows the class on the page and not React, so it is right from the first frame. */}
      <Moon className="fd-when-light" />
      <Sun className="fd-when-dark" />
    </button>
  );
}
