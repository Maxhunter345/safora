import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  PropsWithChildren,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  SupportedLanguage,
  getStaticTranslation,
  translateDynamicText,
} from '../services/translationService';

const LANGUAGE_STORAGE_KEY = '@safora_language_preference';

interface LanguageContextValue {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => Promise<void>;
  t: (key: string) => string;
  translate: (text: string) => Promise<string>;
  isLoading: boolean;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

// Provider bahasa aplikasi (ID/EN) dengan preferensi tersimpan di AsyncStorage.
export function LanguageProvider({ children }: PropsWithChildren) {
  const [language, setLanguageState] = useState<SupportedLanguage>('id');
  const [isLoading, setIsLoading] = useState(true);

  // Load language preference from local storage on mount
  useEffect(() => {
    async function loadSavedLanguage() {
      try {
        const saved = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
        if (saved === 'id' || saved === 'en') {
          setLanguageState(saved);
        }
      } catch {
        // Fall back to default 'id'
      } finally {
        setIsLoading(false);
      }
    }
    loadSavedLanguage();
  }, []);

  const setLanguage = useCallback(async (newLang: SupportedLanguage) => {
    setLanguageState(newLang);
    try {
      await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, newLang);
    } catch (e) {
      console.warn('Failed to save language preference', e);
    }
  }, []);

  const t = useCallback(
    (key: string): string => {
      return getStaticTranslation(key, language);
    },
    [language]
  );

  const translate = useCallback(
    async (text: string): Promise<string> => {
      return translateDynamicText(text, language);
    },
    [language]
  );

  const value: LanguageContextValue = {
    language,
    setLanguage,
    t,
    translate,
    isLoading,
  };

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
