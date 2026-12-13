/**
 * URL van `remote-content.json` (in de root van deze repo). De app haalt dit
 * bij opstarten op voor content die vaak wisselt — events, codes, een
 * mededeling — zodat daar geen nieuwe appversie/store-review voor nodig is.
 * Schema: zie docs/remote-content.md.
 *
 * Werkt via raw.githubusercontent.com zolang de repo publiek is (wordt de
 * repo privé: host het bestand elders en zet die URL hier). `null` = alleen
 * ingebakken standaard.
 */
export const REMOTE_CONTENT_URL: string | null =
  'https://raw.githubusercontent.com/Thesilly1995/Planet-Guide/main/remote-content.json';
