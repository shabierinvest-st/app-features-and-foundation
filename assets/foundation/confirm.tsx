import type { SupabaseClient } from "@supabase/supabase-js";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { authErrorMessage } from "./auth";
import { Button } from "./button";
import { CopyField } from "./copy-field";
import { Dialog } from "./dialog";
import { Field } from "./field";
import { supabase } from "./supabase";
import { useTexts, useWords } from "./texts";
import { FoldPanel, Pill } from "./ui";

const WORDS = {
  sv: {
    title: "Bekräfta att det är du",
    why: "Så att ingen annan kan ändra det här på en olåst telefon.",
    password: "Ditt lösenord",
    code: "Kod från din Authenticator-app",
    confirm: "Bekräfta",
    cancel: "Avbryt",
    wait: "Vänta…",
    wrongPassword: "Fel lösenord.",
    wrongCode: "Fel kod. Kontrollera koden i din Authenticator-app.",
    failed: "Det gick inte. Försök igen.",
    app: "Authenticator-app",
    appText: "En kod från en app i telefonen, i stället för lösenordet, när något viktigt ändras.",
    on: "Kopplad",
    off: "Inte kopplad",
    connect: "Koppla app",
    remove: "Ta bort",
    scan: "Skanna koden med appen, eller skriv in nyckeln för hand. Skriv sedan de sex siffrorna som appen visar.",
    qr: "QR-kod för din Authenticator-app",
    key: "Nyckel",
    digits: "Sex siffror",
    connected: "Appen är kopplad.",
    removed: "Appen är borttagen. Lösenordet gäller igen.",
  },
  en: {
    title: "Confirm that it is you",
    why: "So that nobody else can change this on an unlocked phone.",
    password: "Your password",
    code: "Code from your authenticator app",
    confirm: "Confirm",
    cancel: "Cancel",
    wait: "Wait…",
    wrongPassword: "Wrong password.",
    wrongCode: "Wrong code. Check the code in your authenticator app.",
    failed: "That did not work. Try again.",
    app: "Authenticator app",
    appText: "A code from an app on your phone, instead of the password, when something important is changed.",
    on: "Connected",
    off: "Not connected",
    connect: "Connect app",
    remove: "Remove",
    scan: "Scan the code with the app, or write the key by hand. Then write the six digits the app shows.",
    qr: "QR code for your authenticator app",
    key: "Key",
    digits: "Six digits",
    connected: "The app is connected.",
    removed: "The app is removed. The password counts again.",
  },
};

/** The functions of step_up.sql are not in the app's generated types until they are generated again. */
const db = () => supabase as unknown as SupabaseClient;

/** The registered app, or null when the password is what counts. The database decides which, not the page. */
async function registeredApp(): Promise<string | null> {
  const { data, error } = await db().rpc("my_authenticator");
  if (error) throw error;
  return (data as string | null) ?? null;
}

/**
 * Asks for the password, or the code from the authenticator app, before something sensitive:
 *
 *   const confirm = useConfirm();
 *   if (await confirm.ask()) save();
 *   return <>{…}{confirm.dialog}</>;
 *
 * The page only asks. What stops the change is the function in the database, which calls `confirmed_recently()`.
 */
export function useConfirm() {
  const t = useTexts();
  const w = useWords(WORDS);
  const [open, setOpen] = useState(false);
  const [app, setApp] = useState<string | null>(null);
  const [secret, setSecret] = useState("");
  const [busy, setBusy] = useState(false);
  const answer = useRef<((yes: boolean) => void) | null>(null);
  const finish = (yes: boolean) => {
    answer.current?.(yes);
    answer.current = null;
    setOpen(false);
    setSecret("");
  };
  // A page that is left must not leave anyone waiting for an answer.
  useEffect(() => () => answer.current?.(false), []);

  async function ask(): Promise<boolean> {
    try {
      setApp(await registeredApp());
    } catch (error) {
      toast.error(authErrorMessage(error, t, w.failed));
      return false;
    }
    answer.current?.(false);
    setOpen(true);
    return new Promise((resolve) => {
      answer.current = resolve;
    });
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    // The dialog lies in a portal, but React still sends the event on to a form around the hook.
    e.stopPropagation();
    if (busy) return;
    setBusy(true);
    try {
      if (app) {
        const { error } = await supabase.auth.mfa.challengeAndVerify({
          factorId: app,
          code: secret.trim(),
        });
        if (error) throw new Error(authErrorMessage(error, t, w.wrongCode));
      } else {
        const { data } = await supabase.auth.getUser();
        const { error } = await supabase.auth.signInWithPassword({
          email: data.user?.email ?? "",
          password: secret,
        });
        if (error)
          throw new Error(
            error.code === "invalid_credentials"
              ? w.wrongPassword
              : authErrorMessage(error, t, w.failed),
          );
      }
      finish(true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : w.failed);
    } finally {
      setBusy(false);
    }
  }

  const dialog = (
    <Dialog open={open} onOpenChange={(o) => !o && finish(false)} title={w.title} description={w.why}>
      <form className="fd-form" onSubmit={(e) => void submit(e)}>
        <Field
          key={app}
          label={app ? w.code : w.password}
          required
          value={secret}
          onChange={(e) => setSecret(e.target.value)}
          {...(app
            ? { inputMode: "numeric", autoComplete: "one-time-code" }
            : { type: "password", autoComplete: "current-password" })}
        />
        <div className="fd-actions">
          <Button type="submit" disabled={busy}>
            {busy ? w.wait : w.confirm}
          </Button>
          <Button variant="outline" onClick={() => finish(false)}>
            {w.cancel}
          </Button>
        </div>
      </form>
    </Dialog>
  );
  return { ask, dialog };
}

/** A panel in the settings: connect an authenticator app, or remove it. Needs step_up.sql. */
export function AuthenticatorPanel() {
  const t = useTexts();
  const w = useWords(WORDS);
  const confirm = useConfirm();
  const [app, setApp] = useState<string | null | undefined>(undefined);
  const [setup, setSetup] = useState<{ id: string; qr?: string; secret?: string } | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = () =>
    registeredApp().then(setApp, () => {
      // Unknown: then neither "connected" nor "not connected" is shown.
      setApp(undefined);
    });
  useEffect(() => void refresh(), []);

  async function attempt(what: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    try {
      await what();
    } catch (error) {
      toast.error(authErrorMessage(error, t, w.failed));
    } finally {
      setBusy(false);
    }
  }

  // The password comes first: without it, someone with an unlocked phone could connect an app of their own.
  const connect = () =>
    attempt(async () => {
      if (!(await confirm.ask())) return;
      const factors = await supabase.auth.mfa.listFactors();
      if (factors.error) throw factors.error;
      setCode("");
      // An app that is used for signing in already, or that was not registered in time: only the code is needed.
      const known = factors.data.totp[0];
      if (known) return setSetup({ id: known.id });
      // Only one at a time, so what was begun and never finished goes first.
      for (const f of factors.data.all)
        if (f.factor_type === "totp" && f.status !== "verified")
          await supabase.auth.mfa.unenroll({ factorId: f.id });
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: `App ${Date.now()}`,
      });
      if (error) throw error;
      setSetup({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
    });

  const finish = () =>
    attempt(async () => {
      if (!setup) return;
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId: setup.id,
        code: code.trim(),
      });
      if (error) {
        toast.error(authErrorMessage(error, t, w.wrongCode));
        return;
      }
      const saved = await db().rpc("register_authenticator", { _factor_id: setup.id });
      if (saved.error) throw saved.error;
      setSetup(null);
      toast.success(w.connected);
      await refresh();
    });

  const remove = () =>
    attempt(async () => {
      if (!app || !(await confirm.ask())) return;
      const gone = await db().rpc("unregister_authenticator");
      if (gone.error) throw gone.error;
      const { error } = await supabase.auth.mfa.unenroll({ factorId: app });
      if (error) throw error;
      toast.success(w.removed);
      await refresh();
    });

  return (
    <FoldPanel title={w.app} description={w.appText}>
      {app !== undefined && (
        <Pill tone={app ? "success" : "neutral"}>{app ? w.on : w.off}</Pill>
      )}
      {setup ? (
        <form
          className="fd-form"
          onSubmit={(e) => {
            e.preventDefault();
            void finish();
          }}
        >
          {setup.qr && setup.secret && (
            <>
              <p>{w.scan}</p>
              {/* Always on white: a phone cannot read a dark code. */}
              <img src={setup.qr} alt={w.qr} width={192} height={192} className="fd-qr" />
              <CopyField label={w.key} value={setup.secret} />
            </>
          )}
          <Field
            label={setup.qr ? w.digits : w.code}
            inputMode="numeric"
            autoComplete="one-time-code"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <div className="fd-actions">
            <Button type="submit" disabled={busy}>
              {w.confirm}
            </Button>
            <Button variant="outline" onClick={() => setSetup(null)}>
              {w.cancel}
            </Button>
          </div>
        </form>
      ) : (
        app !== undefined && (
          <Button
            variant={app ? "outline" : "primary"}
            disabled={busy}
            onClick={() => void (app ? remove() : connect())}
          >
            {app ? w.remove : w.connect}
          </Button>
        )
      )}
      {confirm.dialog}
    </FoldPanel>
  );
}
