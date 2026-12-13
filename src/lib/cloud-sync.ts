import { PROGRESS_TABLE, supabase } from '@/constants/supabase';
import { mergeProgress, normalizeProgress, type ProgressData, sameProgress } from '@/lib/progress-data';

/**
 * Synchroniseert lokale voortgang met de online kopie van deze gebruiker:
 * ophalen → samenvoegen (nieuwste wijziging per item wint) → terugschrijven
 * als er iets veranderd is. Geeft de samengevoegde voortgang terug.
 */
export async function syncProgress(userId: string, local: ProgressData): Promise<ProgressData> {
  const { data: row, error } = await supabase
    .from(PROGRESS_TABLE)
    .select('data')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw new Error(error.message);

  const remote = normalizeProgress(row?.data);
  const merged = mergeProgress(local, remote);

  if (!row || !sameProgress(merged, remote)) {
    const { error: upsertError } = await supabase
      .from(PROGRESS_TABLE)
      .upsert({ user_id: userId, data: merged, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    if (upsertError) throw new Error(upsertError.message);
  }
  return merged;
}
