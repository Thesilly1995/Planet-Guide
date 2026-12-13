import { usePathname } from 'expo-router';
import { View } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getBannerAdUnitId } from '@/constants/ads';
import { isTabPath, TAB_BAR_HEIGHT } from '@/constants/layout';
import { usePremium } from '@/hooks/use-premium';

/**
 * AdMob-banner onderaan voor niet-Premium gebruikers (native module: werkt in
 * een dev-build/EAS-build, niet in Expo Go). Op tab-schermen schuift hij
 * boven de tabbalk, anders zou hij die afdekken.
 */
export function AdBanner() {
  const { premium } = usePremium();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  if (premium) return null;
  const bottom = insets.bottom + (isTabPath(pathname) ? TAB_BAR_HEIGHT : 0);
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom, alignItems: 'center' }}>
      <BannerAd unitId={getBannerAdUnitId()} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} />
    </View>
  );
}
