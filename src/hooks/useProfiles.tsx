import React, { PropsWithChildren, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { collection, deleteDoc, doc, onSnapshot, setDoc } from 'firebase/firestore';

import { db } from '../services/firebase';
import {
  enqueueSyncOperation,
  flushSyncQueue,
  loadSyncQueue,
  ProfileSyncOperation,
} from '../services/profileSyncQueue';
import { withRetry } from '../services/retry';
import { updateUserDocument } from '../services/userProfileService';
import { CustomAllergen, SubProfile } from '../types/profile';
import { useAuth } from './useAuth';

const STORAGE_KEYS = {
  SUB_PROFILES: '@safora_sub_profiles',
  ACTIVE_PROFILE_ID: '@safora_active_profile_id',
  ACCOUNT: '@safora_account',
};

const getUserCacheKey = (uid: string) => `@safora_profiles_cache_${uid}`;
const getUserActiveCacheKey = (uid: string) => `@safora_active_profile_${uid}`;

export type AccountDetails = {
  name: string;
  email: string;
};

type ProfileContextValue = {
  account: AccountDetails;
  subProfiles: SubProfile[];
  enabledProfiles: SubProfile[];
  activeProfile: SubProfile | null;
  activeAllergens: string[];
  activeProfileId: string;
  isLoadingProfiles: boolean;
  isSyncing: boolean;
  pendingSyncCount: number;
  syncError: string | null;
  retrySync: () => Promise<void>;
  switchProfile: (id: string) => void;
  toggleSubProfileEnabled: (id: string) => void;
  setSubProfileEnabled: (id: string, enabled: boolean) => void;
  toggleAllergen: (allergenId: string) => void;
  removeAllergen: (allergenId: string) => void;
  addAllergen: (allergenId: string) => void;
  addCustomAllergen: (allergen: CustomAllergen) => void;
  removeCustomAllergen: (id: string) => void;
  toggleCustomAllergen: (id: string) => void;
  addSubProfile: (
    name: string,
    relationship: SubProfile['relationship'],
    initialAllergens?: string[],
    avatar?: string
  ) => void;
  updateSubProfile: (
    id: string,
    name: string,
    relationship: SubProfile['relationship'],
    avatar?: string
  ) => void;
  deleteSubProfile: (id: string) => void;
  updateAccount: (details: AccountDetails) => void;
};

const INITIAL_ACCOUNT: AccountDetails = { name: '', email: '' };
const ProfileContext = React.createContext<ProfileContextValue | null>(null);

function sanitizeAccountDetails(raw: unknown): AccountDetails {
  const obj = (raw ?? {}) as { name?: unknown; email?: unknown };
  return {
    name: typeof obj.name === 'string' ? obj.name : '',
    email: typeof obj.email === 'string' ? obj.email : '',
  };
}

// Terapkan perubahan offline yang belum tersinkron ke daftar profil terbaru.
function applyPendingOpsToProfiles(
  baseProfiles: SubProfile[],
  pendingOps: ProfileSyncOperation[]
): SubProfile[] {
  let result = [...baseProfiles];
  for (const op of pendingOps) {
    if (op.type === 'UPSERT_SUB_PROFILE') {
      const idx = result.findIndex((item) => item.id === op.profile.id);
      if (idx >= 0) {
        result[idx] = op.profile;
      } else {
        result.push(op.profile);
      }
    } else if (op.type === 'DELETE_SUB_PROFILE') {
      result = result.filter((item) => item.id !== op.profileId);
    }
  }
  return result;
}

// Kelola state multi-profil keluarga, alergen, cache offline, dan sinkronisasi Firestore.
export function ProfileProvider({ children }: PropsWithChildren) {
  const { user, isGuest } = useAuth();
  const uid = !isGuest && user ? user.id : null;
  const [account, setAccount] = useState<AccountDetails>(INITIAL_ACCOUNT);
  const [subProfiles, setSubProfiles] = useState<SubProfile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState('');
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [syncError, setSyncError] = useState<string | null>(null);
  const profilesRef = useRef<SubProfile[]>([]);
  const activeIdRef = useRef('');
  const migrationAttemptedRef = useRef<string | null>(null);
  const pendingOpsRef = useRef<ProfileSyncOperation[]>([]);
  const isFlushingRef = useRef(false);
  const needsReflushRef = useRef(false);
  const uidRef = useRef<string | null>(uid);

  useEffect(() => {
    uidRef.current = uid;
  }, [uid]);

  const replaceProfiles = useCallback((profiles: SubProfile[]) => {
    profilesRef.current = profiles;
    setSubProfiles(profiles);
  }, []);

  const replaceActiveId = useCallback((id: string) => {
    activeIdRef.current = id;
    setActiveProfileId(id);
  }, []);

  const persistUserCache = useCallback((targetUid: string, profiles: SubProfile[], activeId?: string) => {
    AsyncStorage.setItem(getUserCacheKey(targetUid), JSON.stringify(profiles)).catch(() => {});
    if (activeId !== undefined) {
      AsyncStorage.setItem(getUserActiveCacheKey(targetUid), activeId).catch(() => {});
    }
  }, []);

  // Jalankan satu operasi antrean sinkronisasi (upsert/hapus sub-profil atau update user) ke Firestore.
  const executeSyncOperation = useCallback(async (targetUid: string, op: ProfileSyncOperation) => {
    if (op.type === 'UPSERT_SUB_PROFILE') {
      await withRetry(
        () => setDoc(doc(db, 'users', targetUid, 'subProfiles', op.profile.id), op.profile),
        { retries: 2, baseDelayMs: 500 }
      );
      return;
    }

    if (op.type === 'DELETE_SUB_PROFILE') {
      await withRetry(
        () => deleteDoc(doc(db, 'users', targetUid, 'subProfiles', op.profileId)),
        { retries: 2, baseDelayMs: 500 }
      );
      return;
    }

    await withRetry(() => updateUserDocument(targetUid, op.data), {
      retries: 2,
      baseDelayMs: 500,
    });
  }, []);

  // Dorong seluruh antrean perubahan offline ke Firestore secara berurutan.
  const flushPendingSync = useCallback(
    async (targetUid: string) => {
      if (!targetUid) return;
      if (isFlushingRef.current) {
        needsReflushRef.current = true;
        return;
      }

      isFlushingRef.current = true;
      setIsSyncing(true);

      try {
        const result = await flushSyncQueue(targetUid, (op) =>
          executeSyncOperation(targetUid, op)
        );
        if (uidRef.current !== targetUid) return;

        const remainingQueue = await loadSyncQueue(targetUid);
        pendingOpsRef.current = remainingQueue;
        setPendingSyncCount(remainingQueue.length);

        if (result.remainingCount === 0) {
          setSyncError(null);
        } else if (result.isOffline) {
          setSyncError(null);
        } else if (result.error) {
          console.warn('[useProfiles] Failed to flush sync queue', result.error);
          setSyncError(
            'Perubahan profil belum tersimpan di cloud. Periksa koneksi lalu ketuk Coba Lagi.'
          );
        }
      } finally {
        isFlushingRef.current = false;
        if (uidRef.current === targetUid) {
          setIsSyncing(false);
        }
        if (needsReflushRef.current && uidRef.current === targetUid) {
          needsReflushRef.current = false;
          void flushPendingSync(targetUid);
        }
      }
    },
    [executeSyncOperation]
  );

  // Masukkan perubahan ke antrean lokal lalu langsung coba sinkronkan ke cloud.
  const queueAndFlush = useCallback(
    (operation: ProfileSyncOperation) => {
      const targetUid = uidRef.current;
      if (!targetUid) return;

      void enqueueSyncOperation(targetUid, operation)
        .then((nextQueue) => {
          if (uidRef.current !== targetUid) return;
          pendingOpsRef.current = nextQueue;
          setPendingSyncCount(nextQueue.length);
          void flushPendingSync(targetUid);
        })
        .catch((error) => {
          console.warn('[useProfiles] Failed to enqueue sync operation', error);
        });
    },
    [flushPendingSync]
  );

  const retrySync = useCallback(async () => {
    const targetUid = uidRef.current;
    if (!targetUid) return;
    setSyncError(null);
    await flushPendingSync(targetUid);
  }, [flushPendingSync]);

  useEffect(() => {
    let cancelled = false;
    // Account changes must clear data from the previous identity before new snapshots arrive.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    replaceProfiles([]);
    replaceActiveId('');
    setAccount(INITIAL_ACCOUNT);
    setLoadedFor(null);
    setSyncError(null);
    pendingOpsRef.current = [];
    setPendingSyncCount(0);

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
          const legacyMock =
            Array.isArray(parsed) &&
            parsed.some((p: SubProfile) => p.id === 'sub-self' && p.name?.includes('Murni'));
          const initialProfiles =
            Array.isArray(parsed) && !legacyMock && parsed.length > 0
              ? parsed
              : [
                  {
                    id: 'sub-self',
                    name: 'Saya',
                    avatar: 'user',
                    relationship: 'Self' as const,
                    allergens: [],
                    customAllergens: [],
                    enabled: true,
                    createdAt: Date.now(),
                  },
                ];
          replaceProfiles(initialProfiles);
          replaceActiveId(
            rawActiveId && initialProfiles.some((p) => p.id === rawActiveId)
              ? rawActiveId
              : initialProfiles[0].id
          );
          const parsedAccount = rawAccount ? JSON.parse(rawAccount) : null;
          if (parsedAccount && parsedAccount.name !== 'Murni') {
            const cleanAccount = sanitizeAccountDetails(parsedAccount);
            setAccount(cleanAccount);
            if ('password' in parsedAccount) {
              AsyncStorage.setItem(STORAGE_KEYS.ACCOUNT, JSON.stringify(cleanAccount)).catch(
                () => {}
              );
            }
          }
        } catch (error) {
          console.warn('Failed to load guest profiles', error);
        } finally {
          if (!cancelled) setLoadedFor('guest');
        }
      }
      void loadGuest();
      return () => {
        cancelled = true;
      };
    }

    if (!uid) {
      return () => {
        cancelled = true;
      };
    }

    setAccount({ name: user?.displayName || '', email: user?.email || '' });

    // Muat cache lokal + antrean sync lebih dulu agar aplikasi langsung siap saat offline.
    void Promise.all([
      AsyncStorage.getItem(getUserCacheKey(uid)),
      AsyncStorage.getItem(getUserActiveCacheKey(uid)),
      loadSyncQueue(uid),
    ])
      .then(([rawCachedProfiles, rawCachedActiveId, queuedOps]) => {
        if (cancelled) return;
        pendingOpsRef.current = queuedOps;
        setPendingSyncCount(queuedOps.length);

        if (rawCachedProfiles) {
          const cached = JSON.parse(rawCachedProfiles) as SubProfile[];
          if (Array.isArray(cached) && cached.length > 0 && profilesRef.current.length === 0) {
            const merged = applyPendingOpsToProfiles(cached, queuedOps);
            replaceProfiles(merged);
            if (rawCachedActiveId) {
              replaceActiveId(rawCachedActiveId);
            }
            setLoadedFor(uid);
          }
        }

        if (queuedOps.length > 0) {
          void flushPendingSync(uid);
        }
      })
      .catch((error) => {
        console.warn('[useProfiles] Failed to hydrate local profile cache', error);
      });

    const unsubscribeProfiles = onSnapshot(
      collection(db, 'users', uid, 'subProfiles'),
      (snapshot) => {
        if (cancelled) return;
        const cloudProfiles = snapshot.docs.map((item) => item.data() as SubProfile);
        const mergedProfiles = applyPendingOpsToProfiles(cloudProfiles, pendingOpsRef.current);
        replaceProfiles(mergedProfiles);
        persistUserCache(uid, mergedProfiles);
        setLoadedFor(uid);
        if (
          !snapshot.metadata.fromCache &&
          !snapshot.metadata.hasPendingWrites &&
          pendingOpsRef.current.length === 0
        ) {
          setSyncError(null);
        }

        // Import local profiles from the previous app version only when they belong
        // to this email and the cloud still contains just the empty starter profile.
        if (snapshot.metadata.fromCache || migrationAttemptedRef.current === uid) return;
        migrationAttemptedRef.current = uid;
        const starterOnly =
          cloudProfiles.length === 1 &&
          cloudProfiles[0].id === 'sub-self' &&
          cloudProfiles[0].allergens.length === 0 &&
          !cloudProfiles[0].customAllergens?.length;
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
        ])
          .then(async ([migrated, rawProfiles, rawAccount, rawActiveId]) => {
            if (cancelled || migrated || !rawProfiles || !rawAccount) return;
            const localAccount = sanitizeAccountDetails(JSON.parse(rawAccount));
            const localProfiles = JSON.parse(rawProfiles) as SubProfile[];
            if (
              localAccount.email?.toLowerCase() !== user?.email?.toLowerCase() ||
              !Array.isArray(localProfiles) ||
              localProfiles.length === 0
            ) {
              return;
            }
            await Promise.all(
              localProfiles.map((profile) =>
                withRetry(() => setDoc(doc(db, 'users', uid, 'subProfiles', profile.id), profile), {
                  retries: 2,
                  baseDelayMs: 500,
                })
              )
            );
            if (rawActiveId && localProfiles.some((profile) => profile.id === rawActiveId)) {
              await withRetry(() => updateUserDocument(uid, { activeSubProfileId: rawActiveId }), {
                retries: 2,
                baseDelayMs: 500,
              });
            }
            await AsyncStorage.setItem(migrationKey, '1');
          })
          .catch((error) => {
            console.warn('Failed to import local profiles', error);
            setSyncError('Profil lama belum berhasil dipindahkan ke Firestore.');
          });
      },
      (error) => {
        console.warn('Failed to sync profiles from Firestore', error);
        setLoadedFor(uid);
        setSyncError('Profil tidak dapat dimuat dari Firestore. Periksa koneksi atau izin akun.');
      }
    );

    const unsubscribeUser = onSnapshot(
      doc(db, 'users', uid),
      (snapshot) => {
        if (cancelled || !snapshot.exists()) return;
        const data = snapshot.data();
        const nextActiveId = data.activeSubProfileId || '';
        replaceActiveId(nextActiveId);
        AsyncStorage.setItem(getUserActiveCacheKey(uid), nextActiveId).catch(() => {});
        setAccount({
          name: data.displayName || user?.displayName || '',
          email: data.email || user?.email || '',
        });
      },
      (error) => {
        console.warn('Failed to sync active profile from Firestore', error);
        setSyncError('Profil aktif tidak dapat dimuat dari Firestore.');
      }
    );

    // Kirim ulang antrean perubahan offline secara otomatis begitu internet tersambung kembali.
    const unsubscribeNetInfo = NetInfo.addEventListener((state) => {
      if (cancelled) return;
      const online = state.isConnected !== false && state.isInternetReachable !== false;
      if (online && pendingOpsRef.current.length > 0) {
        void flushPendingSync(uid);
      }
    });

    return () => {
      cancelled = true;
      unsubscribeProfiles();
      unsubscribeUser();
      unsubscribeNetInfo();
    };
  }, [
    uid,
    isGuest,
    user?.email,
    user?.displayName,
    replaceProfiles,
    replaceActiveId,
    persistUserCache,
    flushPendingSync,
  ]);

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
    AsyncStorage.setItem(STORAGE_KEYS.ACCOUNT, JSON.stringify(sanitizeAccountDetails(account))).catch(
      console.warn
    );
  }, [account, isGuest, loadedFor]);

  const saveProfile = useCallback(
    (profile: SubProfile) => {
      if (!uid) return;
      persistUserCache(uid, profilesRef.current);
      queueAndFlush({
        type: 'UPSERT_SUB_PROFILE',
        profile,
        updatedAt: Date.now(),
      });
    },
    [uid, persistUserCache, queueAndFlush]
  );

  const editProfile = useCallback(
    (id: string, edit: (profile: SubProfile) => SubProfile) => {
      const current = profilesRef.current;
      const targetId = id || activeProfileId || activeIdRef.current || current[0]?.id;
      if (!targetId) return;
      const previous = current.find((profile) => profile.id === targetId);
      if (!previous) return;
      const nextProfile = edit(previous);
      replaceProfiles(current.map((profile) => (profile.id === targetId ? nextProfile : profile)));
      saveProfile(nextProfile);
    },
    [replaceProfiles, saveProfile, activeProfileId]
  );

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

  const switchProfile = useCallback(
    (id: string) => {
      replaceActiveId(id);
      if (uid) {
        persistUserCache(uid, profilesRef.current, id);
        queueAndFlush({
          type: 'UPDATE_USER_DOC',
          data: { activeSubProfileId: id },
          updatedAt: Date.now(),
        });
      }
    },
    [replaceActiveId, uid, persistUserCache, queueAndFlush]
  );

  const toggleSubProfileEnabled = useCallback(
    (id: string) => {
      editProfile(id, (profile) => ({
        ...profile,
        enabled: profile.enabled === false ? true : false,
      }));
    },
    [editProfile]
  );

  const setSubProfileEnabled = useCallback(
    (id: string, enabled: boolean) => {
      editProfile(id, (profile) => ({
        ...profile,
        enabled,
      }));
    },
    [editProfile]
  );

  const toggleAllergen = useCallback(
    (allergenId: string) => {
      editProfile(getActiveTargetId(), (profile) => {
        const hasAllergen = profile.allergens.some(
          (item) => item.toLowerCase() === allergenId.toLowerCase()
        );
        return {
          ...profile,
          allergens: hasAllergen
            ? profile.allergens.filter((item) => item.toLowerCase() !== allergenId.toLowerCase())
            : [...profile.allergens, allergenId],
        };
      });
    },
    [editProfile, getActiveTargetId]
  );

  const removeAllergen = useCallback(
    (allergenId: string) => {
      editProfile(getActiveTargetId(), (profile) => ({
        ...profile,
        allergens: profile.allergens.filter(
          (item) => item.toLowerCase() !== allergenId.toLowerCase()
        ),
      }));
    },
    [editProfile, getActiveTargetId]
  );

  const addAllergen = useCallback(
    (allergenId: string) => {
      const normalized = allergenId.trim().toLowerCase();
      if (!normalized) return;
      editProfile(getActiveTargetId(), (profile) =>
        profile.allergens.some((item) => item.toLowerCase() === normalized)
          ? profile
          : { ...profile, allergens: [...profile.allergens, normalized] }
      );
    },
    [editProfile, getActiveTargetId]
  );

  const addCustomAllergen = useCallback(
    (allergen: CustomAllergen) => {
      editProfile(getActiveTargetId(), (profile) => ({
        ...profile,
        customAllergens: [...(profile.customAllergens || []), allergen],
      }));
    },
    [editProfile, getActiveTargetId]
  );

  const removeCustomAllergen = useCallback(
    (id: string) => {
      editProfile(getActiveTargetId(), (profile) => ({
        ...profile,
        customAllergens: (profile.customAllergens || []).filter((item) => item.id !== id),
      }));
    },
    [editProfile, getActiveTargetId]
  );

  const toggleCustomAllergen = useCallback(
    (id: string) => {
      editProfile(getActiveTargetId(), (profile) => ({
        ...profile,
        customAllergens: (profile.customAllergens || []).map((ca) =>
          ca.id === id ? { ...ca, enabled: ca.enabled === false ? true : false } : ca
        ),
      }));
    },
    [editProfile, getActiveTargetId]
  );

  const addSubProfile = useCallback(
    (
      name: string,
      relationship: SubProfile['relationship'],
      initialAllergens: string[] = [],
      avatar: string = 'user'
    ) => {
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
      const nextProfiles = [...profilesRef.current, profile];
      replaceProfiles(nextProfiles);
      replaceActiveId(profile.id);
      if (uid) {
        persistUserCache(uid, nextProfiles, profile.id);
        queueAndFlush({
          type: 'UPSERT_SUB_PROFILE',
          profile,
          updatedAt: Date.now(),
        });
        queueAndFlush({
          type: 'UPDATE_USER_DOC',
          data: { activeSubProfileId: profile.id },
          updatedAt: Date.now(),
        });
      }
    },
    [replaceProfiles, replaceActiveId, uid, persistUserCache, queueAndFlush]
  );

  const updateSubProfile = useCallback(
    (id: string, name: string, relationship: SubProfile['relationship'], avatar?: string) => {
      editProfile(id, (profile) => ({
        ...profile,
        name: name.trim(),
        relationship,
        avatar: avatar !== undefined ? avatar : profile.avatar,
      }));
    },
    [editProfile]
  );

  const deleteSubProfile = useCallback(
    (id: string) => {
      if (profilesRef.current.length <= 1) return;
      const next = profilesRef.current.filter((profile) => profile.id !== id);
      if (next.length === 0) return;
      replaceProfiles(next);

      let nextActiveId = activeIdRef.current;
      if (activeIdRef.current === id) {
        nextActiveId = next[0].id;
        replaceActiveId(nextActiveId);
      }

      if (uid) {
        persistUserCache(uid, next, nextActiveId);
        if (nextActiveId !== id) {
          queueAndFlush({
            type: 'UPDATE_USER_DOC',
            data: { activeSubProfileId: nextActiveId },
            updatedAt: Date.now(),
          });
        }
        queueAndFlush({
          type: 'DELETE_SUB_PROFILE',
          profileId: id,
          updatedAt: Date.now(),
        });
      }
    },
    [replaceProfiles, replaceActiveId, uid, persistUserCache, queueAndFlush]
  );

  const updateAccount = useCallback(
    (details: AccountDetails) => {
      const nextName = details.name.trim();
      setAccount({ name: nextName, email: details.email });
      const next = profilesRef.current.map((profile) =>
        profile.relationship === 'Self' ? { ...profile, name: `${nextName} (Self)` } : profile
      );
      replaceProfiles(next);
      if (uid) {
        persistUserCache(uid, next);
        queueAndFlush({
          type: 'UPDATE_USER_DOC',
          data: { displayName: nextName, email: details.email },
          updatedAt: Date.now(),
        });
        next.filter((profile) => profile.relationship === 'Self').forEach(saveProfile);
      }
    },
    [replaceProfiles, saveProfile, uid, persistUserCache, queueAndFlush]
  );

  const isLoadingProfiles = Boolean((isGuest && loadedFor !== 'guest') || (uid && loadedFor !== uid));

  const value = useMemo<ProfileContextValue>(
    () => ({
      account,
      subProfiles,
      enabledProfiles,
      activeProfile,
      activeAllergens,
      activeProfileId,
      isLoadingProfiles,
      isSyncing,
      pendingSyncCount,
      syncError,
      retrySync,
      switchProfile,
      toggleSubProfileEnabled,
      setSubProfileEnabled,
      toggleAllergen,
      removeAllergen,
      addAllergen,
      addCustomAllergen,
      removeCustomAllergen,
      toggleCustomAllergen,
      addSubProfile,
      updateSubProfile,
      deleteSubProfile,
      updateAccount,
    }),
    [
      account,
      subProfiles,
      enabledProfiles,
      activeProfile,
      activeAllergens,
      activeProfileId,
      isLoadingProfiles,
      isSyncing,
      pendingSyncCount,
      syncError,
      retrySync,
      switchProfile,
      toggleSubProfileEnabled,
      setSubProfileEnabled,
      toggleAllergen,
      removeAllergen,
      addAllergen,
      addCustomAllergen,
      removeCustomAllergen,
      toggleCustomAllergen,
      addSubProfile,
      updateSubProfile,
      deleteSubProfile,
      updateAccount,
    ]
  );

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfiles() {
  const context = React.useContext(ProfileContext);
  if (!context) throw new Error('useProfiles must be used within ProfileProvider');
  return context;
}
