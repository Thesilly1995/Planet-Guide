import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';

import { SERVER_KEY } from '@/constants/storage';

/** Servers van Petit Planet (besluit Silvana 2026-12-21). */
export const SERVERS = ['america', 'europe', 'asia', 'tw-hk-mo'] as const;
export type Server = (typeof SERVERS)[number];

interface ServerContextValue {
  /** null = nog niet gekozen (dan toont de app eerst het keuzescherm). */
  server: Server | null;
  loaded: boolean;
  setServer: (server: Server) => void;
}

const ServerContext = createContext<ServerContextValue>({ server: null, loaded: false, setServer: () => {} });

/** Onthoudt op welke server de speler zit (alleen op dit toestel). */
export function ServerProvider({ children }: { children: ReactNode }) {
  const [server, setServerState] = useState<Server | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(SERVER_KEY)
      .then((stored) => {
        if (stored && (SERVERS as readonly string[]).includes(stored)) setServerState(stored as Server);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const setServer = (next: Server) => {
    setServerState(next);
    AsyncStorage.setItem(SERVER_KEY, next).catch(() => {});
  };

  return <ServerContext.Provider value={{ server, loaded, setServer }}>{children}</ServerContext.Provider>;
}

export function useServer() {
  return useContext(ServerContext);
}
