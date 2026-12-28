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
export const LANGUAGE_KEY = `${STORAGE_PREFIX}language`;
/** Meldingen: instellingen (aan/uit per soort) en wat er al gemeld/gezien is. Lokaal per toestel. */
export const NOTIFY_SETTINGS_KEY = `${STORAGE_PREFIX}notifications:settings`;
export const NOTIFY_STATE_KEY = `${STORAGE_PREFIX}notifications:state`;
/** Al een keer om meldingstoestemming gevraagd bij de eerste start. */
export const NOTIFY_ASKED_KEY = `${STORAGE_PREFIX}notifications:asked`;
/** Feedback: geheim toestel-token (om eigen feedback te kunnen verwijderen), eigen/gemelde berichten, beheerderswachtwoord. */
export const FEEDBACK_TOKEN_KEY = `${STORAGE_PREFIX}feedback:token`;
export const FEEDBACK_MINE_KEY = `${STORAGE_PREFIX}feedback:mine`;
export const FEEDBACK_HIDDEN_KEY = `${STORAGE_PREFIX}feedback:hidden`;
export const FEEDBACK_ADMIN_KEY = `${STORAGE_PREFIX}feedback:admin`;
/** Greenmarket: laatst ingevulde Star Code, eigen deling-id's en gemelde delingen. */
export const MARKET_STAR_CODE_KEY = `${STORAGE_PREFIX}market:star-code`;
export const MARKET_MINE_KEY = `${STORAGE_PREFIX}market:mine`;
export const MARKET_HIDDEN_KEY = `${STORAGE_PREFIX}market:hidden`;
/** Handel (rekjes): id van het eigen rekje per server, en rekjes die je gemeld/verborgen hebt. */
export const TRADING_MINE_KEY = `${STORAGE_PREFIX}trading:mine`;
export const TRADING_HIDDEN_KEY = `${STORAGE_PREFIX}trading:hidden`;
/** Spelerkaart op Profiel (foto, naam, planeet, UID). Alleen lokaal op dit toestel. */
export const PLAYER_PROFILE_KEY = `${STORAGE_PREFIX}player-profile`;
/** Gekozen server (america, europe, asia, tw-hk-mo); leeg = keuzescherm bij de eerste start. */
export const SERVER_KEY = `${STORAGE_PREFIX}server`;
