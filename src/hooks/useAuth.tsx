import React, {
  PropsWithChildren,
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from 'firebase/auth';

import {
  deleteCurrentUserAccount,
  isRetryableAuthError,
  loginWithEmail,
  loginWithGoogle,
  logoutFromFirebase,
  mapAuthError,
  registerWithEmail,
  resolveAuthProvider,
  sendResetPasswordEmail,
  subscribeToAuth,
} from '../services/authService';
import { historyService } from '../services/historyService';
import { clearSyncQueue } from '../services/profileSyncQueue';
import { AuthState, UserProfile } from '../types/profile';

const GUEST_STORAGE_KEY = '@safora_is_guest';

const GUEST_USER: UserProfile = {
  id: 'user-guest',
  authProvider: 'guest',
  isGuest: true,
  activeSubProfileId: 'sub-self',
  subProfiles: [],
};

type AuthContextValue = AuthState & {
  error: string | null;
  isRetryableError: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginGoogle: () => Promise<void>;
  register: (email: string, password: string, fullName?: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  continueAsGuest: () => void;
  logout: () => Promise<void>;
  deleteAccount: (currentPassword?: string) => Promise<void>;
  clearError: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function toUserProfile(firebaseUser: User): UserProfile {
  return {
    id: firebaseUser.uid,
    email: firebaseUser.email ?? undefined,
    displayName: firebaseUser.displayName ?? undefined,
    authProvider: resolveAuthProvider(firebaseUser),
    isGuest: false,
    activeSubProfileId: 'sub-self',
    subProfiles: [],
  };
}

// Kelola state autentikasi global (akun Firebase, mode tamu offline, login, logout, hapus akun).
export function AuthProvider({ children }: PropsWithChildren) {
  const [authState, setAuthState] = useState<AuthState>({
    isAuthenticated: false,
    isGuest: false,
    user: null,
    isLoading: true,
  });
  const [error, setError] = useState<string | null>(null);
  const [isRetryableError, setIsRetryableError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const unsubscribe = subscribeToAuth(async (firebaseUser) => {
      if (cancelled) return;
      if (firebaseUser) {
        setAuthState({
          isAuthenticated: true,
          isGuest: false,
          user: toUserProfile(firebaseUser),
          isLoading: false,
        });
        return;
      }

      try {
        const storedGuest = await AsyncStorage.getItem(GUEST_STORAGE_KEY);
        if (cancelled) return;
        if (storedGuest === 'true') {
          setAuthState({
            isAuthenticated: true,
            isGuest: true,
            user: GUEST_USER,
            isLoading: false,
          });
          return;
        }
      } catch {
        // Storage lookup fallback
      }

      if (!cancelled) {
        setAuthState({
          isAuthenticated: false,
          isGuest: false,
          user: null,
          isLoading: false,
        });
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    setError(null);
    setIsRetryableError(false);
    setAuthState((prev) => ({ ...prev, isLoading: true }));
    try {
      await AsyncStorage.removeItem(GUEST_STORAGE_KEY).catch(() => {});
      const user = await loginWithEmail(email, password);
      setAuthState({
        isAuthenticated: true,
        isGuest: false,
        user: toUserProfile(user),
        isLoading: false,
      });
    } catch (err) {
      setError(mapAuthError(err));
      setIsRetryableError(isRetryableAuthError(err));
      setAuthState((prev) => ({ ...prev, isLoading: false }));
      throw err;
    }
  }, []);

  const loginGoogle = useCallback(async () => {
    setError(null);
    setIsRetryableError(false);
    setAuthState((prev) => ({ ...prev, isLoading: true }));
    try {
      await AsyncStorage.removeItem(GUEST_STORAGE_KEY).catch(() => {});
      const user = await loginWithGoogle();
      setAuthState({
        isAuthenticated: true,
        isGuest: false,
        user: toUserProfile(user),
        isLoading: false,
      });
    } catch (err) {
      setError(mapAuthError(err));
      setIsRetryableError(isRetryableAuthError(err));
      setAuthState((prev) => ({ ...prev, isLoading: false }));
      throw err;
    }
  }, []);

  const register = useCallback(async (email: string, password: string, fullName?: string) => {
    setError(null);
    setIsRetryableError(false);
    setAuthState((prev) => ({ ...prev, isLoading: true }));
    try {
      await AsyncStorage.removeItem(GUEST_STORAGE_KEY).catch(() => {});
      const user = await registerWithEmail(email, password, fullName);
      setAuthState({
        isAuthenticated: true,
        isGuest: false,
        user: toUserProfile(user),
        isLoading: false,
      });
    } catch (err) {
      setError(mapAuthError(err));
      setIsRetryableError(isRetryableAuthError(err));
      setAuthState((prev) => ({ ...prev, isLoading: false }));
      throw err;
    }
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    setError(null);
    setIsRetryableError(false);
    setAuthState((prev) => ({ ...prev, isLoading: true }));
    try {
      await sendResetPasswordEmail(email);
      setAuthState((prev) => ({ ...prev, isLoading: false }));
    } catch (err) {
      setError(mapAuthError(err));
      setIsRetryableError(isRetryableAuthError(err));
      setAuthState((prev) => ({ ...prev, isLoading: false }));
      throw err;
    }
  }, []);

  // Aktifkan mode tamu lokal tanpa perlu koneksi atau akun Firebase.
  const continueAsGuest = useCallback(() => {
    setError(null);
    AsyncStorage.setItem(GUEST_STORAGE_KEY, 'true').catch(() => {});
    setAuthState({
      isAuthenticated: true,
      isGuest: true,
      user: GUEST_USER,
      isLoading: false,
    });
  }, []);

  const logout = useCallback(async () => {
    setError(null);
    await AsyncStorage.removeItem(GUEST_STORAGE_KEY).catch(() => {});
    try {
      await logoutFromFirebase();
    } catch {
      // Guest sessions are local-only; ignore Firebase logout failures.
    }
    setAuthState({
      isAuthenticated: false,
      isGuest: false,
      user: null,
      isLoading: false,
    });
  }, []);

  // Hapus akun Firebase beserta seluruh cache profil, antrean sync, dan riwayat lokal.
  const deleteAccount = useCallback(async (currentPassword?: string) => {
    setError(null);
    const uid = authState.user?.id;
    try {
      await deleteCurrentUserAccount(currentPassword);
      const keysToRemove = [
        GUEST_STORAGE_KEY,
        '@safora_sub_profiles',
        '@safora_active_profile_id',
        '@safora_account',
      ];
      if (uid) {
        keysToRemove.push(
          '@safora_profiles_migrated_' + uid,
          '@safora_profiles_cache_' + uid,
          '@safora_active_profile_' + uid
        );
        await clearSyncQueue(uid).catch(() => {});
      }
      await AsyncStorage.multiRemove(keysToRemove).catch(() => {});
      await historyService.clearAll(uid).catch(() => {});
      setAuthState({
        isAuthenticated: false,
        isGuest: false,
        user: null,
        isLoading: false,
      });
    } catch (err) {
      const message = mapAuthError(err);
      setError(message);
      throw new Error(message);
    }
  }, [authState.user?.id]);

  const clearError = useCallback(() => {
    setError(null);
    setIsRetryableError(false);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      ...authState,
      error,
      isRetryableError,
      login,
      loginGoogle,
      register,
      resetPassword,
      continueAsGuest,
      logout,
      deleteAccount,
      clearError,
    }),
    [
      authState,
      clearError,
      continueAsGuest,
      deleteAccount,
      error,
      isRetryableError,
      login,
      loginGoogle,
      logout,
      register,
      resetPassword,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = React.use(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
