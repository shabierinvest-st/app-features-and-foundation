# App features and foundation

Reusable features and Swedish legal pages for React and Supabase apps, packed as one skill called `app-foundation`. An AI
agent (Claude Code or Lovable) reads it, looks at the app it is in, and adds the parts that fit.

## The one prompt

Paste this in the app that should get the features:

```text
Use the skill "app-foundation" from https://github.com/shabierinvest-st/app-features-and-foundation on this app. If you can't find or open it, stop and tell me.

First check what this app does, what data it collects and which services it uses. Then add the features from the package that fit, and all the legal pages, written for this app and not copied from another one.

Keep this app's name, logo, colours, pages, links and data. Don't ask me questions along the way. Don't publish and don't change the live database without my yes.

Company facts for the legal pages (leave empty if unsure):
Company name:
Organisation number:
Address:
E-mail:

When done, tell me in simple words: what you added, what you skipped and why, and what you need from me.
```

Do not save the filled-in company facts in this repository: it is public.

## Add it as a skill

- **Lovable:** Account settings or Workspace settings, Skills, Import skills, GitHub, and paste the address of this
  repository. `SKILL.md` is at the top, so the whole repository is the skill.
- **Claude Code:** the prompt above is enough when the session can reach GitHub. To have it everywhere, copy this repository
  to `~/.claude/skills/app-foundation`.

## What is inside

| Folder | What |
| --- | --- |
| `SKILL.md` | The instructions the agent follows |
| `assets/foundation/` | The code: menu, light and dark mode, buttons, dialogs, lists, tables, install, offline, chat |
| `assets/foundation/legal/` | Privacy policy, cookies, terms and processor agreement (in Swedish) |
| `assets/public/` | Service worker and web app manifest |
| `assets/sql/` | Profile pictures, separate companies, change log, erasure, step-up check, device keys |
| `references/` | How the legal pages are filled in, and recipes for what must be fitted to each app |
| `scripts/audit-app.mjs` | Lists what an app stores, sends and collects. Reads only |

Tested in blank apps with TanStack Start, React 19 and Tailwind 4, and with react-router-dom, React 18 and Tailwind 3. The
SQL was tested on PostgreSQL 16 with a stand-in for Supabase's own tables, not in a Supabase project.

The legal texts are a draft and not legal advice. The pages say "Utkast" until the facts of the app are filled in, and a
lawyer should read them before anyone relies on them.
