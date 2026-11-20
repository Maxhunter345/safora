import React, {
  PropsWithChildren,
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  loginWithEmail,
  logoutFromFirebase,
  mapAuthError,
  registerWithEmail,
  sendResetPasswordEmail,
  subscribeToAuth,
} from '../services/authService';
import { checkIsOnline } from '../services/networkQualityService';
import { AuthState, UserProfile } from '../types/profile';

const GUEST_USER: UserProfile = {
  id: 'user-guest',
  isGuest: true,
  activeSubProfileId: 'sub-self',
  subProfiles: [],
};

type AuthContextValue = AuthState & {
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, fullName?: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  continueAsGuest: () => void;
  logout: () => Promise<void>;
  clearError: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function toUserProfile(uid: string, email?: string | null): UserProfile {
  return {
    id: uid,
    email: email ?? undefined,
    isGuest: false,
    activeSubProfileId: 'sub-self',
    subProfiles: [],
  };
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [authState, setAuthState] = useState<AuthState>({
    isAuthenticated: false,
    isGuest: false,
    user: null,
    isLoading: true,
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToAuth((firebaseUser) => {
      if (firebaseUser) {
        setAuthState({
          isAuthenticated: true,
          isGuest: false,
          user: toUserProfile(firebaseUser.uid, firebaseUser.email),
          isLoading: false,
        });
        return;
      }

      setAuthState((prev) => {
        if (prev.isGuest) {
          return { ...prev, isLoading: false };
        }
        return {
          isAuthenticated: false,
          isGuest: false,
          user: null,
          isLoading: false,
        };
      });
    });

    return unsubscribe;
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    setError(null);
    setAuthState((prev) => ({ ...prev, isLoading: true }));
    const normalizedEmail = email.trim().toLowerCase();

    try {
      const user = await loginWithEmail(email, password);
      // Cache credentials locally so user can log in offline if needed in the future
      await AsyncStorage.setItem(
        `@safora_offline_auth_${normalizedEmail}`,
        JSON.stringify({
          uid: user.uid,
          email: user.email || normalizedEmail,
          password,
          displayName: user.displayName || '',
        })
      ).catch(console.warn);

      setAuthState({
        isAuthenticated: true,
        isGuest: false,
        user: toUserProfile(user.uid, user.email),
        isLoading: false,
      });
    } catch (err) {
      // If offline, check if account is already cached locally on device
      const isOnline = await checkIsOnline();
      if (!isOnline) {
        try {
          const cachedRaw = await AsyncStorage.getItem(`@safora_offline_auth_${normalizedEmail}`);
          if (cachedRaw) {
            const cached = JSON.parse(cachedRaw);
            if (cached.password === password) {
              // Successfully authenticated offline with known local account
              setAuthState({
                isAuthenticated: true,
                isGuest: false,
                user: toUserProfile(cached.uid, cached.email),
                isLoading: false,
              });
              return;
            } else {
              const wrongPassMsg = 'Password yang dimasukkan salah.';
              setError(wrongPassMsg);
              setAuthState((prev) => ({ ...prev, isLoading: false }));
              throw new Error(wrongPassMsg);
            }
          }
        } catch (offlineErr: any) {
          if (offlineErr?.message === 'Password yang dimasukkan salah.') {
            throw offlineErr;
          }
        }
      }

      setError(mapAuthError(err));
      setAuthState((prev) => ({ ...prev, isLoading: false }));
      throw err;
    }
  }, []);

  const register = useCallback(async (email: string, password: string, fullName?: string) => {
    setError(null);
    setAuthState((prev) => ({ ...prev, isLoading: true }));
    const normalizedEmail = email.trim().toLowerCase();

    try {
      const user = await registerWithEmail(email, password, fullName);
      // Cache newly registered credentials for offline fallback
      await AsyncStorage.setItem(
        `@safora_offline_auth_${normalizedEmail}`,
        JSON.stringify({
          uid: user.uid,
          email: user.email || normalizedEmail,
          password,
          displayName: fullName || user.displayName || '',
        })
      ).catch(console.warn);

      setAuthState({
        isAuthenticated: true,
        isGuest: false,
        user: toUserProfile(user.uid, user.email),
        isLoading: false,
      });
    } catch (err) {
      setError(mapAuthError(err));
      setAuthState((prev) => ({ ...prev, isLoading: false }));
      throw err;
    }
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    setError(null);
    setAuthState((prev) => ({ ...prev, isLoading: true }));
    try {
      await sendResetPasswordEmail(email);
      setAuthState((prev) => ({ ...prev, isLoading: false }));
    } catch (err) {
      setError(mapAuthError(err));
      setAuthState((prev) => ({ ...prev, isLoading: false }));
      throw err;
    }
  }, []);

  const continueAsGuest = useCallback(() => {
    setError(null);
    setAuthState({
      isAuthenticated: true,
      isGuest: true,
      user: GUEST_USER,
      isLoading: false,
    });
  }, []);

  const logout = useCallback(async () => {
    setError(null);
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

  const clearError = useCallback(() => setError(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      ...authState,
      error,
      login,
      register,
      resetPassword,
      continueAsGuest,
      logout,
      clearError,
    }),
    [authState, clearError, continueAsGuest, error, login, logout, register, resetPassword]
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
