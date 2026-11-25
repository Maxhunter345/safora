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
import { AuthState, UserProfile } from '../types/profile';

const GUEST_STORAGE_KEY = '@safora_is_guest';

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
    let cancelled = false;
    const unsubscribe = subscribeToAuth(async (firebaseUser) => {
      if (cancelled) return;
      if (firebaseUser) {
        setAuthState({
          isAuthenticated: true,
          isGuest: false,
          user: toUserProfile(firebaseUser.uid, firebaseUser.email),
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
    setAuthState((prev) => ({ ...prev, isLoading: true }));
    try {
      await AsyncStorage.removeItem(GUEST_STORAGE_KEY).catch(() => {});
      const user = await loginWithEmail(email, password);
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

  const register = useCallback(async (email: string, password: string, fullName?: string) => {
    setError(null);
    setAuthState((prev) => ({ ...prev, isLoading: true }));
    try {
      await AsyncStorage.removeItem(GUEST_STORAGE_KEY).catch(() => {});
      const user = await registerWithEmail(email, password, fullName);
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
