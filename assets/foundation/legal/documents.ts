/**
 * The privacy policy, the terms and the processor agreement as text, built from facts.ts. When what the app collects,
 * stores or passes on changes, the facts and their date change in the same commit.
 */
import { APP } from "../app";
import { type LegalFacts, dataLeavesEu, needsConsent } from "./facts";
import * as law from "./sources";

/** A paragraph, a list, or a card with a heading and rows. */
export type LegalBlock =
  | string
  | { list: string[] }
  | { title: string; rows: (readonly [label: string, text: string])[] };
export type LegalSection = { id: string; title: string; body: LegalBlock[] };
export type LegalDoc = {
  title: string;
  intro: string;
  /** The most important things, at the top of the page. */
  short: string[];
  sections: LegalSection[];
  sources: law.LegalSource[];
};

const MISSING = "uppgift saknas";
const known = (value: string | null) => value?.trim() || MISSING;
const mail = (f: LegalFacts) =>
  f.operator.email?.trim()
    ? `Mejla ${f.operator.email.trim()}`
    : `Mejla oss (e-postadress: ${MISSING})`;
/** Leaves out what does not apply to this app. */
const only = <T>(...items: (T | false | null | undefined | "")[]): T[] =>
  items.filter(Boolean) as T[];

const operator = (f: LegalFacts, title: string): LegalBlock => ({
  title,
  rows: [
    ["Företag", known(f.operator.name)],
    ["Organisationsnummer", known(f.operator.orgNumber)],
    ["Adress", known(f.operator.address)],
    ["E-post", known(f.operator.email)],
  ],
});

const where = (f: LegalFacts) =>
  !f.database
    ? "Var databasen ligger är inte kontrollerat ännu."
    : `Databasen ligger i ${f.database.place}, ${f.database.insideEu ? "alltså inom EU/EES" : "alltså utanför EU/EES"}.`;

const transfer = (f: LegalFacts): LegalSection => ({
  id: "utanfor-eu",
  title: "Uppgifter utanför EU",
  body: only<LegalBlock>(
    where(f),
    f.recipients.some((r) => r.outsideEu) &&
      `De här leverantörerna finns utanför EU/EES, så uppgifter kan också hanteras där: ${f.recipients
        .filter((r) => r.outsideEu)
        .map((r) => r.name)
        .join(", ")}.`,
    dataLeavesEu(f) &&
      "GDPR kräver då ett beslut från EU-kommissionen om att skyddet är tillräckligt, eller särskilda skyddsåtgärder. Du kan be oss om en kopia av dem.",
    {
      title: "Det här skyddet gäller",
      rows: only<readonly [string, string]>(
        ["Avtal", known(f.supplierAgreement)],
        dataLeavesEu(f) && ["Överföring", known(f.transferSafeguard)],
      ),
    },
  ),
});

export function privacyPolicy(f: LegalFacts): LegalDoc {
  const extra = needsConsent(f);
  return {
    title: "Integritetspolicy",
    intro: `Så hanterar ${APP.name} dina personuppgifter, enligt GDPR och svensk lag.`,
    short: [...f.privacyInShort, where(f)],
    sections: [
      {
        id: "ansvarig",
        title: "Vem ansvarar?",
        body: only<LegalBlock>(
          "Företaget nedan är personuppgiftsansvarigt för ditt konto och för det du själv gör i appen.",
          operator(f, "Personuppgiftsansvarig"),
          f.processor &&
            "Uppgifter som ett kundföretag lägger in ansvarar kundföretaget för. Där hanterar vi uppgifterna åt kundföretaget, enligt vårt biträdesavtal. Vill du veta vad de används till, eller få dem rättade eller raderade, frågar du kundföretaget.",
        ),
      },
      {
        id: "andamal",
        title: "Vad vi använder och varför",
        body: only<LegalBlock>(
          ...f.processing.map((p): LegalBlock => ({
            title: p.title,
            rows: [
              ["Uppgifter", p.data],
              ["Varför", p.why],
              ["Rättslig grund", p.basis],
              ["Sparas", p.kept],
            ],
          })),
          f.fromOthers && `Uppgifter vi får från andra: ${f.fromOthers}`,
          `Vad du måste lämna: ${known(f.required)}`,
          `Automatiska beslut: ${known(f.decisions)}`,
        ),
      },
      {
        id: "mottagare",
        title: "Vilka får del av uppgifterna?",
        body: [
          "De här leverantörerna hanterar uppgifter åt oss:",
          { list: f.recipients.length ? f.recipients.map((r) => `${r.name} ${r.role}.`) : [MISSING] },
          "Vi lämnar ut uppgifter till en myndighet bara när lagen kräver det.",
        ],
      },
      transfer(f),
      {
        id: "hur-lange",
        title: "Hur länge sparas de?",
        body: [
          "Tiderna står vid varje rubrik ovan. Leverantörens säkerhetskopior kan ha kvar uppgifterna en tid efter att vi har raderat dem.",
          { title: "När du vill bli raderad", rows: [["Så går det till", known(f.erasure)]] },
        ],
      },
      {
        id: "rattigheter",
        title: "Dina rättigheter",
        body: [
          `${mail(f)} om du vill använda någon av rättigheterna. Det är gratis. Vi svarar inom en månad. Är begäran svår kan det ta två månader till, och då säger vi det.`,
          {
            list: [
              "Tillgång: få veta vad vi har om dig och få en kopia.",
              "Rättelse: få fel rättade.",
              "Radering: få uppgifter borttagna som vi inte längre behöver eller måste ha kvar.",
              "Begränsning: be oss att bara lagra uppgifterna medan något utreds.",
              "Flytta: få uppgifterna du har lämnat i en fil som andra system kan läsa.",
              "Ta tillbaka ett samtycke, när du vill. Det som redan har skett påverkas inte.",
            ],
          },
          {
            title: "Du kan säga nej",
            rows: [
              [
                "Rätt att invända",
                "När grunden är berättigat intresse kan du när som helst invända. Då slutar vi, om vi inte kan visa skäl som väger tyngre än dina.",
              ],
            ],
          },
          "Är du inte nöjd kan du klaga hos Integritetsskyddsmyndigheten, www.imy.se. Du får gärna höra av dig till oss först, men du måste inte.",
        ],
      },
      {
        id: "lagring",
        title: "Kakor och lagring i webbläsaren",
        body: [
          extra
            ? f.asksForConsent
              ? "Det som inte behövs för en funktion du använder sparas bara om du har sagt ja. Du kan ändra dig när du vill."
              : "Appen använder också sådant som kräver ditt ja först, men frågar inte än. Det ska rättas innan texten gäller."
            : "Appen sparar bara det den behöver för funktioner du själv använder. Därför visar vi ingen ruta om samtycke till kakor.",
          ...f.storage.map((s): LegalBlock => ({
            title: s.name,
            rows: only<readonly [string, string]>(
              ["Varför", s.purpose],
              ["Finns kvar", s.kept],
              ["Tekniskt namn", s.key],
              extra && ["Samtycke", s.needed ? "Behövs inte" : f.asksForConsent ? "Bara om du har sagt ja" : MISSING],
            ),
          })),
          "Du kan rensa allt i webbläsarens inställningar. Då loggas du ut.",
        ],
      },
      {
        id: "andringar",
        title: "När policyn ändras",
        body: [
          "Datumet högst upp visar senaste ändringen. Ändrar vi något som är viktigt för dig mejlar vi dig innan det börjar gälla.",
        ],
      },
    ],
    sources: [law.GDPR, law.DATA_ACT, law.COOKIES, law.ECOMMERCE],
  };
}

export function terms(f: LegalFacts): LegalDoc {
  const t = f.terms;
  const paid = typeof t.price === "object" && t.price !== null ? t.price : null;
  return {
    title: "Användarvillkor",
    intro: `Det här gäller när du använder ${APP.name}: ${known(f.service)}.`,
    short: t.inShort,
    sections: only<LegalSection>(
      {
        id: "avtalet",
        title: "Avtalet",
        body: [
          "Avtalet är mellan dig och företaget nedan. Du godkänner villkoren när du skapar ditt konto. Skapar du ett konto för ett företag godkänner du dem för företagets räkning, och du ska ha rätt att göra det.",
          operator(f, `Vi som driver ${APP.name}`),
          "Du kan spara eller skriva ut villkoren från webbläsaren.",
        ],
      },
      t.limits.length > 0 && {
        id: "hjalpmedel",
        title: "Vad appen är, och inte är",
        body: [{ list: t.limits }],
      },
      {
        id: "konto",
        title: "Ditt konto",
        body: [
          "Kontot är personligt. Lämna riktiga uppgifter, håll lösenordet för dig själv och säg till oss om någon annan har kommit in på kontot.",
        ],
      },
      {
        id: "forbjudet",
        title: "Det här får du inte göra",
        body: [
          {
            list: [
              ...t.forbidden,
              "Använda någon annans konto eller försöka se uppgifter som du inte har rätt till.",
              "Lägga in känsliga uppgifter, till exempel om hälsa, eller personnummer där appen inte ber om dem.",
              "Lägga in något som är olagligt eller som någon annan har rätten till.",
              "Störa tjänsten, kringgå skydden eller hämta uppgifter automatiskt i stor mängd.",
            ],
          },
          "Vid allvarligt eller upprepat missbruk får vi stänga av kontot. Vi säger varför, och du får hämta dina uppgifter först om inte lagen eller säkerheten hindrar det.",
        ],
      },
      f.processor && {
        id: "kundforetag",
        title: "Extra för företag",
        body: [
          {
            list: only<string>(
              "Företaget är personuppgiftsansvarigt för de uppgifter det lägger in om andra. Biträdesavtalet är en del av villkoren.",
              "Företaget ska berätta för dem uppgifterna gäller vad de används till, och ha en egen rättslig grund.",
              f.processor.employees &&
                "En anställds samtycke till sin arbetsgivare är sällan giltigt, eftersom den anställda är i underläge. Företaget kan också behöva göra en konsekvensbedömning först (artikel 35 i GDPR).",
              f.processor.employees &&
                "Har företaget kollektivavtal kan det behöva förhandla med facket innan det börjar använda appen (11 § medbestämmandelagen).",
            ),
          },
        ],
      },
      t.ai && {
        id: "ai",
        title: "Svar från en AI",
        body: [t.ai, "Svaren kan vara fel. Kontrollera det som är viktigt innan du använder det."],
      },
      {
        id: "pris",
        title: "Pris",
        body: only<string>(
          t.price === "free" &&
            "Appen är gratis i dag. Börjar vi ta betalt får du veta priset i förväg och väljer själv om du vill fortsätta. Inget dras utan att du aktivt har sagt ja.",
          paid?.text,
          paid?.renews &&
            "Prenumerationen förnyas tills du säger upp den. Du kan säga upp den när du vill i appen, och den gäller sedan perioden ut.",
          t.price === null && `Vad appen kostar: ${MISSING}.`,
        ),
      },
      t.consumers &&
        paid && {
          id: "angerratt",
          title: "Ångerrätt",
          body: only<LegalBlock>(
            "Är du konsument får du ångra köpet inom 14 dagar från den dag då avtalet ingicks. Har du inte fått information om ångerrätten är tiden längre.",
            {
              title: "Så ångrar du dig",
              rows: [
                ["I appen", t.withdrawal?.function ?? MISSING],
                ["Standardformulär", t.withdrawal?.form ?? MISSING],
                ["Mejl", known(f.operator.email)],
              ],
            },
            t.withdrawal && "Vi bekräftar direkt att vi har fått ditt meddelande och betalar tillbaka senast 14 dagar efter att det kom.",
            "Har du uttryckligen bett oss att börja under ångerfristen får du betala för den del av tjänsten du redan har fått. För digitalt innehåll som levereras direkt försvinner ångerrätten bara om du har sagt ja till det i förväg.",
          ),
        },
      {
        id: "avbrott",
        title: "Avbrott och fel",
        body: [
          "Appen kan ligga nere, tappa nätet eller räkna fel. Upptäcker du ett fel, hör av dig så rättar vi det så snart vi kan.",
        ],
      },
      {
        id: "ansvar",
        title: "Vårt ansvar",
        body: [
          "Mot ett företag ansvarar vi inte för indirekt förlust, till exempel utebliven vinst.",
          "Begränsningen gäller inte vid uppsåt, grov vårdslöshet eller personskada, och aldrig längre än tvingande lag tillåter. Den minskar inte din rätt till ersättning enligt GDPR. Är du konsument har du alltid kvar de rättigheter som lagen ger dig.",
        ],
      },
      {
        id: "avsluta",
        title: "Avsluta",
        body: [
          `Du kan sluta när du vill. ${mail(f)} så avslutar vi kontot. Vad som händer med uppgifterna står i integritetspolicyn.`,
        ],
      },
      {
        id: "andringar",
        title: "Ändringar i villkoren",
        body: [
          "Vi mejlar dig minst 30 dagar innan en ändring som är viktig för dig börjar gälla. Vill du inte godkänna den kan du avsluta kontot innan dess. Ändringar som lagen kräver, eller som bara är till din fördel, kan gälla direkt.",
        ],
      },
      {
        id: "tvist",
        title: "Lag och tvist",
        body: only<string>(
          "Svensk lag gäller. Hör av dig till oss först, så försöker vi lösa det tillsammans. Annars prövas tvisten av svensk domstol.",
          t.consumers &&
            "Är du konsument kan du också vända dig till Allmänna reklamationsnämnden, www.arn.se.",
        ),
      },
    ),
    sources: only<law.LegalSource>(
      law.ECOMMERCE,
      law.GDPR,
      law.CONTRACTS,
      t.consumers && law.DISPUTES,
      t.consumers && paid && law.DISTANCE,
      f.processor?.employees && law.CO_DETERMINATION,
    ),
  };
}

/** Null when the app holds no data for customer companies: then there is no such page and no link to one. */
export function processorAgreement(f: LegalFacts): LegalDoc | null {
  const p = f.processor;
  if (!p) return null;
  return {
    title: "Personuppgiftsbiträdesavtal",
    intro:
      "För kundföretag. Avtalet gäller när vi hanterar personuppgifter åt kundföretaget, enligt artikel 28 i GDPR, och är en del av villkoren.",
    short: [
      "Kundföretaget bestämmer över uppgifterna. Vi hanterar dem bara åt kundföretaget.",
      "Vi säger till innan vi byter leverantör, och kundföretaget får invända.",
      "När kundföretaget slutar raderar eller lämnar vi tillbaka uppgifterna.",
    ],
    sections: [
      {
        id: "parter",
        title: "Parter",
        body: [
          "Kundföretaget är personuppgiftsansvarigt. Företaget nedan är personuppgiftsbiträde. Avtalet börjar gälla när kundföretaget skapar sitt konto.",
          operator(f, "Personuppgiftsbiträde"),
        ],
      },
      {
        id: "omfattning",
        title: "Vad avtalet omfattar",
        body: only<LegalBlock>(
          {
            title: "Behandlingen",
            rows: [
              ["Föremål och ändamål", p.purpose],
              ["Art", "Lagring, beräkning, visning, export och radering."],
              ["Varaktighet", "Så länge kundföretaget använder appen, och tills uppgifterna är raderade."],
              ["Uppgifter om", p.people],
              ["Typer av uppgifter", p.data],
            ],
          },
          "Känsliga uppgifter och personnummer ska inte läggas in där appen inte ber om dem.",
          p.notIncluded,
        ),
      },
      {
        id: "kundforetaget",
        title: "Kundföretagets ansvar",
        body: [
          "Kundföretaget ansvarar för att det finns en rättslig grund, för att de som uppgifterna gäller är informerade och för att det som läggs in är riktigt och nödvändigt. Kundföretaget har rätt att ge instruktioner och att kontrollera att avtalet följs.",
        ],
      },
      {
        id: "vi",
        title: "Vårt ansvar",
        body: [
          {
            list: [
              "Vi hanterar uppgifterna bara på kundföretagets dokumenterade instruktioner. Avtalet och det kundföretaget gör i appen är instruktionerna, också för överföringar till länder utanför EU/EES nedan. Kräver lagen något annat säger vi det först, om lagen tillåter det.",
              "Vi säger till direkt om vi tror att en instruktion strider mot GDPR eller annan dataskyddslag.",
              "Alla hos oss som kan se uppgifterna har tystnadsplikt.",
              "Vi skyddar uppgifterna enligt artikel 32 i GDPR. Trafiken är krypterad, och databasen kontrollerar vid varje fråga att ett kundföretag bara når sina egna uppgifter.",
              "Vi hjälper kundföretaget att uppfylla människors rättigheter, till exempel när någon vill se eller rätta sina uppgifter.",
              "Vi hjälper kundföretaget med säkerhet, incidenter och konsekvensbedömningar, enligt artikel 32–36 i GDPR.",
              "Vi berättar om en personuppgiftsincident utan onödigt dröjsmål efter att vi har upptäckt den, så att kundföretaget hinner anmäla den inom 72 timmar.",
              "Vi ger kundföretaget den information som behövs för att visa att avtalet följs. Kundföretaget, eller en revisor det utser, får granska oss.",
            ],
          },
        ],
      },
      {
        id: "underbitraden",
        title: "Leverantörer vi anlitar",
        body: [
          "Kundföretaget godkänner att vi anlitar de här underbiträdena:",
          {
            list: f.recipients.some((r) => r.customerData)
              ? f.recipients.filter((r) => r.customerData).map((r) => `${r.name} ${r.role}.`)
              : [MISSING],
          },
          "Vi mejlar kundföretaget innan ett underbiträde läggs till eller byts ut. Kundföretaget får invända. Hittar vi ingen lösning får kundföretaget avsluta avtalet innan bytet.",
          "Underbiträden ska ha samma skyldigheter som vi har här, och vi ansvarar för dem gentemot kundföretaget.",
        ],
      },
      transfer(f),
      {
        id: "slut",
        title: "När avtalet tar slut",
        body: [
          `Kundföretaget väljer om vi raderar eller lämnar tillbaka uppgifterna. ${mail(f)}. Vi gör det utan onödigt dröjsmål och raderar sedan kopiorna, om inte lagen kräver att något sparas. Leverantörens säkerhetskopior kan ha kvar uppgifterna en tid.`,
          { title: "Radering", rows: [["Så går det till", known(f.erasure)]] },
        ],
      },
      {
        id: "ansvar",
        title: "Ansvar och lag",
        body: [
          "Var och en ansvarar för sina skyldigheter enligt artikel 82 i GDPR. Säger villkoren och avtalet olika saker om personuppgifter gäller avtalet. Svensk lag gäller.",
        ],
      },
    ],
    sources: [law.GDPR],
  };
}
