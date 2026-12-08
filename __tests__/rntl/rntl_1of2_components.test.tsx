import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';

import { Button } from '../../src/components/common/Button';
import { DangerHighlightText } from '../../src/components/results/DangerHighlightText';
import { HistoryFilterPills } from '../../src/components/history/HistoryFilterPills';
import { HistoryItemCard } from '../../src/components/history/HistoryItemCard';
import { ManualInputModal } from '../../src/components/scanner/ManualInputModal';
import { LanguageProvider } from '../../src/i18n/LanguageContext';
import type { ScanHistoryRecord } from '../../src/types/history';

jest.mock('../../src/services/ocrService', () => ({
  OCR_TEST_PRESETS: [
    {
      id: 'preset-peanut-cookies',
      title: 'Peanut Butter Cookies (Contains Peanuts & Gluten)',
      text: 'INGREDIENTS: Enriched wheat flour, sugar, peanut butter (roasted peanuts, salt).',
    },
  ],
}));

const sampleRecord: ScanHistoryRecord = {
  id: 'scan-101',
  profileId: 'sub-self',
  profileName: 'Almer',
  productName: 'Peanut Butter Cookies',
  timestamp: new Date('2026-12-08T08:30:00+07:00').getTime(),
  result: {
    overallRisk: 'DANGER',
    rawText: 'Ingredients: Peanuts, sugar, salt',
    matchedAllergens: [
      {
        allergenId: 'peanut',
        allergenName: 'Peanuts',
        matchedWord: 'Peanuts',
        isDerivative: false,
        isPrecautionary: false,
        severity: 'HIGH',
        matchedProfiles: ['Almer'],
      },
    ],
    safeIngredients: ['sugar', 'salt'],
    highlightedTokens: [],
    executionTimeMs: 2,
    timestamp: Date.now(),
    sourceType: 'MANUAL_INPUT',
  },
};

describe('4. Component Testing: RNTL (1/2) — Isolated Component Tests', () => {
  test('RT1-01: Button renders title and calls onPress when pressed', async () => {
    const onPress = jest.fn();
    await render(<Button title="Analisis Komposisi" onPress={onPress} />);

    expect(screen.getByText('Analisis Komposisi')).toBeTruthy();
    await fireEvent.press(screen.getByText('Analisis Komposisi'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test('RT1-02: Button blocks onPress when disabled=true or loading=true', async () => {
    const onPress = jest.fn();
    const { rerender } = await render(<Button title="Simpan" onPress={onPress} disabled />);
    await fireEvent.press(screen.getByText('Simpan'));
    expect(onPress).not.toHaveBeenCalled();

    await rerender(<Button title="Simpan" onPress={onPress} loading />);
    expect(screen.queryByText('Simpan')).toBeNull();
  });

  test('RT1-03 [BUG-10 PROBE]: Button should expose accessibilityRole="button" for getByRole queries', async () => {
    await render(<Button title="Analisis Komposisi" onPress={jest.fn()} />);
    expect(screen.getByRole('button', { name: /Analisis Komposisi/i })).toBeTruthy();
  });

  test('RT1-04: DangerHighlightText renders allergen tokens and translates "Ingredients" heading', async () => {
    await render(
      <LanguageProvider>
        <DangerHighlightText
          rawText="Ingredients: Peanuts, sugar"
          tokens={[
            { text: 'Ingredients: ', isDangerous: false, isWarning: false },
            { text: 'Peanuts', isDangerous: true, isWarning: false, matchedAllergenName: 'Peanuts' },
            { text: ', sugar', isDangerous: false, isWarning: false },
          ]}
        />
      </LanguageProvider>
    );

    expect(screen.getByText(/Komposisi:/)).toBeTruthy();
    expect(screen.getByText(/Peanuts/)).toBeTruthy();
  });

  test('RT1-05: HistoryFilterPills renders counts and toggles filter on tab press', async () => {
    const onSelectFilter = jest.fn();
    const { rerender } = await render(
      <LanguageProvider>
        <HistoryFilterPills
          activeFilter="ALL"
          counts={{ ALL: 4, DANGER: 2, WARNING: 1, SAFE: 1 }}
          onSelectFilter={onSelectFilter}
        />
      </LanguageProvider>
    );

    await fireEvent.press(screen.getByRole('tab', { name: /Bahaya/i }));
    expect(onSelectFilter).toHaveBeenCalledWith('DANGER');

    await rerender(
      <LanguageProvider>
        <HistoryFilterPills
          activeFilter="DANGER"
          counts={{ ALL: 4, DANGER: 2, WARNING: 1, SAFE: 1 }}
          onSelectFilter={onSelectFilter}
        />
      </LanguageProvider>
    );
    await fireEvent.press(screen.getByRole('tab', { name: /Bahaya/i }));
    expect(onSelectFilter).toHaveBeenLastCalledWith('ALL');
  });

  test('RT1-06: HistoryItemCard displays product, risk badge, allergen attribution and fires onPress / onDelete', async () => {
    const onPress = jest.fn();
    const onDelete = jest.fn();
    await render(
      <LanguageProvider>
        <HistoryItemCard record={sampleRecord} onPress={onPress} onDelete={onDelete} />
      </LanguageProvider>
    );

    expect(screen.getByText('Peanut Butter Cookies')).toBeTruthy();
    expect(screen.getByText('Bahaya')).toBeTruthy();
    expect(screen.getByText(/Mengandung: Peanuts \(Almer\)/)).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Peanut Butter Cookies, Bahaya' }));
    expect(onPress).toHaveBeenCalledWith(sampleRecord);

    await fireEvent.press(screen.getByRole('button', { name: 'Hapus riwayat' }));
    expect(onDelete).toHaveBeenCalledWith('scan-101');
  });

  test('RT1-07: ManualInputModal applies quick preset and submits trimmed ingredients text', async () => {
    const onClose = jest.fn();
    const onSubmitText = jest.fn();
    await render(
      <LanguageProvider>
        <ManualInputModal visible onClose={onClose} onSubmitText={onSubmitText} />
      </LanguageProvider>
    );

    await fireEvent.press(screen.getByText('Peanut Butter Cookies (Contains Peanuts & Gluten)'));
    await fireEvent.press(screen.getByText('Analisis Komposisi'));

    expect(onSubmitText).toHaveBeenCalledWith(
      'Komposisi: Enriched wheat flour, sugar, peanut butter (roasted peanuts, salt).'
    );
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
