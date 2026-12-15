import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { useEffect, useRef } from 'react';
import { Alert, Linking, Platform } from 'react-native';

import { storeUrl } from '@/constants/store';
import { useLanguage } from '@/hooks/use-language';
import { isNewerVersion, useRemoteContent } from '@/lib/remote-content';

/**
 * Update-popup (gratis, voor iedereen), zodat iedereen de juiste versie heeft:
 * 1. Nieuwe store-versie (`latestVersion` in remote-content.json): bij elke app-start een
 *    popup met "Bijwerken" (opent de store) en "Later", tot de app bijgewerkt is.
 * 2. Nieuwe `eas update` (zelfde store-versie): wordt op de achtergrond gedownload, daarna
 *    een popup "Nu herstarten".
 * Niet op web (daar is altijd de nieuwste versie geladen) en niet in development.
 */
export function UpdatePrompt() {
  const { t } = useLanguage();
  const remote = useRemoteContent();
  const shownStore = useRef(false);
  const checkedOta = useRef(false);

  // 1. Store-versie
  useEffect(() => {
    if (Platform.OS === 'web' || shownStore.current) return;
    const current = Constants.expoConfig?.version ?? '1.0.0';
    if (!isNewerVersion(remote.latestVersion, current)) return;
    shownStore.current = true;
    const url = storeUrl();
    const n = t.notifications;
    Alert.alert(n.promptTitle, n.promptBody(remote.latestVersion!), [
      { text: n.promptLater, style: 'cancel' },
      ...(url ? [{ text: n.promptNow, onPress: () => Linking.openURL(url).catch(() => {}) }] : []),
    ]);
  }, [remote.latestVersion, t]);

  // 2. Over-the-air update (eas update)
  useEffect(() => {
    if (Platform.OS === 'web' || __DEV__ || !Updates.isEnabled || checkedOta.current) return;
    checkedOta.current = true;
    (async () => {
      try {
        const check = await Updates.checkForUpdateAsync();
        if (!check.isAvailable) return;
        const result = await Updates.fetchUpdateAsync();
        if (!result.isNew) return;
        const n = t.notifications;
        Alert.alert(n.readyTitle, n.readyBody, [
          { text: n.promptLater, style: 'cancel' },
          { text: n.restart, onPress: () => Updates.reloadAsync().catch(() => {}) },
        ]);
      } catch {
        // Geen verbinding of updates uit: de volgende start probeert het opnieuw.
      }
    })();
  }, [t]);

  return null;
}
