import React from 'react';
import { Platform } from 'react-native';
import { screen, userEvent, waitFor } from '@testing-library/react-native';

import { renderWithProviders } from './renderWithProviders';
import { ResultScreen } from '../../src/screens/ResultScreen';
import { LoginScreen } from '../../src/screens/LoginScreen';
import { HistoryScreen } from '../../src/screens/HistoryScreen';
import type { AllergenAnalysisResult } from '../../src/types/allergen';
import type { ScanHistoryRecord } from '../../src/types/history';

const mockRouterPush = jest.fn();
const mockRouterReplace = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockRouterPush,
    replace: mockRouterReplace,
    back: jest.fn(),
    canGoBack: () => true,
  }),
  useFocusEffect: (cb: () => void) => {
    const ReactLib = require('react');
    ReactLib.useEffect(() => cb(), [cb]);
  },
}));

const mockLogin = jest.fn(async () => {});
const mockLoginGoogle = jest.fn(async () => {});
const mockContinueAsGuest = jest.fn();
const mockClearError = jest.fn();
let mockAuthError: string | null = null;

jest.mock('../../src/hooks/useAuth', () => ({
  useAuth: () => ({
    isAuthenticated: false,
    isGuest: false,
    user: null,
    isLoading: false,
    error: mockAuthError,
    isRetryableError: false,
    login: mockLogin,
    loginGoogle: mockLoginGoogle,
    continueAsGuest: mockContinueAsGuest,
    clearError: mockClearError,
  }),
}));

const mockDeleteRecord = jest.fn(async () => {});
const mockClearAll = jest.fn(async () => {});
const mockRefreshHistory = jest.fn(async () => {});
let mockHistoryData: ScanHistoryRecord[] = [];

jest.mock('../../src/hooks/useScanHistory', () => ({
  useScanHistory: () => ({
    history: mockHistoryData,
    loading: false,
    addRecord: jest.fn(async () => {}),
    deleteRecord: mockDeleteRecord,
    clearAll: mockClearAll,
    refreshHistory: mockRefreshHistory,
  }),
}));

const dangerResult: AllergenAnalysisResult = {
  overallRisk: 'DANGER',
  rawText: 'Ingredients: Peanuts, Sodium Caseinate, Sugar',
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
    {
      allergenId: 'dairy',
      allergenName: 'Milk & Dairy',
      matchedWord: 'Sodium Caseinate',
      isDerivative: true,
      isPrecautionary: false,
      severity: 'HIGH',
      matchedProfiles: ['Almer', 'Noah'],
    },
  ],
  safeIngredients: ['Sugar'],
  highlightedTokens: [
    { text: 'Ingredients: ', isDangerous: false, isWarning: false },
    { text: 'Peanuts', isDangerous: true, isWarning: false, matchedAllergenName: 'Peanuts' },
    { text: ', ', isDangerous: false, isWarning: false },
    { text: 'Sodium Caseinate', isDangerous: true, isWarning: false, matchedAllergenName: 'Milk & Dairy' },
    { text: ', Sugar', isDangerous: false, isWarning: false },
  ],
  executionTimeMs: 3,
  timestamp: Date.now(),
  sourceType: 'MANUAL_INPUT',
};

const safeResult: AllergenAnalysisResult = {
  overallRisk: 'SAFE',
  rawText: 'Ingredients: Corn, Sunflower Oil, Sea Salt',
  matchedAllergens: [],
  safeIngredients: ['Corn', 'Sunflower Oil', 'Sea Salt'],
  highlightedTokens: [{ text: 'Ingredients: Corn, Sunflower Oil, Sea Salt', isDangerous: false, isWarning: false }],
  executionTimeMs: 1,
  timestamp: Date.now(),
  sourceType: 'MANUAL_INPUT',
};

describe('5. Component Testing: RNTL (2/2) — Providers, Role Queries & userEvent', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAuthError = null;
    mockHistoryData = [];
  });

  test('RT2-01: ResultScreen renders DANGER verdict, profile chips, and navigates back via getByRole + userEvent', async () => {
    const user = userEvent.setup();
    const onGoBack = jest.fn();
    await renderWithProviders(
      <ResultScreen
        result={dangerResult}
        profileName="Almer, Noah"
        productName="Choco Peanut Bar"
        onGoBack={onGoBack}
        onScanAnother={jest.fn()}
      />,
      { language: 'id' }
    );

    expect(await screen.findByText('Tidak Aman Dikonsumsi')).toBeTruthy();
    expect(screen.getAllByText('Almer, Noah').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Sugar')).toBeTruthy();

    await user.press(screen.getByRole('button', { name: 'Kembali' }));
    expect(onGoBack).toHaveBeenCalledTimes(1);
  });

  test('RT2-02: ResultScreen renders SAFE verdict and unmatched safe ingredients chips', async () => {
    await renderWithProviders(
      <ResultScreen
        result={safeResult}
        profileName="Almer"
        productName="Corn Chips"
        onGoBack={jest.fn()}
      />,
      { language: 'id' }
    );

    expect(await screen.findByText('Aman Dikonsumsi')).toBeTruthy();
    expect(screen.getByText('Corn')).toBeTruthy();
    expect(screen.getByText('Sea Salt')).toBeTruthy();
  });

  test('RT2-03 [BUG-09 PROBE]: ResultScreen in English mode (language="en") must NOT render hardcoded Indonesian labels', async () => {
    await renderWithProviders(
      <ResultScreen
        result={dangerResult}
        profileName="Almer"
        productName="Choco Bar"
        onGoBack={jest.fn()}
      />,
      { language: 'en' }
    );

    expect(await screen.findByText('Unsafe to Consume')).toBeTruthy();
    expect(screen.queryByText(/Alergen utama/i)).toBeNull();
    expect(screen.queryByText(/Turunan tersembunyi/i)).toBeNull();
  });

  test('RT2-04: LoginScreen validates empty form, submits credentials via userEvent + getByRole, and supports Guest Mode', async () => {
    const user = userEvent.setup();
    await renderWithProviders(<LoginScreen />, { language: 'id' });

    const submitBtn = screen.getByRole('button', { name: 'Masuk ke Akun' });
    await user.press(submitBtn);
    expect(mockLogin).not.toHaveBeenCalled();

    await user.type(screen.getByPlaceholderText('nama@email.com'), 'almer@safora.app');
    await user.type(screen.getByPlaceholderText('Masukkan kata sandi'), 'secret123');
    await user.press(submitBtn);

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('almer@safora.app', 'secret123');
      expect(mockRouterReplace).toHaveBeenCalledWith('/');
    });

    await user.press(screen.getByRole('button', { name: 'Lanjut sebagai Tamu' }));
    expect(mockContinueAsGuest).toHaveBeenCalledTimes(1);
  });

  test('RT2-07: LoginScreen Google Sign-In button invokes loginGoogle and navigates home on success', async () => {
    const user = userEvent.setup();
    await renderWithProviders(<LoginScreen />, { language: 'id' });

    await user.press(screen.getByRole('button', { name: 'Masuk dengan Google' }));

    await waitFor(() => {
      expect(mockLoginGoogle).toHaveBeenCalledTimes(1);
      expect(mockRouterReplace).toHaveBeenCalledWith('/');
    });
  });

  test('RT2-05: HistoryScreen filters records by risk tab (getByRole tab) and live search input', async () => {
    const user = userEvent.setup();
    mockHistoryData = [
      {
        id: 'h-1',
        profileId: 'sub-self',
        profileName: 'Almer',
        productName: 'Peanut Cookies',
        timestamp: Date.now(),
        result: dangerResult,
      },
      {
        id: 'h-2',
        profileId: 'sub-self',
        profileName: 'Almer',
        productName: 'Plain Corn Chips',
        timestamp: Date.now() - 1000,
        result: safeResult,
      },
    ];

    await renderWithProviders(<HistoryScreen />, { language: 'id' });

    expect(await screen.findByText('Peanut Cookies')).toBeTruthy();
    expect(screen.getByText('Plain Corn Chips')).toBeTruthy();

    await user.press(screen.getByRole('tab', { name: /Bahaya/i }));
    expect(screen.getByText('Peanut Cookies')).toBeTruthy();
    expect(screen.queryByText('Plain Corn Chips')).toBeNull();

    await user.press(screen.getByRole('tab', { name: /Semua/i }));
    await user.type(screen.getByPlaceholderText('Cari produk riwayat...'), 'Corn');
    expect(screen.getByText('Plain Corn Chips')).toBeTruthy();
    expect(screen.queryByText('Peanut Cookies')).toBeNull();
  });

  test('RT2-06 [BUG-10 PROBE]: ResultScreen primary footer CTA ("Scan Produk Lain") should be accessible via getByRole("button")', async () => {
    await renderWithProviders(
      <ResultScreen
        result={safeResult}
        profileName="Almer"
        onGoBack={jest.fn()}
        onScanAnother={jest.fn()}
      />,
      { language: 'id' }
    );

    expect(await screen.findByText('Aman Dikonsumsi')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Scan Produk Lain/i })).toBeTruthy();
  });

  test('RT2-08 [BUG-03 FIX]: ResultScreen displays setup warning instead of SAFE when unconfiguredAllergens=true', async () => {
    await renderWithProviders(
      <ResultScreen
        result={{
          ...safeResult,
          unconfiguredAllergens: true,
        }}
        profileName="Tamu"
        productName="Peanut Butter Cookies"
        onGoBack={jest.fn()}
      />,
      { language: 'id' }
    );

    expect(await screen.findByText('Belum Ada Alergen Dipilih')).toBeTruthy();
    expect(screen.getByText('Perlu Atur Profil')).toBeTruthy();
    expect(screen.queryByText('Aman Dikonsumsi')).toBeNull();
  });

  test('RT2-09 [BUG-05 FIX]: HistoryScreen Clear All uses window.confirm fallback on Web', async () => {
    const user = userEvent.setup();
    const originalOs = Platform.OS;
    const originalConfirm = (globalThis as any).window?.confirm;
    const mockConfirm = jest.fn(() => true);
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    (globalThis as any).window = { ...(globalThis as any).window, confirm: mockConfirm };

    mockHistoryData = [
      {
        id: 'h-web-1',
        profileId: 'sub-self',
        profileName: 'Pengguna',
        productName: 'Corn Chips',
        timestamp: Date.now(),
        result: safeResult,
      },
    ];

    try {
      await renderWithProviders(<HistoryScreen />, { language: 'id' });
      expect(await screen.findByText('Riwayat Scan')).toBeTruthy();
      await user.press(screen.getByRole('button', { name: 'Hapus Semua' }));
      expect(mockConfirm).toHaveBeenCalledTimes(1);
      expect(mockClearAll).toHaveBeenCalledTimes(1);
    } finally {
      Object.defineProperty(Platform, 'OS', { value: originalOs, configurable: true });
      if ((globalThis as any).window) {
        (globalThis as any).window.confirm = originalConfirm;
      }
    }
  });
});
