import AsyncStorage from '@react-native-async-storage/async-storage';

import { MARKET_STAR_CODE_KEY, TRADING_HIDDEN_KEY, TRADING_MINE_KEY } from '@/constants/storage';
import { supabase, TRADING_TABLE } from '@/constants/supabase';
import { COLLECTIONS } from '@/data/collections';
import type { Server } from '@/hooks/use-server';
import { type Language } from '@/i18n/strings';
import { getToken } from '@/lib/feedback';
import { type Localized, tr } from '@/lib/localize';
import { MarketError, STAR_CODE_PREFIX, starCodeSuffix } from '@/lib/market';

/**
 * Handel (idee Silvana 2026-12-28): spelers zetten zelf hun Star Code en wat er op hun rekje te koop staat
 * (max. 3 dingen, prijs per stuk + aantal). Alles behalve kleding en meubels. Eigen data via Supabase
 * (supabase/trading.sql), net als de Greenmarket. Een rekje is 24 uur zichtbaar.
 */
export const MAX_RACK_ITEMS = 3;
/** Collecties die je niet op een rekje kunt zetten (wens Silvana; vignettes sinds 2026-12-28). */
const NOT_TRADABLE = ['kleding', 'meubels', 'vignettes'];

export type RackItem = { item: string; price: number; qty: number };
export type Rack = { id: number; created_at: string; server: Server; star_code: string; items: RackItem[] };
export type TradeItem = { key: string; name: Localized; emoji: string; collectionTitle: Localized };

/** Alles wat je kunt verkopen, met sleutel "collectie:item". */
export const TRADE_ITEMS: TradeItem[] = COLLECTIONS.filter((c) => !NOT_TRADABLE.includes(c.id)).flatMap((c) =>
  c.items.map((i) => ({ key: `${c.id}:${i.id}`, name: i.name, emoji: i.emoji || c.icon, collectionTitle: c.title }))
);
const BY_KEY = new Map(TRADE_ITEMS.map((i) => [i.key, i]));

export function tradeItem(key: string, language: Language) {
  const i = BY_KEY.get(key);
  return { emoji: i?.emoji ?? '📦', name: i ? tr(i.name, language) : key, known: !!i };
}

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

/** Zoeken op naam in de gekozen taal (en in het Engels). */
export function searchTradeItems(query: string, language: Language, limit = 8) {
  const q = normalize(query.trim());
  if (q.length < 2) return [];
  const hits: { item: TradeItem; score: number }[] = [];
  for (const item of TRADE_ITEMS) {
    const name = normalize(tr(item.name, language));
    const en = normalize(item.name.en);
    const score = name.startsWith(q) ? 0 : name.includes(q) ? 1 : en.includes(q) ? 2 : -1;
    if (score >= 0) hits.push({ item, score });
  }
  return hits
    .sort((a, b) => a.score - b.score || tr(a.item.name, language).localeCompare(tr(b.item.name, language)))
    .slice(0, limit)
    .map((h) => h.item);
}

/** Past dit rekje bij de zoekterm (naam van een van de items)? */
export function rackMatches(rack: Rack, query: string, language: Language) {
  const q = normalize(query.trim());
  if (!q) return true;
  return rack.items.some((r) => {
    const i = BY_KEY.get(r.item);
    return !!i && (normalize(tr(i.name, language)).includes(q) || normalize(i.name.en).includes(q));
  });
}

function toError(message: string | undefined) {
  if (message?.includes('rate_limited')) return new MarketError('rate_limited');
  if (message?.includes('invalid')) return new MarketError('invalid');
  return new MarketError('other');
}

async function loadJson<T>(key: string, fallback: T, check: (v: unknown) => boolean): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    const v = raw ? JSON.parse(raw) : fallback;
    return check(v) ? (v as T) : fallback;
  } catch {
    return fallback;
  }
}
const loadMine = () =>
  loadJson<Partial<Record<Server, number>>>(TRADING_MINE_KEY, {}, (v) => !!v && typeof v === 'object' && !Array.isArray(v));
const loadHidden = async () =>
  (await loadJson<unknown[]>(TRADING_HIDDEN_KEY, [], Array.isArray)).filter((x): x is number => typeof x === 'number');

export async function fetchRacks(server: Server): Promise<Rack[]> {
  const { data, error } = await supabase
    .from(TRADING_TABLE)
    .select('id, created_at, server, star_code, items')
    .eq('server', server)
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) throw toError(error.message);
  const hidden = await loadHidden();
  return ((data ?? []) as Rack[])
    .filter((r) => !hidden.includes(r.id) && Array.isArray(r.items))
    .map((r) => ({ ...r, items: r.items.filter((i) => BY_KEY.has(i.item)) }))
    .filter((r) => r.items.length > 0);
}

/** Id van het eigen rekje op deze server (als dat er nog is). */
export async function myRackId(server: Server) {
  return (await loadMine())[server] ?? null;
}

export async function shareRack(server: Server, suffix: string, items: RackItem[]): Promise<number> {
  const code = STAR_CODE_PREFIX[server] + starCodeSuffix(suffix, server);
  // Zelfde Star Code als bij de Greenmarket: één keer invullen is genoeg.
  await AsyncStorage.setItem(MARKET_STAR_CODE_KEY, code);
  const { data, error } = await supabase.rpc('share_rack', {
    p_server: server,
    p_star_code: code,
    p_items: items,
    p_token: await getToken(),
  });
  if (error) throw toError(error.message);
  const id = Number(data);
  await AsyncStorage.setItem(TRADING_MINE_KEY, JSON.stringify({ ...(await loadMine()), [server]: id }));
  return id;
}

export async function deleteMyRack(server: Server) {
  const mine = await loadMine();
  const id = mine[server];
  if (id == null) return;
  const { error } = await supabase.rpc('delete_own_rack', { p_id: id, p_token: await getToken() });
  if (error) throw toError(error.message);
  delete mine[server];
  await AsyncStorage.setItem(TRADING_MINE_KEY, JSON.stringify(mine));
}

export async function reportRack(id: number) {
  const hidden = await loadHidden();
  if (!hidden.includes(id)) await AsyncStorage.setItem(TRADING_HIDDEN_KEY, JSON.stringify([...hidden, id]));
  const { error } = await supabase.rpc('report_rack', { p_id: id, p_token: await getToken() });
  if (error) throw toError(error.message);
}
