import type { ImageSourcePropType } from 'react-native';

import type { Strings } from '@/i18n/strings';
import type { Localized } from '@/lib/localize';

/** Statuslabels komen uit `strings.statuses` — zo zijn ze automatisch vertaald. */
export type StatusKey = keyof Strings['statuses'];

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
/** Dagdeel waarop het item te vinden is: hele dag, alleen overdag of alleen 's nachts. */
export type TimeOfDay = 'any' | 'day' | 'night';

export interface CollectionItem {
  /** Stabiele, unieke id binnen de collectie (bv. "goudvis"). Nooit wijzigen na release: voortgang hangt eraan. */
  id: string;
  name: Localized;
  /** Sleutel van de sub-tab waar dit item onder valt (zie `CollectionDef.subTabs`). */
  sub?: string;
  /** Lokaal plaatje (`require(...)`) of een URL. */
  image?: ImageSourcePropType | string;
  /** Fallback als er (nog) geen plaatje is. Lege string = geen icoon, alleen de naam. */
  emoji?: string;
  /** Vrije info-regels in het detailvenster (bv. locatie, seizoen, prijs). */
  details?: { label: Localized; value: Localized | string }[];
  /** Korte notitie onderaan het detailvenster. */
  note?: Localized;
  /** Seizoenen waarin het item voorkomt (alle 4 = "alle seizoenen"). */
  seasons?: Season[];
  time?: TimeOfDay;
  /** Verkoopprijs in munten. */
  price?: number;
  /** Marktprijs in munten: [laagste, hoogste] (bv. bij gewassen). */
  market?: [number, number];
  /** Sleutel van de groep (zie `CollectionDef.groups`), bv. de bloemsoort bij een kleurvariant. */
  group?: string;
  /** Kleurstipjes (hex) op de kaart, bv. de kleuren van een bloemvariant. */
  colors?: string[];
  /** Extra zoektekst (kleine letters), bv. ingrediënten en effecten van een recept in alle talen. */
  search?: string;
}

export interface CollectionLink {
  /** Route binnen de app, bv. "/kweken". */
  href: string;
  icon: string;
  label: Localized;
  /** Alleen tonen bij deze sub-tabs (en bij "Alles"). Leeg = altijd. */
  subs?: string[];
}

/** Een (uitklapbare) groep items binnen een collectie, bv. één bloemsoort met al zijn kleuren. */
export interface CollectionGroup {
  key: string;
  label: Localized;
  /** Sub-tab waar de groep onder valt (alleen voor de volgorde). */
  sub?: string;
  /** Standaard dichtgeklapt (de gebruiker klapt hem open). */
  collapsed?: boolean;
}

export interface CollectionDef {
  /** Gebruikt in de URL (`/collectie/<id>`) én als sleutel voor de voortgang. Nooit wijzigen na release. */
  id: string;
  icon: string;
  title: Localized;
  /** Korte naam onder het app-icoontje op Home (als `title` te lang is). */
  shortTitle?: Localized;
  description?: Localized;
  /** Kleurverloop van de schermkop. */
  gradient: [string, string];
  subTabs?: { key: string; label: Localized }[];
  /** De sub-tabs zijn plekken (bv. rivier, bomen): dan toont het detailvenster de sub-tab als "Plek". */
  subTabsAreLocations?: boolean;
  /**
   * Opeenvolgende statussen waar een item doorheen gaat bij tikken.
   * Status 0 = "nog niet"; status i = `statuses[i - 1]`. Het laatste is "klaar".
   */
  statuses: StatusKey[];
  /** Gebruikers kunnen per item sterren 1 t/m 5 los aanvinken (bv. gevangen sterkwaliteit). */
  stars?: boolean;
  /** Toon een vinkje "Museum": al aan het museum gegeven (eigen sleutel `<id>:museum`, 1 = ja). */
  museum?: boolean;
  /** Groepen met een kop (tik om in/uit te klappen). Items verwijzen ernaar via `group`. */
  groups?: CollectionGroup[];
  /** Knoppen naar een extra scherm (bv. bloemen kweken), getoond boven de lijst. */
  links?: CollectionLink[];
  /** Korte uitlegregels boven de lijst, bv. wat de kleurstipjes bij gewassen betekenen. */
  tips?: { text: Localized; /** Alleen bij deze sub-tabs (en bij "Alles"). Leeg = altijd. */ subs?: string[] }[];
  items: CollectionItem[];
}
