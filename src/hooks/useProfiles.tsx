import React, { PropsWithChildren, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { collection, deleteDoc, doc, onSnapshot, setDoc } from 'firebase/firestore';

import { db } from '../services/firebase';
import { updateUserDocument } from '../services/userProfileService';
import { CustomAllergen, SubProfile } from '../types/profile';
import { useAuth } from './useAuth';
import { useLanguage } from '../i18n/LanguageContext';
import { useToast } from '../context/ToastContext';
import { checkIsOnline, withNetworkTimeout } from '../services/networkQualityService';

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
  syncError: string | null;
  isSaving: boolean;
  switchProfile: (id: string) => void;
  toggleAllergen: (allergenId: string) => void;
  removeAllergen: (allergenId: string) => void;
  addAllergen: (allergenId: string) => void;
  addCustomAllergen: (allergen: CustomAllergen) => void;
  removeCustomAllergen: (id: string) => void;
  addSubProfile: (name: string, relationship: SubProfile['relationship'], initialAllergens?: string[]) => void;
  updateSubProfile: (id: string, name: string, relationship: SubProfile['relationship']) => void;
  deleteSubProfile: (id: string) => void;
  updateAccount: (details: AccountDetails) => void;
};

const INITIAL_ACCOUNT: AccountDetails = { name: '', email: '', password: '' };
const ProfileContext = React.createContext<ProfileContextValue | null>(null);

export function ProfileProvider({ children }: PropsWithChildren) {
  const { user, isGuest } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();
  const uid = !isGuest && user ? user.id : null;
  const [account, setAccount] = useState<AccountDetails>(INITIAL_ACCOUNT);
  const [subProfiles, setSubProfiles] = useState<SubProfile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState('');
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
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
          replaceProfiles(Array.isArray(parsed) && !legacyMock ? parsed : []);
          replaceActiveId(!legacyMock ? rawActiveId || '' : '');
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

    // Restore cached account data immediately so offline users have their data ready instantly
    AsyncStorage.getItem(`@safora_sub_profiles_${uid}`).then((cached) => {
      if (!cancelled && cached) {
        try {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) {
            replaceProfiles(parsed);
          }
        } catch {}
      }
    });

    AsyncStorage.getItem(`@safora_active_profile_id_${uid}`).then((cachedActive) => {
      if (!cancelled && cachedActive) {
        replaceActiveId(cachedActive);
      }
    });

    AsyncStorage.getItem(`@safora_account_${uid}`).then((cachedAcc) => {
      if (!cancelled && cachedAcc) {
        try {
          const parsed = JSON.parse(cachedAcc);
          if (parsed && (parsed.name || parsed.email)) {
            setAccount(parsed);
          }
        } catch {}
      }
    });

    setAccount({ name: user?.displayName || '', email: user?.email || '', password: '' });
    const unsubscribeProfiles = onSnapshot(
      collection(db, 'users', uid, 'subProfiles'),
      (snapshot) => {
        if (cancelled) return;
        const cloudProfiles = snapshot.docs.map((item) => item.data() as SubProfile);
        replaceProfiles(cloudProfiles);
        setLoadedFor(uid);
        if (cloudProfiles.length > 0) {
          AsyncStorage.setItem(`@safora_sub_profiles_${uid}`, JSON.stringify(cloudProfiles)).catch(console.warn);
        }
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
      async (error) => {
        const isOnline = await checkIsOnline();
        if (!isOnline) {
          // Device is offline: expected behavior, keep local data active
          return;
        }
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
      async (error) => {
        const isOnline = await checkIsOnline();
        if (!isOnline) return;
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

  // Maintain local disk persistence for logged-in user so offline access is 100% available
  useEffect(() => {
    if (!uid) return;
    if (subProfiles.length > 0) {
      AsyncStorage.setItem(`@safora_sub_profiles_${uid}`, JSON.stringify(subProfiles)).catch(console.warn);
    }
  }, [subProfiles, uid]);

  useEffect(() => {
    if (!uid) return;
    if (activeProfileId) {
      AsyncStorage.setItem(`@safora_active_profile_id_${uid}`, activeProfileId).catch(console.warn);
    }
  }, [activeProfileId, uid]);

  useEffect(() => {
    if (!uid) return;
    if (account.name || account.email) {
      AsyncStorage.setItem(`@safora_account_${uid}`, JSON.stringify(account)).catch(console.warn);
    }
  }, [account, uid]);

  const performOnlineSave = useCallback(
    async (action: () => Promise<void>, onSuccess: () => void): Promise<boolean> => {
      // 1. Always update local state immediately (Offline-First principle)
      onSuccess();

      // 2. If guest or no uid, action is already complete
      if (isGuest || !uid) {
        return true;
      }

      // 3. Online mode: check connectivity for cloud sync
      const isOnline = await checkIsOnline();
      if (!isOnline) {
        // Data is safely stored locally on device; cloud sync will occur when connection is restored
        return true;
      }

      // 4. Online mode: sync with Firestore in the background
      setIsSaving(true);
      try {
        await withNetworkTimeout(action(), 6000);
        setSyncError(null);
        setIsSaving(false);
        return true;
      } catch (error) {
        console.warn('Cloud sync deferred:', error);
        setIsSaving(false);
        return true;
      }
    },
    [isGuest, uid]
  );

  const saveProfile = useCallback((profile: SubProfile) => {
    if (!uid) return;
    setDoc(doc(db, 'users', uid, 'subProfiles', profile.id), profile)
      .then(() => setSyncError(null))
      .catch(async (error) => {
        const isOnline = await checkIsOnline();
        if (!isOnline) return;
        console.warn('Failed to save profile to Firestore', error);
        setSyncError('Perubahan profil belum tersimpan di Firestore. Periksa koneksi atau izin akun.');
      });
  }, [uid]);

  const editProfile = useCallback(
    async (id: string, edit: (profile: SubProfile) => SubProfile) => {
      const current = profilesRef.current;
      const previous = current.find((profile) => profile.id === id);
      if (!previous) return;
      const nextProfile = edit(previous);

      await performOnlineSave(
        async () => {
          if (uid) {
            await setDoc(doc(db, 'users', uid, 'subProfiles', nextProfile.id), nextProfile);
          }
        },
        () => {
          replaceProfiles(current.map((profile) => (profile.id === id ? nextProfile : profile)));
        }
      );
    },
    [performOnlineSave, replaceProfiles, uid]
  );

  const activeProfile = useMemo(
    () => subProfiles.find((profile) => profile.id === activeProfileId) ?? subProfiles[0] ?? null,
    [activeProfileId, subProfiles]
  );
  const activeAllergens = useMemo(() => activeProfile?.allergens ?? [], [activeProfile]);

  const switchProfile = useCallback((id: string) => {
    replaceActiveId(id);
    if (uid) updateUserDocument(uid, { activeSubProfileId: id })
      .catch((error) => console.warn('Failed to save active profile', error));
  }, [replaceActiveId, uid]);

  const toggleAllergen = useCallback((allergenId: string) => {
    editProfile(activeIdRef.current, (profile) => {
      const hasAllergen = profile.allergens.some((item) => item.toLowerCase() === allergenId.toLowerCase());
      return {
        ...profile,
        allergens: hasAllergen
          ? profile.allergens.filter((item) => item.toLowerCase() !== allergenId.toLowerCase())
          : [...profile.allergens, allergenId],
      };
    });
  }, [editProfile]);

  const removeAllergen = useCallback((allergenId: string) => {
    editProfile(activeIdRef.current, (profile) => ({
      ...profile,
      allergens: profile.allergens.filter((item) => item.toLowerCase() !== allergenId.toLowerCase()),
    }));
  }, [editProfile]);

  const addAllergen = useCallback((allergenId: string) => {
    const normalized = allergenId.trim().toLowerCase();
    if (!normalized) return;
    editProfile(activeIdRef.current, (profile) => profile.allergens.some(
      (item) => item.toLowerCase() === normalized
    ) ? profile : { ...profile, allergens: [...profile.allergens, normalized] });
  }, [editProfile]);

  const addCustomAllergen = useCallback((allergen: CustomAllergen) => {
    editProfile(activeIdRef.current, (profile) => ({
      ...profile,
      customAllergens: [...(profile.customAllergens || []), allergen],
    }));
  }, [editProfile]);

  const removeCustomAllergen = useCallback((id: string) => {
    editProfile(activeIdRef.current, (profile) => ({
      ...profile,
      customAllergens: (profile.customAllergens || []).filter((item) => item.id !== id),
    }));
  }, [editProfile]);

  const addSubProfile = useCallback(
    async (
      name: string,
      relationship: SubProfile['relationship'],
      initialAllergens: string[] = []
    ) => {
      const profile: SubProfile = {
        id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name: name.trim(),
        avatar: 'user',
        relationship,
        allergens: initialAllergens,
        createdAt: Date.now(),
      };

      await performOnlineSave(
        async () => {
          if (uid) {
            await setDoc(doc(db, 'users', uid, 'subProfiles', profile.id), profile);
            await updateUserDocument(uid, { activeSubProfileId: profile.id });
          }
        },
        () => {
          replaceProfiles([...profilesRef.current, profile]);
          replaceActiveId(profile.id);
        }
      );
    },
    [performOnlineSave, replaceProfiles, replaceActiveId, uid]
  );

  const updateSubProfile = useCallback((id: string, name: string, relationship: SubProfile['relationship']) => {
    editProfile(id, (profile) => ({ ...profile, name: name.trim(), relationship }));
  }, [editProfile]);

  const deleteSubProfile = useCallback(
    async (id: string) => {
      const next = profilesRef.current.filter((profile) => profile.id !== id);
      const nextActiveId = activeIdRef.current === id ? next[0]?.id || '' : activeIdRef.current;

      await performOnlineSave(
        async () => {
          if (uid) {
            await deleteDoc(doc(db, 'users', uid, 'subProfiles', id));
            if (activeIdRef.current === id) {
              await updateUserDocument(uid, { activeSubProfileId: nextActiveId });
            }
          }
        },
        () => {
          replaceProfiles(next);
          if (activeIdRef.current === id) {
            replaceActiveId(nextActiveId);
          }
        }
      );
    },
    [performOnlineSave, replaceProfiles, replaceActiveId, uid]
  );

  const updateAccount = useCallback(
    async (details: AccountDetails) => {
      const nextName = details.name.trim();
      const nextProfiles = profilesRef.current.map((profile) =>
        profile.relationship === 'Self' ? { ...profile, name: `${nextName} (Self)` } : profile
      );

      await performOnlineSave(
        async () => {
          if (uid) {
            await updateUserDocument(uid, { displayName: nextName, email: details.email });
            const selfProfile = nextProfiles.find((p) => p.relationship === 'Self');
            if (selfProfile) {
              await setDoc(doc(db, 'users', uid, 'subProfiles', selfProfile.id), selfProfile);
            }
          }
        },
        () => {
          setAccount({ ...details, name: nextName, password: uid ? '' : details.password });
          replaceProfiles(nextProfiles);
        }
      );
    },
    [performOnlineSave, replaceProfiles, uid]
  );

  const value = useMemo<ProfileContextValue>(() => ({
    account, subProfiles, activeProfile, activeAllergens, activeProfileId, syncError, isSaving,
    switchProfile, toggleAllergen, removeAllergen, addAllergen, addCustomAllergen,
    removeCustomAllergen, addSubProfile, updateSubProfile, deleteSubProfile, updateAccount,
  }), [account, subProfiles, activeProfile, activeAllergens, activeProfileId, syncError, isSaving,
    switchProfile, toggleAllergen, removeAllergen, addAllergen, addCustomAllergen,
    removeCustomAllergen, addSubProfile, updateSubProfile, deleteSubProfile, updateAccount]);

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfiles() {
  const context = React.useContext(ProfileContext);
  if (!context) throw new Error('useProfiles must be used within ProfileProvider');
  return context;
}
