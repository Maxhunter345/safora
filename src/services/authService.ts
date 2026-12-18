import {
  createUserWithEmailAndPassword,
  deleteUser,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  updatePassword,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  EmailAuthProvider,
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
  sendPasswordResetEmail,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import { Platform } from 'react-native';

import { auth } from './firebase';
import { signInWithNativeGoogle, signOutFromNativeGoogle } from './googleNativeAuth';
import {
  isDeviceOnline,
  isOfflineError,
  isTransientNetworkError,
  OfflineError,
  withRetry,
} from './retry';
import {
  deleteUserAccountData,
  ensureUserDocument,
  restoreUserAccountData,
  snapshotUserAccountData,
  updateUserDocument,
} from './userProfileService';

export function resolveAuthProvider(user: User): 'google' | 'password' {
  const providers = user.providerData.map((item) => item.providerId);
  if (providers.includes('password')) {
    return 'password';
  }
  if (providers.includes('google.com')) {
    return 'google';
  }
  return 'password';
}

export function isRetryableAuthError(error: unknown): boolean {
  if (isOfflineError(error)) return true;
  const code = (error as { code?: string })?.code ?? '';
  if (code === 'auth/network-request-failed') return true;
  return isTransientNetworkError(error);
}

// Petakan kode error Firebase/Google Sign-In ke pesan bahasa Indonesia.
export function mapAuthError(error: unknown): string {
  if (isOfflineError(error)) {
    return 'Perangkat sedang offline. Periksa koneksi internet atau lanjut sebagai tamu.';
  }

  const code = (error as { code?: string })?.code ?? '';

  switch (code) {
    case 'auth/email-already-in-use':
      return 'Email sudah terdaftar. Silakan masuk ke akun.';
    case 'auth/invalid-email':
      return 'Format email tidak valid.';
    case 'auth/weak-password':
      return 'Kata sandi minimal 6 karakter.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Email atau kata sandi salah.';
    case 'auth/requires-recent-login':
      return 'Demi keamanan, silakan verifikasi ulang akun terlebih dahulu.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan. Coba lagi nanti.';
    case 'auth/network-request-failed':
      return 'Gagal terhubung ke Firebase. Cek koneksi internet.';
    case 'auth/popup-closed-by-user':
      return 'Verifikasi Google dibatalkan.';
    case 'auth/cancelled-popup-request':
      return 'Proses verifikasi Google dibatalkan.';
    case 'auth/popup-blocked':
      return 'Popup Google diblokir browser. Mohon izinkan popup di browser.';
    case 'auth/user-mismatch':
      return 'Akun Google yang dipilih tidak cocok dengan akun yang sedang aktif.';
    case 'auth/operation-not-allowed':
    case 'auth/configuration-not-found':
      return 'Metode Google Sign-In belum diaktifkan di Firebase Console.';
    case 'auth/account-exists-with-different-credential':
      return 'Email ini sudah terdaftar dengan metode login lain.';
    case 'auth/google-in-progress':
      return 'Proses masuk Google sedang berlangsung.';
    case 'auth/play-services-not-available':
      return 'Google Play Services tidak tersedia atau perlu diperbarui di perangkat ini.';
    case 'auth/google-developer-error':
      return 'Konfigurasi Google Sign-In Android tidak valid. Periksa SHA-1 keystore dan Web Client ID di Firebase Console.';
    case 'auth/google-native-module-missing':
      return 'Google Sign-In memerlukan development build atau APK Android. Fitur ini tidak tersedia di Expo Go.';
    case 'auth/google-web-client-id-missing':
      return 'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID belum dikonfigurasi. Tambahkan Web Client ID dari Firebase lalu rebuild aplikasi.';
    case 'auth/google-id-token-missing':
      return 'Token ID Google tidak ditemukan. Pastikan EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID memakai Web Client ID dari Firebase.';
    case 'auth/google-signin-failed':
      return 'Google Sign-In gagal. Pastikan metode Google Sign-In aktif di Firebase Console.';
    default:
      return (error as { message?: string })?.message || 'Autentikasi gagal.';
  }
}

// Daftarkan akun baru dengan email/password lalu buat dokumen pengguna di Firestore.
export async function registerWithEmail(email: string, password: string, fullName?: string) {
  const displayName = fullName?.trim() || email.trim().split('@')[0] || 'User';
  const credential = await withRetry(
    () => createUserWithEmailAndPassword(auth, email.trim(), password),
    { retries: 1, baseDelayMs: 500 }
  );
  await withRetry(() => updateProfile(credential.user, { displayName }), {
    retries: 1,
    baseDelayMs: 500,
  });
  await withRetry(
    () => ensureUserDocument(credential.user.uid, credential.user.email ?? email.trim(), displayName),
    { retries: 2, baseDelayMs: 500 }
  );
  return credential.user;
}

// Masuk dengan email/password dan pastikan dokumen pengguna tersedia di Firestore.
export async function loginWithEmail(email: string, password: string) {
  const credential = await withRetry(
    () => signInWithEmailAndPassword(auth, email.trim(), password),
    { retries: 1, baseDelayMs: 500 }
  );
  await withRetry(
    () =>
      ensureUserDocument(
        credential.user.uid,
        credential.user.email ?? email.trim(),
        credential.user.displayName ?? undefined
      ),
    { retries: 2, baseDelayMs: 500 }
  );
  return credential.user;
}

// Masuk dengan Google (popup di web, SDK native di Android/iOS).
export async function loginWithGoogle() {
  if (!(await isDeviceOnline())) {
    throw new OfflineError();
  }

  if (Platform.OS === 'web') {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const credential = await signInWithPopup(auth, provider);
    await withRetry(
      () =>
        ensureUserDocument(
          credential.user.uid,
          credential.user.email ?? '',
          credential.user.displayName ?? undefined
        ),
      { retries: 2, baseDelayMs: 500 }
    );
    return credential.user;
  }

  const idToken = await signInWithNativeGoogle({ forceAccountPicker: true });
  const googleCredential = GoogleAuthProvider.credential(idToken);
  const credential = await withRetry(
    () => signInWithCredential(auth, googleCredential),
    { retries: 1, baseDelayMs: 500 }
  );
  await withRetry(
    () =>
      ensureUserDocument(
        credential.user.uid,
        credential.user.email ?? '',
        credential.user.displayName ?? undefined
      ),
    { retries: 2, baseDelayMs: 500 }
  );
  return credential.user;
}

export async function sendResetPasswordEmail(email: string) {
  await withRetry(() => sendPasswordResetEmail(auth, email.trim()), {
    retries: 1,
    baseDelayMs: 500,
  });
}

export async function logoutFromFirebase() {
  await signOut(auth);
  await signOutFromNativeGoogle();
}

async function deleteAccountWithRollback(user: User) {
  const snapshot = await snapshotUserAccountData(user.uid);
  await deleteUserAccountData(user.uid);
  try {
    await deleteUser(user);
  } catch (deleteError) {
    await restoreUserAccountData(user.uid, snapshot).catch(() => {});
    throw deleteError;
  }
}

// Verifikasi ulang akun, hapus seluruh data Firestore, lalu hapus akun Firebase permanen.
export async function deleteCurrentUserAccount(currentPassword?: string) {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Tidak ada sesi akun yang aktif.');
  }

  const provider = resolveAuthProvider(user);

  if (provider === 'google') {
    if (Platform.OS === 'web') {
      const googleProvider = new GoogleAuthProvider();
      googleProvider.setCustomParameters({ prompt: 'select_account' });
      await reauthenticateWithPopup(user, googleProvider);
    } else {
      const idToken = await signInWithNativeGoogle({ forceAccountPicker: true });
      const googleCredential = GoogleAuthProvider.credential(idToken);
      await reauthenticateWithCredential(user, googleCredential);
    }

    await deleteAccountWithRollback(user);
    await signOutFromNativeGoogle();
    return;
  }

  if (!user.email) {
    throw new Error('Tidak ada email aktif pada sesi akun ini.');
  }

  if (!currentPassword?.trim()) {
    throw Object.assign(new Error('Kata sandi saat ini wajib diisi.'), {
      code: 'auth/requires-recent-login',
    });
  }

  const credential = EmailAuthProvider.credential(user.email, currentPassword);
  await reauthenticateWithCredential(user, credential);
  await deleteAccountWithRollback(user);
}

export async function updateDisplayName(fullName: string) {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Tidak ada sesi akun yang aktif.');
  }

  const nextName = fullName.trim();
  if (!nextName) {
    throw new Error('Nama tidak boleh kosong.');
  }

  if (nextName !== user.displayName) {
    await updateProfile(user, { displayName: nextName });
  }

  await updateUserDocument(user.uid, {
    displayName: nextName,
    email: user.email ?? '',
  });

  return user;
}

// Verifikasi kata sandi lama lalu perbarui kata sandi akun email.
export async function changeAccountPassword(
  currentPassword: string,
  newPassword: string
) {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('Tidak ada sesi akun yang aktif.');
  }

  if (resolveAuthProvider(user) !== 'password') {
    throw new Error(
      'Akun Google tidak memiliki kata sandi lokal. Ubah kata sandi langsung melalui akun Google kamu.'
    );
  }

  if (!currentPassword.trim()) {
    throw Object.assign(new Error('Kata sandi saat ini wajib diisi.'), {
      code: 'auth/requires-recent-login',
    });
  }

  const nextPassword = newPassword.trim();
  if (nextPassword.length < 6) {
    throw Object.assign(new Error('Kata sandi baru minimal 6 karakter.'), {
      code: 'auth/weak-password',
    });
  }

  const credential = EmailAuthProvider.credential(user.email, currentPassword);
  await reauthenticateWithCredential(user, credential);
  await updatePassword(user, nextPassword);

  return user;
}

// Dengarkan perubahan status sesi login Firebase secara real-time.
export function subscribeToAuth(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}
