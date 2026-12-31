# Recipes: how table B is fitted to the app

Each one is optional. The SQL is in `assets/sql/` and is meant for Supabase. Read it, change what the comments point at, and
add it as a new migration. If the app already has the same thing in its database, keep that one.

- [Import from a file](#import-from-a-file-import-filetsx)
- [Offline](#offline-offlinets-publicswjs)
- [Sign-in, sign-up and new password](#sign-in-sign-up-and-new-password-sign-intsx)
- [Sign-in that never loops](#sign-in-that-never-loops)
- [Confirm that it is you](#confirm-that-it-is-you-step_upsql-confirmtsx)
- [A key for an iPhone Shortcut](#a-key-for-an-iphone-shortcut-device_keyssql-device-keytsx)
- [Ask the app](#ask-the-app-chattsx-serveraskserverts)
- [Companies that share one database](#companies-that-share-one-database-tenancysql)
- [People who ask to be connected](#people-who-ask-to-be-connected-connectionssql-connectionstsx)
- [Live position](#live-position-live_positionsql-positionts-maptsx)
- [A log nobody can change](#a-log-nobody-can-change-auditsql)
- [Erasure](#erasure-erasuresql)

## Import from a file: `import-file.tsx`

```tsx
<ImportFile
  fields={[
    { key: "name", label: "Namn", required: true, synonyms: ["kund", "customer"] },
    { key: "start", label: "Start", type: "time" },
    { key: "amount", label: "Belopp", type: "number", synonyms: ["pris"] },
  ]}
  check={(v) => (Number(v.amount) < 0 ? ["Belopp under noll"] : [])}
  readExcel={async (file) => (await import("read-excel-file/browser")).readSheet(file)} // only with read-excel-file
  onImport={async (rows, fileName) => { await save(rows); return <p>{rows.length} importerade.</p>; }}
/>
```

`synonyms` are the headings people's own files have: look at a real file if there is one. Save all rows in one database
function, all or none, and let it check everything again and skip what is there already, so that the same file twice does no harm.

## Offline: `offline.ts`, `public/sw.js`

For what must be shown where there is no coverage. Not a way to work offline.

1. `const copy = savedCopy("app.ticket", isTicket)`, outside the component; `isTicket` checks every field.
2. When the page has fetched its data: `copy.save(data, dataUpdatedAt)`.
3. Make `/offline` outside the sign-in and without any call to the database:
   `<CenteredPage title="Utan nät"><SavedCopy copy={copy}>{(ticket) => <Ticket {...ticket} />}</SavedCopy></CenteredPage>`. It says
   when it was saved and warns after a day.
4. Show the same `<SavedCopy>` below `<ErrorPage>` on the page the data comes from.
5. Copy `public/sw.js`, and call `registerOfflineSupport()` in the root. It starts only in a real build.
6. Sign out with `signOutAndForget({ keys: [copy.key], … })`, and add the key to `storage` in the legal facts.

If the app already has a service worker, do not add a second one. An old one that keeps old pages must be replaced by this
one at the same address, not only removed.

## Sign-in, sign-up and new password: `sign-in.tsx`

Only when the app has none, or only a bare form. If its own page works, keep it and take `authErrorMessage`,
`safeReturnPath` and `SignupTerms`.

`<SignInPage after="/start" returnTo={search.next} />` at the sign-in address, and `<NewPasswordPage after="/start" />` at
`/reset-password`. The addresses must be allowed in the backend (Authentication, URL configuration): put it in the report. A
button for Google or Apple goes in as children.

## Sign-in that never loops

The guard of the signed-in pages calls `signedInUser()`: null means the sign-in page, with where the person was going in
the address. No answer from the server is thrown, and `ErrorPage` shows "try again". In TanStack:

```tsx
beforeLoad: async ({ location }) => {
  const user = await signedInUser();
  if (!user) throw redirect({ to: "/auth", search: { next: location.href } });
  return { user };
},
```

## Confirm that it is you: `step_up.sql`, `confirm.tsx`

For changes that hurt if someone else makes them on an unlocked phone: payout account, phone number, e-mail, handing over a
company.

1. The change goes through a function in the database that begins with `confirmed_recently()`. Take away the client's own right
   to update those columns.
2. The page: `const confirm = useConfirm();`, `if (await confirm.ask()) save();`, and `{confirm.dialog}` in the page. It asks for
   the password, or for the code when an app is connected.
3. `<AuthenticatorPanel />` in the settings connects an authenticator app. It counts only when it was connected with the password.
4. An account without a password (only Google, for example) can not confirm this way. Then leave it out, or let it set a
   password first.

## A key for an iPhone Shortcut: `device_keys.sql`, `device-key.tsx`

For one simple thing that people do many times a day. Write the app's own function at the end of the SQL, `(_key, _what)`, and
put the panel in the settings:

```tsx
<DeviceKeyPanel name="Ny order" rpc="new_order_by_key" choices={[{ label: "Ny order", what: "new" }]}
  supabaseUrl={import.meta.env.VITE_SUPABASE_URL} publishableKey={import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY} />
```

The person makes the key, sees it once and pastes it into the Shortcut. The key can do that one thing for its owner and read
nothing. The panel has the steps, everything there is to copy, when the key was last used, and a button to hold that ends it.

## Ask the app: `chat.tsx`, `server/ask.server.ts`

An AI that explains what the app already knows. It must not calculate or decide anything itself.

- The page: `<AskPanel endpoint="/api/ask" getContext={() => facts} notice="…" suggestions={[…]} />`. `getContext` gives the app's
  own answers as short text, no names. `notice` says that an AI answers, that it can be wrong and that the question leaves the app.
- The server: copy `assets/server/ask.server.ts` to where the app's server code is, and call `handleAsk(request, {…})` from a
  route (TanStack Start: `server.handlers.POST`; otherwise an edge function, which also needs the CORS headers). It lets in only
  signed-in people, refuses what is too long, puts the instructions first and stores nothing.
- `answer` is the call to the AI the app already uses, as pieces of text. In Lovable that is Lovable's own AI gateway. The key
  stays on the server. `allow` can refuse the one who has asked too much today.
- Every question costs money: the owner says yes before it is switched on. Add the supplier to `recipients` with `kind: "ai"` and
  fill in `terms.ai`.

## Companies that share one database: `tenancy.sql`

Only when the app has customer companies and no such separation. Every table that belongs to a company gets `company_id`
and policies that ask `my_company_ids()`. Never check it only in the page: the page can be walked around, the
database cannot.

## People who ask to be connected: `connections.sql`, `connections.tsx`

For someone outside the company: a freelancer, a supplier, a customer. `<MyConnections name={name} />` in the person's settings
and `<CompanyConnections companyId={id} />` for the company. Until the company has approved, each sees only the other's name. What the
two then share gets a policy that asks `my_connected_company_ids()`. Either one can end it.

## Live position: `live_position.sql`, `position.ts`, `map.tsx`

Only when the person has turned it on, for one company at a time, while the work is going on. For people who are connected to the
company and not members of it, run `live_position_connections.sql` last.

1. The person: a `Switch` per company that calls `sharePosition(companyId, on)` and moves only when the database has answered.
2. While the work is going on: `const status = useSharePosition(sharesWithSomeone && working)`. Show the status where the person
   sees it. A web page can not follow anyone when the phone is locked; say so.
3. The company: `usePositions()` every minute, and the map, loaded only where it is shown:
   `const PointMap = lazy(() => import("../foundation/map"));`. The names come from the app's own data:
   `points={positions.map((p) => ({ id: p.userId, name: nameOf(p.userId), lat: p.lat, lng: p.lng }))}`.
4. Call `stop_position()` where the work ends, best from a trigger.
5. Legal: position in `processing`, with consent as the basis unless the owner has another, and OpenStreetMap in `recipients`. For
   employees, read "Data about employees" in `legal.md` first.

## A log nobody can change: `audit.sql`

One line in the migration per table that is logged. Values are logged only for the columns you name: never names,
addresses, messages or health. `block_change()` also locks any other table whose rows must stay as they were written.

## Erasure: `erasure.sql`

1. Fill in `c_plan`: every table that has the person's id but no `on delete cascade` from `auth.users`.
2. Run it without `_confirm` for a test account. It does everything, counts what is left, and undoes it. Tables in
   `rows_left_add_to_the_plan` are missing in the plan. Go on until it is empty.
3. Uploaded files are not rows: remove them through the storage first. The routine refuses while any are left.
4. If the person is the only admin of a company, settle with the owner what happens to the company first.
5. Try it with `_confirm => true` on a test account in a copy of the database, never in the live one. Then fill in `erasure`
   in the legal facts.

Before a real erasure: does the request come from the account's own address, must something be kept by law, and does the
person want a copy first? Answer within a month. Deleting a user in a list of users does not run this routine.

## What is not in the package

The working-hours and rest rules, the control report and the taximeter parts of the app this comes from. They are Swedish
taxi rules and would be wrong in any other app.
