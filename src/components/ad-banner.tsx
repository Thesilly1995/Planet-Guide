import { View } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';

import { getBannerAdUnitId } from '@/constants/ads';
import { usePremium } from '@/hooks/use-premium';

/**
 * AdMob-banner onderaan voor niet-Premium gebruikers (native module: werkt in
 * een dev-build/EAS-build, niet in Expo Go). Staat tussen de schermen en de onderbalk (`_layout.tsx`).
 */
export function AdBanner() {
  const { premium } = usePremium();
  if (premium) return null;
  return (
    <View style={{ alignItems: 'center' }}>
      <BannerAd unitId={getBannerAdUnitId()} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} />
    </View>
  );
}
