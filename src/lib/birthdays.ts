import type { Neighbour } from '@/data/neighbours';

/** Voortgang-"collectie" voor vriendschapslevels: status = level (synchroniseert mee met Cloud Save). */
export const NEIGHBOUR_PROGRESS_ID = 'buren';

/** Vandaag om middernacht (lokale tijd). */
export function startOfToday(now = new Date()) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/** Aantal dagen tot de volgende verjaardag (0 = vandaag). 29 februari valt in gewone jaren op 1 maart. */
export function daysUntilBirthday([month, day]: [number, number], today = startOfToday()) {
  let next = new Date(today.getFullYear(), month - 1, day);
  if (next < today) next = new Date(today.getFullYear() + 1, month - 1, day);
  return Math.round((next.getTime() - today.getTime()) / 86_400_000);
}

/** Buren gesorteerd op eerstvolgende verjaardag. */
export function upcomingBirthdays(list: Neighbour[], today = startOfToday()) {
  return list
    .map((n) => ({ neighbour: n, days: daysUntilBirthday(n.birthday, today) }))
    .sort((a, b) => a.days - b.days || a.neighbour.name.localeCompare(b.neighbour.name));
}

/** "19 september" in de taal van de app. */
export function formatBirthday(language: string, [month, day]: [number, number]) {
  return new Date(2000, month - 1, day).toLocaleDateString(language, { day: 'numeric', month: 'long' });
}
