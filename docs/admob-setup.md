# AdMob (advertenties voor niet-Premium)

Code: `src/constants/ads.ts`, `src/components/ad-banner.tsx` (web: geen banner).

1. AdMob → Apps → app toevoegen (Android én iOS apart).
2. Vervang in `app.json` bij de plugin `react-native-google-mobile-ads` de
   **test**-App-ID's (`ca-app-pub-3940256099942544~…`) door je eigen App-ID's.
3. Maak per platform een **banner**-advertentieblok en zet de ID's in
   `PRODUCTION_BANNER_AD_UNIT_ID` in `src/constants/ads.ts`.
4. `public/app-ads.txt` (zelfde AdMob-account als Heartopedia) moet bereikbaar zijn op het domein dat je in de stores als website opgeeft.

Tijdens ontwikkelen (`__DEV__`) gebruikt de app altijd Google's test-banner,
zodat je account niet geblokkeerd wordt. Op iOS vraagt de app eerst
ATT-toestemming (tekst in `app.json` → `expo-tracking-transparency`).
AdMob werkt alleen in een development/EAS-build, niet in Expo Go.
