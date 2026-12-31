import { type InputHTMLAttributes, type ReactNode, useId } from "react";

/** A label with its input, and a line of help that a screen reader reads together with it. */
export function Field({
  label,
  hint,
  ...input
}: Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "className"> & {
  label: string;
  hint?: ReactNode;
}) {
  const id = useId();
  return (
    <div className="fd-field">
      <label htmlFor={id}>{label}</label>
      <input
        {...input}
        id={id}
        className="fd-input"
        aria-describedby={hint ? `${id}-hint` : undefined}
      />
      {hint && (
        <p id={`${id}-hint`} className="fd-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
