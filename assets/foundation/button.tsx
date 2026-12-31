import { type ButtonHTMLAttributes, forwardRef } from "react";

import { cx } from "./cx";

// The class names are written in full: Tailwind 3 removes the rules of a class it cannot find as text.
const VARIANT = {
  primary: "fd-primary",
  outline: "fd-outline",
  ghost: "fd-ghost",
  danger: "fd-danger",
};
const SIZE = { md: "", lg: "fd-lg", icon: "fd-icon" };
type Look = { variant?: keyof typeof VARIANT; size?: keyof typeof SIZE };
export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & Look;

/** The classes of a button, for a link that should look like one. */
export const buttonClass = ({ variant = "primary", size = "md" }: Look = {}, className?: string) =>
  cx("fd-button", VARIANT[variant], SIZE[size], className);

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant, size, className, type = "button", ...props },
  ref,
) {
  const look: Look = { ...(variant && { variant }), ...(size && { size }) };
  return <button ref={ref} type={type} className={buttonClass(look, className)} {...props} />;
});
