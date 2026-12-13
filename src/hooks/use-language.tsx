import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { STORAGE_PREFIX } from '@/constants/storage';
import { LANGUAGES, type Language, STRINGS, type Strings } from '@/i18n/strings';

const STORAGE_KEY = `${STORAGE_PREFIX}language`;
const VALID: Language[] = LANGUAGES.map((l) => l.code);

/** Standaardtaal = toesteltaal als we die ondersteunen, anders Engels. */
function deviceLanguage(): Language {
  try {
    const code = getLocales()[0]?.languageCode;
    if (code && VALID.includes(code as Language)) return code as Language;
  } catch {
    // geen locale-info beschikbaar (bv. server-side web render)
  }
  return 'en';
}

interface LanguageContextValue {
  language: Language;
  setLanguage: (language: Language) => void;
  t: Strings;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: 'en',
  setLanguage: () => {},
  t: STRINGS.en,
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  // Op web wordt de pagina vooraf (server-side) in het Engels gerenderd; de
  // browsertaal pas na het laden toepassen, anders klopt de hydration niet.
  const [language, setLanguageState] = useState<Language>(() => (Platform.OS === 'web' ? 'en' : deviceLanguage()));

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (VALID.includes(stored as Language)) setLanguageState(stored as Language);
        else if (Platform.OS === 'web') setLanguageState(deviceLanguage());
      })
      .catch(() => {});
  }, []);

  const setLanguage = (next: Language) => {
    setLanguageState(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t: STRINGS[language] }}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
