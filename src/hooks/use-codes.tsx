import { useProgress } from '@/hooks/use-progress';
import { isCodeActive, useRemoteContent } from '@/lib/remote-content';

/** Afgevinkte (ingewisselde) codes staan in de voortgang onder sleutel `codes` → ook via Cloud Save. */
const CODES_KEY = 'codes';

/** Actieve codes (nog niet ingewisselde bovenaan) + afvinken. Gedeeld door Home en het Codes-scherm. */
export function useCodes() {
  const remote = useRemoteContent();
  const { getStatus, setStatus } = useProgress();
  const isRedeemed = (code: string) => getStatus(CODES_KEY, code) > 0;
  const toggleRedeemed = (code: string) => setStatus(CODES_KEY, code, isRedeemed(code) ? 0 : 1);
  const codes = remote.codes.filter((c) => isCodeActive(c)).sort((a, b) => Number(isRedeemed(a.code)) - Number(isRedeemed(b.code)));
  const open = codes.filter((c) => !isRedeemed(c.code)).length;
  return { codes, open, isRedeemed, toggleRedeemed };
}
