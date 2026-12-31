import * as Popover from "@radix-ui/react-popover";
import { Camera, LogOut, type LucideIcon } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";

import { APP, Logo } from "./app";
import { Avatar } from "./avatar";
import { Button } from "./button";
import { cx } from "./cx";
import { HoldButton } from "./hold-button";
import { AppLink, usePath } from "./router";
import { useTexts } from "./texts";
import { ThemeToggle } from "./theme-toggle";

export type MenuItem = {
  /** An address in the app. With a query, the item is current only when the query is the same. */
  to: string;
  label: string;
  icon: LucideIcon;
  /** Also current on the pages below it: /orders on /orders/12. */
  below?: boolean;
};
export type MenuGroup = { label?: string; items: readonly MenuItem[] };
export type MenuPicture = {
  picture: string | null;
  /** `null` removes the picture. */
  change: (file: File | null) => void;
  changing: boolean;
};

/** The one item that the address belongs to: the longest match wins, a query counts, and order does not matter. */
export function currentItem(items: readonly MenuItem[], path: string): MenuItem | null {
  const at = new URL(path, "http://app");
  const score = (item: MenuItem) => {
    const to = new URL(item.to, "http://app");
    const same = to.pathname === at.pathname;
    const below = item.below && at.pathname.startsWith(`${to.pathname.replace(/\/$/, "")}/`);
    if (!same && !below) return -1;
    let hits = 0;
    for (const [key, value] of to.searchParams) {
      if (at.searchParams.get(key) !== value) return -1;
      hits++;
    }
    return to.pathname.length * 100 + hits;
  };
  return items.reduce<MenuItem | null>(
    (best, item) => (score(item) > (best ? score(best) : -1) ? item : best),
    null,
  );
}

/**
 * The app's only menu: a round button at the top right, the same on a phone and a large screen. It is closed until it
 * is pressed, and every choice in it closes it. Everything is visible at once: a folded group hides pages.
 */
export function AppMenu({
  name,
  detail,
  email,
  groups,
  onSignOut,
  picture,
  children,
}: {
  name: string;
  /** For example the company the account belongs to. */
  detail?: string | null | undefined;
  email?: string | null | undefined;
  groups: readonly MenuGroup[];
  onSignOut: () => void;
  /** From `useProfilePicture`. Without it the menu shows initials and no camera. */
  picture?: MenuPicture | undefined;
  /** Anything of the app's own above Sign out, such as a language choice. */
  children?: ReactNode;
}) {
  const t = useTexts();
  const current = currentItem(groups.flatMap((g) => g.items), usePath());
  const picker = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const toggle = (next: boolean) => {
    setOpen(next);
    setEditing(false);
  };
  const close = () => toggle(false);
  const pick = () => picker.current?.click();
  const face = picture?.picture ?? null;

  return (
    <Popover.Root open={open} onOpenChange={toggle}>
      {/* Outside the menu, which can close while someone looks among their pictures. The choice still arrives. */}
      <input
        ref={picker}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          // Emptied, so that the same file can be chosen again.
          e.target.value = "";
          setEditing(false);
          if (file) picture?.change(file);
        }}
      />
      {/* The menu lies over the page. The cover takes the tap that closes it, so that the tap never presses something
          under it, and it is gone in the same render, so that the next tap gets through. */}
      {open && <div data-menu-cover="" aria-hidden="true" onClick={close} className="fd-cover" />}
      <Popover.Trigger aria-label={t.menu} className="fd-menu-button">
        <Avatar name={name} picture={face} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          collisionPadding={8}
          aria-label={t.menu}
          className="fd-menu"
        >
          <div className="fd-menu-who">
            {picture ? (
              <button
                type="button"
                aria-label={face ? t.editPicture : t.addPicture}
                aria-expanded={face ? editing : undefined}
                disabled={picture.changing}
                onClick={() => (face ? setEditing(!editing) : pick())}
              >
                <Avatar name={name} picture={face} className="fd-large" />
                <span>
                  <Camera />
                </span>
              </button>
            ) : (
              <Avatar name={name} className="fd-large" />
            )}
            <div>
              <strong>{name}</strong>
              {detail && detail !== name && <span>{detail}</span>}
              {email && email !== name && <span>{email}</span>}
            </div>
            <ThemeToggle />
          </div>
          {editing && face && picture && (
            <div className="fd-menu-edit">
              <Button variant="outline" disabled={picture.changing} onClick={pick}>
                {t.changePicture}
              </Button>
              <HoldButton disabled={picture.changing} onHold={() => picture.change(null)}>
                {t.holdToRemove}
              </HoldButton>
            </div>
          )}
          <nav aria-label={t.mainMenu}>
            {groups.map((group, i) => (
              <div key={group.label ?? i} className={cx("fd-menu-group", !group.label && "fd-wide")}>
                {group.label && <span>{group.label}</span>}
                {group.items.map((item) => (
                  <AppLink
                    key={item.to}
                    to={item.to}
                    aria-current={item === current ? "page" : undefined}
                    onClick={close}
                    className="fd-menu-link"
                  >
                    <item.icon />
                    {item.label}
                  </AppLink>
                ))}
              </div>
            ))}
          </nav>
          {children}
          <button type="button" onClick={onSignOut} className="fd-menu-link">
            <LogOut /> {t.signOut}
          </button>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

/** The frame around the app's pages: a narrow bar at the top with the logo and the menu. The rest is the page. */
export function AppShell({
  home,
  menu,
  children,
}: {
  /** Where the logo leads when someone is signed in. */
  home: string;
  /** An `AppMenu`. */
  menu: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="fd-shell">
      <header className="fd-header">
        <div>
          <AppLink to={home} aria-label={APP.name} className="fd-home">
            <Logo />
          </AppLink>
          {menu}
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}
