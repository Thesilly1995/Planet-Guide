/**
 * Alle AsyncStorage-sleutels van de app beginnen hiermee. Speelvoortgang zit in
 * één sleutel (`PROGRESS_KEY`), zodat Cloud Save precies weet wat er
 * gesynchroniseerd moet worden — instellingen (taal, thema, cache) blijven
 * bewust lokaal per toestel.
 */
export const STORAGE_PREFIX = 'petitplanet:';
export const PROGRESS_KEY = `${STORAGE_PREFIX}progress`;
export const REMOTE_CACHE_KEY = `${STORAGE_PREFIX}remote-content:cache`;
export const PREMIUM_TEST_KEY = `${STORAGE_PREFIX}premium:test`;
