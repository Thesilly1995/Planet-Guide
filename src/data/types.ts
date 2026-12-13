import type { ImageSourcePropType } from 'react-native';

import type { Strings } from '@/i18n/strings';
import type { Localized } from '@/lib/localize';

/** Statuslabels komen uit `strings.statuses` — zo zijn ze automatisch vertaald. */
export type StatusKey = keyof Strings['statuses'];

export interface CollectionItem {
  /** Stabiele, unieke id binnen de collectie (bv. "goudvis"). Nooit wijzigen na release: voortgang hangt eraan. */
  id: string;
  name: Localized;
  /** Sleutel van de sub-tab waar dit item onder valt (zie `CollectionDef.subTabs`). */
  sub?: string;
  /** Lokaal plaatje (`require(...)`) of een URL. */
  image?: ImageSourcePropType | string;
  /** Fallback als er (nog) geen plaatje is. */
  emoji?: string;
  /** Vrije info-regels in het detailvenster (bv. locatie, seizoen, prijs). */
  details?: { label: Localized; value: Localized | string }[];
  /** Korte notitie onderaan het detailvenster. */
  note?: Localized;
}

export interface CollectionDef {
  /** Gebruikt in de URL (`/collectie/<id>`) én als sleutel voor de voortgang. Nooit wijzigen na release. */
  id: string;
  icon: string;
  title: Localized;
  description?: Localized;
  /** Kleurverloop van de schermkop. */
  gradient: [string, string];
  subTabs?: { key: string; label: Localized }[];
  /**
   * Opeenvolgende statussen waar een item doorheen gaat bij tikken.
   * Status 0 = "nog niet"; status i = `statuses[i - 1]`. Het laatste is "klaar".
   */
  statuses: StatusKey[];
  items: CollectionItem[];
}
