/**
 * Extra ruimte onderaan scrollbare inhoud. De ruimte voor de advertentiebanner en de
 * systeem-navigatiebalk zit al in de Stack (`contentStyle.paddingBottom` in `_layout.tsx`),
 * nu elk scherm een Stack-scherm is (geen tabbalk meer, besluit 2026-12-20).
 */
export function useBottomSpace(): number {
  return 24;
}
