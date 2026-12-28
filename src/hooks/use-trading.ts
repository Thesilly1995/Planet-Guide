import { useCallback, useEffect, useState } from 'react';

import { isSupabaseConfigured } from '@/constants/supabase';
import { useServer } from '@/hooks/use-server';
import { fetchRacks, type Rack } from '@/lib/trading';

/** Gedeelde rekjes (Handel) voor de server van de speler. */
export function useTrading() {
  const { server } = useServer();
  const [racks, setRacks] = useState<Rack[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const refresh = useCallback(async () => {
    if (!isSupabaseConfigured || !server) return;
    setLoading(true);
    setError(false);
    try {
      setRacks(await fetchRacks(server));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [server]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { server, racks, loading, error, refresh, configured: isSupabaseConfigured };
}
