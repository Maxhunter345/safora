import AsyncStorage from '@react-native-async-storage/async-storage';

export type SupportedLanguage = 'id' | 'en';

const CACHE_STORAGE_KEY = '@safora_translation_cache_v1';

// Base dictionary for instant zero-latency UI rendering
const BASE_DICTIONARY: Record<SupportedLanguage, Record<string, string>> = {
  id: {
    // Navigation & Tabs
    'tab.scanner': 'Scanner',
    'tab.history': 'Histori',
    'tab.profile': 'Profil',
    'tab.settings': 'Pengaturan',

    // Dashboard
    'dashboard.greeting': 'Hi, ',
    'dashboard.scanProduct': 'Scan Produk',
    'dashboard.recentScans': 'Pemindaian Terbaru',
    'dashboard.viewHistory': 'Lihat Histori',
    'dashboard.risk.safe': 'AMAN',
    'dashboard.risk.warning': 'PERINGATAN',
    'dashboard.risk.danger': 'BAHAYA',

    // Scanner
    'scanner.title': 'Arahkan kamera ke label komposisi',
    'scanner.subtitle': 'Pastikan teks terlihat jelas dan terang',
    'scanner.manualInput': 'Input Manual Komposisi',
    'scanner.processing': 'Memproses teks label...',
    'scanner.cancel': 'Batal',
    'scanner.scanNow': 'Scan Sekarang',
    'scanner.ready': 'Siap',
    'scanner.torch': 'Nyalakan lampu',
    'scanner.cameraPermission': 'Izinkan akses kamera untuk memindai komposisi makanan.',
    'scanner.grantPermission': 'Izinkan Kamera',
    'scanner.cameraUnavailable': 'Kamera tidak tersedia. Gunakan input manual pada perangkat ini.',
    'scanner.captureFailed': 'Foto gagal diambil. Coba lagi.',
    'scanner.ocrErrorTitle': 'Teks Tidak Terbaca',
    'scanner.noText': 'Tidak ada teks yang terdeteksi. Dekatkan kamera dan pastikan label terang.',
    'scanner.ocrFailed': 'Gagal membaca label. Silakan foto ulang.',
    'scanner.nativeBuildRequired': 'Google ML Kit memerlukan development build aplikasi. OCR tidak tersedia di Expo Go.',
    'scanner.headingMissingTitle': 'Komposisi Tidak Ditemukan',
    'scanner.headingMissing': 'Judul komposisi tidak terdeteksi. Foto ulang bagian daftar bahan, atau analisis semua teks yang terbaca.',
    'scanner.retake': 'Foto Ulang',
    'scanner.analyzeAll': 'Analisis Teks',

    // Result
    'result.title': 'Hasil Evaluasi Keamanan',
    'result.safeTitle': 'Produk Aman Dikonsumsi',
    'result.safeSubtitle': 'Tidak ditemukan bahan yang memicu alergi Anda.',
    'result.warningTitle': 'Perhatian: Ada Bahan Waspada',
    'result.dangerTitle': 'BAHAYA: Mengandung Alergen Anda!',
    'result.matchedAllergens': 'Alergen Terdeteksi',
    'result.safeIngredients': 'Bahan Aman',
    'result.rawText': 'Teks Komposisi Asli',
    'result.back': 'Kembali',

    // History
    'history.title': 'Scan History',
    'history.clearLog': 'Hapus Histori',
    'history.filter.all': 'Semua',
    'history.filter.danger': 'Bahaya',
    'history.filter.warning': 'Waspada',
    'history.filter.safe': 'Aman',
    'history.empty': 'Belum ada riwayat pemindaian',
    'history.clearConfirmTitle': 'Hapus Semua Riwayat',
    'history.clearConfirmMsg': 'Apakah Anda yakin ingin menghapus seluruh catatan riwayat scan?',

    // Profile
    'profile.title': 'Profile & Settings',
    'profile.swipeToDelete': 'Geser untuk hapus',
    'profile.addCustom': 'Tambah Alergen Kustom / Langka',
    'profile.addCustomPlaceholder': 'Contoh: mustard, stroberi...',
    'profile.add': 'Tambah',
    'profile.catalogTitle': 'Katalog Alergen Populer',
    'profile.logout': 'Keluar',
    'profile.logoutConfirm': 'Apakah Anda yakin ingin keluar dari akun?',

    // Settings
    'settings.title': 'Pengaturan',
    'settings.languageSection': 'Bahasa / Language',
    'settings.accountSection': 'Informasi Akun',
    'settings.displayName': 'Nama Tampilan',
    'settings.email': 'Alamat Email',
    'settings.currentPassword': 'Password Saat Ini',
    'settings.newPassword': 'Password Baru (Opsional)',
    'settings.saveChanges': 'Simpan Perubahan',
    'settings.savedSuccess': 'Perubahan berhasil disimpan!',
    'settings.appInfo': 'Tentang Aplikasi',
    'settings.appVersion': 'Versi Aplikasi',
    'settings.appMode': 'Status Akun',
    'settings.guestMode': 'Mode Tamu (Offline)',
    'settings.cloudAccount': 'Akun Terhubung (Firebase)',

    // Common
    'common.cancel': 'Batal',
    'common.save': 'Simpan',
    'common.delete': 'Hapus',
    'common.back': 'Kembali',
    'common.guest': 'Tamu (Guest)',
  },
  en: {
    // Navigation & Tabs
    'tab.scanner': 'Scanner',
    'tab.history': 'History',
    'tab.profile': 'Profile',
    'tab.settings': 'Settings',

    // Dashboard
    'dashboard.greeting': 'Hi, ',
    'dashboard.scanProduct': 'Scan Product',
    'dashboard.recentScans': 'Recent Scans',
    'dashboard.viewHistory': 'View History',
    'dashboard.risk.safe': 'SAFE',
    'dashboard.risk.warning': 'WARNING',
    'dashboard.risk.danger': 'DANGER',

    // Scanner
    'scanner.title': 'Point camera at ingredient label',
    'scanner.subtitle': 'Ensure text is clear and well-lit',
    'scanner.manualInput': 'Manual Ingredient Input',
    'scanner.processing': 'Processing label text...',
    'scanner.cancel': 'Cancel',
    'scanner.scanNow': 'Scan Now',
    'scanner.ready': 'Ready',
    'scanner.torch': 'Turn on light',
    'scanner.cameraPermission': 'Allow camera access to scan the ingredient label.',
    'scanner.grantPermission': 'Allow Camera',
    'scanner.cameraUnavailable': 'Camera unavailable. Use manual input on this device.',
    'scanner.captureFailed': 'Could not take a photo. Please try again.',
    'scanner.ocrErrorTitle': 'Text Not Recognized',
    'scanner.noText': 'No text was detected. Move closer and improve the lighting.',
    'scanner.ocrFailed': 'Could not read the label. Please retake the photo.',
    'scanner.nativeBuildRequired': 'Google ML Kit requires a development build. OCR is unavailable in Expo Go.',
    'scanner.headingMissingTitle': 'Ingredients Not Found',
    'scanner.headingMissing': 'The ingredients heading was not detected. Retake the ingredient panel or analyze all recognized text.',
    'scanner.retake': 'Retake',
    'scanner.analyzeAll': 'Analyze Text',

    // Result
    'result.title': 'Safety Evaluation Result',
    'result.safeTitle': 'Product is Safe to Consume',
    'result.safeSubtitle': 'No matching allergens found for your profile.',
    'result.warningTitle': 'Warning: Precautionary Ingredients Found',
    'result.dangerTitle': 'DANGER: Contains Your Allergens!',
    'result.matchedAllergens': 'Detected Allergens',
    'result.safeIngredients': 'Safe Ingredients',
    'result.rawText': 'Original Ingredients Text',
    'result.back': 'Go Back',

    // History
    'history.title': 'Scan History',
    'history.clearLog': 'Clear Log',
    'history.filter.all': 'All',
    'history.filter.danger': 'Danger',
    'history.filter.warning': 'Warning',
    'history.filter.safe': 'Safe',
    'history.empty': 'No scan history recorded yet',
    'history.clearConfirmTitle': 'Clear All History',
    'history.clearConfirmMsg': 'Are you sure you want to clear all scan history records?',

    // Profile
    'profile.title': 'Profile & Settings',
    'profile.swipeToDelete': 'Swipe to delete',
    'profile.addCustom': 'Add Custom / Rare Allergen',
    'profile.addCustomPlaceholder': 'e.g. mustard, strawberry...',
    'profile.add': 'Add',
    'profile.catalogTitle': 'Popular Allergen Catalog',
    'profile.logout': 'Log Out',
    'profile.logoutConfirm': 'Are you sure you want to log out?',

    // Settings
    'settings.title': 'Settings',
    'settings.languageSection': 'Language / Bahasa',
    'settings.accountSection': 'Account Information',
    'settings.displayName': 'Display Name',
    'settings.email': 'Email Address',
    'settings.currentPassword': 'Current Password',
    'settings.newPassword': 'New Password (Optional)',
    'settings.saveChanges': 'Save Changes',
    'settings.savedSuccess': 'Changes saved successfully!',
    'settings.appInfo': 'About App',
    'settings.appVersion': 'App Version',
    'settings.appMode': 'Account Status',
    'settings.guestMode': 'Guest Mode (Offline)',
    'settings.cloudAccount': 'Connected Account (Firebase)',

    // Common
    'common.cancel': 'Cancel',
    'common.save': 'Save',
    'common.delete': 'Delete',
    'common.back': 'Back',
    'common.guest': 'Guest',
  },
};

// In-memory runtime translation cache
const runtimeCache: Record<string, string> = {};
let isCacheLoaded = false;

async function loadCacheFromStorage(): Promise<void> {
  if (isCacheLoaded) return;
  try {
    const raw = await AsyncStorage.getItem(CACHE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      Object.assign(runtimeCache, parsed);
    }
  } catch {
    // Ignore cache load error
  } finally {
    isCacheLoaded = true;
  }
}

async function persistCache(): Promise<void> {
  try {
    await AsyncStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(runtimeCache));
  } catch {
    // Ignore persistence error
  }
}

/**
 * Synchronous dictionary lookup.
 */
export function getStaticTranslation(key: string, lang: SupportedLanguage): string {
  const dict = BASE_DICTIONARY[lang];
  if (dict && dict[key]) {
    return dict[key];
  }
  const fallbackDict = BASE_DICTIONARY['id'];
  return fallbackDict[key] || key;
}

/**
 * Translates any custom string using free Google Translate API with local caching.
 */
export async function translateDynamicText(
  text: string,
  targetLang: SupportedLanguage
): Promise<string> {
  if (!text || !text.trim()) return text;
  await loadCacheFromStorage();

  const cacheKey = `${targetLang}:${text.trim().toLowerCase()}`;
  if (runtimeCache[cacheKey]) {
    return runtimeCache[cacheKey];
  }

  // Check if it's already in base dictionary
  const baseMatch = Object.entries(BASE_DICTIONARY[targetLang] || {}).find(
    ([k]) => k.toLowerCase() === text.trim().toLowerCase()
  );
  if (baseMatch) {
    return baseMatch[1];
  }

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLang}&dt=t&q=${encodeURIComponent(
      text.trim()
    )}`;
    const response = await fetch(url);
    const data = await response.json();

    if (Array.isArray(data) && Array.isArray(data[0]) && data[0][0] && data[0][0][0]) {
      const translated = data[0].map((chunk: any) => chunk[0]).join('');
      runtimeCache[cacheKey] = translated;
      persistCache(); // asynchronously persist in background
      return translated;
    }
  } catch {
    // Fall back to original text if offline or API error
  }

  return text;
}
