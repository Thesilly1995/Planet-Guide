import { View } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getBannerAdUnitId } from '@/constants/ads';
import { usePremium } from '@/hooks/use-premium';

/**
 * AdMob-banner onderaan voor niet-Premium gebruikers (native module: werkt in
 * een dev-build/EAS-build, niet in Expo Go). Er is geen tabbalk meer (besluit 2026-12-20).
 */
export function AdBanner() {
  const { premium } = usePremium();
  const insets = useSafeAreaInsets();
  if (premium) return null;
  const bottom = insets.bottom;
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom, alignItems: 'center' }}>
      <BannerAd unitId={getBannerAdUnitId()} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} />
    </View>
  );
}
