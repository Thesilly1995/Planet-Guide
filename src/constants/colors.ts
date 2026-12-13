import { useThemePreference } from '@/hooks/use-theme-preference';

/**
 * Kleurenpalet van Petit Planet Gids: zacht "kosmisch" — lavendel, perzik,
 * mint en een diepe nachtblauwe donkere modus. Gebruik in componenten altijd
 * `useColors()` zodat licht/donker automatisch klopt.
 */
const light = {
  bg: '#F4F1FB',
  card: '#FFFFFF',
  surfaceSoft: '#F8F6FD',
  iconBg: '#EEEAFB',
  line: '#E3DEF3',
  ink: '#2E2A4F',
  inkSoft: '#77729A',
  accent: '#8C7BFF',
  accentDark: '#6B58E8',
  peach: '#FFB38A',
  mint: '#5CCBAF',
  sun: '#FFD36E',
  sky: '#8EC9FF',
  danger: '#E5566B',
  noteBg: '#FFF8EC',
  noteBorder: '#F8E2B8',
  noteText: '#8A6A1E',
  doneBg: '#EAF8F3',
  doneBorder: '#BFE9DB',
} as const;

const dark = {
  bg: '#15132A',
  card: '#211E3D',
  surfaceSoft: '#29254A',
  iconBg: '#2D2954',
  line: '#353058',
  ink: '#EEEBFF',
  inkSoft: '#A9A3CF',
  accent: '#A699FF',
  accentDark: '#BDB3FF',
  peach: '#FFB38A',
  mint: '#6FD9BE',
  sun: '#FFD36E',
  sky: '#8EC9FF',
  danger: '#FF7A8C',
  noteBg: '#2F2A1C',
  noteBorder: '#4C4226',
  noteText: '#E8C468',
  doneBg: '#1B3530',
  doneBorder: '#2B5A4E',
} as const satisfies Record<keyof typeof light, string>;

export type ThemeColors = Record<keyof typeof light, string>;

export function useColors(): ThemeColors {
  const { scheme } = useThemePreference();
  return scheme === 'dark' ? dark : light;
}

/** Hoogte van de AdMob-banner (anchored adaptive) incl. wat marge. */
export const AD_BANNER_HEIGHT = 60;
