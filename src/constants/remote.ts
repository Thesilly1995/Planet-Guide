/**
 * URL van `remote-content.json` (in de root van deze repo). De app haalt dit
 * bij opstarten op voor content die vaak wisselt — events, codes, een
 * mededeling — zodat daar geen nieuwe appversie/store-review voor nodig is.
 * Schema: zie docs/remote-content.md.
 *
 * Let op: raw.githubusercontent.com werkt alleen als de repo publiek is.
 * Bij een private repo: host het bestand ergens anders (bv. Vercel of een
 * publieke Gist) en zet die URL hier. `null` = alleen ingebakken standaard.
 */
export const REMOTE_CONTENT_URL: string | null =
  'https://raw.githubusercontent.com/thesilly1995/planet-guide/main/remote-content.json';
