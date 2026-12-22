import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { FEEDBACK_ADMIN_KEY, FEEDBACK_HIDDEN_KEY, FEEDBACK_MINE_KEY, FEEDBACK_TOKEN_KEY } from '@/constants/storage';
import { FEEDBACK_TABLE, supabase } from '@/constants/supabase';

/**
 * Openbare feedback via Supabase (zie supabase/feedback.sql en docs/supabase-setup.md).
 * - Iedereen leest alles; plaatsen/verwijderen/melden gaat via RPC-functies op de server.
 * - Geen account nodig: elk toestel heeft een geheim token. De server bewaart alleen de hash,
 *   en alleen met hetzelfde token kan je je eigen feedback verwijderen.
 * - Beheerder (Silvana): het wachtwoord wordt op de SERVER gecontroleerd en staat nergens in de
 *   app-code; na inloggen bewaart alleen haar eigen toestel het lokaal.
 */
export type Feedback = { id: number; created_at: string; name: string; message: string; app_version: string; platform: string };

export class FeedbackError extends Error {
  constructor(public kind: 'rate_limited' | 'forbidden' | 'other') {
    super(kind);
  }
}

function toError(message: string | undefined) {
  if (message?.includes('rate_limited')) return new FeedbackError('rate_limited');
  if (message?.includes('forbidden')) return new FeedbackError('forbidden');
  return new FeedbackError('other');
}

/** Willekeurig token (48 tekens). Geen crypto-module nodig: het beschermt alleen het verwijderen van je eigen feedback. */
function randomToken() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let s = Date.now().toString(36);
  while (s.length < 48) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

export async function getToken() {
  let token = await AsyncStorage.getItem(FEEDBACK_TOKEN_KEY);
  if (!token) {
    token = randomToken();
    await AsyncStorage.setItem(FEEDBACK_TOKEN_KEY, token);
  }
  return token;
}

async function loadIds(key: string): Promise<number[]> {
  try {
    const raw = await AsyncStorage.getItem(key);
    const ids = raw ? JSON.parse(raw) : [];
    return Array.isArray(ids) ? ids.filter((x) => typeof x === 'number') : [];
  } catch {
    return [];
  }
}

async function addId(key: string, id: number) {
  const ids = await loadIds(key);
  if (!ids.includes(id)) await AsyncStorage.setItem(key, JSON.stringify([...ids, id]));
}

/** Eigen berichten (mogen verwijderd worden) en berichten die je gemeld hebt (worden voor jou verborgen). */
export async function loadLocalFeedbackState() {
  const [mine, hidden, admin] = await Promise.all([
    loadIds(FEEDBACK_MINE_KEY),
    loadIds(FEEDBACK_HIDDEN_KEY),
    AsyncStorage.getItem(FEEDBACK_ADMIN_KEY),
  ]);
  return { mine, hidden, adminPassword: admin };
}

export async function fetchFeedback(): Promise<Feedback[]> {
  const { data, error } = await supabase
    .from(FEEDBACK_TABLE)
    .select('id, created_at, name, message, app_version, platform')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw toError(error.message);
  return (data ?? []) as Feedback[];
}

export async function postFeedback(name: string, message: string): Promise<number> {
  const { data, error } = await supabase.rpc('post_feedback', {
    p_name: name.trim(),
    p_message: message.trim(),
    p_token: await getToken(),
    p_app_version: Constants.expoConfig?.version ?? '',
    p_platform: Platform.OS,
  });
  if (error) throw toError(error.message);
  const id = Number(data);
  await addId(FEEDBACK_MINE_KEY, id);
  return id;
}

export async function deleteOwnFeedback(id: number) {
  const { error } = await supabase.rpc('delete_own_feedback', { p_id: id, p_token: await getToken() });
  if (error) throw toError(error.message);
}

export async function reportFeedback(id: number) {
  await addId(FEEDBACK_HIDDEN_KEY, id);
  const { error } = await supabase.rpc('report_feedback', { p_id: id, p_token: await getToken() });
  if (error) throw toError(error.message);
}

/** Controleert het beheerderswachtwoord op de server en bewaart het daarna op dit toestel. */
export async function adminLogin(password: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('feedback_admin_check', { p_password: password });
  if (error) throw toError(error.message);
  if (data === true) await AsyncStorage.setItem(FEEDBACK_ADMIN_KEY, password);
  return data === true;
}

export async function adminLogout() {
  await AsyncStorage.removeItem(FEEDBACK_ADMIN_KEY);
}

export async function adminDeleteFeedback(id: number, password: string) {
  const { error } = await supabase.rpc('admin_delete_feedback', { p_id: id, p_password: password });
  if (error) throw toError(error.message);
}
