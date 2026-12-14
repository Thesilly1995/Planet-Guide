import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

import { REMOTE_CONTENT_URL } from '@/constants/remote';
import { REMOTE_CACHE_KEY } from '@/constants/storage';
import type { Localized } from '@/lib/localize';

const FETCH_TIMEOUT_MS = 8000;

export interface RemoteEvent {
  id: string;
  emoji?: string;
  title: Localized;
  description?: Localized;
  /** ISO-datum/tijd; event telt als actief tussen start en end. */
  start?: string | null;
  end?: string | null;
}

export interface RemoteCode {
  code: string;
  /** Beloning; mag ontbreken als die onbekend is. */
  reward?: Localized | null;
  /** ISO-datum; na deze dag wordt de code niet meer getoond. `null` = onbekend. */
  expires?: string | null;
}

export interface RemoteContent {
  updatedAt?: string;
  announcement?: Localized | null;
  events: RemoteEvent[];
  codes: RemoteCode[];
}

/** Ingebakken standaard (als er nog nooit iets opgehaald kon worden). */
const FALLBACK: RemoteContent = { announcement: null, events: [], codes: [] };

function normalize(raw: unknown): RemoteContent {
  const obj = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<RemoteContent>;
  return {
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : undefined,
    announcement: obj.announcement && typeof obj.announcement === 'object' ? obj.announcement : null,
    events: Array.isArray(obj.events) ? obj.events.filter((e) => e && typeof e.id === 'string' && e.title) : [],
    codes: Array.isArray(obj.codes) ? obj.codes.filter((c) => c && typeof c.code === 'string') : [],
  };
}

let memoryCache: RemoteContent | null = null;
let inflight: Promise<RemoteContent | null> | null = null;

async function fetchRemote(): Promise<RemoteContent | null> {
  if (!REMOTE_CONTENT_URL) return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    // Cache-buster: raw.githubusercontent.com cachet ~5 min.
    const res = await fetch(`${REMOTE_CONTENT_URL}?t=${Math.floor(Date.now() / 60000)}`, { signal: controller.signal });
    if (!res.ok) return null;
    const content = normalize(await res.json());
    AsyncStorage.setItem(REMOTE_CACHE_KEY, JSON.stringify(content)).catch(() => {});
    return content;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Geeft meteen de gecachte versie (laatst opgehaald), en ververst op de
 * achtergrond. Werkt offline gewoon door met de cache/fallback.
 */
export function useRemoteContent(): RemoteContent {
  const [content, setContent] = useState<RemoteContent>(memoryCache ?? FALLBACK);

  useEffect(() => {
    let active = true;
    if (!memoryCache) {
      AsyncStorage.getItem(REMOTE_CACHE_KEY)
        .then((raw) => {
          if (raw && active && !memoryCache) setContent(normalize(JSON.parse(raw)));
        })
        .catch(() => {});
    }
    inflight ??= fetchRemote().finally(() => {
      inflight = null;
    });
    inflight.then((fresh) => {
      if (!fresh) return;
      memoryCache = fresh;
      if (active) setContent(fresh);
    });
    return () => {
      active = false;
    };
  }, []);

  return content;
}

export function isEventActive(event: RemoteEvent, now = new Date()): boolean {
  if (event.start && new Date(event.start) > now) return false;
  if (event.end && new Date(event.end) < now) return false;
  return true;
}

export function isCodeActive(code: RemoteCode, now = new Date()): boolean {
  if (!code.expires) return true;
  // Geldig t/m de hele vervaldag.
  const end = new Date(code.expires);
  end.setHours(23, 59, 59, 999);
  return end >= now;
}
