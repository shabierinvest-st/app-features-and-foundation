/**
 * What the privacy policy, the terms and the processor agreement of THIS app are built on. The texts are in
 * documents.ts and are the same in every app; everything that differs is here.
 *
 * Nothing here may claim more than someone has checked. A value nobody knows is `null`, and while something is missing
 * the pages say "Utkast" (draft). Never guess a value, and never put a private e-mail address here unasked.
 */

export type Processing = {
  /** "Konto och inloggning" */
  title: string;
  /** Exactly which data, as in the database: "E-postadress, lösenord (sparas så att vi inte kan läsa det) och …". */
  data: string;
  /** "För att bara du ska komma åt ditt konto." */
  why: string;
  /** One of BASIS below, or the article and which legitimate interest. */
  basis: string;
  /** How long: "Så länge du har kontot." */
  kept: string;
};

export type Recipient = {
  name: string;
  /** What they do with the data, as a continuation of the name: "driver databasen och inloggningen (USA)". */
  role: string;
  /**
   * "ai" gets text to answer or write from. "tracking" is statistics, advertising or session recording: it may not even
   * load before the person has said yes. "other" is everything else, the backend, e-mail and payments included.
   */
  kind: "ai" | "tracking" | "other";
  /** Handles data that a customer company is responsible for, and is then a sub-processor in the agreement. */
  customerData: boolean;
  outsideEu: boolean;
};

export type StoredItem = {
  name: string;
  /** The key in localStorage, or the name of the cookie. */
  key: string;
  purpose: string;
  kept: string;
  /** Needed for something the person uses. Statistics and advertising never are, and require consent first. */
  needed: boolean;
};

export type LegalFacts = {
  /** The day the texts last changed in substance, YYYY-MM-DD. */
  date: string | null;
  /** The company behind the app. In a sole proprietorship the number is a personal identity number: ask first. */
  operator: { name: string | null; orgNumber: string | null; address: string | null; email: string | null };
  /** What the app is for and for whom: "ett verktyg för att planera frakter, för företag". */
  service: string | null;
  /** The two or three most important things about the data, in plain words, at the top of the privacy policy. */
  privacyInShort: string[];
  processing: Processing[];
  /** Data about people who did not give it themselves, and where it comes from (article 14). Null when there is none. */
  fromOthers: string | null;
  /** What one must give to use the app, and what is voluntary. */
  required: string | null;
  /** Whether the app decides anything about people on its own: "Appen fattar inga beslut om dig på egen hand." */
  decisions: string | null;
  recipients: Recipient[];
  /** Where the database is, checked in the backend and not assumed. */
  database: { place: string; insideEu: boolean } | null;
  /** The agreement with the supplier of the backend under article 28, with its date. */
  supplierAgreement: string | null;
  /** The safeguard when data leaves the EU/EEA (articles 45 and 46). Only needed when it does. */
  transferSafeguard: string | null;
  /** The TESTED way a person's data is erased, and the day it was tested. */
  erasure: string | null;
  storage: StoredItem[];
  /** True when the app asks first, and loads and stores nothing with `needed: false` or `kind: "tracking"` before a yes. */
  asksForConsent: boolean;
  terms: {
    inShort: string[];
    /** What the app is not and does not promise. */
    limits: string[];
    /** What one may not do, beyond the general list. */
    forbidden: string[];
    consumers: boolean;
    /** "free", or how it is paid for with price, period and VAT. */
    price: "free" | { text: string; renews: boolean } | null;
    /** For consumers who pay: where in the app the withdrawal function is, and where the standard form is. */
    withdrawal: { function: string; form: string } | null;
    /** An AI answers or writes in the app: what it does and what is sent to it. */
    ai: string | null;
  };
  /** Only when the app holds personal data that customer companies are responsible for. Otherwise null. */
  processor: {
    purpose: string;
    people: string;
    data: string;
    /** What the agreement does not cover, for example the user's own account. */
    notIncluded: string | null;
    /** The customer companies enter data about their employees, or can follow what they do. */
    employees: boolean;
  } | null;
};

export const BASIS = {
  contract: "Avtalet med dig om att använda appen (artikel 6.1 b i GDPR).",
  consent: "Ditt samtycke (artikel 6.1 a i GDPR). Du kan ta tillbaka det när du vill.",
  law: (which: string) => `En skyldighet i lag (artikel 6.1 c i GDPR): ${which}.`,
  interest: (which: string) => `Vårt berättigade intresse av ${which} (artikel 6.1 f i GDPR).`,
};

export const LEGAL_PATHS = {
  privacy: "/integritet",
  terms: "/villkor",
  processor: "/bitradesavtal",
};

/** Fill this in from the audit of the app. The empty values below are what makes the pages say "Utkast". */
export const FACTS: LegalFacts = {
  date: null,
  operator: { name: null, orgNumber: null, address: null, email: null },
  service: null,
  privacyInShort: [],
  processing: [],
  fromOthers: null,
  required: null,
  decisions: null,
  recipients: [],
  database: null,
  supplierAgreement: null,
  transferSafeguard: null,
  erasure: null,
  // One line for each thing the app keeps in the browser. Also for hearts, "app.favourites.…" ("Det du har sparat med
  // hjärtat. Försvinner när du loggar ut."), for a list put in order, "app.order.…", and for a saved copy.
  storage: [
    {
      name: "Ljust eller mörkt",
      key: "app.theme",
      purpose: "Minns läget du har valt med knappen.",
      kept: "Tills du rensar webbläsaren",
      needed: true,
    },
  ],
  asksForConsent: false,
  terms: {
    inShort: [],
    limits: [],
    forbidden: [],
    consumers: false,
    price: null,
    withdrawal: null,
    ai: null,
  },
  processor: null,
};

const has = (v: string | null) => Boolean(v?.trim());

export const dataLeavesEu = (f: LegalFacts): boolean =>
  f.database?.insideEu === false || f.recipients.some((r) => r.outsideEu);

/** Something the person must be asked about first (9 kap. 28 § lagen om elektronisk kommunikation). */
export const needsConsent = (f: LegalFacts): boolean =>
  f.storage.some((s) => !s.needed) || f.recipients.some((r) => r.kind === "tracking");

/** What is missing before the pages may apply, in plain Swedish. */
export function missingFacts(f: LegalFacts): string[] {
  const { operator: o, terms: t } = f;
  const paid = typeof t.price === "object" ? t.price : null;
  const checks: [boolean, string][] = [
    [has(f.date), "datum för texten"],
    [has(o.name), "företagets namn"],
    [has(o.orgNumber), "organisationsnummer"],
    [has(o.address), "postadress"],
    [has(o.email), "e-postadress"],
    [has(f.service), "vad tjänsten är och för vem"],
    [
      f.processing.length > 0 && f.processing.every((p) => Object.values(p).every(has)),
      "vilka uppgifter appen samlar in",
    ],
    [has(f.required), "vilka uppgifter som är frivilliga"],
    [has(f.decisions), "om appen fattar egna beslut om människor"],
    [f.recipients.length > 0, "vilka leverantörer som får uppgifterna"],
    [!f.processor || f.recipients.some((r) => r.customerData), "vilka leverantörer som ser kundföretagens uppgifter"],
    [
      !f.processor || [f.processor.purpose, f.processor.people, f.processor.data].every(has),
      "vad biträdesavtalet omfattar",
    ],
    [f.database !== null, "var databasen ligger"],
    [has(f.supplierAgreement), "avtalet med leverantören om personuppgifter"],
    [!dataLeavesEu(f) || has(f.transferSafeguard), "skyddet när uppgifter lämnar EU"],
    [has(f.erasure), "en provad rutin för att radera uppgifter"],
    [f.asksForConsent || !needsConsent(f), "en fråga om samtycke till kakor"],
    [t.price === "free" || has(paid?.text ?? null), "vad appen kostar"],
    [!(t.consumers && paid) || t.withdrawal !== null, "funktionen för att ångra ett köp"],
    [!f.recipients.some((r) => r.kind === "ai") || has(t.ai), "vad AI:n gör och vad som skickas till den"],
  ];
  return checks.filter(([ok]) => !ok).map(([, name]) => name);
}

/** Who runs the service must be shown even while the rest is being settled (e-handelslagen 8 §). */
export const operatorKnown = (f: LegalFacts): boolean => Object.values(f.operator).every(has);
