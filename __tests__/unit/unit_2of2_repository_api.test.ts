import { beforeAll, beforeEach, describe, expect, mock, test } from 'bun:test';

const asyncStore = new Map<string, string>();
let isOnlineMock = true;

const mockAsyncStorage = {
  getItem: mock(async (key: string) => asyncStore.get(key) ?? null),
  setItem: mock(async (key: string, value: string) => {
    asyncStore.set(key, value);
  }),
  removeItem: mock(async (key: string) => {
    asyncStore.delete(key);
  }),
};

const mockOffClientGet = mock(async (_url: string) => ({ data: {} }));
const mockAxiosGet = mock(async (_url: string) => ({ data: [] as string[] }));
const mockAxiosCreate = mock(() => ({ get: mockOffClientGet }));

const firestoreDocs = new Map<string, Record<string, unknown>>();
const mockSetDoc = mock(async (ref: { path: string }, data: Record<string, unknown>) => {
  firestoreDocs.set(ref.path, data);
});
const mockGetDoc = mock(async (ref: { path: string }) => ({
  exists: () => firestoreDocs.has(ref.path),
  data: () => firestoreDocs.get(ref.path),
}));
const mockGetDocs = mock(async (colRef: { path: string }) => {
  const prefix = `${colRef.path}/`;
  const matched = Array.from(firestoreDocs.entries())
    .filter(([k]) => k.startsWith(prefix))
    .map(([k, v]) => ({ ref: { path: k }, data: () => v }));
  return { docs: matched };
});
const mockDeleteDoc = mock(async (ref: { path: string }) => {
  firestoreDocs.delete(ref.path);
});

const mockDeleteUser = mock(async () => {});
const mockReauthCredential = mock(async () => {});
const mockSignInWithCredential = mock(async (_auth: unknown, _cred: unknown) => ({
  user: {
    uid: 'uid-google-android',
    email: 'almer@gmail.com',
    displayName: 'Almer Google',
    providerData: [{ providerId: 'google.com' }],
  },
}));
const mockFirebaseSignOut = mock(async () => {});
const mockGoogleCredential = mock((idToken?: string | null) => ({
  providerId: 'google.com',
  idToken,
}));
let mockCurrentUser: any = null;

function registerMocks() {
  mock.module('@react-native-async-storage/async-storage', () => ({
    default: mockAsyncStorage,
  }));

  mock.module('@react-native-community/netinfo', () => ({
    default: {
      fetch: async () => ({ isConnected: isOnlineMock, isInternetReachable: isOnlineMock }),
      addEventListener: () => () => {},
    },
  }));

  mock.module('axios', () => ({
    default: {
      create: mockAxiosCreate,
      get: mockAxiosGet,
    },
  }));

  mock.module('react-native', () => ({
    Platform: { OS: 'android' },
    NativeModules: {},
    TurboModuleRegistry: { get: () => null },
  }));

  mock.module('expo-secure-store', () => ({
    AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 'AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY',
    getItemAsync: async () => null,
    setItemAsync: async () => {},
    deleteItemAsync: async () => {},
  }));

  mock.module('firebase/app', () => ({
    getApps: () => [{}],
    getApp: () => ({}),
    initializeApp: () => ({}),
  }));

  mock.module('firebase/auth', () => ({
    initializeAuth: () => ({
      get currentUser() {
        return mockCurrentUser;
      },
    }),
    getAuth: () => ({
      get currentUser() {
        return mockCurrentUser;
      },
    }),
    getReactNativePersistence: () => ({}),
    createUserWithEmailAndPassword: mock(async () => ({})),
    signInWithEmailAndPassword: mock(async () => ({})),
    signOut: mockFirebaseSignOut,
    updateProfile: mock(async () => {}),
    updatePassword: mock(async () => {}),
    reauthenticateWithCredential: mockReauthCredential,
    reauthenticateWithPopup: mock(async () => {}),
    EmailAuthProvider: { credential: (email: string, pw: string) => ({ email, pw }) },
    GoogleAuthProvider: class {
      static credential = mockGoogleCredential;
      setCustomParameters() {}
    },
    signInWithCredential: mockSignInWithCredential,
    signInWithPopup: mock(async () => ({})),
    sendPasswordResetEmail: mock(async () => {}),
    onAuthStateChanged: mock(() => () => {}),
    deleteUser: mockDeleteUser,
  }));

  mock.module('firebase/firestore', () => ({
    getFirestore: () => ({}),
    doc: (_db: unknown, ...segments: string[]) => ({ path: segments.join('/') }),
    collection: (_db: unknown, ...segments: string[]) => ({ path: segments.join('/') }),
    getDoc: mockGetDoc,
    getDocs: mockGetDocs,
    setDoc: mockSetDoc,
    deleteDoc: mockDeleteDoc,
    serverTimestamp: () => 'SERVER_TS',
  }));
}

registerMocks();

const { AsyncStorageHistoryRepository } = await import(
  '../../src/repositories/AsyncStorageHistoryRepository'
);
const { historyService } = await import('../../src/services/historyService');
const {
  fetchProductByBarcode,
  matchOpenFoodFactsTaxonomy,
  fetchCustomAllergenDerivatives,
} = await import('../../src/services/openFoodFactsService');
const { getStaticTranslation, translateDynamicText } = await import(
  '../../src/services/translationService'
);
const {
  isRetryableAuthError,
  mapAuthError,
  resolveAuthProvider,
  loginWithGoogle,
  logoutFromFirebase,
  deleteCurrentUserAccount,
} = await import('../../src/services/authService');
const { __setNativeGoogleSignInModuleForTests } = await import(
  '../../src/services/googleNativeAuth'
);
const { ensureUserDocument, deleteUserAccountData } = await import(
  '../../src/services/userProfileService'
);
const { isOfflineError, OfflineError } = await import('../../src/services/retry');

function makeRecord(id: string, userId = 'user-1') {
  return {
    id,
    userId,
    profileId: 'sub-self',
    profileName: 'Almer',
    productName: `Product ${id}`,
    timestamp: Date.now(),
    result: {
      overallRisk: 'SAFE' as const,
      rawText: 'Water, salt',
      matchedAllergens: [],
      safeIngredients: ['Water', 'salt'],
      highlightedTokens: [],
      executionTimeMs: 2,
      timestamp: Date.now(),
      sourceType: 'MANUAL_INPUT' as const,
    },
  };
}

describe('Unit Testing (2/2) — Repository & Service Tests with Mocked API/Storage', () => {
  beforeAll(() => {
    registerMocks();
  });

  beforeEach(() => {
    asyncStore.clear();
    firestoreDocs.clear();
    isOnlineMock = true;
    mockCurrentUser = null;
    mockOffClientGet.mockReset();
    mockAxiosGet.mockReset();
    mockSetDoc.mockClear();
    mockGetDoc.mockClear();
    mockGetDocs.mockClear();
    mockDeleteDoc.mockClear();
    mockDeleteUser.mockReset();
    mockReauthCredential.mockReset();
  });

  test('UT2-01: AsyncStorageHistoryRepository isolates userId, deduplicates, cleans hist-dummy-*, and deletes cleanly', async () => {
    asyncStore.set(
      '@safora_scan_history_user-1',
      JSON.stringify([makeRecord('hist-dummy-1', 'user-1'), makeRecord('scan-1', 'user-1')])
    );
    const repo = new AsyncStorageHistoryRepository();

    expect((await repo.getAll('user-1')).map((r) => r.id)).toEqual(['scan-1']);

    await repo.addRecord(makeRecord('scan-2', 'user-1'));
    await repo.addRecord(makeRecord('scan-guest', 'guest'));
    expect((await repo.getAll('user-1')).map((r) => r.id)).toEqual(['scan-2', 'scan-1']);
    expect((await repo.getAll('guest')).map((r) => r.id)).toEqual(['scan-guest']);

    await repo.deleteRecord('scan-1', 'user-1');
    expect((await repo.getAll('user-1')).map((r) => r.id)).toEqual(['scan-2']);

    await repo.clearAll('user-1');
    expect(await repo.getAll('user-1')).toEqual([]);
  });

  test('UT2-02: AsyncStorageHistoryRepository recovers from corrupted JSON & historyService isolates listener errors (Error Path)', async () => {
    asyncStore.set('@safora_scan_history_corrupt', '{BROKEN_JSON');
    const repo = new AsyncStorageHistoryRepository();
    expect(await repo.getAll('corrupt')).toEqual([]);

    let healthyNotified = 0;
    const unsubBad = historyService.subscribe(() => {
      throw new Error('Listener crashed');
    });
    const unsubGood = historyService.subscribe(() => {
      healthyNotified += 1;
    });
    await historyService.addRecord(makeRecord('scan-notify', 'u-sub'));
    expect(healthyNotified).toBe(1);
    unsubBad();
    unsubGood();
  });

  test('UT2-03: fetchProductByBarcode calls /product/:code.json and maps allergen/trace tags (Happy Path)', async () => {
    mockOffClientGet.mockResolvedValueOnce({
      data: {
        product: {
          product_name: 'Choco Biscuit',
          ingredients_text: 'Wheat flour, milk, peanuts',
          allergens_tags: ['en:peanuts', 'en:milk'],
          traces_tags: ['en:soybeans'],
          brands: 'TestBrand',
        },
      },
    });

    const product = await fetchProductByBarcode('8991234567890');
    expect(mockOffClientGet).toHaveBeenCalledWith('/product/8991234567890.json');
    expect(product?.productName).toBe('Choco Biscuit');
    expect(product?.allergensTags).toEqual(['peanuts', 'milk']);
    expect(product?.tracesTags).toEqual(['soybeans']);
  });

  test('UT2-04: fetchProductByBarcode returns null on network error (Error Path)', async () => {
    mockOffClientGet.mockRejectedValue(new Error('Network Error'));
    expect(await fetchProductByBarcode('000000')).toBeNull();
  });

  test('UT2-05: matchOpenFoodFactsTaxonomy matches allergens across language prefixes', () => {
    const matched = matchOpenFoodFactsTaxonomy(
      ['en:peanuts', 'fr:soybeans', 'en:milk'],
      ['peanut', 'soy']
    );
    expect(matched).toEqual(['en:peanuts', 'fr:soybeans']);
  });

  test('UT2-06: fetchCustomAllergenDerivatives returns merged suggestions online & throws/falls back cleanly offline', async () => {
    const origFetch = globalThis.fetch;
    globalThis.fetch = mock(
      async () => new Response(JSON.stringify([[['mustard']]]), { status: 200 })
    ) as any;
    mockAxiosGet.mockResolvedValue({ data: ['en:mustard seed', 'id:biji mustard'] });

    try {
      const onlineResult = await fetchCustomAllergenDerivatives('Mustard');
      expect(onlineResult).toContain('mustard');
      expect(onlineResult).toContain('mustard seed');
      expect(onlineResult).toContain('biji mustard');
    } finally {
      globalThis.fetch = origFetch;
    }

    isOnlineMock = false;
    let caughtErr: unknown = null;
    try {
      await fetchCustomAllergenDerivatives('Mustard', { throwOnError: true });
    } catch (e) {
      caughtErr = e;
    }
    expect(isOfflineError(caughtErr)).toBe(true);
    expect(await fetchCustomAllergenDerivatives('Mustard')).toEqual(['mustard']);
  });

  test('UT2-07: translationService resolves static ID/EN keys and falls back to original text on HTTP 500', async () => {
    expect(getStaticTranslation('tab.home', 'id')).toBe('Beranda');
    expect(getStaticTranslation('tab.home', 'en')).toBe('Home');
    expect(getStaticTranslation('unknown.key', 'en')).toBe('unknown.key');

    const origFetch = globalThis.fetch;
    globalThis.fetch = mock(async () => new Response('Server Error', { status: 500 })) as any;
    try {
      const result = await translateDynamicText('Kacang mete spesial', 'en');
      expect(result).toBe('Kacang mete spesial');
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  test('UT2-08: authService maps Firebase error codes & OfflineError to Indonesian messages and resolves auth provider', () => {
    expect(mapAuthError(new OfflineError())).toContain('offline');
    expect(mapAuthError({ code: 'auth/invalid-credential' })).toBe('Email atau kata sandi salah.');
    expect(mapAuthError({ code: 'auth/email-already-in-use' })).toContain('sudah terdaftar');
    expect(resolveAuthProvider({ providerData: [{ providerId: 'google.com' }] } as any)).toBe('google');
    expect(resolveAuthProvider({ providerData: [{ providerId: 'password' }] } as any)).toBe('password');
  });

  test('UT2-09: ensureUserDocument creates user doc + sub-self when missing and deleteUserAccountData cleans all', async () => {
    const created = await ensureUserDocument('uid-1', 'almer@test.com', 'Almer');
    expect(created.user.displayName).toBe('Almer');
    expect(created.subProfiles).toHaveLength(1);
    expect(created.subProfiles[0].id).toBe('sub-self');
    expect(firestoreDocs.has('users/uid-1')).toBe(true);
    expect(firestoreDocs.has('users/uid-1/subProfiles/sub-self')).toBe(true);

    await deleteUserAccountData('uid-1');
    expect(firestoreDocs.has('users/uid-1')).toBe(false);
    expect(firestoreDocs.has('users/uid-1/subProfiles/sub-self')).toBe(false);
  });

  test('UT2-10 [P1 BUG PROBE]: deleteCurrentUserAccount must NOT wipe Firestore data if Firebase deleteUser fails', async () => {
    await ensureUserDocument('uid-del', 'almer@test.com', 'Almer');
    mockCurrentUser = {
      uid: 'uid-del',
      email: 'almer@test.com',
      providerData: [{ providerId: 'password' }],
    };
    mockReauthCredential.mockResolvedValueOnce(undefined);
    mockDeleteUser.mockRejectedValueOnce(
      Object.assign(new Error('Requires recent login'), { code: 'auth/requires-recent-login' })
    );

    await expect(deleteCurrentUserAccount('secret123')).rejects.toThrow('Requires recent login');
    expect(firestoreDocs.has('users/uid-del')).toBe(true);
  });

  test('UT2-11: loginWithGoogle on Android configures native SDK, exchanges idToken with Firebase, and ensures Firestore doc', async () => {
    const prevWebClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = '1234567890-web.apps.googleusercontent.com';

    const configure = mock(() => {});
    const hasPlayServices = mock(async () => true);
    const hasPreviousSignIn = mock(() => true);
    const nativeSignOut = mock(async () => {});
    const nativeSignIn = mock(async () => ({
      type: 'success' as const,
      data: {
        idToken: 'fake-google-id-token-android',
        serverAuthCode: null,
        scopes: ['email', 'profile'],
        user: {
          id: 'g-1',
          email: 'almer@gmail.com',
          name: 'Almer Google',
          photo: null,
          familyName: 'Google',
          givenName: 'Almer',
        },
      },
    }));

    __setNativeGoogleSignInModuleForTests({
      GoogleSignin: {
        configure,
        hasPlayServices,
        hasPreviousSignIn,
        signOut: nativeSignOut,
        signIn: nativeSignIn,
        getTokens: mock(async () => ({ idToken: 'fake-google-id-token-android', accessToken: 'at' })),
      } as any,
      statusCodes: {
        SIGN_IN_CANCELLED: '12501',
        IN_PROGRESS: 'ASYNC_OP_IN_PROGRESS',
        PLAY_SERVICES_NOT_AVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE',
        SIGN_IN_REQUIRED: '4',
        NULL_PRESENTER: 'NULL_PRESENTER',
      },
      isSuccessResponse: (res: any): res is any => res?.type === 'success',
      isCancelledResponse: (res: any): res is any => res?.type === 'cancelled',
    });

    try {
      mockGoogleCredential.mockClear();
      mockSignInWithCredential.mockClear();

      const user = await loginWithGoogle();

      expect(configure).toHaveBeenCalledWith({
        webClientId: '1234567890-web.apps.googleusercontent.com',
      });
      expect(hasPlayServices).toHaveBeenCalledWith({ showPlayServicesUpdateDialog: true });
      expect(nativeSignOut).toHaveBeenCalledTimes(1);
      expect(nativeSignIn).toHaveBeenCalledTimes(1);
      expect(mockGoogleCredential).toHaveBeenCalledWith('fake-google-id-token-android');
      expect(mockSignInWithCredential).toHaveBeenCalledTimes(1);
      expect(user.uid).toBe('uid-google-android');
      expect(firestoreDocs.has('users/uid-google-android')).toBe(true);
      expect(firestoreDocs.has('users/uid-google-android/subProfiles/sub-self')).toBe(true);
    } finally {
      __setNativeGoogleSignInModuleForTests(null);
      if (prevWebClientId === undefined) {
        delete process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
      } else {
        process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = prevWebClientId;
      }
    }
  });

  test('UT2-12: Android Google Sign-In maps cancel, DEVELOPER_ERROR, Play Services, network, missing env, and Expo Go cleanly', async () => {
    const prevWebClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
    const statusCodes = {
      SIGN_IN_CANCELLED: '12501',
      IN_PROGRESS: 'ASYNC_OP_IN_PROGRESS',
      PLAY_SERVICES_NOT_AVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE',
      SIGN_IN_REQUIRED: '4',
      NULL_PRESENTER: 'NULL_PRESENTER',
    } as const;

    const makeMockModule = (overrides: Record<string, unknown> = {}) => ({
      GoogleSignin: {
        configure: mock(() => {}),
        hasPlayServices: mock(async () => true),
        hasPreviousSignIn: mock(() => false),
        signOut: mock(async () => {}),
        signIn: mock(async () => ({ type: 'cancelled', data: null })),
        getTokens: mock(async () => ({ idToken: '', accessToken: '' })),
        ...overrides,
      } as any,
      statusCodes,
      isSuccessResponse: (res: any): res is any => res?.type === 'success',
      isCancelledResponse: (res: any): res is any => res?.type === 'cancelled',
    });

    try {
      // 1. Missing Web Client ID
      delete process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
      __setNativeGoogleSignInModuleForTests(makeMockModule());
      const missingEnvErr = await loginWithGoogle().catch((e) => e);
      expect(missingEnvErr.code).toBe('auth/google-web-client-id-missing');
      expect(mapAuthError(missingEnvErr)).toContain('EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID');
      expect(isRetryableAuthError(missingEnvErr)).toBe(false);

      // 2. Missing native module (Expo Go)
      process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = '1234567890-web.apps.googleusercontent.com';
      __setNativeGoogleSignInModuleForTests(null);
      const missingNativeErr = await loginWithGoogle().catch((e) => e);
      expect(missingNativeErr.code).toBe('auth/google-native-module-missing');
      expect(mapAuthError(missingNativeErr)).toContain('Expo Go');
      expect(isRetryableAuthError(missingNativeErr)).toBe(false);

      // 3. User cancelled picker
      __setNativeGoogleSignInModuleForTests(makeMockModule());
      const cancelledErr = await loginWithGoogle().catch((e) => e);
      expect(cancelledErr.code).toBe('auth/popup-closed-by-user');
      expect(mapAuthError(cancelledErr)).toBe('Verifikasi Google dibatalkan.');
      expect(isRetryableAuthError(cancelledErr)).toBe(false);

      // 4. Android DEVELOPER_ERROR (code '10' — SHA-1 / client ID mismatch)
      __setNativeGoogleSignInModuleForTests(
        makeMockModule({
          signIn: mock(async () => {
            throw Object.assign(new Error('DEVELOPER_ERROR'), { code: '10' });
          }),
        })
      );
      const devErr = await loginWithGoogle().catch((e) => e);
      expect(devErr.code).toBe('auth/google-developer-error');
      expect(mapAuthError(devErr)).toContain('SHA-1');
      expect(isRetryableAuthError(devErr)).toBe(false);

      // 5. Play Services unavailable
      __setNativeGoogleSignInModuleForTests(
        makeMockModule({
          hasPlayServices: mock(async () => {
            throw Object.assign(new Error('Play services unavailable'), {
              code: 'PLAY_SERVICES_NOT_AVAILABLE',
            });
          }),
        })
      );
      const playErr = await loginWithGoogle().catch((e) => e);
      expect(playErr.code).toBe('auth/play-services-not-available');
      expect(mapAuthError(playErr)).toContain('Google Play Services');
      expect(isRetryableAuthError(playErr)).toBe(false);

      // 6. Android NETWORK_ERROR (code '7') -> retryable
      __setNativeGoogleSignInModuleForTests(
        makeMockModule({
          signIn: mock(async () => {
            throw Object.assign(new Error('NETWORK_ERROR'), { code: '7' });
          }),
        })
      );
      const netErr = await loginWithGoogle().catch((e) => e);
      expect(netErr.code).toBe('auth/network-request-failed');
      expect(isRetryableAuthError(netErr)).toBe(true);
    } finally {
      __setNativeGoogleSignInModuleForTests(null);
      if (prevWebClientId === undefined) {
        delete process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
      } else {
        process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = prevWebClientId;
      }
    }
  });

  test('UT2-13: deleteCurrentUserAccount for Google user on Android re-authenticates via native idToken and clears session', async () => {
    const prevWebClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = '1234567890-web.apps.googleusercontent.com';
    const nativeSignOut = mock(async () => {});

    __setNativeGoogleSignInModuleForTests({
      GoogleSignin: {
        configure: mock(() => {}),
        hasPlayServices: mock(async () => true),
        hasPreviousSignIn: mock(() => true),
        signOut: nativeSignOut,
        signIn: mock(async () => ({
          type: 'success' as const,
          data: { idToken: 'reauth-id-token', serverAuthCode: null, scopes: [], user: {} },
        })),
        getTokens: mock(async () => ({ idToken: 'reauth-id-token', accessToken: 'at' })),
      } as any,
      statusCodes: {
        SIGN_IN_CANCELLED: '12501',
        IN_PROGRESS: 'ASYNC_OP_IN_PROGRESS',
        PLAY_SERVICES_NOT_AVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE',
        SIGN_IN_REQUIRED: '4',
        NULL_PRESENTER: 'NULL_PRESENTER',
      },
      isSuccessResponse: (res: any): res is any => res?.type === 'success',
      isCancelledResponse: (res: any): res is any => res?.type === 'cancelled',
    });

    try {
      await ensureUserDocument('uid-g-del', 'almer@gmail.com', 'Almer');
      mockCurrentUser = {
        uid: 'uid-g-del',
        email: 'almer@gmail.com',
        providerData: [{ providerId: 'google.com' }],
        metadata: { lastSignInTime: new Date(Date.now() - 60 * 60 * 1000).toUTCString() },
      };
      mockReauthCredential.mockClear();
      mockDeleteUser.mockClear();
      mockGoogleCredential.mockClear();

      await deleteCurrentUserAccount();

      expect(mockGoogleCredential).toHaveBeenCalledWith('reauth-id-token');
      expect(mockReauthCredential).toHaveBeenCalledTimes(1);
      expect(mockDeleteUser).toHaveBeenCalledTimes(1);
      expect(firestoreDocs.has('users/uid-g-del')).toBe(false);
      // Called once before re-auth picker and once after account deletion cleanup.
      expect(nativeSignOut).toHaveBeenCalledTimes(2);
    } finally {
      __setNativeGoogleSignInModuleForTests(null);
      if (prevWebClientId === undefined) {
        delete process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
      } else {
        process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = prevWebClientId;
      }
    }
  });

  test('UT2-14: logoutFromFirebase signs out Firebase and best-effort clears native Google session', async () => {
    const nativeSignOut = mock(async () => {
      throw new Error('native signout error should be swallowed');
    });
    __setNativeGoogleSignInModuleForTests({
      GoogleSignin: {
        configure: mock(() => {}),
        hasPreviousSignIn: mock(() => true),
        signOut: nativeSignOut,
      } as any,
      statusCodes: {
        SIGN_IN_CANCELLED: '12501',
        IN_PROGRESS: 'ASYNC_OP_IN_PROGRESS',
        PLAY_SERVICES_NOT_AVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE',
        SIGN_IN_REQUIRED: '4',
        NULL_PRESENTER: 'NULL_PRESENTER',
      },
      isSuccessResponse: (res: any): res is any => res?.type === 'success',
      isCancelledResponse: (res: any): res is any => res?.type === 'cancelled',
    });

    try {
      mockFirebaseSignOut.mockClear();
      await expect(logoutFromFirebase()).resolves.toBeUndefined();
      expect(mockFirebaseSignOut).toHaveBeenCalledTimes(1);
      expect(nativeSignOut).toHaveBeenCalledTimes(1);
    } finally {
      __setNativeGoogleSignInModuleForTests(null);
    }
  });
});
