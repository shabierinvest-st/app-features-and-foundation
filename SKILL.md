---
name: app-foundation
description: Installs the owner's reusable app foundation in an existing React and Supabase app - round profile menu, light and dark mode, motions, installable and offline support, and Swedish GDPR pages (privacy policy, cookies, terms, processor agreement) built from an audit of that app. Use when someone asks for the app foundation, the foundation package, the legal package, or the same features and legal pages as in their other app.
---

# App foundation

Reusable parts taken from a finished Swedish web app and made general: finished code, not a description. Everything
lands in one folder, `src/foundation/`, with its own `fd-` class names, so it looks like the app it is put in and cannot
clash with what is there. It works with Tailwind 3 and 4, React 18 and 19, TanStack Router and react-router-dom.

The files are beside this one: `assets/foundation/` (the code), `assets/public/`, `assets/sql/`, `references/` and
`scripts/audit-app.mjs`. Copy the code as it is; do not write it again from memory.

## Rules

The project's own instructions (`AGENTS.md`, `CLAUDE.md`, the project's knowledge) win over this file. Some of them say, for
example, that migrations may not be written by hand.

1. **The app stays itself.** Keep its name, logo, colours, pages, features and data. Move its navigation into the new
   menu; lose no link. If two things do the same job (two theme switches, two `<Toaster>`, two menus), keep one and say
   which. Do not rebuild pages that work.
2. **Take what fits.** Go through the module table and skip what the app has no use for. Do not invent a use.
3. **Say nothing that is not true.** The legal pages are read as promises. Every fact comes from the code, the database or
   the owner. An unknown fact stays `null`, and the pages then say that they are a draft.
4. **The database only grows.** New tables and functions go through the app's own way of changing the schema. Never
   change or remove existing rows, and never run an erasure with `_confirm => true` without the owner's yes for that
   person.
5. **Do not ask along the way** about design and order. Choose the sensible option, note it, and put what only the owner can
   answer in the report.
6. **Nothing goes live on its own.** Work on a branch or in the draft. Do not merge, publish or change a live database
   without the owner's yes: write the migration, leave the part that needs it switched off, and list it in the report.

## 1. Look at the app first

Run `node scripts/audit-app.mjs <app>` if you can run scripts. Otherwise search for the same things yourself: router,
Tailwind version, the form of `--card`, existing theme switch, toaster, menu, service worker, manifest and legal pages;
every `localStorage`, `sessionStorage` and cookie; every outside service, script and address; every table and column
with something about a person; files that are uploaded; payments, e-mail, AI, location. Look in the server code and in the
database too, not only in the pages. Write the list down: steps 2 and 4 build on it.

## 2. Install

1. Copy all of `assets/foundation/` to `src/foundation/`.
2. Router: rename `router.tanstack.tsx` or `router.react-router.tsx` to `router.tsx` and remove the other.
3. Colours: rename `tokens.hsl.css` to `tokens.css` if the app's tokens are bare numbers (`--card: 0 0% 100%`), otherwise
   `tokens.color.css`, and remove the other.
4. Fill in `app.tsx` (name, short name, language, start page, sign-in page, the app's own logo) and check the path in
   `supabase.ts`.
5. Install what is missing of `lucide-react`, `sonner`, `@radix-ui/react-popover`, `@tanstack/react-query`, and only for
   the modules you use: `@radix-ui/react-dialog`, `@radix-ui/react-switch`, `motion`, `embla-carousel-react`. Remove the
   files of the modules you do not use, but keep the core, which needs each other: `app`, `supabase`, `router`, `cx`, `texts`,
   `theme`, `theme-toggle`, `button`, `hold-button`, `ui`, `avatar`, `profile-picture`, `menu`, `details`, `toaster`, `auth` and
   `legal/`. `dialog` needs `press-origin`, and `offline` needs `time`.
6. In the app's main CSS file, first of all but after `@import "tailwindcss"` when that line exists:
   `@import "./foundation/tokens.css"; @import "./foundation/foundation.css";`. Tailwind must read `src/foundation`
   (`content` in Tailwind 3), otherwise it removes the classes.
7. Dark mode is the class `dark` on `<html>`. Tailwind 4 needs `@custom-variant dark (&:is(.dark *));`, Tailwind 3
   `darkMode: ["class"]`. Put the app's own `.dark { … }` colours inside `@media screen { … }`, so that print is light.
   If the app has no dark colours, the foundation has its own, but the app's pages must follow: give them dark values too, or
   leave out the theme switch.

The root of the app, TanStack Start (`__root.tsx`):

```tsx
import { pwaHead } from "../foundation/install"; // the import also catches the browser's offer to install
import { registerOfflineSupport } from "../foundation/offline"; // only with the offline module
import { THEME_SCRIPT } from "../foundation/theme";
import { Toaster } from "../foundation/toaster";
const pwa = pwaHead("#ffffff"); // the colour of the header
// head(): add ...pwa.meta and ...pwa.links to what is there
// <html lang="sv" suppressHydrationWarning>, and first in <head>:
<script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
// in the root component, inside QueryClientProvider: <Outlet /> <Toaster />
useEffect(() => void registerOfflineSupport(), []);
```

A Vite app with `index.html`: put the text of `THEME_SCRIPT` in a `<script>` first in `<head>`, write the tags from
`pwaHead` there by hand, and import `./foundation/install` and mount `<Toaster />` in `main.tsx`.

The frame around the signed-in pages:

```tsx
const picture = useProfilePicture(user.id); // needs assets/sql/profile_pictures.sql; leave out until the table is there
<AppShell home="/start" menu={
  <AppMenu name={name} detail={companyName} email={user.email} picture={picture} onSignOut={signOut} groups={[
    { items: [{ to: "/start", label: "Översikt", icon: Home }, { to: "/orders", label: "Ordrar", icon: Truck, below: true }] },
    { label: "Inställningar", items: [{ to: "/account", label: "Konto", icon: Settings }] },
  ]} />
}>{page}</AppShell>
```

The menu is the only navigation: remove the sidebar or the tabs it replaces when every link has moved.

## 3. Modules

| File | What it gives | Good to know |
| --- | --- | --- |
| `menu.tsx`, `avatar.tsx`, `profile-picture.ts` | Closed menu behind a round button at the top right, profile picture or initials, a pile of faces | The tap that closes the menu never presses what is under it. The picture is shrunk on the phone; the original never leaves it |
| `theme.ts`, `theme-toggle.tsx` | Light and dark, spreading like ink from the button | Light until someone chooses dark. In `AppMenu`, `CenteredPage` and `LegalPage` already |
| `ui.tsx`, `button.tsx` | `CenteredPage`, `PageHeader`, `BackLink`, `Panel`, `FoldPanel`, `Notice`, `Pill`, `EmptyState`, `Steps`, `Button` | For new pages. Leave working ones alone |
| `toaster.tsx`, `details.tsx` | Messages in a pile that opens with a tap, a check that is drawn, a button that leans to the mouse, a heart that fills | `toast` from `sonner` works as before |
| `dialog.tsx`, `press-origin.ts` | A dialog that grows from the button | With a shadcn dialog: call `growFromPress(el)` in the ref of its content instead |
| `lists.tsx` | `FoldRows`, `FoldAway`, `SwipeRow`, `SortableRows` | A swipe only shows an action, never does it, and the same action must stand as a button. Read `loadOrder` after the first render on a page the server draws |
| `hold-button.tsx` | "Hold to remove" | Only as the second step of a removal, never on approve or save |
| `progress-button.tsx`, `skeleton.tsx`, `switch.tsx`, `segmented.tsx`, `expanding-search.tsx`, `carousel.tsx` | Save button that becomes a bar, loading page that is wiped away, switch, choice with a gliding mark, search that rolls out, cards in depth | `PageSkeleton` is the `pendingComponent` of a route with a loader |
| `stack-table.tsx`, `csv.ts` | Table that becomes a list on a phone, CSV in and out | The export is safe against formulas and opens in Swedish Excel |
| `time.ts` | Dates and times in the app's own time zone, whatever the phone says | |
| `auth.ts` | Sign-in errors in plain words, safe return address, sign-out that also clears the phone, `isSignedOut` | No answer from the server is not the same as signed out |
| `install.tsx`, `public/manifest.webmanifest` | The app on the home screen, with a guide for the phone in hand | Make the icons from the app's own logo: 192, 512, maskable 512 and `apple-touch-icon` 180, in `public/icons/` |
| `offline.ts`, `public/sw.js` | One page that opens without a network | Recipe "Offline". Only when there is something people must be able to show or read without a network |
| `chat.tsx` | "Ask the app" | Recipe "Ask the app" |
| `legal/` | The legal pages | Step 4 |

`references/recipes.md` has what must be fitted to the app's own data: separate companies in one database, a log nobody
can change, erasure, "confirm that it is you", keys for an iPhone Shortcut, offline, AI answers and live position. The SQL is
in `assets/sql/`.

## 4. Legal pages

Read `references/legal.md` and follow it. It is the part that differs most from app to app.

## 5. Check

- Type check and build pass. Every old link still leads somewhere.
- At 375 px and on a large screen, in light and dark: nothing scrolls sideways, all text can be read.
- The menu opens, marks the right page, and closes with a tap outside without pressing anything.
- `/integritet` and `/villkor` open signed out, and say "Utkast" as long as a fact is missing.
- Print a page from dark mode: it is light.
- With reduced motion turned on, everything still works.

## 6. Report to the owner

In plain language and in their language, short: what was added, what was skipped and why, what was replaced, and what only
they can do. The last list always has the facts the legal pages say are missing. Do not call the app legally compliant:
say that the texts are a draft that a lawyer should read.
