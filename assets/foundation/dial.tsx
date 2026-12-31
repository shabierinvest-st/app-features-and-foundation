import { addDays, dayStart } from "./time";
import type { Tone } from "./ui";

/**
 * One answer, large, with a ring that shows how much is left or done. The ring only repeats what the words say. When
 * the share is unknown (`null`) the ring is dashed, never full: an unknown must not look like a good answer.
 */
export function Dial({
  label,
  value,
  detail,
  note,
  share,
  tone = "neutral",
}: {
  /** What the large one means: "Klart om". */
  label: string;
  value: string;
  detail?: string;
  note?: string;
  /** 0–1. */
  share: number | null;
  tone?: Tone;
}) {
  const part = share === null ? null : Math.min(1, Math.max(0, share));
  return (
    <div className="fd-dial" data-tone={tone}>
      <div>
        <svg viewBox="0 0 224 224" aria-hidden="true">
          <circle
            cx={112}
            cy={112}
            r={105}
            pathLength={120}
            strokeDasharray={part === null ? "1 3" : undefined}
            strokeDashoffset={-1.5}
          />
          {part !== null && part > 0 && (
            <circle cx={112} cy={112} r={105} pathLength={100} strokeDasharray={`${part * 100} 100`} />
          )}
        </svg>
        <div>
          <p>{label}</p>
          {/* A time or a number may be large, words need the room. */}
          <p className={/^\d/.test(value) ? "fd-dial-number" : "fd-dial-words"}>{value}</p>
          {detail && <p className="fd-dial-detail">{detail}</p>}
        </div>
      </div>
      {note && <p className="fd-muted">{note}</p>}
    </div>
  );
}

export type DayPart = { start: number; end: number; tone: "primary" | Tone };

/**
 * A day from midnight to midnight as a strip. Empty is time that nothing is known about. It is only a picture of rows
 * that stand as text beside it, so a screen reader skips it.
 */
export function DayBar({
  date,
  parts,
  mark = null,
  hours = false,
}: {
  /** YYYY-MM-DD */
  date: string;
  parts: readonly DayPart[];
  /** A line at a time that matters. */
  mark?: number | null;
  /** Writes the hours under the strip. In a list the first one is enough. */
  hours?: boolean;
}) {
  const start = dayStart(date);
  // Not always 24 hours: the clocks change twice a year.
  const length = dayStart(addDays(date, 1)) - start;
  const at = (ms: number) => Math.min(100, Math.max(0, ((ms - start) / length) * 100));
  return (
    <div aria-hidden="true" className="fd-day">
      <div>
        {parts.map((p) => (
          <span
            key={`${p.tone}${p.start}`}
            data-tone={p.tone}
            style={{ left: `${at(p.start)}%`, width: `${at(p.end) - at(p.start)}%` }}
          />
        ))}
        {mark !== null && mark >= start && mark < start + length && (
          <i style={{ left: `${at(mark)}%` }} />
        )}
      </div>
      {hours && (
        <div>
          {["00", "06", "12", "18", "24"].map((h) => (
            <span key={h}>{h}</span>
          ))}
        </div>
      )}
    </div>
  );
}
