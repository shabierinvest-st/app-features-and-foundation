---
name: app-foundation
description: Installs every feature of the owner's app foundation in an existing React and Supabase app, finished and in use - black and white mode that spreads like ink, buttons to hold before something is removed, a heart that fills for favourites, rows to swipe, fold away and drag, a save button that becomes a bar, a pile of messages, a round profile menu with picture, a home-screen app - and Swedish GDPR pages (privacy policy, cookies, terms, processor agreement) built from an audit of that app. Use when someone asks for the app foundation, the foundation package, "all my features", dark and light mode, hold buttons, the heart, the animations, the legal pages, or the same features as in their other app, even when they do not name the skill.
---

# App foundation

All the features from a finished Swedish web app, made general: finished code, not a description. Everything lands in one
folder, `src/foundation/`, with its own `fd-` class names, so it looks like the app it is put in and cannot clash with what
is there. It works with Tailwind 3 and 4, React 18 and 19, TanStack Router and react-router-dom.

The files are beside this one: `assets/foundation/` (the code), `assets/public/`, `assets/server/`, `assets/sql/`,
`references/` and `scripts/audit-app.mjs`. Copy the code as it is; do not write it again from memory.

## Rules

The project's own instructions (`AGENTS.md`, `CLAUDE.md`, the project's knowledge) win over this file. Some of them say, for
example, that migrations may not be written by hand.

1. **Everything in table A goes in, and is used.** The owner wants all the features, not a selection. Copied files that no
   page uses are not features. Leave one out only when the app has no place at all for it, and then name the reason in
   the report ("the app has no list where anything is removed"). "Not needed", "the old one works" and "more
   work" are not reasons.
2. **The app stays itself.** Keep its name, logo, colours, pages, features, texts and data, and do not redo its layout or how
   things are done. But its small parts are exchanged for the ones here: theme switch, menu, messages, dialogs, delete
   questions, save buttons, switches, tabs of choices, searches, loading pages, favourites. When two things do the same job, keep
   the one from here. Move every link into the new menu; lose none.
3. **Table B only when the app has the need**, because it asks for data, a service or money. Do not invent a need.
4. **Say nothing that is not true.** The legal pages are read as promises. Every fact comes from the code, the database or
   the owner. An unknown fact stays `null`, and the pages then say that they are a draft.
5. **The database only grows.** New tables and functions go through the app's own way of changing the schema. Never
   change or remove existing rows, and never run an erasure with `_confirm => true` without the owner's yes for that
   person.
6. **Do not ask along the way** about design and order. Choose the sensible option, note it, and put what only the owner can
   answer in the report.
7. **Nothing goes live on its own.** Work on a branch or in the draft. Do not merge, publish or change a live database
   without the owner's yes: write the migration, leave the part that needs it switched off, and list it in the report.

## 1. Look at the app first

Run `node scripts/audit-app.mjs <app>` if you can run scripts. Otherwise search for the same things yourself: router,
Tailwind version, the form of `--card`, existing theme switch, toaster, menu, service worker, manifest and legal pages;
every `localStorage`, `sessionStorage` and cookie; every outside service, script and address; every table and column
with something about a person; files that are uploaded; payments, e-mail, AI, location. Look in the server code and in the
database too, not only in the pages. Write the list down: steps 3 and 4 build on it.

Then go through every page of the app with table A beside you and write down, for each feature, the pages and components
where it goes. Search the code for what is exchanged: `confirm(`, `AlertDialog`, `.delete(`, `<Switch`, `<Tabs`, `isPending`,
`isLoading`, `Skeleton`, `Loader2`, `type="search"`, `<Table`, `toast(`.

## 2. Install

1. Copy all of `assets/foundation/` to `src/foundation/`. The files need each other, so keep them all. Only these can go, and
   they go when table B says no: `map.tsx` (does not build without `leaflet`), `position.ts`, `chat.tsx`, `device-key.tsx`,
   `confirm.tsx`, `connections.tsx`, `sign-in.tsx`.
2. Router: rename `router.tanstack.tsx` or `router.react-router.tsx` to `router.tsx` and remove the other.
3. Colours: rename `tokens.hsl.css` to `tokens.css` if the app's tokens are bare numbers (`--card: 0 0% 100%`), otherwise
   `tokens.color.css`, and remove the other.
4. Fill in `app.tsx` (name, short name, language, start page, sign-in page, the app's own logo) and check the path in
   `supabase.ts`.
5. Install what is missing of `lucide-react`, `sonner`, `motion`, `embla-carousel-react`, `@tanstack/react-query`,
   `@radix-ui/react-popover`, `@radix-ui/react-dialog` and `@radix-ui/react-switch`. Only for table B: `leaflet` with
   `@types/leaflet` (map), `read-excel-file` (Excel).
6. In the app's main CSS file, first of all but after `@import "tailwindcss"` when that line exists:
   `@import "./foundation/tokens.css"; @import "./foundation/foundation.css";`. Tailwind must read `src/foundation`
   (`content` in Tailwind 3), otherwise it removes the classes.
7. Dark mode is the class `dark` on `<html>`. Tailwind 4 needs `@custom-variant dark (&:is(.dark *));`, Tailwind 3
   `darkMode: ["class"]`. Put the app's own `.dark { … }` colours inside `@media screen { … }`, so that print is light.
   An app without dark colours gets them now: give its tokens dark values and exchange fixed colours in its pages
   (`bg-white`, `text-gray-900`, `#fff`) for the tokens. Dark mode is a feature the owner asked for, not a reason to skip.

The root of the app, TanStack Start (`__root.tsx`):

```tsx
import { pwaHead } from "../foundation/install"; // the import also catches the browser's offer to install
import { registerOfflineSupport } from "../foundation/offline"; // only with the offline module
import { ErrorPage, NotFoundPage } from "../foundation/error-page";
import { THEME_SCRIPT } from "../foundation/theme";
import { Toaster } from "../foundation/toaster";
const pwa = pwaHead("#ffffff"); // the colour of the header
// the route: errorComponent: ({ reset }) => <ErrorPage onRetry={reset} />, notFoundComponent: () => <NotFoundPage />
// head(): add ...pwa.meta and ...pwa.links to what is there
// <html lang="sv" suppressHydrationWarning>, and first in <head>:
<script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
// in the root component, inside QueryClientProvider: <Outlet /> <Toaster />
useEffect(() => void registerOfflineSupport(), []);
```

If a route loads its data in a loader, let `onRetry` also call `router.invalidate()`.

A Vite app with `index.html`: put the text of `THEME_SCRIPT` in a `<script>` first in `<head>`, write the tags from
`pwaHead` there by hand, import `./foundation/install`, mount `<Toaster />` in `main.tsx`, wrap `<Routes>` in
`<ErrorBoundary>` and give the path `*` the element `<NotFoundPage />`.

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

## 3. Put the features in place

### A. In every app

| Feature | Use | Where it goes |
| --- | --- | --- |
| Black and white mode that spreads like ink from the button | `ThemeToggle` (in `AppMenu`, `CenteredPage` and `LegalPage` already), `THEME_SCRIPT` | Every page, signed out too. On a landing page of its own: in its header. Light until someone chooses dark |
| Round menu at the top right, closed until it is pressed | `AppShell`, `AppMenu` | Around every signed-in page. The tap that closes it never presses what is under it |
| Profile picture or initials | `useProfilePicture`, `profile_pictures.sql` | In the menu. The picture is shrunk on the phone; the original never leaves it |
| Pile of faces that spreads | `AvatarStack` | Where several people belong together: team, members, participants |
| Hold to remove | `HoldButton` | The second step of **every** removal, revoking and refusal, instead of "Are you sure?". Never on approve, save or anything harmless |
| Rows that swipe and fold away | `RemovableRows` (swipe, bin, hold and fold in one), or `SwipeRow`, `FoldRows`, `FoldAway` | Every list where a row can be removed or handled. `FoldAway` around a box that disappears with its last row |
| Heart that fills like a glass | `FavouriteHeart`, `FavouritePicks`, `useFavourites` | On every card or row people come back to: products, customers, places, vehicles, templates. `FavouritePicks` above the search or the long list, so that the usual choice is one tap |
| Drag into your own order, with a bubble that swings | `SortableRows` with `useOwnOrder` | Lists that are the person's own: vehicles, shortcuts, categories, tasks. Not lists sorted by date |
| Messages in a pile, with a check that is drawn | `Toaster` | Once in the root, instead of the app's own. `toast` from `sonner` works as before |
| Dialog that grows from the button | `Dialog` | Every dialog. With a shadcn dialog: call `growFromPress(el)` in the ref of its content instead |
| Save button that becomes a bar | `ProgressButton` | The main save, send or import button on every form that waits for a server |
| Loading page that is wiped away | `PageSkeleton` | `pendingComponent` of routes with a loader, and instead of a spinner while a page's query loads |
| Switch that stretches | `Switch` | Every on/off |
| Choice with a gliding mark | `Segmented` | Two to four choices on the page: day/week/month, all/mine. Instead of small tabs |
| Search that rolls out | `ExpandingSearch` | Lists and pages with a search |
| Button that leans to the mouse | `Magnetic` | The one main button on the landing page |
| Cards in depth | `DepthCarousel` | The landing page: examples, steps, pictures of the app. Use what the page already has; invent no quotes and no numbers |
| One big answer in a ring, a day as a strip | `Dial`, `DayBar`, `useNow` | The number people open the app for: left to do, time left, paid of total. `share={null}` when it is not known |
| Table that becomes a list on a phone | `StackTable` | Every table |
| CSV that opens right in Excel | `downloadCsv` | On lists people want to take with them |
| Dates that say "Igår" and "sön 20 dec" | `fmtWhen`, `dayText`, `fmtDuration` | Where the app writes dates and times, in its own time zone whatever the phone says |
| Headers, panels, notes, empty lists, steps | `PageHeader`, `BackLink`, `Panel`, `FoldPanel`, `Notice`, `Pill`, `EmptyState`, `Steps` | Status words become `Pill`, empty lists `EmptyState`. Whole pages that work are not rebuilt |
| Error page with "try again", page not found | `ErrorPage`, `NotFoundPage`, `ErrorBoundary` | The root |
| Sign-in that never loops, sign-out that clears the phone | `signedInUser`, `safeReturnPath`, `authErrorMessage`, `signOutAndForget` | The guard, the sign-in page and every sign-out. `keys` has the favourites and saved copies |
| On the home screen | `pwaHead`, `InstallApp`, `manifest.webmanifest` | The root, and the panel in the settings. Make the icons from the app's own logo: 192, 512, maskable 512 and `apple-touch-icon` 180, in `public/icons/` |
| The legal pages | `legal/` | Step 4 |

```tsx
// A list with everything: heart, swipe, hold, fold.
<FavouritePicks list="customers" label="Favoriter" items={customers} keyOf={(c) => c.id} nameOf={(c) => c.name} onPick={open} />
<RemovableRows items={customers} keyOf={(c) => c.id} nameOf={(c) => c.name} onRemove={(c) => remove.mutateAsync(c.id)}>
  {(c) => <><FavouriteHeart list="customers" id={c.id} name={c.name} /> {c.name}</>}
</RemovableRows>
// A list to put in order. The order stays in the browser.
const own = useOwnOrder("cars", cars, (c) => c.id);
<SortableRows {...own} label="Bilar" nameOf={(c) => c.name}>{(c) => c.name}</SortableRows>
// Signing out
signOutAndForget({ signOut: () => supabase.auth.signOut(), forget: () => queryClient.clear(), keys: [favouritesKey("customers")] });
```

If the app has favourites in its database already, keep that data: use `LiquidHeart` with the app's own save.

Good manners that belong to the features: a swipe only shows an action, never does it, and the same action stands as a
button. Everything works with a keyboard and with reduced motion. No motion may stand in the way of a tap.

### B. When the app has the need

| Feature | Use | The need |
| --- | --- | --- |
| Import from CSV and Excel, with columns matched and errors shown | `ImportFile` | People have the data in a file or a spreadsheet already |
| A page that opens without a network | `offline.ts`, `SavedCopy`, `public/sw.js` | Something must be shown where there is no coverage: a ticket, a report, a booking |
| Sign-in, sign-up and new password | `SignInPage`, `NewPasswordPage` | The app has none, or only a bare form |
| "Confirm that it is you", with an authenticator app | `useConfirm`, `AuthenticatorPanel`, `step_up.sql` | Something hurts if someone else changes it on an unlocked phone |
| iPhone Shortcut with a personal key | `DeviceKeyPanel`, `device_keys.sql` | One simple thing that people do many times a day |
| Ask the app (AI) | `AskPanel`, `server/ask.server.ts` | The app has rules or data people ask about, and the owner accepts the cost |
| Separate companies in one database | `tenancy.sql` | The app has customer companies and no such separation |
| People who ask to be connected to a company | `MyConnections`, `CompanyConnections`, `connections.sql` | People outside the company work with it |
| Live position on a map | `useSharePosition`, `usePositions`, `map.tsx`, `live_position.sql` | Work on the road, and the person says yes |
| A log nobody can change | `audit.sql` | It must be possible to show who changed what |
| Erasure of a person | `erasure.sql` | Every app with accounts, before the legal pages can say how it is done |

`references/recipes.md` says how each of them is fitted to the app.

## 4. Legal pages

Read `references/legal.md` and follow it. It is the part that differs most from app to app.

## 5. Check

- Run `node scripts/audit-app.mjs <app>` again. The part "Features" shows which ones a page really uses. Everything in table A
  that says NOT USED is either put in now or has a reason that you can write in one sentence.
- Type check and build pass. Every old link still leads somewhere.
- At 375 px and on a large screen, in black and in white: nothing scrolls sideways, all text can be read.
- Press each one yourself: the mode button, a heart (still there after a reload, gone after signing out), a short tap on a
  hold button (nothing happens) and a long one (the row folds away), a swipe, a drag, a save.
- The menu opens, marks the right page, and closes with a tap outside without pressing anything.
- `/integritet` and `/villkor` open signed out, and say "Utkast" as long as a fact is missing.
- Print a page from dark mode: it is light. With reduced motion turned on, everything still works.

## 6. Report to the owner

In plain language and in their language, short:

1. Every feature in table A with the page where it can be seen and tried, one line each.
2. Those left out, with the one concrete reason for each. From table B only what was added.
3. What was exchanged or removed.
4. What only they can do. That list always has the facts the legal pages say are missing.

Do not call the app legally compliant: say that the texts are a draft that a lawyer should read.
