# SAFORA — Deployment Guide (`DEPLOYMENT.md`)

Panduan deployment dan rilis aplikasi **Safora** (Food Allergy & Intolerance Scanner), mencakup alur lokal, staging (internal preview APK), hingga produksi.

---

## 1. Prasyarat Lingkungan (Prerequisites)

- **Node.js**: `v20.x` LTS atau lebih baru
- **Package Manager**: `npm` atau `bun` (v1.1+)
- **Expo CLI & EAS CLI**:
  ```bash
  npm install -g eas-cli expo
  ```
- **Java Development Kit (JDK)**: OpenJDK 17 (untuk build Android lokal)
- **Android SDK**: Build Tools `34.0.0`+, platform API 34+
- **Akun Layanan**:
  - Akun Expo / EAS (`almeronumerouno`)
  - Google Firebase Console Project (`safora-app`)

---

## 2. Manajemen Environment Variables & Secrets

Seluruh kredensial sensitif **dilarang keras di-commit ke Git repository**. `.gitignore` sudah dikonfigurasi untuk memblokir `.env`, `.env*.local`, dan berkas sertifikat (`*.jks`, `*.p8`, `*.key`).

### A. Pengaturan Lokal (`.env`)
Salin berkas template dan isi kredensial client:
```bash
cp .env.example .env
```
Variabel yang diperlukan:
```env
EXPO_PUBLIC_FIREBASE_API_KEY=<FIREBASE_WEB_API_KEY>
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=safora-app.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=safora-app
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=safora-app.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=<SENDER_ID>
EXPO_PUBLIC_FIREBASE_APP_ID=<APP_ID>
```

### B. Pengaturan Cloud Secrets (EAS & GitHub Actions)
1. **GitHub Secrets**:
   - `EXPO_TOKEN`: Token akses dari Expo Dashboard untuk automasi build CI/CD.
2. **EAS Environment Secrets**:
   - Dikelola melalui EAS CLI tanpa menyentuh repository:
     ```bash
     eas env:create --scope project --name EXPO_PUBLIC_FIREBASE_API_KEY --value <KEY>
     ```
3. **Android Keystore**:
   - Keystore penandatanganan aplikasi Android dikelola dan dienkripsi langsung oleh EAS Cloud Credentials.

---

## 3. Verifikasi & Pre-Deployment Testing

Sebelum memicu build baru, wajib menjalankan pengujian otomatis:

```bash
# 1. Jalankan unit test & cek coverage
npm test

# 2. Jalankan audit performa & security pentest
npm run audit

# 3. Jalankan linter
npm run lint
```
Semua test wajib berstatus **PASS** (16/16 unit test dan 6/6 security audit checks).

---

## 4. Alur Deployment Staging (Internal Preview APK)

Staging ditujukan untuk pengujian internal tim dan QA pada perangkat fisik Android sebelum rilis produksi.

### Langkah Build Staging via EAS:
```bash
# Login ke akun EAS
eas login

# Jalankan build Android standalone APK
eas build --platform android --profile preview
```

### Karakteristik Lingkungan Staging:
- **Output**: Standalone `.apk` (dapat langsung di-install pada perangkat fisik tester).
- **Distribusi**: Link unduhan otomatis dari Expo Dashboard / Google Drive Internal Testing.
- **Backend**: Firebase Project terhubung ke staging rules Firestore.

---

## 5. Alur Deployment Produksi (Google Play Release)

Rilis produksi ditujukan untuk submission ke Google Play Store dalam format Android App Bundle (`.aab`).

### Langkah Rilis Produksi:
```bash
# Build production bundle (.aab) dengan auto-increment version code
eas build --platform android --profile production

# Submit otomatis ke Google Play Console (opsional jika sudah integrasi Google Service Account)
eas submit --platform android
```

---

## 6. Deployment Firebase & Database Rules

Jika terdapat pembaruan pada `firestore.rules`:
```bash
# Login ke Firebase CLI
firebase login

# Deploy konfigurasi rules keamanan saja
firebase deploy --only firestore:rules
```

---

## 7. Pemantauan & Rollback

- **Monitoring Build**: Pantau status build dan crash log di dashboard [expo.dev](https://expo.dev).
- **Rollback Strategi**:
  - Jika terjadi kendala kritis pada build rilis, lakukan rollback commit Git ke tag stabil sebelumnya, lalu picu ulang `eas build --platform android --profile production`.
  - Jika terjadi kendala pada Firestore rules, rollback rule instan dapat dilakukan melalui Firebase Console > Firestore > Rules > Version History.
