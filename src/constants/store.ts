import { Platform } from 'react-native';

/** Package-naam / bundle id (zie app.json) — bewust nooit gewijzigd. */
const ANDROID_PACKAGE = 'com.thesilly1995.petitplanetguide';
/**
 * App Store-id (alleen cijfers, uit App Store Connect → App-informatie → Apple ID).
 * Invullen zodra de app in App Store Connect is aangemaakt; tot die tijd toont de
 * update-popup op iOS alleen "Later".
 */
const IOS_APP_STORE_ID = '';

/** Link naar de app in de store van dit toestel, of null als die (nog) onbekend is. */
export function storeUrl(): string | null {
  if (Platform.OS === 'android') return `https://play.google.com/store/apps/details?id=${ANDROID_PACKAGE}`;
  if (Platform.OS === 'ios' && IOS_APP_STORE_ID) return `https://apps.apple.com/app/id${IOS_APP_STORE_ID}`;
  return null;
}

/** Store-links voor de webversie: daar kan geen Premium, dus we sturen bezoekers naar de app. */
export const ANDROID_STORE_URL = `https://play.google.com/store/apps/details?id=${ANDROID_PACKAGE}`;
export const IOS_STORE_URL: string | null = IOS_APP_STORE_ID ? `https://apps.apple.com/app/id${IOS_APP_STORE_ID}` : null;
