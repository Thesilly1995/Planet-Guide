import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import 'react-native-url-polyfill/auto';

import { AdBanner } from '@/components/ad-banner';
import { UpdatePrompt } from '@/components/update-prompt';
import { initializeAdsIfNeeded } from '@/constants/ads';
import { AD_BANNER_HEIGHT, useColors } from '@/constants/colors';
import { initializePurchasesIfNeeded } from '@/constants/purchases';
import { AuthProvider } from '@/hooks/use-auth';
import { LanguageProvider } from '@/hooks/use-language';
import { NotificationsProvider } from '@/hooks/use-notifications';
import { PremiumProvider, usePremium } from '@/hooks/use-premium';
import { ProgressProvider, useProgress } from '@/hooks/use-progress';
import { ThemePreferenceProvider, useThemePreference } from '@/hooks/use-theme-preference';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  useEffect(() => {
    initializeAdsIfNeeded();
    initializePurchasesIfNeeded();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemePreferenceProvider>
        <LanguageProvider>
          <PremiumProvider>
            <AuthProvider>
              <ProgressProvider>
                <NotificationsProvider>
                  <AppContent />
                </NotificationsProvider>
              </ProgressProvider>
            </AuthProvider>
          </PremiumProvider>
        </LanguageProvider>
      </ThemePreferenceProvider>
    </GestureHandlerRootView>
  );
}

function AppContent() {
  const { scheme } = useThemePreference();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { premium } = usePremium();
  const { loaded } = useProgress();

  // Splash pas weg als de lokale voortgang geladen is (anders flitsen lege vinkjes).
  useEffect(() => {
    if (loaded) SplashScreen.hideAsync().catch(() => {});
  }, [loaded]);

  // Op web de rest van de pagina (naast de gecentreerde app) ook in themakleur.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    document.documentElement.style.backgroundColor = colors.bg;
    document.body.style.backgroundColor = colors.bg;
  }, [colors.bg]);

  // Schermen buiten de tabs: ruimte voor systeem-navigatiebalk + zwevende advertentie.
  const contentPadding = Platform.OS === 'web' ? 0 : insets.bottom + (premium ? 0 : AD_BANNER_HEIGHT);
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;

  return (
    <ThemeProvider value={{ ...base, colors: { ...base.colors, background: colors.bg } }}>
      <View style={styles.wrapper}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { paddingBottom: contentPadding, backgroundColor: colors.bg } }}>
          <Stack.Screen name="(tabs)" options={{ contentStyle: { paddingBottom: 0 } }} />
          <Stack.Screen name="collectie/[id]" />
          <Stack.Screen name="account" />
          <Stack.Screen name="premium" />
          <Stack.Screen name="privacy" />
          <Stack.Screen name="kweken" />
          <Stack.Screen name="codes" />
          <Stack.Screen name="buren" />
          <Stack.Screen name="feedback" />
          <Stack.Screen name="meldingen" />
        </Stack>
        <AdBanner />
        <UpdatePrompt />
      </View>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  // Op web niet uitrekken over het hele (brede) browservenster.
  wrapper: Platform.OS === 'web' ? { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center' } : { flex: 1 },
});
