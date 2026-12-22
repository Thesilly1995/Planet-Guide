import type { Href } from 'expo-router';

/** Collecties onder "Wezens" in de Omnidex, met bovenin 3 knoppen (besluit Silvana 2026-12-22). */
export const OMNIDEX_IDS = ['vissen', 'insecten', 'zeekust'] as const;
export type OmnidexId = (typeof OMNIDEX_IDS)[number];

export type OmnidexCategoryKey = 'creatures' | 'plants' | 'dishes' | 'furniture' | 'clothing' | 'misc';

export interface OmnidexCategory {
  key: OmnidexCategoryKey;
  emoji: string;
  gradient: [string, string];
  /** Collecties waarvan de voortgang meetelt; leeg = komt binnenkort. */
  collections: readonly string[];
}

/**
 * Omnidex-overzicht: één app op Home met kaarten per categorie. Eigen indeling en emoji; geen
 * afbeeldingen uit het spel of andere apps. Kleding: van petitplanetdex.com (alleen feiten).
 */
export const OMNIDEX_CATEGORIES: OmnidexCategory[] = [
  { key: 'creatures', emoji: '🐟', gradient: ['#7ED9C0', '#8EC9FF'], collections: OMNIDEX_IDS },
  { key: 'plants', emoji: '🌻', gradient: ['#B5E08A', '#7ED9A6'], collections: ['gewassen'] },
  { key: 'dishes', emoji: '🍳', gradient: ['#FFD9A0', '#FFB38A'], collections: ['recepten'] },
  { key: 'furniture', emoji: '🛋️', gradient: ['#FFB0A0', '#FF8FA3'], collections: ['meubels'] },
  { key: 'clothing', emoji: '👗', gradient: ['#FFD36E', '#FFB38A'], collections: ['kleding'] },
  { key: 'misc', emoji: '🪵', gradient: ['#A8D4F0', '#A699FF'], collections: ['materialen'] },
];

/** Alle collecties die in de Omnidex zitten (die staan niet meer los op Home). */
export const OMNIDEX_COLLECTION_IDS = OMNIDEX_CATEGORIES.flatMap((c) => c.collections);

export function categoryHref(cat: OmnidexCategory): Href | null {
  if (cat.key === 'creatures') return '/omnidex/wezens';
  const id = cat.collections[0];
  return id ? { pathname: '/collectie/[id]', params: { id } } : null;
}

/** Link naar een collectie; wezens openen in de Omnidex met de juiste knop actief. */
export function collectionLink(id: string, item?: string): Href {
  if ((OMNIDEX_IDS as readonly string[]).includes(id))
    return { pathname: '/omnidex/wezens', params: item ? { tab: id, item } : { tab: id } };
  return { pathname: '/collectie/[id]', params: item ? { id, item } : { id } };
}
