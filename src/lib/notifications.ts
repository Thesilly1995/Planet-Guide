import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as BackgroundTask from 'expo-background-task';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';

import { NOTIFY_ASKED_KEY, NOTIFY_SETTINGS_KEY, NOTIFY_STATE_KEY } from '@/constants/storage';
import { type Language, STRINGS } from '@/i18n/strings';
import { NEIGHBOURS } from '@/data/neighbours';
import { tr } from '@/lib/localize';
import { fetchRemote, isCodeActive, isNewerVersion, type RemoteContent } from '@/lib/remote-content';

/**
 * Meldingen — alles lokaal op het toestel, zonder pushserver:
 * - Een achtergrondtaak haalt een paar keer per dag remote-content.json op en meldt
 *   nieuwe codes, een nieuwe app-versie (`latestVersion`) en events die net begonnen zijn.
 * - De start van bekende, toekomstige events wordt vooraf ingepland (op de starttijd).
 * - De wekelijkse Cloud Save-herinnering is een herhalende lokale melding (Premium).
 * - Verjaardagen van buren: één jaarlijks herhalende lokale melding per buur (Premium).
 * De melding voor een nieuwe app-versie is gratis en staat altijd aan (besluit Silvana,
 * 2026-12-15); codes, verjaardagen van buren en de Cloud Save-herinnering zijn Premium.
 */
export const notificationsSupported = true;

export interface NotifySettings {
  /** Wordt genegeerd: updatemeldingen staan altijd aan (gratis). Bewaard voor oude instellingen. */
  updates: boolean;
  codes: boolean;
  events: boolean;
  cloudReminder: boolean;
  /** Premium: melding op de verjaardag van een buur (jaarlijks, 9:00). */
  birthdays: boolean;
}
export const DEFAULT_NOTIFY: NotifySettings = { updates: false, codes: false, events: false, cloudReminder: false, birthdays: false };

/** Wat al gemeld/gezien is, zodat elke code/event/versie maar één keer gemeld wordt. */
interface NotifyState {
  language: Language;
  premium: boolean;
  seenCodes: string[] | null; // null = nog nooit gekeken (dan niets melden, alleen onthouden)
  seenEvents: string[];
  notifiedVersion: string | null;
}
const DEFAULT_STATE: NotifyState = { language: 'en', premium: false, seenCodes: null, seenEvents: [], notifiedVersion: null };

const TASK = 'petitplanet-remote-check';
const REMINDER_ID = 'cloud-reminder';
const EVENT_PREFIX = 'event-';
const BIRTHDAY_PREFIX = 'bday-';
/** Verjaardagsmelding om 9:00 (lokale tijd). */
const BIRTHDAY_HOUR = 9;
const CHANNEL = 'default';
/** Wekelijkse herinnering: zondag (1) om 18:00. */
const REMINDER = { weekday: 1, hour: 18, minute: 0 };

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldPlaySound: false, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
});

async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}

export const loadNotifySettings = () => readJson(NOTIFY_SETTINGS_KEY, DEFAULT_NOTIFY);
export const saveNotifySettings = (s: NotifySettings) => AsyncStorage.setItem(NOTIFY_SETTINGS_KEY, JSON.stringify(s)).catch(() => {});
const loadState = () => readJson(NOTIFY_STATE_KEY, DEFAULT_STATE);
const saveState = (s: NotifyState) => AsyncStorage.setItem(NOTIFY_STATE_KEY, JSON.stringify(s)).catch(() => {});

/**
 * Vraagt bij de eerste start één keer om toestemming voor meldingen, zodat ook gratis
 * gebruikers de updatemelding krijgen. Daarna niet meer opdringen (de gebruiker kan het
 * later via de meldingspagina of de telefooninstellingen alsnog aanzetten).
 */
export async function askNotifyPermissionOnce() {
  if (await AsyncStorage.getItem(NOTIFY_ASKED_KEY)) return;
  await AsyncStorage.setItem(NOTIFY_ASKED_KEY, '1');
  await requestNotifyPermission();
}

/** Vraagt (zo nodig) toestemming. False = de gebruiker heeft meldingen voor de app uitgezet. */
export async function requestNotifyPermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Petit Pocket',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

async function hasPermission() {
  try {
    return (await Notifications.getPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

function present(title: string, body: string) {
  return Notifications.scheduleNotificationAsync({
    content: { title, body },
    trigger: Platform.OS === 'android' ? { channelId: CHANNEL } : null,
  });
}

/** Plant per buur een jaarlijkse verjaardagsmelding in, of ruimt ze op als ze uit staan. */
async function scheduleBirthdays(enabled: boolean, lang: Language) {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const n of scheduled) {
    if (n.identifier.startsWith(BIRTHDAY_PREFIX)) await Notifications.cancelScheduledNotificationAsync(n.identifier);
  }
  if (!enabled) return;
  const t = STRINGS[lang].notifications;
  for (const nb of NEIGHBOURS) {
    const [month, day] = nb.birthday;
    await Notifications.scheduleNotificationAsync({
      identifier: BIRTHDAY_PREFIX + nb.id,
      content: { title: t.birthdayTitle(nb.name), body: t.birthdayBody },
      // Maand telt vanaf 0 (zoals JavaScript Date).
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.YEARLY,
        month: month - 1,
        day,
        hour: BIRTHDAY_HOUR,
        minute: 0,
        channelId: CHANNEL,
      },
    });
  }
}

/** Plant de start van toekomstige events in (en ruimt verouderde in). */
async function scheduleEventStarts(remote: RemoteContent, enabled: boolean, lang: Language) {
  const t = STRINGS[lang].notifications;
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const wanted = new Map<string, Date>();
  if (enabled) {
    for (const e of remote.events) {
      const start = e.start ? new Date(e.start) : null;
      if (start && start.getTime() > Date.now()) wanted.set(EVENT_PREFIX + e.id, start);
    }
  }
  for (const n of scheduled) {
    if (n.identifier.startsWith(EVENT_PREFIX) && !wanted.has(n.identifier)) {
      await Notifications.cancelScheduledNotificationAsync(n.identifier);
    }
  }
  const already = new Set(scheduled.map((n) => n.identifier));
  for (const [id, date] of wanted) {
    if (already.has(id)) continue;
    const e = remote.events.find((x) => EVENT_PREFIX + x.id === id)!;
    await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: { title: t.eventTitle(`${e.emoji ? `${e.emoji} ` : ''}${tr(e.title, lang)}`), body: tr(e.description, lang) || t.eventBody },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL },
    });
  }
}

/**
 * Vergelijkt remote-content met wat al gezien is. `notify` = false (app staat open): alles
 * alleen als gezien markeren — de gebruiker ziet het dan al op Home.
 */
async function checkRemote(remote: RemoteContent, notify: boolean) {
  const state = await loadState();
  // Codes/events zijn Premium: zonder Premium alleen als gezien markeren. Updates altijd.
  // Event-meldingen zijn weggehaald (besluit Silvana 2026-12-15): `events` staat altijd uit.
  const settings = { ...(state.premium ? await loadNotifySettings() : DEFAULT_NOTIFY), events: false };
  const lang = state.language;
  const t = STRINGS[lang].notifications;
  const canNotify = notify && (await hasPermission());

  const activeCodes = remote.codes.filter((c) => isCodeActive(c)).map((c) => c.code);
  if (state.seenCodes !== null) {
    const fresh = activeCodes.filter((c) => !state.seenCodes!.includes(c));
    if (fresh.length > 0 && canNotify && settings.codes) {
      await present(fresh.length === 1 ? t.newCode(fresh[0]) : t.newCodes(fresh.length), t.codeBody);
    }
  }
  state.seenCodes = Array.from(new Set([...(state.seenCodes ?? []), ...activeCodes]));

  // Events die al begonnen zijn maar die we nog niet kenden (dus niet vooraf ingepland waren).
  const now = Date.now();
  for (const e of remote.events) {
    const started = !e.start || new Date(e.start).getTime() <= now;
    const ended = e.end && new Date(e.end).getTime() < now;
    if (state.seenEvents.includes(e.id)) continue;
    if (started && !ended && canNotify && settings.events) {
      await present(t.eventTitle(`${e.emoji ? `${e.emoji} ` : ''}${tr(e.title, lang)}`), tr(e.description, lang) || t.eventBody);
    }
    state.seenEvents.push(e.id);
  }

  const current = Constants.expoConfig?.version ?? '1.0.0';
  if (isNewerVersion(remote.latestVersion, current) && state.notifiedVersion !== remote.latestVersion) {
    // Altijd (ook zonder Premium): iedereen moet de juiste versie hebben.
    if (canNotify) await present(t.updateTitle, t.updateBody(remote.latestVersion!));
    if (notify) state.notifiedVersion = remote.latestVersion ?? null;
  }

  await saveState(state);
  await scheduleEventStarts(remote, settings.events && (await hasPermission()), lang);
}

TaskManager.defineTask(TASK, async () => {
  try {
    const remote = await fetchRemote();
    if (remote) await checkRemote(remote, true);
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

/**
 * Brengt alles in lijn met de instellingen (alleen met Premium): achtergrondtaak aan/uit, wekelijkse herinnering, event-starts inplannen, en huidige codes/events als gezien markeren.
 */
export async function applyNotifications(opts: {
  settings: NotifySettings;
  premium: boolean;
  language: Language;
  remote: RemoteContent | null;
}) {
  const { premium, language, remote } = opts;
  // Codes/events/herinnering zijn Premium: zonder Premium staan die uit (instellingen blijven bewaard).
  // Event-meldingen zijn weggehaald (besluit Silvana 2026-12-15): `events` staat altijd uit.
  const settings = { ...(premium ? opts.settings : DEFAULT_NOTIFY), events: false };
  const state = await loadState();
  await saveState({ ...state, language, premium });
  const permitted = await hasPermission();

  // De achtergrondtaak draait altijd (met toestemming): updatemeldingen zijn gratis en altijd aan.
  const needsTask = permitted;
  const registered = await TaskManager.isTaskRegisteredAsync(TASK);
  if (needsTask && !registered) await BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 6 * 60 });
  if (!needsTask && registered) await BackgroundTask.unregisterTaskAsync(TASK);

  await Notifications.cancelScheduledNotificationAsync(REMINDER_ID);
  if (permitted && settings.cloudReminder) {
    const t = STRINGS[language].notifications;
    await Notifications.scheduleNotificationAsync({
      identifier: REMINDER_ID,
      content: { title: t.reminderTitle, body: t.reminderBody },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, ...REMINDER, channelId: CHANNEL },
    });
  }
  await scheduleBirthdays(permitted && settings.birthdays, language);

  if (remote) await checkRemote(remote, false);
}
