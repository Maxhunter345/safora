import React from 'react';
import { render, type RenderOptions } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LanguageProvider } from '../../src/i18n/LanguageContext';
import type { SupportedLanguage } from '../../src/services/translationService';

export interface ProviderRenderOptions extends RenderOptions {
  language?: SupportedLanguage;
}

export async function renderWithProviders(
  ui: React.ReactElement,
  options: ProviderRenderOptions = {}
) {
  const { language = 'id', ...renderOptions } = options;
  await AsyncStorage.setItem('@safora_language_preference', language);

  function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <SafeAreaProvider>
        <LanguageProvider>{children}</LanguageProvider>
      </SafeAreaProvider>
    );
  }

  return render(ui, { wrapper: Wrapper, ...renderOptions });
}
