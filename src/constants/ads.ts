import { Platform } from 'react-native';
import { getTrackingPermissionsAsync, requestTrackingPermissionsAsync } from 'expo-tracking-transparency';
import mobileAds, { TestIds } from 'react-native-google-mobile-ads';

/**
 * Vul hier de echte banner-ad-unit-ID's in zodra ze in de AdMob-console zijn
 * aangemaakt (los per platform), zie docs/admob-setup.md. Zolang een ID `null` is,
 * valt die kant terug op Google's test-ID.
 * Nooit eigen echte ID's tonen tijdens ontwikkelen/testen (__DEV__), dat kan
 * een AdMob-account door "invalid traffic" laten blokkeren.
 */
const PRODUCTION_BANNER_AD_UNIT_ID: { android: string | null; ios: string | null } = {
  android: null,
  ios: null,
};

export function getBannerAdUnitId(): string {
  if (__DEV__) return TestIds.BANNER;
  const id = Platform.OS === 'ios' ? PRODUCTION_BANNER_AD_UNIT_ID.ios : PRODUCTION_BANNER_AD_UNIT_ID.android;
  return id ?? TestIds.BANNER;
}

/**
 * Eenmalig aanroepen bij app-start (native only, zie _layout.tsx + ads.web.ts).
 * Op iOS eerst (indien nog niet gevraagd) om ATT-toestemming vragen — AdMob
 * valt vanzelf terug op niet-gepersonaliseerde advertenties als dit geweigerd
 * of nog niet beantwoord is.
 */
export async function initializeAdsIfNeeded() {
  if (Platform.OS === 'ios') {
    const { status } = await getTrackingPermissionsAsync();
    if (status === 'undetermined') await requestTrackingPermissionsAsync();
  }
  mobileAds().initialize();
}
