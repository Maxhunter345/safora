import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  updateEmail,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
  sendPasswordResetEmail,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';

import { auth } from './firebase';
import { ensureUserDocument, updateUserDocument } from './userProfileService';

export function mapAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';

  switch (code) {
    case 'auth/email-already-in-use':
      return 'Email sudah terdaftar. Silakan sign in.';
    case 'auth/invalid-email':
      return 'Format email tidak valid.';
    case 'auth/weak-password':
      return 'Password minimal 6 karakter.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Email atau password salah.';
    case 'auth/requires-recent-login':
      return 'Untuk keamanan, masukkan password saat ini lalu coba lagi.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan. Coba lagi nanti.';
    case 'auth/network-request-failed':
      return 'Gagal terhubung ke Firebase. Cek koneksi internet.';
    default:
      return (error as { message?: string })?.message || 'Autentikasi gagal.';
  }
}

export async function registerWithEmail(email: string, password: string, fullName?: string) {
  const displayName = fullName?.trim() || email.trim().split('@')[0] || 'User';
  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  await updateProfile(credential.user, { displayName });
  await ensureUserDocument(credential.user.uid, credential.user.email ?? email.trim(), displayName);
  return credential.user;
}

export async function loginWithEmail(email: string, password: string) {
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  await ensureUserDocument(
    credential.user.uid,
    credential.user.email ?? email.trim(),
    credential.user.displayName ?? undefined
  );
  return credential.user;
}

export async function sendResetPasswordEmail(email: string) {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function logoutFromFirebase() {
  await signOut(auth);
}

export type AccountUpdateInput = {
  fullName: string;
  email: string;
  currentPassword: string;
  newPassword?: string;
};

export async function updateAccountCredentials({
  fullName,
  email,
  currentPassword,
  newPassword,
}: AccountUpdateInput) {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('Tidak ada sesi akun yang aktif.');
  }

  const nextName = fullName.trim();
  const nextEmail = email.trim().toLowerCase();
  const wantsEmailChange = nextEmail !== user.email.toLowerCase();
  const wantsPasswordChange = Boolean(newPassword?.trim());

  if (wantsEmailChange || wantsPasswordChange) {
    if (!currentPassword.trim()) {
      throw Object.assign(new Error('Password saat ini wajib diisi.'), {
        code: 'auth/requires-recent-login',
      });
    }
    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, credential);
  }

  if (nextName && nextName !== user.displayName) {
    await updateProfile(user, { displayName: nextName });
  }

  if (wantsEmailChange) {
    await updateEmail(user, nextEmail);
  }

  if (wantsPasswordChange && newPassword) {
    await updatePassword(user, newPassword.trim());
  }

  await updateUserDocument(user.uid, {
    displayName: nextName || user.displayName || 'User',
    email: nextEmail || user.email,
  });

  return user;
}

export function subscribeToAuth(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}
