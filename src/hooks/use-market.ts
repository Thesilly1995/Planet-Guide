import { useCallback, useEffect, useState } from 'react';

import { isSupabaseConfigured } from '@/constants/supabase';
import { useServer } from '@/hooks/use-server';
import { fetchMarket, type MarketShare, rankCrops } from '@/lib/market';

/** Gedeelde Greenmarket-prijzen voor de server van de speler (Home-balkje en Greenmarket-scherm). */
export function useMarket() {
  const { server } = useServer();
  const [shares, setShares] = useState<MarketShare[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const refresh = useCallback(async () => {
    if (!isSupabaseConfigured || !server) return;
    setLoading(true);
    setError(false);
    try {
      setShares(await fetchMarket(server));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [server]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { server, shares, rankings: rankCrops(shares), loading, error, refresh, configured: isSupabaseConfigured };
}
