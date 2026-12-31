import * as Radix from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";

import { growFromPress } from "./press-origin";
import { useTexts } from "./texts";

const grow = (el: HTMLElement | null) => {
  if (el) growFromPress(el);
};

/** A dialog that grows from the button that opened it. Keep the app's own dialog if it has one: see press-origin.ts. */
export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  footer,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  footer?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <Radix.Root open={open} onOpenChange={onOpenChange}>
      <Radix.Portal>
        <Radix.Overlay className="fd-overlay" />
        <Radix.Content
          ref={grow}
          className="fd-dialog"
          {...(description ? {} : { "aria-describedby": undefined })}
        >
          <Radix.Title>{title}</Radix.Title>
          {description && <Radix.Description className="fd-muted">{description}</Radix.Description>}
          {children}
          {footer && <div className="fd-actions">{footer}</div>}
          <Radix.Close aria-label={useTexts().close} className="fd-button fd-ghost fd-icon fd-close">
            <X />
          </Radix.Close>
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}
