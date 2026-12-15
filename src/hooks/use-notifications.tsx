import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from 'react';

import { useLanguage } from '@/hooks/use-language';
import { usePremium } from '@/hooks/use-premium';
import {
  applyNotifications,
  askNotifyPermissionOnce,
  DEFAULT_NOTIFY,
  loadNotifySettings,
  notificationsSupported,
  type NotifySettings,
  requestNotifyPermission,
  saveNotifySettings,
} from '@/lib/notifications';
import { useRemoteContent } from '@/lib/remote-content';

interface NotificationsContextValue {
  supported: boolean;
  settings: NotifySettings;
  /** Zet een soort melding aan/uit. Geeft false terug als de telefoon geen toestemming geeft. */
  setSetting: (key: keyof NotifySettings, value: boolean) => Promise<boolean>;
}

const NotificationsContext = createContext<NotificationsContextValue>({
  supported: false,
  settings: DEFAULT_NOTIFY,
  setSetting: async () => false,
});

/** Laadt de meldingsinstellingen en houdt de ingeplande meldingen/achtergrondtaak up-to-date. */
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { premium } = usePremium();
  const { language } = useLanguage();
  const remote = useRemoteContent();
  const [settings, setSettings] = useState<NotifySettings>(DEFAULT_NOTIFY);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!notificationsSupported) return;
    loadNotifySettings().then((s) => {
      setSettings(s);
      setLoaded(true);
    });
  }, []);

  // Eerste start: één keer om toestemming vragen (voor de gratis updatemelding), daarna alles inplannen.
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    if (!notificationsSupported) return;
    askNotifyPermissionOnce()
      .catch(() => {})
      .finally(() => setAsked(true));
  }, []);

  useEffect(() => {
    if (!notificationsSupported || !loaded || !asked) return;
    applyNotifications({ settings, premium, language, remote: remote.updatedAt ? remote : null }).catch(() => {});
  }, [settings, premium, language, remote, loaded, asked]);

  const setSetting = useCallback(async (key: keyof NotifySettings, value: boolean) => {
    if (value && !(await requestNotifyPermission())) return false;
    setSettings((prev) => {
      const next = { ...prev, [key]: value };
      saveNotifySettings(next);
      return next;
    });
    return true;
  }, []);

  return (
    <NotificationsContext.Provider value={{ supported: notificationsSupported, settings, setSetting }}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  return useContext(NotificationsContext);
}
