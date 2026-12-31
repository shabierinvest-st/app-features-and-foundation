import type { User } from "@supabase/supabase-js";

import { supabase } from "./supabase";
import type { Texts } from "./texts";

/**
 * What went wrong when signing in, in words. Never says that the password is wrong when it is the network that is
 * missing or one attempt too many: then people look for a mistake that is not there.
 */
export function authErrorMessage(error: unknown, t: Texts, fallback: string): string {
  if (!(error instanceof Error)) return fallback;
  if (error.name === "AuthRetryableFetchError") return t.noConnection;
  const code = "code" in error && typeof error.code === "string" ? error.code : "";
  const known: Record<string, string> = {
    invalid_credentials: t.wrongLogin,
    email_not_confirmed: t.confirmEmail,
    user_already_exists: t.emailTaken,
    email_exists: t.emailTaken,
    over_email_send_rate_limit: t.tooMany,
    over_request_rate_limit: t.tooMany,
    weak_password: t.weakPassword,
    same_password: t.samePassword,
  };
  return known[code] ?? fallback;
}

/**
 * An address inside the app that sign-in may send someone back to, otherwise null. Only a plain path counts: never
 * `https://…`, `//host`, `/\host` or control characters, and never the sign-in page itself.
 */
export function safeReturnPath(value: unknown, signIn = "/auth"): string | null {
  if (typeof value !== "string" || !value.startsWith("/")) return null;
  if (value.startsWith("//") || value.startsWith("/\\") || value.startsWith(signIn)) return null;
  for (const ch of value) {
    const code = ch.charCodeAt(0);
    if (code < 0x20 || code === 0x7f) return null;
  }
  return value;
}

/**
 * The server has answered that nobody is signed in. No answer at all, or 429 (too many attempts), says nothing about
 * that: sending someone to the sign-in page then makes an endless loop, because that page sees a saved session and
 * sends them straight back.
 */
export const isSignedOut = (status: number | undefined): boolean =>
  status !== undefined && status >= 400 && status < 500 && status !== 429;

/**
 * For the guard of the signed-in pages: the person, or null when nobody is signed in and the sign-in page is right. No
 * answer is thrown, so that the page shows an error with "try again" (`ErrorPage`) instead of going round in circles.
 */
export async function signedInUser(): Promise<User | null> {
  const { data, error } = await supabase.auth.getUser();
  if (data.user) return data.user;
  if (error && !isSignedOut(error.status)) throw error;
  // The refused session must go first, otherwise the sign-in page finds it and sends the person straight back.
  await supabase.auth.signOut({ scope: "local" });
  return null;
}

/**
 * Signs out and forgets what this phone has saved about the person. The saved things go first, so that they are gone
 * even when the sign-out itself fails without a network. List every key that holds personal data.
 */
export async function signOutAndForget(options: {
  /** For example `() => supabase.auth.signOut()`. */
  signOut: () => Promise<unknown>;
  /** For example `() => queryClient.clear()`. */
  forget?: () => void;
  /** Keys in localStorage that belong to the person. */
  keys?: readonly string[];
}): Promise<void> {
  options.forget?.();
  for (const key of options.keys ?? []) {
    try {
      localStorage.removeItem(key);
    } catch {
      // If the storage cannot be reached there is nothing to clear.
    }
  }
  await options.signOut();
}
