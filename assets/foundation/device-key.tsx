import type { SupabaseClient } from "@supabase/supabase-js";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { Button } from "./button";
import { CopyField } from "./copy-field";
import { HoldButton } from "./hold-button";
import { supabase } from "./supabase";
import { useWords } from "./texts";
import { fmtWhen } from "./time";
import { FoldPanel, Notice, Steps } from "./ui";

const WORDS = {
  sv: {
    title: (name: string) => `Genväg för iPhone: ${name}`,
    about: "En tryckning på hemskärmen, utan att öppna appen.",
    make: "Skapa nyckel",
    again: "Skapa ny nyckel",
    againWhy: "Den gamla nyckeln slutar fungera direkt.",
    end: "Återkalla",
    hold: "Håll för att återkalla",
    cancel: "Avbryt",
    key: "Din nyckel",
    once: "Nyckeln visas bara nu. Kopiera den och klistra in den i genvägen. Lämnar du sidan får du skapa en ny.",
    used: (made: string, last: string | null) =>
      `Skapad ${made}. ${last ? `Senast använd ${last}.` : "Aldrig använd."}`,
    values: "Att kopiera till genvägen",
    address: "Adress",
    header: (name: string) => `Rubrik ${name}`,
    body: (label: string) => `Innehåll för ${label}`,
    yourKey: "<din nyckel>",
    failed: "Det gick inte. Försök igen.",
    lost: "Den som har din olåsta telefon kan se nyckeln i genvägen. Den kan bara göra det här och inte läsa något. Försvinner telefonen: tryck på Återkalla.",
    steps: (name: string, choices: string) => [
      `Öppna appen Genvägar, tryck på + och döp genvägen till ”${name}”.`,
      `Lägg till Välj från meny med valen ${choices}. Finns det bara ett val behövs ingen meny.`,
      "Under varje val: lägg till Hämta innehåll från URL. Klistra in adressen, välj metoden POST, lägg till rubrikerna och välj JSON som innehåll med fälten _key och _what.",
      "Lägg till Visa resultat, så ser du svaret.",
      "Håll in bakgrunden på hemskärmen, tryck på + och välj Genvägar för att lägga den där.",
    ],
  },
  en: {
    title: (name: string) => `iPhone shortcut: ${name}`,
    about: "One tap on the home screen, without opening the app.",
    make: "Create key",
    again: "Create a new key",
    againWhy: "The old key stops working at once.",
    end: "Revoke",
    hold: "Hold to revoke",
    cancel: "Cancel",
    key: "Your key",
    once: "The key is shown only now. Copy it and paste it into the shortcut. If you leave the page you have to make a new one.",
    used: (made: string, last: string | null) =>
      `Created ${made}. ${last ? `Last used ${last}.` : "Never used."}`,
    values: "To copy into the shortcut",
    address: "Address",
    header: (name: string) => `Header ${name}`,
    body: (label: string) => `Body for ${label}`,
    yourKey: "<your key>",
    failed: "That did not work. Try again.",
    lost: "Whoever has your unlocked phone can see the key in the shortcut. It can only do this one thing and read nothing. If the phone is lost: press Revoke.",
    steps: (name: string, choices: string) => [
      `Open the Shortcuts app, tap + and name the shortcut “${name}”.`,
      `Add Choose from Menu with the choices ${choices}. With only one choice no menu is needed.`,
      "Under each choice: add Get Contents of URL. Paste the address, choose the method POST, add the headers and choose JSON as the body with the fields _key and _what.",
      "Add Show Result to see the answer.",
      "Hold the background of the home screen, tap + and choose Shortcuts to put it there.",
    ],
  },
};

/** The functions of device_keys.sql are not in the app's generated types until they are generated again. */
async function call<T>(name: string): Promise<T> {
  const { data, error } = await (supabase as unknown as SupabaseClient).rpc(name);
  if (error) throw new Error(error.message);
  return data as T;
}

/** What the Shortcut sends. The public key is the one that is already in the app; the person's own key is in the body. */
export const shortcutHeaders = (publishableKey: string) => [
  { name: "apikey", value: publishableKey },
  // The new sb_publishable_ keys are not tokens and must not be sent as one.
  ...(publishableKey.startsWith("sb_publishable_")
    ? []
    : [{ name: "Authorization", value: `Bearer ${publishableKey}` }]),
  { name: "Content-Type", value: "application/json" },
];

/**
 * Makes, shows once and ends the personal key for an iPhone Shortcut, with everything there is to paste into it. Needs
 * device_keys.sql and the app's own function `rpc(_key, _what)`.
 */
export function DeviceKeyPanel({
  name,
  rpc,
  choices,
  supabaseUrl,
  publishableKey,
}: {
  /** What the Shortcut is called: "Ny order?". */
  name: string;
  rpc: string;
  choices: readonly { label: string; what: string }[];
  supabaseUrl: string;
  publishableKey: string;
}) {
  const w = useWords(WORDS);
  const client = useQueryClient();
  const queryKey = ["device-key"];
  const status = useQuery({
    queryKey,
    queryFn: () => call<{ created_at: string; last_used_at: string | null } | null>("device_key_status"),
  });
  /** Only in this page's memory. The database has nothing but a fingerprint of it. */
  const [shown, setShown] = useState<string | null>(null);
  const [asking, setAsking] = useState<"new" | "end" | null>(null);
  const settled = (key: string | null) => {
    setShown(key);
    setAsking(null);
    void client.invalidateQueries({ queryKey });
  };
  const make = useMutation({ mutationFn: () => call<string>("create_device_key"), onSuccess: settled });
  const end = useMutation({
    mutationFn: () => call<null>("revoke_device_key"),
    onSuccess: () => settled(null),
  });
  const busy = make.isPending || end.isPending;
  const said = (at: string) => fmtWhen(Date.parse(at), Date.now());
  const key = status.data;

  return (
    <FoldPanel title={w.title(name)} description={w.about}>
      {shown && (
        <div className="fd-form">
          <CopyField label={w.key} value={shown} />
          <Notice tone="warning">{w.once}</Notice>
        </div>
      )}
      {key && <p>{w.used(said(key.created_at), key.last_used_at && said(key.last_used_at))}</p>}
      {status.isSuccess && (
        <div className="fd-actions">
          {asking === "new" ? (
            <>
              <p>{w.againWhy}</p>
              <Button disabled={busy} onClick={() => make.mutate()}>
                {w.again}
              </Button>
            </>
          ) : asking === "end" ? (
            <HoldButton disabled={busy} onHold={() => end.mutate()}>
              {w.hold}
            </HoldButton>
          ) : key ? (
            <>
              <Button variant="outline" onClick={() => setAsking("new")}>
                {w.again}
              </Button>
              <Button variant="outline" onClick={() => setAsking("end")}>
                {w.end}
              </Button>
            </>
          ) : (
            <Button disabled={busy} onClick={() => make.mutate()}>
              {w.make}
            </Button>
          )}
          {asking && (
            <Button variant="outline" onClick={() => setAsking(null)}>
              {w.cancel}
            </Button>
          )}
        </div>
      )}
      {(status.isError || make.isError || end.isError) && (
        <Notice tone="danger" role="alert">
          {w.failed}
        </Notice>
      )}
      <Steps>
        {w.steps(name, choices.map((c) => c.label).join(", ")).map((step) => (
          <li key={step}>{step}</li>
        ))}
      </Steps>
      <details className="fd-more-values">
        <summary>{w.values}</summary>
        <div className="fd-form">
          <CopyField label={w.address} value={`${supabaseUrl.replace(/\/+$/, "")}/rest/v1/rpc/${rpc}`} />
          {shortcutHeaders(publishableKey).map((h) => (
            <CopyField key={h.name} label={w.header(h.name)} value={h.value} />
          ))}
          {choices.map((c) => (
            <CopyField
              key={c.what}
              label={w.body(c.label)}
              value={JSON.stringify({ _key: shown ?? w.yourKey, _what: c.what })}
            />
          ))}
        </div>
      </details>
      <p className="fd-muted">{w.lost}</p>
    </FoldPanel>
  );
}
