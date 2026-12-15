import type { Language } from '@/i18n/strings';
import type { RemoteContent } from '@/lib/remote-content';

/** Web: geen meldingen (de instellingen worden op web niet getoond). */
export const notificationsSupported = false;

export interface NotifySettings {
  updates: boolean;
  codes: boolean;
  events: boolean;
  cloudReminder: boolean;
  /** Premium: melding op de verjaardag van een buur (jaarlijks, 9:00). */
  birthdays: boolean;
}
export const DEFAULT_NOTIFY: NotifySettings = { updates: false, codes: false, events: false, cloudReminder: false, birthdays: false };

export async function loadNotifySettings(): Promise<NotifySettings> {
  return DEFAULT_NOTIFY;
}
export async function saveNotifySettings(_s: NotifySettings) {}
export async function askNotifyPermissionOnce() {}
export async function requestNotifyPermission(): Promise<boolean> {
  return false;
}
export async function applyNotifications(_opts: {
  settings: NotifySettings;
  premium: boolean;
  language: Language;
  remote: RemoteContent | null;
}) {}
