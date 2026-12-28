import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

/**
 * Vul hier de Project URL en de anon/public key in zodra het Supabase-project
 * bestaat (Supabase-dashboard → Project Settings → API). De anon key mag in de
 * app-code staan: de echte beveiliging zit in Row Level Security (zie
 * docs/supabase-setup.md). Zet hier NOOIT de service_role-key.
 *
 * Zolang deze leeg zijn, doet de app nooit een netwerkcall naar Supabase en
 * toont het Cloud Save-scherm "wordt nog opgezet".
 */
const SUPABASE_URL = '';
const SUPABASE_ANON_KEY = '';

export const isSupabaseConfigured = SUPABASE_URL.length > 0 && SUPABASE_ANON_KEY.length > 0;

/** Tabel met één rij voortgang per gebruiker — zie docs/supabase-setup.md. */
export const PROGRESS_TABLE = 'petit_planet_progress';

/** Openbare feedback — zie supabase/feedback.sql. Schrijven alleen via RPC-functies. */
export const FEEDBACK_TABLE = 'petit_planet_feedback';

/** Gedeelde Greenmarket-prijzen — zie supabase/market.sql. Schrijven alleen via RPC-functies. */
export const MARKET_TABLE = 'petit_planet_market';
export const TRADING_TABLE = 'petit_planet_trading';

// De statische web-export rendert schermen ook server-side (Node), waar
// `window`/localStorage niet bestaan. Daar gebruikt de auth-client een
// in-memory opslag i.p.v. AsyncStorage.
const isBrowser = typeof window !== 'undefined';
const memoryStore = new Map<string, string>();
const memoryStorage = {
  getItem: async (key: string) => memoryStore.get(key) ?? null,
  setItem: async (key: string, value: string) => {
    memoryStore.set(key, value);
  },
  removeItem: async (key: string) => {
    memoryStore.delete(key);
  },
};

export const supabase = createClient(SUPABASE_URL || 'https://placeholder.supabase.co', SUPABASE_ANON_KEY || 'placeholder-anon-key', {
  auth: {
    storage: isBrowser ? AsyncStorage : memoryStorage,
    autoRefreshToken: isBrowser,
    persistSession: isBrowser,
    detectSessionInUrl: false,
  },
});
