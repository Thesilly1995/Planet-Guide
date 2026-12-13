import { Platform } from 'react-native';

/** Schatting van de hoogte van de native tabbalk (geen API om die exact op te vragen). */
export const TAB_BAR_HEIGHT = Platform.select({ ios: 50, android: 80 }) ?? 0;

const TAB_PATHS = new Set(['/', '/collecties', '/vignettes', '/recepten', '/profiel']);

export function isTabPath(pathname: string): boolean {
  return TAB_PATHS.has(pathname);
}
