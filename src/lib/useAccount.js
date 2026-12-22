import { useCallback, useEffect, useState } from "react";
import { Browser } from "@capacitor/browser";
import { App as CapApp } from "@capacitor/app";
import { IS_NATIVE, apiUrl, supabase } from "./client.js";

async function accessToken() {
  const { data: { session } } = await supabase.auth.getSession();
  return session?.access_token;
}

export async function signInWithGoogle() {
  if (IS_NATIVE) {
    // Google blocks OAuth inside WebViews, so open the system browser and come
    // back via our deep link (com.spicesight.app://auth-callback)
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: "com.spicesight.app://auth-callback",
        skipBrowserRedirect: true,
        queryParams: { prompt: "select_account" },
      },
    });
    if (error) throw error;
    await Browser.open({ url: data.url });
    return; // the session arrives through the appUrlOpen listener
  }
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: window.location.origin,
      queryParams: { prompt: "select_account" },
    },
  });
  if (error) throw error;
}

export function useAccount() {
  const [user, setUser] = useState(null);
  const [pendingDeletion, setPendingDeletion] = useState(null); // {purgeAt} if scheduled

  // On sign-in, ask the server if this account is scheduled for deletion.
  // If the 14-day grace period expired, the server purges it and returns
  // {purged:true}; if still pending, we offer to restore it.
  const checkPendingDeletion = useCallback(async () => {
    try {
      const token = await accessToken();
      if (!token) return;
      const resp = await fetch(apiUrl("/api/check-deletion"), {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) return;
      const data = await resp.json();
      if (data.purged) {
        await supabase.auth.signOut().catch(() => {});
        setUser(null);
      } else {
        setPendingDeletion(data.scheduled ? { purgeAt: data.purgeAt } : null);
      }
    } catch { /* offline: checked again on next sign-in */ }
  }, []);

  // Native deep link: complete Google sign-in when the browser sends us back
  useEffect(() => {
    if (!IS_NATIVE) return;
    const sub = CapApp.addListener("appUrlOpen", async ({ url }) => {
      if (!url?.includes("auth-callback")) return;
      try { await Browser.close(); } catch { /* already closed */ }
      try {
        // PKCE only: the ?code is useless to an attacker without the
        // code_verifier stored in THIS app, which is exactly why we
        // don't accept raw tokens from deep links (login-CSRF vector).
        const code = new URL(url).searchParams.get("code");
        if (code) await supabase.auth.exchangeCodeForSession(code);
      } catch { /* the sign-in dialog stays open to retry */ }
    });
    return () => { sub.then?.((s) => s.remove()) ?? sub.remove?.(); };
  }, []);

  useEffect(() => {
    // Restore the cached session, but VERIFY it with the server: a deleted or
    // banned account shouldn't stay signed in just because a token is cached
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data?.session?.user) return;
      const { data: verified, error } = await supabase.auth.getUser();
      if (error || !verified?.user) {
        await supabase.auth.signOut().catch(() => {});
        setUser(null);
      } else {
        setUser(verified.user);
        checkPendingDeletion();
      }
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      // Startup restore is handled above WITH server verification, so
      // don't let the cached-session event bypass it
      if (event === "INITIAL_SESSION") return;
      setUser(session?.user || null);
      if (session?.user) checkPendingDeletion();
    });
    return () => sub?.subscription?.unsubscribe();
  }, [checkPendingDeletion]);

  const signOut = () => supabase.auth.signOut();

  // Schedules deletion (14-day grace period), then signs out. Signing back in
  // within 14 days offers the chance to restore.
  async function scheduleDeletion() {
    const token = await accessToken();
    if (!token) throw new Error("no session");
    const resp = await fetch(apiUrl("/api/delete-user"), {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ action: "schedule" }),
    });
    if (!resp.ok) throw new Error("schedule failed");
    try { localStorage.removeItem("spicesight-favorites"); } catch { /* storage blocked */ }
    await supabase.auth.signOut();
  }

  async function restoreAccount() {
    const token = await accessToken();
    if (!token) throw new Error("no session");
    const resp = await fetch(apiUrl("/api/delete-user"), {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reactivate" }),
    });
    if (!resp.ok) throw new Error("reactivate failed");
    setPendingDeletion(null);
  }

  async function leavePending() {
    await supabase.auth.signOut().catch(() => {});
    setPendingDeletion(null);
    setUser(null);
  }

  return { user, pendingDeletion, signOut, scheduleDeletion, restoreAccount, leavePending };
}
