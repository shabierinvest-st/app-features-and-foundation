import type { ReactNode } from "react";

import { cx } from "./cx";

// A table that becomes a list when its panel is narrow (a phone): each row shows the heading to the left and the value
// to the right. The roles are written out because browsers drop the table for screen readers when `display` changes.

export function StackTable({
  label,
  head,
  children,
}: {
  label: string;
  /** The headings in order. `true` as the second value aligns the column to the right. */
  head: readonly (readonly [string, boolean?])[];
  children: ReactNode;
}) {
  return (
    <div className="fd-stack">
      <table role="table" aria-label={label}>
        <thead role="rowgroup">
          <tr role="row">
            {head.map(([text, right]) => (
              <th key={text} role="columnheader" scope="col" className={cx(right && "fd-right")}>
                {text}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">{children}</tbody>
      </table>
    </div>
  );
}

export function StackRow({ selected, children }: { selected?: boolean; children: ReactNode }) {
  return (
    <tr role="row" data-state={selected ? "selected" : undefined}>
      {children}
    </tr>
  );
}

/** The heading of the row: the full width in the narrow list. */
export function StackTitle({ children }: { children: ReactNode }) {
  return (
    <td role="cell" className="fd-stack-title">
      {children}
    </td>
  );
}

export function StackCell({
  label,
  right,
  children,
}: {
  label: string;
  right?: boolean;
  children: ReactNode;
}) {
  return (
    <td role="cell" className={cx("fd-stack-cell", right && "fd-right")}>
      <span aria-hidden="true">{label}</span>
      {children}
    </td>
  );
}
