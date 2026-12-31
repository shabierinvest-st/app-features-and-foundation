import { ArrowLeft, ChevronDown, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { APP, Logo } from "./app";
import { buttonClass } from "./button";
import { cx } from "./cx";
import { AppLink } from "./router";
import { useTexts } from "./texts";
import { ThemeToggle } from "./theme-toggle";

const TONE = {
  success: "fd-tone-success",
  warning: "fd-tone-warning",
  danger: "fd-tone-danger",
  info: "fd-tone-info",
  neutral: "fd-tone-neutral",
};
export type Tone = keyof typeof TONE;

/** A status in one or two words. The colour never says anything the words do not. */
export function Pill({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={cx("fd-pill", TONE[tone])}>{children}</span>;
}

/** A short message in a coloured box. */
export function Notice({ tone, children, role }: { tone: Tone; children: ReactNode; role?: string }) {
  return (
    <p role={role} className={cx("fd-notice", TONE[tone])}>
      {children}
    </p>
  );
}

export function BackLink({ to }: { to: string }) {
  return (
    <AppLink to={to} className={buttonClass({ variant: "ghost" }, "fd-back")}>
      <ArrowLeft /> {useTexts().back}
    </AppLink>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  /** A `BackLink` above the title. */
  back?: ReactNode;
}) {
  return (
    <div className="fd-page-header">
      <div>
        {back}
        <h1 className="fd-title">{title}</h1>
        {description && <p className="fd-lead">{description}</p>}
      </div>
      {actions && <div className="fd-actions">{actions}</div>}
    </div>
  );
}

export function Panel({
  title,
  aside,
  className,
  children,
}: {
  title?: string;
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cx("fd-panel", className)}>
      {title && (
        <div className="fd-panel-head">
          <h2>{title}</h2>
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

/** A panel that folds: the title and a line about the content are always visible. */
export function FoldPanel({
  title,
  description,
  open = false,
  children,
}: {
  title: string;
  description?: ReactNode;
  open?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="fd-panel">
      <details open={open} className="fd-fold">
        <summary>
          <span>
            <h2>{title}</h2>
            {description && <span className="fd-muted">{description}</span>}
          </span>
          <ChevronDown />
        </summary>
        <div className="fd-panel-body">{children}</div>
      </details>
    </section>
  );
}

/** Nothing here yet: what is missing and what one can do about it. */
export function EmptyState({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="fd-empty">
      <span>
        <Icon />
      </span>
      <p>{title}</p>
      {children && <div className="fd-muted">{children}</div>}
    </div>
  );
}

/** Numbered steps to follow one at a time. Give it `<li>` children. */
export function Steps({ children }: { children: ReactNode }) {
  return <ol className="fd-steps">{children}</ol>;
}

/** Pages before the app (sign in, new password, welcome, 404): one card, one step at a time. */
export function CenteredPage({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <main className="fd-centered">
      <ThemeToggle className="fd-corner" />
      <AppLink to={APP.home} aria-label={APP.name} className="fd-home">
        <Logo />
      </AppLink>
      <div className="fd-panel fd-card">
        <h1 className="fd-title">{title}</h1>
        {description && <p className="fd-lead">{description}</p>}
        {children}
      </div>
      {footer && <div className="fd-muted">{footer}</div>}
    </main>
  );
}
