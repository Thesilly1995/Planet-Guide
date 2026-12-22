import AsyncStorage from '@react-native-async-storage/async-storage';

import { MARKET_HIDDEN_KEY, MARKET_MINE_KEY, MARKET_STAR_CODE_KEY } from '@/constants/storage';
import { MARKET_TABLE, supabase } from '@/constants/supabase';
import { cropsCollection } from '@/data/collections/crops';
import type { Localized } from '@/lib/localize';
import type { Server } from '@/hooks/use-server';
import { getToken } from '@/lib/feedback';
import { type Language } from '@/i18n/strings';
import { tr } from '@/lib/localize';

/**
 * Greenmarket-prijzen die spelers zelf delen (idee Silvana 2026-12-22): Star Code + wat hun Greenmarket
 * vandaag per crop betaalt. Eigen data via Supabase (supabase/market.sql); NIET van gameta gehaald,
 * want hun voorwaarden verbieden automatisch ophalen. Delingen zijn 24 uur zichtbaar.
 */
export type CropPrice = { crop: string; coin: number };
export type MarketShare = { id: number; created_at: string; server: Server; star_code: string; prices: CropPrice[] };
/** Per crop de delingen, hoogste prijs eerst. */
export type CropRanking = { crop: string; offers: { share: MarketShare; coin: number }[] };

export class MarketError extends Error {
  constructor(public kind: 'rate_limited' | 'invalid' | 'other') {
    super(kind);
  }
}

function toError(message: string | undefined) {
  if (message?.includes('rate_limited')) return new MarketError('rate_limited');
  if (message?.includes('invalid')) return new MarketError('invalid');
  return new MarketError('other');
}

/** Gewassen die je op de Greenmarket verkoopt: de groepen onder "Gewassen" in de gewassen-collectie. */
export const MARKET_CROPS: { key: string; emoji: string; label: Localized }[] = (cropsCollection.groups ?? [])
  .filter((g) => g.sub === 'gewassen')
  .map((g) => {
    const split = (s: string) => s.replace(/^\S+\s+/, '');
    const label = Object.fromEntries(Object.entries(g.label).map(([k, v]) => [k, split(v as string)])) as Localized;
    return { key: g.key, emoji: g.label.en.split(' ')[0], label };
  });

export function cropInfo(key: string, language: Language) {
  const c = MARKET_CROPS.find((x) => x.key === key);
  return { emoji: c?.emoji ?? '🌱', name: c ? tr(c.label, language) : key };
}

/** Vast voorvoegsel van de Star Code per server (opgegeven door Silvana, 2026-12-22). */
export const STAR_CODE_PREFIX: Record<Server, string> = { america: 'USA-', europe: 'EUR-', asia: 'ASIA-', 'tw-hk-mo': 'THM-' };
/** Na het voorvoegsel komen 8 tekens. */
export const STAR_CODE_LENGTH = 8;

/** Het deel na het voorvoegsel: hoofdletters/cijfers, max. 8. Plakt iemand de hele code, dan valt het voorvoegsel weg. */
export function starCodeSuffix(input: string, server: Server) {
  let v = input.toUpperCase().replace(/\s/g, '');
  const prefix = STAR_CODE_PREFIX[server];
  if (v.startsWith(prefix)) v = v.slice(prefix.length);
  return v.replace(/[^A-Z0-9]/g, '').slice(0, STAR_CODE_LENGTH);
}
export const isValidStarCodeSuffix = (suffix: string) => new RegExp(`^[A-Z0-9]{${STAR_CODE_LENGTH}}$`).test(suffix);

export async function fetchMarket(server: Server): Promise<MarketShare[]> {
  const { data, error } = await supabase
    .from(MARKET_TABLE)
    .select('id, created_at, server, star_code, prices')
    .eq('server', server)
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) throw toError(error.message);
  const hidden = await loadHidden();
  return ((data ?? []) as MarketShare[]).filter((s) => !hidden.includes(s.id) && Array.isArray(s.prices));
}

/** Per crop alle aanbiedingen, hoogste prijs eerst; de crops die het vaakst gedeeld zijn eerst. */
export function rankCrops(shares: MarketShare[]): CropRanking[] {
  const map = new Map<string, CropRanking['offers']>();
  for (const share of shares) {
    for (const p of share.prices) {
      if (!map.has(p.crop)) map.set(p.crop, []);
      map.get(p.crop)!.push({ share, coin: p.coin });
    }
  }
  return [...map.entries()]
    .map(([crop, offers]) => ({
      crop,
      offers: offers.sort((a, b) => b.coin - a.coin || b.share.created_at.localeCompare(a.share.created_at)),
    }))
    .sort((a, b) => b.offers.length - a.offers.length || b.offers[0].coin - a.offers[0].coin);
}

async function loadMine(): Promise<Partial<Record<Server, number>>> {
  try {
    const raw = await AsyncStorage.getItem(MARKET_MINE_KEY);
    const v = raw ? JSON.parse(raw) : {};
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}

async function loadHidden(): Promise<number[]> {
  try {
    const raw = await AsyncStorage.getItem(MARKET_HIDDEN_KEY);
    const v = raw ? JSON.parse(raw) : [];
    return Array.isArray(v) ? v.filter((x) => typeof x === 'number') : [];
  } catch {
    return [];
  }
}

/** Id van de eigen deling op deze server (als die er nog is). */
export async function myShareId(server: Server) {
  return (await loadMine())[server] ?? null;
}

/** Laatst gedeelde Star Code, als hij bij deze server hoort (anders leeg). Geeft alleen het deel na het voorvoegsel. */
export async function loadStarCodeSuffix(server: Server) {
  const code = (await AsyncStorage.getItem(MARKET_STAR_CODE_KEY)) ?? '';
  return code.startsWith(STAR_CODE_PREFIX[server]) ? starCodeSuffix(code, server) : '';
}

/** Crops van vandaag: de crops die op deze server het vaakst gedeeld zijn (iedereen heeft dezelfde). */
export function todaysCrops(shares: MarketShare[]) {
  return rankCrops(shares)
    .slice(0, 3)
    .map((r) => r.crop);
}

export async function shareMarket(server: Server, suffix: string, prices: CropPrice[]): Promise<number> {
  const code = STAR_CODE_PREFIX[server] + starCodeSuffix(suffix, server);
  await AsyncStorage.setItem(MARKET_STAR_CODE_KEY, code);
  const { data, error } = await supabase.rpc('share_market', {
    p_server: server,
    p_star_code: code,
    p_prices: prices,
    p_token: await getToken(),
  });
  if (error) throw toError(error.message);
  const id = Number(data);
  await AsyncStorage.setItem(MARKET_MINE_KEY, JSON.stringify({ ...(await loadMine()), [server]: id }));
  return id;
}

export async function deleteMyShare(server: Server) {
  const mine = await loadMine();
  const id = mine[server];
  if (id == null) return;
  const { error } = await supabase.rpc('delete_own_market_share', { p_id: id, p_token: await getToken() });
  if (error) throw toError(error.message);
  delete mine[server];
  await AsyncStorage.setItem(MARKET_MINE_KEY, JSON.stringify(mine));
}

export async function reportShare(id: number) {
  const hidden = await loadHidden();
  if (!hidden.includes(id)) await AsyncStorage.setItem(MARKET_HIDDEN_KEY, JSON.stringify([...hidden, id]));
  const { error } = await supabase.rpc('report_market_share', { p_id: id, p_token: await getToken() });
  if (error) throw toError(error.message);
}

/** "3 uur geleden" e.d. als getal minuten/uren, voor de UI-teksten. */
export function ageMinutes(iso: string) {
  return Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
}
