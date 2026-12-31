# Legal pages (Sweden and the EU)

`legal/documents.ts` holds the texts and `legal/facts.ts` everything that differs between apps. The texts are plain
Swedish and were written from the laws listed in `legal/sources.ts`. They are a good draft, not legal advice.

## Do this

1. **Fill in `FACTS` from the audit.** One entry in `processing` for each kind of data (account, customers, orders, files,
   position, payments, support), one in `recipients` for each supplier that gets personal data (`kind` "ai" or "tracking" when it is one), one in `storage` for each
   thing kept in the browser. The audit names them, also what the features keep: hearts (`app.favourites.…`), a list in its own
   order (`app.order.…`), a saved copy. Live position is its own entry in `processing`, and its map gets the map's supplier in
   `recipients`: the phone asks OpenStreetMap for the pictures. Write the way people talk: "E-postadress och lösenord", not "autentiseringsuppgifter".
2. **Leave the owner's facts alone.** Company name, organisation number, address and e-mail come from the owner. Use them
   when they stand in the request, otherwise leave them `null`. Never guess them, never take them from another app or an account, and never publish a private address unasked. The number of a
   sole proprietorship is a personal identity number: ask before showing it.
3. **Check the backend instead of assuming.** `database.place` is the region the project says it has. Without an answer it is
   `null`. `supplierAgreement` and `transferSafeguard` are filled only when the owner has the agreement in hand.
   A supplier in the USA, an AI service for example, means that data leaves the EU even when the database is in Sweden.
4. **`erasure` only when it has been tried.** Fit `assets/sql/erasure.sql` to the app (recipe "Erasure"), try it on a test
   account outside the live database, and write how it is done and the date.
5. **Read every sentence in `documents.ts` against the app.** Each one is a promise: that the traffic is encrypted, that
   the database keeps companies apart, that a subscription can be ended in the app, that changes are announced by
   e-mail. Change a sentence that is not true, or fix the app and tell the owner.
6. **Make the pages** at `/integritet`, `/villkor` and, when `processor` is set, `/bitradesavtal`, readable signed out:
   `<LegalPage doc={privacyPolicy(FACTS)} />`, `terms(FACTS)`, `processorAgreement(FACTS)` (the last one is null without `processor`). If the app has such pages
   already, compare them first: keep what is true there and is missing here, and send the old address to the new one.
7. **Link to them.** `<LegalLinks />` at the bottom of the start page, the sign-in page and the settings; `<OperatorLine />`
   on the start page; `<SignupTerms />` above the button that creates an account.
8. **Leave a rule** in the project's instructions: whoever changes what the app collects, stores in the browser or sends to a
   supplier changes `legal/facts.ts` and its date in the same change.

## What decides the answers

- **Who is responsible.** Data people give about themselves for their own account: the operator is the controller. Data a
  customer company enters about its customers or staff: the company is the controller and the operator its processor. Then
  `processor` is set. In an app only for private persons it is `null`.
- **Basis.** What is needed to deliver what the person signed up for is contract. Security and logs are usually legitimate
  interest, and then the interest is named. Bookkeeping is law. Newsletters, statistics and advertising are consent. An
  employee's consent to the employer is seldom valid.
- **Data from someone else** (an uploaded list, an employer, a register): `fromOthers` says what and from whom.
- **Cookies.** Only what a function the person uses needs may be stored without asking. Statistics, advertising and session
  recording may not even load before a yes. Then either remove them, or ask first with an equally easy yes and no, load
  nothing before, and let people change their mind on `/integritet#lagring`. Only then `asksForConsent` is true.

## Say this to the owner when it applies

- **Data about employees** (hours, position, results): the employer may need an impact assessment (article 35) and to
  negotiate with the union (11 § medbestämmandelagen). A lawyer should read before it is used.
- **Uploaded documents, health, trade union, beliefs, crimes, children, identity numbers:** stricter rules. Do not write this
  part on your own: mark it in the report as needing a lawyer.
- **Consumers who pay online:** the price and the duty to pay must be plain before the order (2 kap. 9 §
  distansavtalslagen). There must be a clearly marked withdrawal function in the app during the whole withdrawal
  period: the consumer gives or confirms name, contract and where the receipt goes, confirms, and gets a receipt with the time at
  once (2 kap. 10 a §). Set `withdrawal` only when that function exists. If it does not, building it comes first.
- **Shops and other e-commerce for consumers** may be covered by the accessibility law (2023:254). Services from companies
  with fewer than ten employees and at most two million euro in turnover or balance are exempt (10 §).
- **An AI answers in the app:** say so where people write, and what is sent. `terms.ai` says the same, and is asked for as
  soon as a supplier has `kind: "ai"`.
- **Newsletters:** ask for a separate yes, and put a way out in every letter.

## Another language

The law is Swedish, so the Swedish text applies. In an app in another language, translate `documents.ts` sentence by
sentence without adding or softening anything, show it under a line saying that the Swedish text applies, and keep the Swedish
page one tap away. The labels around the text follow the app's language by themselves.
