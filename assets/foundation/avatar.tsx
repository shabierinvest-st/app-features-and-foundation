import { type CSSProperties, useState } from "react";

import { cx } from "./cx";
import { useTexts } from "./texts";

/** The first letter of the first and the last name. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return picked.map((w) => w?.charAt(0).toLocaleUpperCase()).join("") || "?";
}

/** A person or company as a round badge, with a picture or initials. The name always stands beside it. */
export function Avatar({
  name,
  picture = null,
  className,
}: {
  name: string;
  /** JPEG in base64. */
  picture?: string | null;
  className?: string;
}) {
  return (
    <span aria-hidden="true" className={cx("fd-avatar", className)}>
      {picture ? <img src={`data:image/jpeg;base64,${picture}`} alt="" /> : initials(name)}
    </span>
  );
}

const MAX = 4;
const SIZE = 32;
/** The distance between the faces in the pile, and when they are spread out. */
const TIGHT = 26;
const WIDE = 38;

/**
 * People as a pile of initials that spreads like a fan when it is pointed at, reached with the keyboard or tapped. The
 * room is reserved from the start, so nothing around it moves.
 */
export function AvatarStack({
  people,
  label,
  from = "left",
}: {
  people: readonly { id: string; name: string }[];
  /** Who they are, for screen readers: "Colleagues". The names are added. */
  label: string;
  from?: "left" | "right";
}) {
  const t = useTexts();
  const [open, setOpen] = useState(false);
  if (people.length === 0) return null;
  const more = Math.max(0, people.length - MAX);
  const faces = [
    ...people.slice(0, MAX).map((p) => ({ id: p.id, text: initials(p.name), name: p.name })),
    ...(more > 0 ? [{ id: "more", text: `+${more}`, name: t.more(more) }] : []),
  ];
  return (
    <button
      type="button"
      aria-label={`${label}: ${people.map((p) => p.name).join(", ")}`}
      aria-expanded={open}
      onClick={() => setOpen(!open)}
      onBlur={() => setOpen(false)}
      className="fd-avatar-stack"
      style={
        {
          width: SIZE + (faces.length - 1) * WIDE,
          "--tight": `${TIGHT}px`,
          "--wide": `${WIDE}px`,
        } as CSSProperties
      }
    >
      {faces.map((face, i) => (
        <span
          key={face.id}
          aria-hidden="true"
          title={face.name}
          style={
            {
              [from]: 0,
              zIndex: i,
              "--i": from === "left" ? i : i - (faces.length - 1),
            } as CSSProperties
          }
        >
          {face.text}
        </span>
      ))}
    </button>
  );
}
