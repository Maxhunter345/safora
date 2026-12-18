import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';

import { db } from './firebase';
import { SubProfile } from '../types/profile';

export type UserDocument = {
  email: string;
  displayName: string;
  activeSubProfileId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
};

function defaultSelfProfile(displayName: string): SubProfile {
  return {
    id: 'sub-self',
    name: `${displayName} (Self)`,
    avatar: 'user',
    relationship: 'Self',
    allergens: [],
    notes: 'Primary account profile',
    createdAt: Date.now(),
  };
}

// Buat dokumen pengguna dan sub-profil default di Firestore jika belum ada.
export async function ensureUserDocument(
  uid: string,
  email: string,
  displayName?: string
): Promise<{ user: UserDocument; subProfiles: SubProfile[] }> {
  const name = displayName?.trim() || email.split('@')[0] || 'User';
  const userRef = doc(db, 'users', uid);
  const existing = await getDoc(userRef);

  if (!existing.exists()) {
    const self = defaultSelfProfile(name);
    const user: UserDocument = {
      email,
      displayName: name,
      activeSubProfileId: self.id,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(userRef, user);
    await setDoc(doc(db, 'users', uid, 'subProfiles', self.id), self);

    return { user, subProfiles: [self] };
  }

  const user = existing.data() as UserDocument;
  const snap = await getDocs(collection(db, 'users', uid, 'subProfiles'));
  const subProfiles = snap.docs.map((item) => item.data() as SubProfile);

  if (subProfiles.length === 0) {
    const self = defaultSelfProfile(user.displayName || name);
    await setDoc(doc(db, 'users', uid, 'subProfiles', self.id), self);
    return { user, subProfiles: [self] };
  }

  return { user, subProfiles };
}

// Simpan atau perbarui daftar sub-profil keluarga ke koleksi Firestore.
export async function saveSubProfiles(uid: string, subProfiles: SubProfile[]): Promise<void> {
  await Promise.all(
    subProfiles.map((profile) =>
      setDoc(doc(db, 'users', uid, 'subProfiles', profile.id), profile, { merge: true })
    )
  );
}

export async function updateActiveSubProfileId(uid: string, activeSubProfileId: string): Promise<void> {
  await setDoc(
    doc(db, 'users', uid),
    { activeSubProfileId, updatedAt: serverTimestamp() },
    { merge: true }
  );
}

export async function updateUserDocument(
  uid: string,
  data: Partial<Pick<UserDocument, 'displayName' | 'email' | 'activeSubProfileId'>>
): Promise<void> {
  await setDoc(
    doc(db, 'users', uid),
    { ...data, updatedAt: serverTimestamp() },
    { merge: true }
  );
}

// Tambahkan alergen kustom beserta daftar turunannya ke sub-profil tertentu.
export async function addCustomAllergenToProfile(
  uid: string,
  subProfile: SubProfile,
  allergenName: string,
  derivatives: string[]
): Promise<SubProfile> {
  const newCustomAllergen = {
    id: `custom_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
    name: allergenName,
    derivatives: [allergenName.toLowerCase(), ...derivatives], // ensure the exact name is included
  };

  const updatedSubProfile: SubProfile = {
    ...subProfile,
    customAllergens: [...(subProfile.customAllergens || []), newCustomAllergen],
  };

  await setDoc(
    doc(db, 'users', uid, 'subProfiles', subProfile.id),
    updatedSubProfile,
    { merge: true }
  );

  return updatedSubProfile;
}

export interface UserAccountSnapshot {
  user: UserDocument | null;
  subProfiles: SubProfile[];
}

/** Captures an in-memory snapshot of the user's Firestore documents for rollback if Auth deletion fails. */
export async function snapshotUserAccountData(uid: string): Promise<UserAccountSnapshot> {
  const userSnap = await getDoc(doc(db, 'users', uid));
  const subProfilesSnap = await getDocs(collection(db, 'users', uid, 'subProfiles'));
  return {
    user: userSnap.exists() ? (userSnap.data() as UserDocument) : null,
    subProfiles: subProfilesSnap.docs.map((item) => item.data() as SubProfile),
  };
}

/** Restores previously snapshotted Firestore documents after a failed Auth account deletion. */
export async function restoreUserAccountData(
  uid: string,
  snapshot: UserAccountSnapshot
): Promise<void> {
  if (snapshot.user) {
    await setDoc(doc(db, 'users', uid), snapshot.user);
  }
  await Promise.all(
    snapshot.subProfiles.map((profile) =>
      setDoc(doc(db, 'users', uid, 'subProfiles', profile.id), profile)
    )
  );
}

// Hapus semua sub-profil dan dokumen induk pengguna dari Firestore.
export async function deleteUserAccountData(uid: string): Promise<void> {
  const subProfilesSnap = await getDocs(collection(db, 'users', uid, 'subProfiles'));
  await Promise.all(subProfilesSnap.docs.map((item) => deleteDoc(item.ref)));
  await deleteDoc(doc(db, 'users', uid));
}


