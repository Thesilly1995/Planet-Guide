/**
 * Datamodel van de speelvoortgang + de merge-logica voor Cloud Save.
 *
 * Per item bewaren we de status (`s`, 0 = nog niet) en het tijdstip van de
 * laatste wijziging (`t`, ms). Bij synchroniseren wint per item de meest
 * recente wijziging — zo raak je niets kwijt als je op twee toestellen
 * verschillende dingen afvinkt, ook niet als je iets terugzet naar "nog niet"
 * (dat is gewoon status 0 met een nieuwer tijdstip).
 */

export interface ProgressEntry {
  s: number;
  t: number;
}

export interface ProgressData {
  v: 1;
  /** collectie-id → item-id → voortgang */
  c: Record<string, Record<string, ProgressEntry>>;
}

export const EMPTY_PROGRESS: ProgressData = { v: 1, c: {} };

function isEntry(value: unknown): value is ProgressEntry {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as ProgressEntry).s === 'number' &&
    typeof (value as ProgressEntry).t === 'number'
  );
}

/** Maakt van onbekende/oude JSON altijd een geldig ProgressData-object. */
export function normalizeProgress(raw: unknown): ProgressData {
  if (typeof raw !== 'object' || raw === null) return EMPTY_PROGRESS;
  const c = (raw as { c?: unknown }).c;
  if (typeof c !== 'object' || c === null) return EMPTY_PROGRESS;
  const result: ProgressData = { v: 1, c: {} };
  for (const [collectionId, items] of Object.entries(c as Record<string, unknown>)) {
    if (typeof items !== 'object' || items === null) continue;
    const clean: Record<string, ProgressEntry> = {};
    for (const [itemId, entry] of Object.entries(items as Record<string, unknown>)) {
      if (isEntry(entry)) clean[itemId] = { s: entry.s, t: entry.t };
    }
    result.c[collectionId] = clean;
  }
  return result;
}

/** Per item wint de nieuwste wijziging. */
export function mergeProgress(a: ProgressData, b: ProgressData): ProgressData {
  const result: ProgressData = { v: 1, c: {} };
  const collectionIds = new Set([...Object.keys(a.c), ...Object.keys(b.c)]);
  for (const collectionId of collectionIds) {
    const left = a.c[collectionId] ?? {};
    const right = b.c[collectionId] ?? {};
    const merged: Record<string, ProgressEntry> = { ...left };
    for (const [itemId, entry] of Object.entries(right)) {
      const existing = merged[itemId];
      if (!existing || entry.t > existing.t) merged[itemId] = entry;
    }
    result.c[collectionId] = merged;
  }
  return result;
}

export function sameProgress(a: ProgressData, b: ProgressData): boolean {
  const collectionIds = new Set([...Object.keys(a.c), ...Object.keys(b.c)]);
  for (const collectionId of collectionIds) {
    const left = a.c[collectionId] ?? {};
    const right = b.c[collectionId] ?? {};
    const itemIds = new Set([...Object.keys(left), ...Object.keys(right)]);
    for (const itemId of itemIds) {
      const x = left[itemId];
      const y = right[itemId];
      if (!x || !y || x.s !== y.s || x.t !== y.t) return false;
    }
  }
  return true;
}
