import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { authErrorMessage, safeReturnPath } from "./auth";
import { Button } from "./button";
import { Field } from "./field";
import { LegalLinks, SignupTerms } from "./legal/links";
import { AppLink, useGo } from "./router";
import { supabase } from "./supabase";
import { useTexts, useWords } from "./texts";
import { CenteredPage, Notice } from "./ui";

const WORDS = {
  sv: {
    signIn: "Logga in",
    signUp: "Skapa konto",
    forgot: "Glömt lösenord",
    forgotText: "Skriv din e-postadress så skickar vi en länk.",
    send: "Skicka länk",
    email: "E-post",
    password: "Lösenord",
    rule: "Minst 8 tecken.",
    wait: "Vänta…",
    toForgot: "Glömt lösenordet?",
    toSignUp: "Ny här? Skapa konto",
    toSignIn: "Har du redan ett konto? Logga in",
    created:
      "Kontot är skapat. Öppna länken i mejlet vi skickade för att bekräfta din e-postadress och logga sedan in.",
    sent: "Om adressen finns hos oss har vi skickat en länk för att välja nytt lösenord.",
    failed: "Det gick inte. Kontrollera uppgifterna och försök igen.",
    choose: "Välj nytt lösenord",
    newPassword: "Nytt lösenord",
    code: "Kod från din Authenticator-app",
    codeText: "Ditt konto har en Authenticator-app. Skriv in koden den visar och spara igen.",
    save: "Spara lösenord",
    saved: "Lösenordet är ändrat.",
    notSaved: "Lösenordet kunde inte ändras. Begär en ny länk och försök igen.",
    open: "Öppna länken i mejlet för att välja ett nytt lösenord.",
    expired: "Länken har gått ut eller är redan använd.",
    another: "Begär en ny länk",
  },
  en: {
    signIn: "Sign in",
    signUp: "Create account",
    forgot: "Forgotten password",
    forgotText: "Write your email address and we will send you a link.",
    send: "Send link",
    email: "Email",
    password: "Password",
    rule: "At least 8 characters.",
    wait: "Wait…",
    toForgot: "Forgotten your password?",
    toSignUp: "New here? Create an account",
    toSignIn: "Already have an account? Sign in",
    created:
      "The account is created. Open the link in the email we sent to confirm your address, and then sign in.",
    sent: "If we know that address, we have sent a link for choosing a new password.",
    failed: "That did not work. Check what you wrote and try again.",
    choose: "Choose a new password",
    newPassword: "New password",
    code: "Code from your authenticator app",
    codeText: "Your account has an authenticator app. Write the code it shows and save again.",
    save: "Save password",
    saved: "The password is changed.",
    notSaved: "The password could not be changed. Ask for a new link and try again.",
    open: "Open the link in the email to choose a new password.",
    expired: "The link has expired or has already been used.",
    another: "Ask for a new link",
  },
};
const MIN_PASSWORD = 8;
type Mode = "signIn" | "signUp" | "forgot";

/** The page to sign in, create an account and ask for a new password. Only for an app that has none. */
export function SignInPage({
  start = "signIn",
  returnTo,
  after,
  newPasswordPath = "/reset-password",
  children,
}: {
  /** "signUp" when someone came from "Get started". */
  start?: Mode;
  /** The address the person was on their way to, straight from the query: it is checked here. */
  returnTo?: unknown;
  /** Where to go otherwise. */
  after: string;
  /** The page with `NewPasswordPage`. It must be in the list of allowed redirect addresses in Supabase. */
  newPasswordPath?: string;
  /** Other ways to sign in, such as a button for Google. */
  children?: ReactNode;
}) {
  const t = useTexts();
  const w = useWords(WORDS);
  const go = useGo();
  const [mode, setMode] = useState<Mode>(start);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const enter = () => go(safeReturnPath(returnTo) ?? after, true);

  // Someone who is signed in already goes straight on.
  const first = useRef(enter);
  useEffect(() => {
    let here = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (here && data.session) first.current();
    });
    return () => {
      here = false;
    };
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setNotice(null);
    try {
      if (mode === "signIn") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        enter();
      } else if (mode === "signUp") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (data.session) enter();
        else setNotice(w.created);
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin + newPasswordPath,
        });
        if (error) throw error;
        setNotice(w.sent);
      }
    } catch (error) {
      toast.error(authErrorMessage(error, t, w.failed));
    } finally {
      setBusy(false);
    }
  }
  const show = (next: Mode) => () => {
    setMode(next);
    setNotice(null);
  };

  return (
    <CenteredPage title={w[mode]} description={mode === "forgot" && w.forgotText} footer={<LegalLinks />}>
      <form className="fd-form" onSubmit={(e) => void submit(e)}>
        <Field
          label={w.email}
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        {mode !== "forgot" && (
          <Field
            label={w.password}
            type="password"
            autoComplete={mode === "signIn" ? "current-password" : "new-password"}
            required
            // An old account may have a shorter one, and must still be able to sign in.
            {...(mode === "signUp" && { minLength: MIN_PASSWORD, hint: w.rule })}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        )}
        <div role="status">{notice && <Notice tone="success">{notice}</Notice>}</div>
        {mode === "signUp" && <SignupTerms />}
        <Button type="submit" size="lg" disabled={busy}>
          {busy ? w.wait : mode === "forgot" ? w.send : w[mode]}
        </Button>
      </form>
      {mode !== "forgot" && children}
      <div className="fd-form">
        {mode === "signIn" ? (
          <>
            <Button variant="ghost" onClick={show("forgot")}>
              {w.toForgot}
            </Button>
            <Button variant="outline" size="lg" onClick={show("signUp")}>
              {w.toSignUp}
            </Button>
          </>
        ) : (
          <Button variant="ghost" onClick={show("signIn")}>
            {w.toSignIn}
          </Button>
        )}
      </div>
    </CenteredPage>
  );
}

/** Where the link in the email leads. An account with an authenticator app also needs its code. */
export function NewPasswordPage({ after, signIn = "/auth" }: { after: string; signIn?: string }) {
  const t = useTexts();
  const w = useWords(WORDS);
  const go = useGo();
  const [state, setState] = useState<"waiting" | "ready" | "expired">("waiting");
  const [password, setPassword] = useState("");
  const [factor, setFactor] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (window.location.hash.includes("error=")) setState("expired");
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setState("ready");
    });
    // The link may have been read before this page was there to listen.
    void supabase.auth.getSession().then(({ data: s }) => {
      if (s.session) setState("ready");
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      if (factor) {
        const { error } = await supabase.auth.mfa.challengeAndVerify({
          factorId: factor,
          code: code.trim(),
        });
        if (error) throw error;
        // The code counts for the whole session, so it is not asked for again if the password is refused.
        setFactor(null);
        setCode("");
      }
      const { error } = await supabase.auth.updateUser({ password });
      if (error?.code === "insufficient_aal") {
        const { data } = await supabase.auth.mfa.listFactors();
        const app = data?.totp[0];
        if (app) {
          setFactor(app.id);
          return;
        }
      }
      if (error) throw error;
      toast.success(w.saved);
      go(after, true);
    } catch (error) {
      toast.error(authErrorMessage(error, t, w.notSaved));
    } finally {
      setBusy(false);
    }
  }

  return (
    <CenteredPage title={w.choose}>
      {state === "ready" ? (
        <form className="fd-form" onSubmit={(e) => void submit(e)}>
          <Field
            label={w.newPassword}
            hint={w.rule}
            type="password"
            autoComplete="new-password"
            required
            minLength={MIN_PASSWORD}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {factor && (
            <Field
              label={w.code}
              hint={w.codeText}
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          )}
          <Button type="submit" size="lg" disabled={busy}>
            {busy ? w.wait : w.save}
          </Button>
        </form>
      ) : (
        <p>
          {state === "expired" ? w.expired : w.open}{" "}
          <AppLink to={signIn} className="fd-link">
            {w.another}
          </AppLink>
        </p>
      )}
    </CenteredPage>
  );
}
