import type { Session } from '@supabase/supabase-js';
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';

import { isSupabaseConfigured, supabase } from '@/constants/supabase';

interface AuthContextValue {
  session: Session | null;
  loading: boolean;
  /** false zolang SUPABASE_URL/SUPABASE_ANON_KEY nog niet zijn ingevuld. */
  configured: boolean;
  /** Geeft een foutmelding terug, of null bij succes. `needsConfirmation` = e-mail moet nog bevestigd worden. */
  signUp: (email: string, password: string) => Promise<{ error: string | null; needsConfirmation: boolean }>;
  signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  /** Verwijdert account + online voortgang definitief (RPC `delete_own_account`), daarna uitgelogd. */
  deleteAccount: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue>({
  session: null,
  loading: false,
  configured: false,
  signUp: async () => ({ error: 'not configured', needsConfirmation: false }),
  signIn: async () => 'not configured',
  signOut: async () => {},
  deleteAccount: async () => 'not configured',
});

/** E-mail/wachtwoord-login via Supabase, gebruikt door Cloud Save (zie hooks/use-progress.tsx). */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .catch(() => {})
      .finally(() => setLoading(false));
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
    return { error: error ? error.message : null, needsConfirmation: !error && !data.session };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    return error ? error.message : null;
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const deleteAccount = async () => {
    const { error } = await supabase.rpc('delete_own_account');
    if (error) return error.message;
    await supabase.auth.signOut();
    return null;
  };

  return (
    <AuthContext.Provider
      value={{ session, loading, configured: isSupabaseConfigured, signUp, signIn, signOut, deleteAccount }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
