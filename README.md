# Safora (Food Allergy & Intolerance Scanner)

Aplikasi mobile lintas platform untuk memeriksa daftar komposisi makanan kemasan secara *offline-first* menggunakan Google ML Kit OCR *on-device* dan input teks manual, lalu memetakannya ke banyak sub-profil alergi keluarga dalam satu pemindaian.

Dikembangkan oleh **Refactor Brain (Kelompok 3)** untuk proyek akhir **IF670L / IF671: Cross Mobile Platform Programming**, Program Studi Informatika, Universitas Multimedia Nusantara (2026).

---

## Anggota Kelompok & Pembagian Tugas

| Nama | NIM | Pembagian Tugas & Kontribusi |
|---|---|---|
| Alif Nurfaiz Widyatmoko | 00000087631 | Implementasi kamera OCR Google ML Kit (`ocrService.ts`), *reticle crop*, SymSpell, katalog alergen & Open Food Facts, sinkronisasi Firestore, konfigurasi `app.json` & build Android, serta konsolidasi branch integrasi (`Alif`). |
| Maxell Nathanael | 00000083239 | Fondasi awal aplikasi (MVP), navigasi Expo Router, lokalisasi dwibahasa ID/EN (`translationService.ts`), optimasi aset WebP/`expo-image`/`FlatList`, penguatan keamanan (`SecureStore`, `firestore.rules`), dan QA APK Android. |
| Almer Pradipo Fajro | 00000087455 | Autentikasi Firebase & Native Android Google Sign-In (`googleNativeAuth.ts`), repositori riwayat lokal (`AsyncStorageHistoryRepository.ts`), parser teks komposisi (`ingredientText.ts`), integrasi Open Food Facts, suite testing (`Bun Test` & `Jest RNTL`), GitHub Actions CI, dokumentasi, dan rilis EAS Build. |
| Hanzel Oliver Wihandono | 00000093123 | Mekanisme Login/Register, Guest Mode, *hooks* & controller autentikasi (`useAuth.tsx`), mesin pencocokan alergen (`useAllergenMatch.ts`), manajemen profil luring & antrean sinkronisasi (`profileSyncQueue.ts`), dan QA skenario. |
| Ananda Mieko Chavvah Ramadhan | 00000104936 | Design system, komponen UI *reusable*, tampilan indikator risiko (`RiskBanner`, `DangerHighlightText`), antarmuka multi sub-profil (`SubProfileSelector`, `ProfileEditorModal`), audit UI, serta dokumentasi akhir. |

---

## Akun untuk Testing

Untuk menguji aplikasi pada Android APK maupun build lokal:

- **Login Email & Password (Firebase Auth):**
  - **Email:** `almero1323@gmail.com`
  - **Password:** `1234567890`
- **Guest Mode (Tanpa Login):** Pilih tombol **Lanjut sebagai Tamu** di layar awal untuk memakai manajemen profil lokal, pemindaian label, pencocokan alergen, dan riwayat pemindaian secara langsung di perangkat.
- **Native Google Sign-In:** Tersedia pada Android APK / Development Build dengan memilih akun Google yang aktif di perangkat Android (tidak aktif di Expo Go atau Web).
- **Uji Cepat Tanpa Kemasan Fisik:** Buka tab/modal **Scanner -> Input Komposisi Manual** untuk memakai teks bebas maupun prasetel contoh bahan.

---

## Fitur Utama & Arsitektur

Aplikasi terdiri atas **15 berkas rute** di `app/` dan **64 berkas sumber** di `src/`, tersusun dalam empat lapis utama:

1. **Presentation Layer (`app/`, `src/screens/`, `src/components/`)**: Navigasi berbasis file dengan Expo Router, dukungan bahasa Indonesia dan Inggris, tema visual status risiko **SAFE** / **WARNING** / **DANGER**, penyorotan kata pemicu, dan peringatan khusus jika sub-profil belum memilih alergen.
2. **On-Device OCR & Allergen Matching (`src/services/`, `src/hooks/`)**:
   - **Kamera OCR Luring:** `reticleCrop.ts` dan `imageCrop.ts` memotong area bingkai kemasan sebelum dibaca oleh Google ML Kit Text Recognition v2 (`ocrService.ts`). Gambar kemasan tidak pernah dikirim ke server luar.
   - **Normalisasi & Koreksi Teks:** `ingredientText.ts` memisahkan blok komposisi dari pernyataan kehati-hatian (*precautionary allergen labelling* / PAL) dan menyaring derau label, lalu `symSpellCorrector.ts` memperbaiki kesalahan pembacaan optik memakai kamus **2.186 kata**.
   - **Mesin Pencocokan Dwibahasa:** `useAllergenMatch.ts` mengevaluasi **10 kategori alergen standar** (9 alergen utama FDA + Sulfites), **320 nama turunan** ID/EN, **23 frasa PAL**, alergen kustom per profil, segmentasi klaim penyangkalan (*free-from*), dan pengecualian **28 senyawa aman** untuk satu atau banyak sub-profil keluarga sekaligus.
3. **Offline-First Storage & Keamanan (`src/repositories/`, `src/services/`)**:
   - Token sesi Firebase Auth disimpan terenkripsi lewat `expo-secure-store` (`secureAuthStorage.ts`) dengan pemecahan payload UTF-8 maksimal **1.800 byte** per *chunk*.
   - Riwayat pemindaian disimpan terisolasi per UID/tamu melalui `AsyncStorageHistoryRepository.ts`.
   - Perubahan profil saat luring ditampung di `profileSyncQueue.ts` dengan penguncian per akun dan dikirim ulang bertahap (*exponential backoff*) melalui `retry.ts` saat `NetInfo` mendeteksi koneksi kembali pulih.
4. **Cloud Backend & API Eksternal**:
   - **Firebase Auth & Cloud Firestore:** Menyimpan dokumen `users/{userId}` dan subkoleksi `users/{userId}/subProfiles/{profileId}`, dibatasi di server dengan aturan *owner-only* di [firestore.rules](firestore.rules).
   - **Open Food Facts API v2 & Google Translate:** Diambil secara daring pada halaman Profil untuk menyarankan nama turunan alergen kustom dalam bahasa Indonesia dan Inggris.

---

## Tech Stack

Sesuai konfigurasi pada [package.json](package.json):

| Komponen | Teknologi & Versi |
|---|---|
| Framework Mobile | React Native `0.86.3`, React `19.2.3`, Expo SDK `~57.0.24` |
| Bahasa & Navigasi | TypeScript `~6.0.3` (*strict mode*), Expo Router `~57.0.22` |
| On-Device OCR | `@react-native-ml-kit/text-recognition` `^2.0.0`, `expo-camera` `~57.0.5`, `expo-image-manipulator` `~57.0.23` |
| Autentikasi & Database | `firebase` `^12.19.0`, `@react-native-google-signin/google-signin` `^17.0.0`, `expo-secure-store` `~57.0.4`, `@react-native-async-storage/async-storage` `2.2.0` |
| Jaringan & Utilitas | `@react-native-community/netinfo` `12.0.1`, `axios` `^1.20.0`, `i18next` `^26.7.1`, `expo-haptics` `~57.0.3`, `expo-image` `~57.0.5` |
| Testing & CI | Bun Test `v1.3.14`, Jest `~29.7.0` + `jest-expo` `~57.0.6` + `@testing-library/react-native` `^14.1.1`, ESLint `^9.25.0`, GitHub Actions |

---

## Cara Menjalankan Lokal

### Prasyarat
- Node.js `v22.x` LTS (atau lebih baru) + npm
- Bun `v1.1+` (dibutuhkan untuk menjalankan `npm run test:unit`)
- Android Studio / Android SDK + JDK 17 (jika hendak mengompilasi native build lokal), atau gunakan EAS APK hasil build

### Langkah Setup
1. **Clone repositori dan pindah ke branch integrasi terbaru (`Alif`):**
   ```bash
   git clone -b Alif https://github.com/Maxhunter345/safora.git
   cd safora
   ```
2. **Pasang dependensi:**
   ```bash
   npm ci
   ```
3. **Konfigurasi variabel lingkungan:**
   Salin templat [.env.example](.env.example) ke `.env` lalu isi ke-8 nilai proyek Firebase & Google OAuth (`EXPO_PUBLIC_FIREBASE_API_KEY`, `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`, `EXPO_PUBLIC_FIREBASE_PROJECT_ID`, `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`, `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `EXPO_PUBLIC_FIREBASE_APP_ID`, `EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID`, `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`). File `.env` sudah diblokir oleh `.gitignore`.
   ```powershell
   # Windows PowerShell
   Copy-Item .env.example .env
   ```
   ```bash
   # macOS / Linux
   cp .env.example .env
   ```
4. **Jalankan aplikasi:**
   ```bash
   # Disarankan: native development build Android (kamera ML Kit & Google Sign-In aktif)
   npm run android:dev

   # Menjalankan Metro untuk development build yang sudah terpasang
   npm run start:dev

   # Alternatif terbatas (hanya UI, profil, dan Input Manual; tanpa kamera ML Kit & Native Google Sign-In)
   npm run start:go
   npm run web
   ```

Panduan build EAS APK/AAB dan deploy aturan Firestore tersedia lengkap pada [DEPLOYMENT.md](DEPLOYMENT.md).

---

## Verifikasi & Pengujian Terkini (Commit `791f0e8`)

| Perintah | Hasil | Cakupan / Catatan |
|---|---|---|
| `npm run typecheck` | **PASS** (exit `0`) | 0 kesalahan TypeScript pada 15 rute dan 64 berkas sumber. |
| `npm run lint` | **PASS** (exit `0`) | 0 kesalahan ESLint, 0 peringatan. |
| `npm run test:unit` | **PASS** (exit `0`) | **67/67 kasus lulus** (295 *assertions* dalam `3.50s`), mencakup unit logic, offline sync queue lock, account rollback, serta regresi `BUG-01..04`, `BUG-09`, `BUG-12`, dan `BUG-13`. Coverage: **89.59% lines**, **87.52% funcs** (melampaui batas 70% di [bunfig.toml](bunfig.toml)). |
| `npm run test:rntl` | **18/18 tes PASS**, gate **EXIT `1`** | Seluruh 18 skenario komponen & layar lulus (`43.85s`), namun cakupan UI gabungan (`src/components`, `src/screens`, `src/i18n`) baru **23.9% lines** terhadap batas minimal **70%** di [jest.config.js](jest.config.js). Pipeline [ci.yml](.github/workflows/ci.yml) hanya aktif pada branch `main` dan tertahan di batas cakupan UI ini jika di-merge ke `main`. |

---

## Keterbatasan Diketahui

- **Target rilis aktif adalah Android:** Konfigurasi produksi iOS (`bundleIdentifier`, `googleServicesFile`, `iosUrlScheme`) belum dilengkapi pada [app.json](app.json).
- **Keterbatasan platform non-native:** Expo Go dan pratinjau Web tidak mendukung Google ML Kit OCR dan Native Google Sign-In.
- **Penyimpanan riwayat scan lokal:** Riwayat pemindaian tersimpan di `AsyncStorage` perangkat per akun/tamu dan tidak disinkronkan ke Cloud Firestore.
- **Pencarian barcode:** Fungsi `fetchProductByBarcode()` sudah tersedia di `src/services/openFoodFactsService.ts`, tetapi belum dihubungkan ke antarmuka kamera pada versi `1.0.0`.

---

## Tautan Artefak & Pengumpulan

- **Source Code Terbaru (Branch `Alif`):** https://github.com/Maxhunter345/safora/tree/Alif
- **Signed Android Preview APK (Google Drive):** https://drive.google.com/drive/folders/1VZ0MvdhpwDfLU1IlkLKRsWXEAlp5Os4y *(file langsung: https://drive.google.com/file/d/12qg_HFu4mtLfn07UB7T4OoN-0Pk20fVa/view?usp=drivesdk, build `18/12/2026`, `Version 1.0.0`, EAS Build `1298912e-0e9a-452e-a071-18106849c6f3`)*
- **Dashboard EAS Build:** https://expo.dev/accounts/almeronumerouno/projects/safora
- **Video Demo (Google Drive):** https://drive.google.com/drive/folders/1bPCRfm-cU4WCbJ3MOiD5i88YxGJEPqDu
- **Bukti Testing & Audit Sebelumnya (Google Drive):** https://drive.google.com/drive/folders/1CYSnbXl6fH-2yOf4qmzywXTPzpNwBKvD
- **Bukti Testing Terbaru (`791f0e8`, `18/12/2026`):** tersedia di folder `05_Testing_Evidence/` pada arsip pengumpulan (`01_typecheck_lint_bun_unit_791f0e8.png`, `02_jest_rntl_coverage_791f0e8.png`, `test_run_791f0e8_2026-12-18.txt`)
- **Dokumen di Repositori:** [Final_Project_Report_Safora.docx](Final_Project_Report_Safora.docx), [Presentasi_UAS_Safora.pptx](Presentasi_UAS_Safora.pptx), [PRD_safora.md](PRD_safora.md), [DEPLOYMENT.md](DEPLOYMENT.md)
