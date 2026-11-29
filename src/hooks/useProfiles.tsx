import React, { PropsWithChildren, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { collection, deleteDoc, doc, onSnapshot, setDoc } from 'firebase/firestore';

import { db } from '../services/firebase';
import { updateUserDocument } from '../services/userProfileService';
import { CustomAllergen, SubProfile } from '../types/profile';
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
  enabledProfiles: SubProfile[];
  activeProfile: SubProfile | null;
  activeAllergens: string[];
  activeProfileId: string;
  syncError: string | null;
  switchProfile: (id: string) => void;
  toggleSubProfileEnabled: (id: string) => void;
  setSubProfileEnabled: (id: string, enabled: boolean) => void;
  toggleAllergen: (allergenId: string) => void;
  removeAllergen: (allergenId: string) => void;
  addAllergen: (allergenId: string) => void;
  addCustomAllergen: (allergen: CustomAllergen) => void;
  removeCustomAllergen: (id: string) => void;
  toggleCustomAllergen: (id: string) => void;
  addSubProfile: (name: string, relationship: SubProfile['relationship'], initialAllergens?: string[], avatar?: string) => void;
  updateSubProfile: (id: string, name: string, relationship: SubProfile['relationship'], avatar?: string) => void;
  deleteSubProfile: (id: string) => void;
  updateAccount: (details: AccountDetails) => void;
};

const INITIAL_ACCOUNT: AccountDetails = { name: '', email: '', password: '' };
const ProfileContext = React.createContext<ProfileContextValue | null>(null);

export function ProfileProvider({ children }: PropsWithChildren) {
  const { user, isGuest } = useAuth();
  const uid = !isGuest && user ? user.id : null;
  const [account, setAccount] = useState<AccountDetails>(INITIAL_ACCOUNT);
  const [subProfiles, setSubProfiles] = useState<SubProfile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState('');
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const profilesRef = useRef<SubProfile[]>([]);
  const activeIdRef = useRef('');
  const migrationAttemptedRef = useRef<string | null>(null);

  const replaceProfiles = useCallback((profiles: SubProfile[]) => {
    profilesRef.current = profiles;
    setSubProfiles(profiles);
  }, []);

  const replaceActiveId = useCallback((id: string) => {
    activeIdRef.current = id;
    setActiveProfileId(id);
  }, []);

  useEffect(() => {
    let cancelled = false;
    // Account changes must clear data from the previous identity before new snapshots arrive.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    replaceProfiles([]);
    replaceActiveId('');
    setAccount(INITIAL_ACCOUNT);
    setLoadedFor(null);
    setSyncError(null);

    if (isGuest) {
      async function loadGuest() {
        try {
          const [rawProfiles, rawActiveId, rawAccount] = await Promise.all([
            AsyncStorage.getItem(STORAGE_KEYS.SUB_PROFILES),
            AsyncStorage.getItem(STORAGE_KEYS.ACTIVE_PROFILE_ID),
            AsyncStorage.getItem(STORAGE_KEYS.ACCOUNT),
          ]);
          if (cancelled) return;
          const parsed = rawProfiles ? JSON.parse(rawProfiles) : [];
          const legacyMock = Array.isArray(parsed) && parsed.some(
            (p: SubProfile) => p.id === 'sub-self' && p.name?.includes('Murni')
          );
          const initialProfiles = Array.isArray(parsed) && !legacyMock && parsed.length > 0
            ? parsed
            : [{
                id: 'sub-self',
                name: 'Saya',
                avatar: 'user',
                relationship: 'Self' as const,
                allergens: [],
                customAllergens: [],
                enabled: true,
                createdAt: Date.now(),
              }];
          replaceProfiles(initialProfiles);
          replaceActiveId(rawActiveId && initialProfiles.some(p => p.id === rawActiveId) ? rawActiveId : initialProfiles[0].id);
          const savedAccount = rawAccount ? JSON.parse(rawAccount) : null;
          if (savedAccount && savedAccount.name !== 'Murni') setAccount(savedAccount);
        } catch (error) {
          console.warn('Failed to load guest profiles', error);
        } finally {
          if (!cancelled) setLoadedFor('guest');
        }
      }
      loadGuest();
      return () => { cancelled = true; };
    }

    if (!uid) return () => { cancelled = true; };

    setAccount({ name: user?.displayName || '', email: user?.email || '', password: '' });
    const unsubscribeProfiles = onSnapshot(
      collection(db, 'users', uid, 'subProfiles'),
      (snapshot) => {
        if (cancelled) return;
        const cloudProfiles = snapshot.docs.map((item) => item.data() as SubProfile);
        replaceProfiles(cloudProfiles);
        setLoadedFor(uid);
        if (!snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites) setSyncError(null);

        // Import local profiles from the previous app version only when they belong
        // to this email and the cloud still contains just the empty starter profile.
        if (snapshot.metadata.fromCache || migrationAttemptedRef.current === uid) return;
        migrationAttemptedRef.current = uid;
        const starterOnly = (
          cloudProfiles.length === 1 &&
          cloudProfiles[0].id === 'sub-self' &&
          cloudProfiles[0].allergens.length === 0 &&
          !cloudProfiles[0].customAllergens?.length
        );
        const migrationKey = '@safora_profiles_migrated_' + uid;
        if (!starterOnly) {
          AsyncStorage.setItem(migrationKey, '1').catch(console.warn);
          return;
        }
        Promise.all([
          AsyncStorage.getItem(migrationKey),
          AsyncStorage.getItem(STORAGE_KEYS.SUB_PROFILES),
          AsyncStorage.getItem(STORAGE_KEYS.ACCOUNT),
          AsyncStorage.getItem(STORAGE_KEYS.ACTIVE_PROFILE_ID),
        ]).then(async ([migrated, rawProfiles, rawAccount, rawActiveId]) => {
          if (cancelled || migrated || !rawProfiles || !rawAccount) return;
          const localAccount = JSON.parse(rawAccount) as AccountDetails;
          const localProfiles = JSON.parse(rawProfiles) as SubProfile[];
          if (localAccount.email?.toLowerCase() !== user?.email?.toLowerCase() ||
              !Array.isArray(localProfiles) || localProfiles.length === 0) return;
          await Promise.all(localProfiles.map((profile) =>
            setDoc(doc(db, 'users', uid, 'subProfiles', profile.id), profile)
          ));
          if (rawActiveId && localProfiles.some((profile) => profile.id === rawActiveId)) {
            await updateUserDocument(uid, { activeSubProfileId: rawActiveId });
          }
          await AsyncStorage.setItem(migrationKey, '1');
        }).catch((error) => {
          console.warn('Failed to import local profiles', error);
          setSyncError('Profil lama belum berhasil dipindahkan ke Firestore.');
        });
      },
      (error) => {
        console.warn('Failed to sync profiles from Firestore', error);
        setSyncError('Profil tidak dapat dimuat dari Firestore. Periksa koneksi atau izin akun.');
      }
    );
    const unsubscribeUser = onSnapshot(
      doc(db, 'users', uid),
      (snapshot) => {
        if (cancelled || !snapshot.exists()) return;
        const data = snapshot.data();
        replaceActiveId(data.activeSubProfileId || '');
        setAccount({
          name: data.displayName || user?.displayName || '',
          email: data.email || user?.email || '',
          password: '',
        });
      },
      (error) => {
        console.warn('Failed to sync active profile from Firestore', error);
        setSyncError('Profil aktif tidak dapat dimuat dari Firestore.');
      }
    );
    return () => {
      cancelled = true;
      unsubscribeProfiles();
      unsubscribeUser();
    };
  }, [uid, isGuest, user?.email, user?.displayName, replaceProfiles, replaceActiveId]);

  useEffect(() => {
    if (!isGuest || loadedFor !== 'guest') return;
    AsyncStorage.setItem(STORAGE_KEYS.SUB_PROFILES, JSON.stringify(subProfiles)).catch(console.warn);
  }, [subProfiles, isGuest, loadedFor]);

  useEffect(() => {
    if (!isGuest || loadedFor !== 'guest') return;
    AsyncStorage.setItem(STORAGE_KEYS.ACTIVE_PROFILE_ID, activeProfileId).catch(console.warn);
  }, [activeProfileId, isGuest, loadedFor]);

  useEffect(() => {
    if (!isGuest || loadedFor !== 'guest') return;
    AsyncStorage.setItem(STORAGE_KEYS.ACCOUNT, JSON.stringify(account)).catch(console.warn);
  }, [account, isGuest, loadedFor]);

  const saveProfile = useCallback((profile: SubProfile) => {
    if (!uid) return;
    setDoc(doc(db, 'users', uid, 'subProfiles', profile.id), profile)
      .then(() => setSyncError(null))
      .catch((error) => {
        console.warn('Failed to save profile to Firestore', error);
        setSyncError('Perubahan profil belum tersimpan di Firestore. Periksa koneksi atau izin akun.');
      });
  }, [uid]);

  const editProfile = useCallback((id: string, edit: (profile: SubProfile) => SubProfile) => {
    const current = profilesRef.current;
    const targetId = id || activeProfileId || activeIdRef.current || current[0]?.id;
    if (!targetId) return;
    const previous = current.find((profile) => profile.id === targetId);
    if (!previous) return;
    const nextProfile = edit(previous);
    replaceProfiles(current.map((profile) => profile.id === targetId ? nextProfile : profile));
    saveProfile(nextProfile);
  }, [replaceProfiles, saveProfile, activeProfileId]);

  const activeProfile = useMemo(
    () => subProfiles.find((profile) => profile.id === activeProfileId) ?? subProfiles[0] ?? null,
    [activeProfileId, subProfiles]
  );
  const activeAllergens = useMemo(() => activeProfile?.allergens ?? [], [activeProfile]);
  const enabledProfiles = useMemo(
    () => subProfiles.filter((profile) => profile.enabled !== false),
    [subProfiles]
  );

  const getActiveTargetId = useCallback(() => {
    return activeProfileId || activeIdRef.current || profilesRef.current[0]?.id || '';
  }, [activeProfileId]);

  const switchProfile = useCallback((id: string) => {
    replaceActiveId(id);
    if (uid) updateUserDocument(uid, { activeSubProfileId: id })
      .catch((error) => console.warn('Failed to save active profile', error));
  }, [replaceActiveId, uid]);

  const toggleSubProfileEnabled = useCallback((id: string) => {
    editProfile(id, (profile) => ({
      ...profile,
      enabled: profile.enabled === false ? true : false,
    }));
  }, [editProfile]);

  const setSubProfileEnabled = useCallback((id: string, enabled: boolean) => {
    editProfile(id, (profile) => ({
      ...profile,
      enabled,
    }));
  }, [editProfile]);

  const toggleAllergen = useCallback((allergenId: string) => {
    editProfile(getActiveTargetId(), (profile) => {
      const hasAllergen = profile.allergens.some((item) => item.toLowerCase() === allergenId.toLowerCase());
      return {
        ...profile,
        allergens: hasAllergen
          ? profile.allergens.filter((item) => item.toLowerCase() !== allergenId.toLowerCase())
          : [...profile.allergens, allergenId],
      };
    });
  }, [editProfile, getActiveTargetId]);

  const removeAllergen = useCallback((allergenId: string) => {
    editProfile(getActiveTargetId(), (profile) => ({
      ...profile,
      allergens: profile.allergens.filter((item) => item.toLowerCase() !== allergenId.toLowerCase()),
    }));
  }, [editProfile, getActiveTargetId]);

  const addAllergen = useCallback((allergenId: string) => {
    const normalized = allergenId.trim().toLowerCase();
    if (!normalized) return;
    editProfile(getActiveTargetId(), (profile) => profile.allergens.some(
      (item) => item.toLowerCase() === normalized
    ) ? profile : { ...profile, allergens: [...profile.allergens, normalized] });
  }, [editProfile, getActiveTargetId]);

  const addCustomAllergen = useCallback((allergen: CustomAllergen) => {
    editProfile(getActiveTargetId(), (profile) => ({
      ...profile,
      customAllergens: [...(profile.customAllergens || []), allergen],
    }));
  }, [editProfile, getActiveTargetId]);

  const removeCustomAllergen = useCallback((id: string) => {
    editProfile(getActiveTargetId(), (profile) => ({
      ...profile,
      customAllergens: (profile.customAllergens || []).filter((item) => item.id !== id),
    }));
  }, [editProfile, getActiveTargetId]);

  const toggleCustomAllergen = useCallback((id: string) => {
    editProfile(getActiveTargetId(), (profile) => ({
      ...profile,
      customAllergens: (profile.customAllergens || []).map((ca) =>
        ca.id === id ? { ...ca, enabled: ca.enabled === false ? true : false } : ca
      ),
    }));
  }, [editProfile, getActiveTargetId]);

  const addSubProfile = useCallback((name: string, relationship: SubProfile['relationship'], initialAllergens: string[] = [], avatar: string = 'user') => {
    const profile: SubProfile = {
      id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: name.trim(),
      avatar: avatar || 'user',
      relationship,
      allergens: initialAllergens,
      customAllergens: [],
      enabled: true,
      createdAt: Date.now(),
    };
    replaceProfiles([...profilesRef.current, profile]);
    replaceActiveId(profile.id);
    saveProfile(profile);
    if (uid) updateUserDocument(uid, { activeSubProfileId: profile.id })
      .catch((error) => console.warn('Failed to save active profile', error));
  }, [replaceProfiles, replaceActiveId, saveProfile, uid]);

  const updateSubProfile = useCallback((id: string, name: string, relationship: SubProfile['relationship'], avatar?: string) => {
    editProfile(id, (profile) => ({
      ...profile,
      name: name.trim(),
      relationship,
      avatar: avatar !== undefined ? avatar : profile.avatar,
    }));
  }, [editProfile]);

  const deleteSubProfile = useCallback((id: string) => {
    if (profilesRef.current.length <= 1) return;
    const next = profilesRef.current.filter((profile) => profile.id !== id);
    if (next.length === 0) return;
    replaceProfiles(next);
    if (activeIdRef.current === id) {
      const nextId = next[0].id;
      replaceActiveId(nextId);
      if (uid) updateUserDocument(uid, { activeSubProfileId: nextId })
        .catch((error) => console.warn('Failed to save active profile', error));
    }
    if (uid) deleteDoc(doc(db, 'users', uid, 'subProfiles', id))
      .catch((error) => {
        console.warn('Failed to delete profile from Firestore', error);
        setSyncError('Penghapusan profil belum tersimpan di Firestore.');
      });
  }, [replaceProfiles, replaceActiveId, uid]);

  const updateAccount = useCallback((details: AccountDetails) => {
    const nextName = details.name.trim();
    setAccount({ ...details, name: nextName, password: uid ? '' : details.password });
    const next = profilesRef.current.map((profile) =>
      profile.relationship === 'Self' ? { ...profile, name: `${nextName} (Self)` } : profile
    );
    replaceProfiles(next);
    if (uid) {
      updateUserDocument(uid, { displayName: nextName, email: details.email })
        .catch((error) => console.warn('Failed to save account details', error));
      next.filter((profile) => profile.relationship === 'Self').forEach(saveProfile);
    }
  }, [replaceProfiles, saveProfile, uid]);

  const value = useMemo<ProfileContextValue>(() => ({
    account, subProfiles, enabledProfiles, activeProfile, activeAllergens, activeProfileId, syncError,
    switchProfile, toggleSubProfileEnabled, setSubProfileEnabled, toggleAllergen, removeAllergen, addAllergen, addCustomAllergen,
    removeCustomAllergen, toggleCustomAllergen, addSubProfile, updateSubProfile, deleteSubProfile, updateAccount,
  }), [account, subProfiles, enabledProfiles, activeProfile, activeAllergens, activeProfileId, syncError,
    switchProfile, toggleSubProfileEnabled, setSubProfileEnabled, toggleAllergen, removeAllergen, addAllergen, addCustomAllergen,
    removeCustomAllergen, toggleCustomAllergen, addSubProfile, updateSubProfile, deleteSubProfile, updateAccount]);

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfiles() {
  const context = React.useContext(ProfileContext);
  if (!context) throw new Error('useProfiles must be used within ProfileProvider');
  return context;
}
