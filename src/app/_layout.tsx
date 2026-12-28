import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-url-polyfill/auto';

import { AdBanner } from '@/components/ad-banner';
import { BottomNav } from '@/components/bottom-nav';
import { ServerWelcome } from '@/components/server-welcome';
import { UpdatePrompt } from '@/components/update-prompt';
import { initializeAdsIfNeeded } from '@/constants/ads';
import { useColors } from '@/constants/colors';
import { initializePurchasesIfNeeded } from '@/constants/purchases';
import { AuthProvider } from '@/hooks/use-auth';
import { LanguageProvider } from '@/hooks/use-language';
import { NotificationsProvider } from '@/hooks/use-notifications';
import { PremiumProvider } from '@/hooks/use-premium';
import { ProgressProvider, useProgress } from '@/hooks/use-progress';
import { ServerProvider, useServer } from '@/hooks/use-server';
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
          <ServerProvider>
            <PremiumProvider>
              <AuthProvider>
                <ProgressProvider>
                  <NotificationsProvider>
                    <AppContent />
                  </NotificationsProvider>
                </ProgressProvider>
              </AuthProvider>
            </PremiumProvider>
          </ServerProvider>
        </LanguageProvider>
      </ThemePreferenceProvider>
    </GestureHandlerRootView>
  );
}

function AppContent() {
  const { scheme } = useThemePreference();
  const colors = useColors();
  const { loaded } = useProgress();
  const { server, loaded: serverLoaded } = useServer();

  // Splash pas weg als de lokale voortgang en de serverkeuze geladen zijn (anders flitsen lege vinkjes of het keuzescherm).
  useEffect(() => {
    if (loaded && serverLoaded) SplashScreen.hideAsync().catch(() => {});
  }, [loaded, serverLoaded]);

  // Op web de rest van de pagina (naast de gecentreerde app) ook in themakleur.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    document.documentElement.style.backgroundColor = colors.bg;
    document.body.style.backgroundColor = colors.bg;
  }, [colors.bg]);

  // Schermen, advertentiebanner en onderbalk staan onder elkaar; de onderbalk houdt rekening met de systeembalk.
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;

  return (
    <ThemeProvider value={{ ...base, colors: { ...base.colors, background: colors.bg } }}>
      <View style={styles.wrapper}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="profiel" />
          <Stack.Screen name="zoeken" />
          <Stack.Screen name="collectie/[id]" />
          <Stack.Screen name="omnidex/index" />
          <Stack.Screen name="omnidex/wezens" />
          <Stack.Screen name="account" />
          <Stack.Screen name="premium" />
          <Stack.Screen name="privacy" />
          <Stack.Screen name="kweken" />
          <Stack.Screen name="codes" />
          <Stack.Screen name="markt" />
          <Stack.Screen name="handel" />
          <Stack.Screen name="buren" />
          <Stack.Screen name="feedback" />
          <Stack.Screen name="meldingen" />
        </Stack>
        <AdBanner />
        <BottomNav />
        <UpdatePrompt />
        {/* Eerste start: eerst de server kiezen (besluit Silvana 2026-12-21). */}
        {serverLoaded && !server ? <ServerWelcome /> : null}
      </View>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  // Op web niet uitrekken over het hele (brede) browservenster.
  wrapper: Platform.OS === 'web' ? { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center' } : { flex: 1 },
});
