import React, { PropsWithChildren, useCallback, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { SubProfile } from '../types/profile';
import { useAuth } from './useAuth';

const STORAGE_KEYS = {
  SUB_PROFILES: '@safora_sub_profiles',
  ACTIVE_PROFILE_ID: '@safora_active_profile_id',
  ACCOUNT: '@safora_account',
};

export type AccountDetails = {
  name: string;
  email: string;
  password: string;
};

type ProfileContextValue = {
  account: AccountDetails;
  subProfiles: SubProfile[];
  activeProfile: SubProfile | null;
  activeAllergens: string[];
  activeProfileId: string;
  switchProfile: (id: string) => void;
  toggleAllergen: (allergenId: string) => void;
  removeAllergen: (allergenId: string) => void;
  addAllergen: (allergenId: string) => void;
  addCustomAllergen: (allergen: import('../types/profile').CustomAllergen) => void;
  removeCustomAllergen: (id: string) => void;
  addSubProfile: (name: string, relationship: SubProfile['relationship'], initialAllergens?: string[]) => void;
  updateSubProfile: (id: string, name: string, relationship: SubProfile['relationship']) => void;
  deleteSubProfile: (id: string) => void;
  updateAccount: (details: AccountDetails) => void;
};

const INITIAL_ACCOUNT: AccountDetails = {
  name: '',
  email: '',
  password: '',
};

const ProfileContext = React.createContext<ProfileContextValue | null>(null);

export function ProfileProvider({ children }: PropsWithChildren) {
  const { user, isGuest } = useAuth();
  const [account, setAccount] = useState<AccountDetails>(INITIAL_ACCOUNT);
  const [subProfiles, setSubProfiles] = useState<SubProfile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string>('');
  const [isLoaded, setIsLoaded] = useState(false);

  // Load from local storage (AsyncStorage) on initial mount
  useEffect(() => {
    async function loadPersistedData() {
      try {
        const storedProfiles = await AsyncStorage.getItem(STORAGE_KEYS.SUB_PROFILES);
        if (storedProfiles) {
          const parsed = JSON.parse(storedProfiles);
          // Check for legacy mock data (e.g. initial template data 'Murni (Self)')
          const isLegacyMock =
            Array.isArray(parsed) &&
            parsed.some((p: SubProfile) => p.id === 'sub-self' && typeof p.name === 'string' && p.name.includes('Murni'));

          if (isLegacyMock) {
            await AsyncStorage.removeItem(STORAGE_KEYS.SUB_PROFILES);
            await AsyncStorage.removeItem(STORAGE_KEYS.ACTIVE_PROFILE_ID);
            setSubProfiles([]);
            setActiveProfileId('');
          } else if (Array.isArray(parsed)) {
            setSubProfiles(parsed);
          }
        }

        const storedActiveId = await AsyncStorage.getItem(STORAGE_KEYS.ACTIVE_PROFILE_ID);
        if (storedActiveId) {
          setActiveProfileId(storedActiveId);
        }

        const storedAccount = await AsyncStorage.getItem(STORAGE_KEYS.ACCOUNT);
        if (storedAccount) {
          const parsedAccount = JSON.parse(storedAccount);
          const isLegacyAccount = parsedAccount?.name === 'Murni';
          if (isLegacyAccount) {
            await AsyncStorage.removeItem(STORAGE_KEYS.ACCOUNT);
          } else {
            setAccount(parsedAccount);
          }
        }
      } catch (e) {
        console.warn('Failed to load profiles from local storage', e);
      } finally {
        setIsLoaded(true);
      }
    }
    loadPersistedData();
  }, []);

  // Sync auth details when logging in
  useEffect(() => {
    if (user?.email && !account.email) {
      setAccount((prev) => ({
        ...prev,
        email: user.email || prev.email,
      }));
    }
  }, [user, account.email]);

  // Persist subProfiles (food allergen lists) to local storage whenever modified
  useEffect(() => {
    if (!isLoaded) return;
    AsyncStorage.setItem(STORAGE_KEYS.SUB_PROFILES, JSON.stringify(subProfiles)).catch(console.warn);
  }, [subProfiles, isLoaded]);

  // Persist activeProfileId to local storage
  useEffect(() => {
    if (!isLoaded) return;
    AsyncStorage.setItem(STORAGE_KEYS.ACTIVE_PROFILE_ID, activeProfileId).catch(console.warn);
  }, [activeProfileId, isLoaded]);

  // Persist account to local storage
  useEffect(() => {
    if (!isLoaded) return;
    AsyncStorage.setItem(STORAGE_KEYS.ACCOUNT, JSON.stringify(account)).catch(console.warn);
  }, [account, isLoaded]);

  const activeProfile = useMemo(
    () => subProfiles.find((profile) => profile.id === activeProfileId) ?? subProfiles[0] ?? null,
    [activeProfileId, subProfiles]
  );

  const activeAllergens = useMemo(() => activeProfile?.allergens ?? [], [activeProfile]);

  const switchProfile = useCallback((id: string) => {
    setActiveProfileId(id);
  }, []);

  const toggleAllergen = useCallback((allergenId: string) => {
    setSubProfiles((profiles) =>
      profiles.map((profile) => {
        if (profile.id !== activeProfileId) return profile;
        const hasAllergen = profile.allergens.some((item) => item.toLowerCase() === allergenId.toLowerCase());
        return {
          ...profile,
          allergens: hasAllergen
            ? profile.allergens.filter((item) => item.toLowerCase() !== allergenId.toLowerCase())
            : [...profile.allergens, allergenId],
        };
      })
    );
  }, [activeProfileId]);

  const removeAllergen = useCallback((allergenId: string) => {
    setSubProfiles((profiles) =>
      profiles.map((profile) =>
        profile.id === activeProfileId
          ? { ...profile, allergens: profile.allergens.filter((item) => item.toLowerCase() !== allergenId.toLowerCase()) }
          : profile
      )
    );
  }, [activeProfileId]);

  const addAllergen = useCallback((allergenId: string) => {
    const normalized = allergenId.trim().toLowerCase();
    if (!normalized) return;

    setSubProfiles((profiles) =>
      profiles.map((profile) => {
        if (profile.id !== activeProfileId || profile.allergens.some((item) => item.toLowerCase() === normalized)) {
          return profile;
        }
        return { ...profile, allergens: [...profile.allergens, normalized] };
      })
    );
  }, [activeProfileId]);

  const addCustomAllergen = useCallback((newCustomAllergen: import('../types/profile').CustomAllergen) => {
    setSubProfiles((profiles) =>
      profiles.map((profile) => {
        if (profile.id !== activeProfileId) return profile;
        return {
          ...profile,
          customAllergens: [...(profile.customAllergens || []), newCustomAllergen],
        };
      })
    );
  }, [activeProfileId]);

  const removeCustomAllergen = useCallback((id: string) => {
    setSubProfiles((profiles) =>
      profiles.map((profile) => {
        if (profile.id !== activeProfileId) return profile;
        return {
          ...profile,
          customAllergens: (profile.customAllergens || []).filter((ca) => ca.id !== id),
        };
      })
    );
  }, [activeProfileId]);

  const addSubProfile = useCallback((name: string, relationship: SubProfile['relationship'], initialAllergens: string[] = []) => {
    const profile: SubProfile = {
      id: `sub-${Date.now()}`,
      name: name.trim(),
      avatar: 'user',
      relationship,
      allergens: initialAllergens,
      createdAt: Date.now(),
    };
    setSubProfiles((profiles) => [...profiles, profile]);
    setActiveProfileId(profile.id);
  }, []);

  const updateSubProfile = useCallback((id: string, name: string, relationship: SubProfile['relationship']) => {
    setSubProfiles((profiles) =>
      profiles.map((profile) =>
        profile.id === id ? { ...profile, name: name.trim(), relationship } : profile
      )
    );
  }, []);

  const deleteSubProfile = useCallback((id: string) => {
    setSubProfiles((profiles) => {
      const next = profiles.filter((profile) => profile.id !== id);
      if (activeProfileId === id) {
        setActiveProfileId(next[0]?.id || '');
      }
      return next;
    });
  }, [activeProfileId]);

  const updateAccount = useCallback((details: AccountDetails) => {
    const nextName = details.name.trim();
    setAccount({ ...details, name: nextName });
    setSubProfiles((profiles) =>
      profiles.map((profile) =>
        profile.relationship === 'Self' ? { ...profile, name: `${nextName} (Self)` } : profile
      )
    );
  }, []);

  const value = useMemo<ProfileContextValue>(() => ({
    account,
    subProfiles,
    activeProfile,
    activeAllergens,
    activeProfileId,
    switchProfile,
    toggleAllergen,
    removeAllergen,
    addAllergen,
    addCustomAllergen,
    removeCustomAllergen,
    addSubProfile,
    updateSubProfile,
    deleteSubProfile,
    updateAccount,
  }), [account, activeAllergens, activeProfile, activeProfileId, addAllergen, addCustomAllergen, removeCustomAllergen, addSubProfile, deleteSubProfile, removeAllergen, subProfiles, switchProfile, toggleAllergen, updateAccount, updateSubProfile]);

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfiles() {
  const context = React.use(ProfileContext);
  if (!context) throw new Error('useProfiles must be used within ProfileProvider');
  return context;
}
