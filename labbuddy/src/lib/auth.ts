import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

export const MIN_PASSWORD = 6;

/** Returns an error message if the email or password can't be used, or null if they're fine. */
export function validateCredentials(email: string, password: string): string | null {
  const e = email.trim();
  if (!e) return "Enter your email.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return "That doesn't look like an email address.";
  if (!password) return "Enter your password.";
  if (password.length < MIN_PASSWORD) return `Password must be at least ${MIN_PASSWORD} characters.`;
  return null;
}

export function friendlyAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "Wrong email or password.";
  if (m.includes("already registered") || m.includes("already exists"))
    return "An account with this email already exists. Try logging in instead.";
  if (m.includes("email not confirmed")) return "Please confirm your email first, then log in.";
  if (m.includes("rate limit") || m.includes("too many")) return "Too many attempts. Please wait a minute and try again.";
  if (m.includes("password")) return `Password must be at least ${MIN_PASSWORD} characters.`;
  return "Something went wrong. Please try again.";
}

export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return { session, ready };
}

export async function rememberLab(labId: string): Promise<void> {
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  if (!user) return;
  await supabase
    .from("lab_members")
    .upsert({ lab_id: labId, user_id: user.id }, { onConflict: "lab_id,user_id", ignoreDuplicates: true });
}