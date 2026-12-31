# App features and foundation

All the features from one finished app, ready to put into your other apps: the look, the movements, the menu, black and white
mode, and the Swedish legal pages. An AI agent (Lovable or Claude Code) reads this repository, looks at the app it is in, and
installs **every** feature below on the pages where it belongs.

## The one prompt

Paste this in the app that should get the features:

```text
Use the skill "app-foundation" from https://github.com/shabierinvest-st/app-features-and-foundation on this app. If you can't find or open it, stop and tell me.

I want ALL the features in it, finished and in use on my pages, not only copied into the project: black and white mode with the ink effect, hold to remove, the heart that fills, swipe, drag, the round menu, and everything else in table A of SKILL.md. Replace my old versions of the same things. Only leave a feature out if this app has no place for it, and then tell me why. Then make all the legal pages, written for this app and not copied from another one.

Keep this app's name, logo, colours, pages, links and data. Don't ask me questions along the way. Don't publish and don't change the live database without my yes.

Company facts for the legal pages (leave empty if unsure):
Company name:
Organisation number:
Address:
E-mail:

When done, give me a list in simple words: every feature and the page where I can try it, what you left out and why, and what you need from me.
```

Do not save the filled-in company facts in this repository: it is public.

## The features

These go into every app.

| | |
| --- | --- |
| **Black and white mode**<br>The new colour spreads like ink from the button.<br><img src="docs/theme.gif" width="320" alt="The page turns dark from the button and out"> | **Hold to remove**<br>A tap does nothing. The button fills, and the row folds away.<br><img src="docs/hold.gif" width="320" alt="A red button fills while it is held, then the row folds away"> |
| **The heart**<br>Fills like a glass. Favourites come first, one tap away.<br><img src="docs/heart.gif" width="320" alt="A heart fills and the favourite appears at the top"> | **Swipe**<br>A swipe shows the action, but never does it on its own.<br><img src="docs/swipe.gif" width="320" alt="A row is swiped to the left and shows Remove"> |
| **Drag into your own order**<br>With a name bubble that swings.<br><img src="docs/drag.gif" width="320" alt="A row is dragged to the bottom of the list"> | **Round menu**<br>Closed until you press it. With your picture or initials.<br><img src="docs/menu.gif" width="320" alt="The menu grows from the round button"> |
| **Messages in a pile**<br>The check is drawn. Point at the pile and it spreads.<br><img src="docs/toasts.gif" width="320" alt="Three messages in a pile that spreads"> | **Dialog from the button**<br>It grows from the button you pressed.<br><img src="docs/dialog.gif" width="320" alt="A dialog grows from a button"> |
| **Save button that becomes a bar**<br>You see that something is happening.<br><img src="docs/save.gif" width="320" alt="A button becomes a moving bar and then a button again"> | **Gliding choice and stretching switch**<br><img src="docs/choice.gif" width="320" alt="The mark glides between three choices and a switch is turned on"> |
| **Search that rolls out**<br><img src="docs/search.gif" width="320" alt="A button rolls out to a search field"> | **Button that leans to the mouse**<br>For the main button on the landing page.<br><img src="docs/magnet.gif" width="320" alt="A button follows the mouse a little"> |
| **Cards in depth**<br>For the landing page.<br><img src="docs/cards.gif" width="320" alt="Three cards, the middle one sharp and the others blurred"> | **The answer in a ring**<br>One number, largest.<br><img src="docs/ring.gif" width="320" alt="A ring fills around a time"> |
| **Pile of faces**<br>It spreads when you point at it.<br><img src="docs/faces.gif" width="320" alt="Overlapping round initials that spread"> | **Loading page that is wiped away**<br><img src="docs/load.gif" width="320" alt="Grey boxes are wiped away and the list is there"> |

Also in every app: profile picture, tables that become lists on a phone, a day shown as a strip, CSV files that open right in Excel,
dates like "Igår" and "sön 20 dec", empty lists that say what to do, an error page with "try again", page not found, sign-in
that never goes round in circles, sign-out that clears the phone, and the app on the home screen.

**Legal pages in Swedish:** privacy policy, cookies, terms, and an agreement for customer companies when it is needed.

These are ready too, and go in when the app has the need: import from CSV and Excel, a page that opens without a network, sign-in and
sign-up pages, "confirm that it is you" with an authenticator app, a key for an iPhone Shortcut, an AI that explains, separate
companies, people who ask to be connected to a company, live position on a map, a log nobody can change, and erasure of a person.

The rules about rest and driving time are not here. They are for taxi only.

## Add it as a skill

- **Lovable:** Account settings or Workspace settings, Skills, Import skills, GitHub, and paste the address of this
  repository. `SKILL.md` is at the top, so the whole repository is the skill. If you imported it before, import it again to
  get the new version.
- **Claude Code:** the prompt above is enough when the session can reach GitHub. To have it everywhere, copy this repository
  to `~/.claude/skills/app-foundation`.

## What is inside

| Folder | What |
| --- | --- |
| `SKILL.md` | The instructions the agent follows, with the list of every feature and where it goes |
| `assets/foundation/` | The code |
| `assets/foundation/legal/` | Privacy policy, cookies, terms and processor agreement (in Swedish) |
| `assets/public/` | Service worker and web app manifest |
| `assets/server/` | The server side of the AI chat |
| `assets/sql/` | Profile pictures, companies, connections, live position, change log, erasure, step-up check, device keys |
| `references/` | How the legal pages are filled in, and how the optional features are fitted to an app |
| `scripts/audit-app.mjs` | Lists what an app stores, sends and collects, and which features its pages really use. Reads only |
| `docs/` | The moving pictures above |

Tested in blank apps with TanStack Start, React 19 and Tailwind 4, and with react-router-dom, React 18 and Tailwind 3. The
SQL was tested on PostgreSQL 16 with a stand-in for Supabase's own tables, not in a Supabase project.

The legal texts are a draft and not legal advice. The pages say "Utkast" until the facts of the app are filled in, and a
lawyer should read them before anyone relies on them.
