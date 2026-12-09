import { NativeModules, Platform, TurboModuleRegistry } from 'react-native';

import type {
  ConfigureParams,
  GoogleSignin as GoogleSigninType,
  SignInResponse,
  statusCodes as StatusCodesType,
} from '@react-native-google-signin/google-signin';

export interface NativeGoogleSignInModule {
  GoogleSignin: typeof GoogleSigninType;
  statusCodes: typeof StatusCodesType;
  isSuccessResponse: (response: SignInResponse) => response is Extract<SignInResponse, { type: 'success' }>;
  isCancelledResponse: (response: SignInResponse) => response is Extract<SignInResponse, { type: 'cancelled' }>;
}

export interface NativeGoogleSignInOptions {
  forceAccountPicker?: boolean;
}

let configuredSignature: string | null = null;
let cachedModule: NativeGoogleSignInModule | null = null;

function createCodedError(code: string, message: string): Error & { code: string } {
  return Object.assign(new Error(message), { code });
}

export function getGoogleWebClientId(): string {
  return (process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '').trim();
}

export function getGoogleIosClientId(): string | undefined {
  const value = (process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? '').trim();
  return value || undefined;
}

// Cek apakah modul native RNGoogleSignin tersedia (tidak ada di Expo Go/web).
export function isNativeGoogleSignInAvailable(): boolean {
  if (Platform.OS === 'web') {
    return false;
  }

  try {
    if (typeof TurboModuleRegistry?.get === 'function') {
      if (TurboModuleRegistry.get('RNGoogleSignin')) {
        return true;
      }
    }
  } catch {
    // Fall back to legacy NativeModules lookup.
  }

  return Boolean((NativeModules as Record<string, unknown> | undefined)?.RNGoogleSignin);
}

function loadNativeGoogleSignInModule(): NativeGoogleSignInModule | null {
  if (Platform.OS === 'web') {
    return null;
  }

  if (cachedModule) {
    return cachedModule;
  }

  if (!isNativeGoogleSignInAvailable()) {
    return null;
  }

  try {
    // Lazy require avoids TurboModuleRegistry.getEnforcing('RNGoogleSignin') crashing Expo Go on startup.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('@react-native-google-signin/google-signin') as NativeGoogleSignInModule;
    cachedModule = mod;
    return mod;
  } catch {
    return null;
  }
}

/** Test-only helper to inject or reset the native Google Sign-In module adapter. */
export function __setNativeGoogleSignInModuleForTests(mod: NativeGoogleSignInModule | null) {
  cachedModule = mod;
  configuredSignature = null;
}

function ensureConfigured(mod: NativeGoogleSignInModule, webClientId?: string) {
  const iosClientId = getGoogleIosClientId();
  const signature = `${webClientId ?? ''}|${iosClientId ?? ''}`;

  if (configuredSignature === signature) {
    return;
  }

  const config: ConfigureParams = {
    ...(webClientId ? { webClientId } : {}),
    ...(iosClientId ? { iosClientId } : {}),
  };

  mod.GoogleSignin.configure(config);
  configuredSignature = signature;
}

function normalizeNativeGoogleError(error: unknown, statusCodes: typeof StatusCodesType): unknown {
  if (!error || typeof error !== 'object') {
    return error;
  }

  const rawCode = (error as { code?: string | number }).code;
  const code = rawCode !== undefined && rawCode !== null ? String(rawCode) : '';
  const message = (error as { message?: string }).message ?? '';

  if (code === statusCodes.SIGN_IN_CANCELLED || code === '12501') {
    return createCodedError('auth/popup-closed-by-user', 'Verifikasi Google dibatalkan.');
  }
  if (code === statusCodes.IN_PROGRESS || code === 'ASYNC_OP_IN_PROGRESS' || code === '12502') {
    return createCodedError('auth/google-in-progress', 'Proses masuk Google sedang berlangsung.');
  }
  if (
    code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE ||
    code === 'PLAY_SERVICES_NOT_AVAILABLE'
  ) {
    return createCodedError(
      'auth/play-services-not-available',
      'Google Play Services tidak tersedia atau perlu diperbarui di perangkat ini.'
    );
  }
  if (code === '10' || /DEVELOPER_ERROR/i.test(message)) {
    return createCodedError(
      'auth/google-developer-error',
      'Konfigurasi Google Sign-In Android tidak valid. Periksa SHA-1 keystore dan Web Client ID di Firebase Console.'
    );
  }
  if (code === '7') {
    return createCodedError(
      'auth/network-request-failed',
      'Gagal terhubung ke layanan Google. Cek koneksi internet.'
    );
  }
  if (code === '12500') {
    return createCodedError(
      'auth/google-signin-failed',
      'Google Sign-In gagal. Pastikan dukungan Google Sign-In dan Support Email aktif di Firebase Console.'
    );
  }

  return error;
}

// Jalankan dialog Google Sign-In native dan kembalikan ID token untuk Firebase Auth.
export async function signInWithNativeGoogle(
  options: NativeGoogleSignInOptions = {}
): Promise<string> {
  if (Platform.OS === 'web') {
    throw createCodedError(
      'auth/google-signin-failed',
      'Native Google Sign-In tidak digunakan pada platform web.'
    );
  }

  const webClientId = getGoogleWebClientId();
  if (!webClientId) {
    throw createCodedError(
      'auth/google-web-client-id-missing',
      'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID belum dikonfigurasi. Tambahkan Web Client ID dari Firebase ke .env / EAS Environment lalu rebuild aplikasi.'
    );
  }

  const mod = loadNativeGoogleSignInModule();
  if (!mod) {
    throw createCodedError(
      'auth/google-native-module-missing',
      'Google Sign-In memerlukan development build atau APK Android. Fitur ini tidak tersedia di Expo Go.'
    );
  }

  const { GoogleSignin, statusCodes, isSuccessResponse, isCancelledResponse } = mod;

  try {
    ensureConfigured(mod, webClientId);

    if (Platform.OS === 'android') {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    }

    if (options.forceAccountPicker !== false && GoogleSignin.hasPreviousSignIn()) {
      await GoogleSignin.signOut().catch(() => {});
    }

    const response = await GoogleSignin.signIn();

    if (isCancelledResponse(response)) {
      throw createCodedError('auth/popup-closed-by-user', 'Verifikasi Google dibatalkan.');
    }

    if (!isSuccessResponse(response)) {
      throw createCodedError(
        'auth/google-signin-failed',
        'Autentikasi Google tidak berhasil diselesaikan.'
      );
    }

    let idToken = response.data.idToken;
    if (!idToken) {
      const tokens = await GoogleSignin.getTokens().catch(() => null);
      idToken = tokens?.idToken ?? null;
    }

    if (!idToken) {
      throw createCodedError(
        'auth/google-id-token-missing',
        'Token ID Google tidak ditemukan. Pastikan EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID memakai Web Client ID dari Firebase.'
      );
    }

    return idToken;
  } catch (error) {
    throw normalizeNativeGoogleError(error, statusCodes);
  }
}

// Bersihkan sesi Google Sign-In native saat logout atau hapus akun.
export async function signOutFromNativeGoogle(): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }

  const mod = loadNativeGoogleSignInModule();
  if (!mod) {
    return;
  }

  try {
    if (!mod.GoogleSignin.hasPreviousSignIn()) {
      return;
    }
    ensureConfigured(mod, getGoogleWebClientId() || undefined);
    await mod.GoogleSignin.signOut();
  } catch {
    // Best-effort native Google session cleanup; never block Firebase logout or account deletion.
  }
}
