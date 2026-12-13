import { Platform } from 'react-native';

import { AD_BANNER_HEIGHT } from '@/constants/colors';
import { usePremium } from '@/hooks/use-premium';

/**
 * Extra ruimte onderaan scrollbare inhoud op tab-schermen, zodat de
 * zwevende advertentiebanner de laatste items niet afdekt.
 */
export function useBottomSpace(): number {
  const { premium } = usePremium();
  if (Platform.OS === 'web' || premium) return 24;
  return AD_BANNER_HEIGHT + 24;
}
