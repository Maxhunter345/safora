# Product Requirements Document (PRD)
## Safora — Food Allergen Detection Mobile App

| Field | Detail |
|---|---|
| **Nama Produk** | Safora |
| **Tagline** | *Scan. Detect. Stay Safe.* |
| **Versi** | 1.0.0 |
| **Platform** | iOS, Android (React Native / Expo) |
| **Tanggal PRD** | 18 September 2026 |
| **Tim** | Almer, Alif, Max, Hanzel, Mieko |

---

## 1. Ringkasan Eksekutif

**Safora** adalah aplikasi mobile yang membantu pengguna mendeteksi kandungan alergen pada produk makanan kemasan. Pengguna cukup memindai label komposisi bahan (*ingredient label*) menggunakan kamera atau memasukkan teks secara manual, dan Safora akan menganalisis setiap bahan terhadap daftar alergen yang telah dikonfigurasi per profil pengguna. Hasil analisis ditampilkan secara real-time dengan indikator risiko visual yang jelas: **SAFE** 🟢, **WARNING** 🟡, atau **DANGER** 🔴.

Safora dirancang untuk keluarga dengan anggota yang memiliki alergi makanan berbeda-beda — satu akun dapat mengelola beberapa **Sub-Profile** (misalnya: diri sendiri, anak, pasangan), masing-masing dengan daftar alergen unik.

---

## 2. Latar Belakang & Masalah

### 2.1 Konteks Masalah

- **Alergi makanan** memengaruhi sekitar 8% anak-anak dan 10% orang dewasa secara global.
- Label komposisi pada kemasan makanan seringkali sulit dibaca, menggunakan istilah teknis atau nama turunan bahan (*derivatives*) yang tidak dikenali konsumen umum — misalnya *"casein"* adalah turunan susu, *"albumin"* berasal dari telur.
- Reaksi alergi bisa bersifat ringan (gatal, ruam) hingga mengancam jiwa (anafilaksis).
- Orang tua dengan anak alergi harus membaca dan memverifikasi setiap label makanan secara manual — proses yang lambat, rentan human error, dan melelahkan.

### 2.2 Pain Points

| # | Pain Point | Dampak |
|---|---|---|
| 1 | Label makanan menggunakan istilah teknis/derivative yang tidak dikenal | Alergen terlewat saat membaca manual |
| 2 | Membaca label secara manual lambat dan rentan error | Risiko reaksi alergi yang sebenarnya bisa dicegah |
| 3 | Satu keluarga memiliki multiple alergen berbeda per anggota | Sulit tracking siapa alergi apa saat belanja |
| 4 | Istilah precautionary ("may contain", "processed in facility") sering diabaikan | False sense of security |
| 5 | Tidak ada catatan riwayat produk yang pernah dicek | Harus scan ulang produk yang sama |

---

## 3. Tujuan Produk

### 3.1 Product Vision

> Menjadi **asisten alergen** yang dapat diandalkan setiap keluarga — memberikan kepastian keamanan makanan dalam hitungan detik, bukan menit.

### 3.2 Goals

| Goal | Metric / Kriteria Sukses |
|---|---|
| Deteksi alergen akurat dari label makanan | Mampu mengenali 10 kategori alergen utama + 150+ nama turunan/derivative |
| Analisis cepat | Waktu proses matching < 100ms setelah teks terekstrak |
| Multi-profil keluarga | Satu akun mendukung unlimited sub-profile dengan daftar alergen independen |
| Risiko visual yang jelas | 3-level risk indicator (SAFE / WARNING / DANGER) dengan color coding konsisten |
| Riwayat scan | Catatan otomatis setiap scan tersimpan dan bisa di-filter berdasarkan risk level |

---

## 4. Target Pengguna

### 4.1 User Persona Primer

| Persona | Deskripsi |
|---|---|
| **Orang Tua dengan Anak Alergi** | Memiliki 1+ anak dengan food allergy, perlu cek setiap snack/makanan sebelum diberikan. Butuh fitur multi-profil keluarga. |
| **Individu dengan Alergi Makanan** | Memiliki alergi terhadap 1+ bahan (gluten, kacang, dairy, dll), ingin cara cepat verifikasi label sebelum membeli. |

### 4.2 User Persona Sekunder

| Persona | Deskripsi |
|---|---|
| **Caregiver / Pengasuh** | Bertanggung jawab atas makanan orang lain yang punya alergi, perlu referensi cepat daftar alergen yang harus dihindari. |
| **Health-Conscious Consumer** | Ingin menghindari bahan tertentu meski bukan alergi klinis (misal: menghindari soy, gluten untuk dietary preference). |

---

## 5. Fitur & Fungsionalitas

### 5.1 Arsitektur Fitur

```mermaid
flowchart TD
    A["Welcome Screen"] --> B["Auth Flow"]
    B --> B1["Login (Email/Password)"]
    B --> B2["Register (Email/Password/Name)"]
    B --> B3["Forgot Password"]
    B --> B4["Guest Mode"]
    
    B1 & B2 & B4 --> C["Dashboard"]
    
    C --> D["Scan Product"]
    C --> E["Scan History"]
    C --> F["Profile & Settings"]
    
    D --> D1["Camera OCR Scan"]
    D --> D2["Manual Text Input"]
    D1 & D2 --> G["Allergen Analysis Engine"]
    G --> H["Result Screen"]
    H --> H1["Risk Banner (SAFE/WARNING/DANGER)"]
    H --> H2["Matched Allergens Detail"]
    H --> H3["Highlighted Packaging Text"]
    H --> H4["Safe Ingredients List"]
    H --> H5["Share Result"]
    H --> H6["Save to History"]
    
    E --> E1["Filter by Risk Level"]
    E --> E2["View Detail per Record"]
    E --> E3["Delete Record"]
    E --> E4["Clear All History"]
    
    F --> F1["Account Management"]
    F --> F2["Sub-Profile Family Selector"]
    F --> F3["Allergen Catalog (Big 9+)"]
    F --> F4["Custom Allergen Input"]
    F --> F5["Allergen Info Detail"]
```

---

### 5.2 Feature Breakdown

#### F1: Autentikasi Pengguna

| Aspek | Detail |
|---|---|
| **Deskripsi** | Sistem registrasi, login, dan reset password menggunakan Firebase Authentication |
| **Metode Auth** | Email + Password |
| **Register** | Memerlukan email, password (min. 6 karakter), dan nama lengkap (opsional). Otomatis membuat user document di Firestore + default "Self" sub-profile |
| **Login** | Email + password. Sinkronisasi otomatis profile data dari Firestore |
| **Forgot Password** | Kirim email reset password melalui Firebase `sendPasswordResetEmail` |
| **Guest Mode** | Akses terbatas tanpa akun — data disimpan lokal via AsyncStorage |
| **Error Handling** | Pesan error dalam Bahasa Indonesia untuk setiap kode error Firebase (`auth/email-already-in-use`, `auth/weak-password`, dll) |
| **Session** | Persistent session via Firebase `onAuthStateChanged` listener |

#### F2: Dashboard

| Aspek | Detail |
|---|---|
| **Deskripsi** | Halaman utama setelah login — menampilkan greeting, CTA scan, dan recent scan history |
| **Greeting** | "Hi, {accountName}" + subtitle "Check ingredients before you buy." |
| **Scan CTA** | Card besar dengan ikon scan — entry point utama ke Scanner Screen |
| **Recent Scans** | Menampilkan 2 scan terakhir dengan nama produk, tanggal, dan badge risk level (SAFE/WARNING/DANGER) |
| **Quick Access** | Link ke History dan Profile dari dashboard |

#### F3: Scanner (Pemindai Label)

| Aspek | Detail |
|---|---|
| **Deskripsi** | Interface kamera untuk memindai label ingredient pada kemasan makanan |
| **Mode Input** | 2 mode: (1) Camera OCR — arahkan kamera ke label, (2) Manual Input — ketik teks ingredient secara manual melalui modal |
| **Camera UI** | Full-screen dark UI dengan viewfinder reticle, panduan "Point camera at ingredient label", toggle torch/flash |
| **OCR Engine** | Menggunakan `@react-native-ml-kit/text-recognition` (Google ML Kit on-device). Fallback ke preset data saat development/simulator |
| **Test Presets** | 4 preset scenario bawaan untuk testing: Peanut Butter Cookies, Whey Protein Bar, GF Tortilla Chips, Teriyaki Sauce |
| **Output** | Raw text dari OCR dikirim ke Allergen Analysis Engine bersama metadata `sourceType` (CAMERA_OCR / MANUAL_INPUT) |
| **Processing** | Loading indicator saat OCR sedang memproses gambar |

#### F4: Allergen Analysis Engine (Core Logic)

| Aspek | Detail |
|---|---|
| **Deskripsi** | Mesin analisis utama — mencocokkan teks ingredient terhadap database alergen pengguna |
| **Implementasi** | React hook `useAllergenMatch(extractedText, userAllergenIds)` |
| **Algoritma** | Token-by-token matching dengan langkah-langkah: |

**Proses Analisis (Step-by-Step):**

1. **Resolve Allergen Definitions** — Filter database alergen standar berdasarkan alergen yang dipilih user di profil aktif
2. **Precautionary Check** — Deteksi frasa peringatan ("may contain", "traces of", "manufactured on equipment that processes", dll) dalam full text
3. **Tokenize** — Split teks menjadi token berdasarkan whitespace, koma, tanda kurung, titik dua, titik koma
4. **Token Matching** — Setiap token di-lowercase dan dibersihkan, kemudian dicocokkan terhadap nama alergen dan seluruh daftar derivative. Matching rules:
   - Exact match (`token === derivative`)
   - Starts-with match (`token.startsWith(derivative)`)
   - Ends-with match (`token.endsWith(derivative)`)
5. **Risk Classification** — Tentukan level risiko per matched token:
   - `isPrecautionary = true` → severity MODERATE (WARNING)
   - `isPrecautionary = false` → severity HIGH (DANGER)
6. **Overall Risk Determination:**
   - Ada match non-precautionary dengan severity HIGH → **DANGER** 🔴
   - Ada match precautionary atau severity MODERATE → **WARNING** 🟡
   - Tidak ada match → **SAFE** 🟢
7. **Safe Ingredients Extraction** — Identifikasi bahan yang tidak cocok dengan alergen manapun
8. **Highlighted Tokens** — Setiap token diberi flag `isDangerous` / `isWarning` untuk visual highlighting

**Database Alergen yang Didukung:**

| # | Kategori | Ikon | Jumlah Derivative |
|---|---|---|---|
| 1 | Peanuts | 🥜 | 11 |
| 2 | Tree Nuts | 🌰 | 18 |
| 3 | Milk & Dairy | 🥛 | 22 |
| 4 | Gluten & Wheat | 🌾 | 19 |
| 5 | Eggs | 🥚 | 13 |
| 6 | Soy & Soybeans | 🫘 | 16 |
| 7 | Fish | 🐟 | 21 |
| 8 | Shellfish & Crustaceans | 🦐 | 25 |
| 9 | Sesame | 🌱 | 11 |
| 10 | Sulfites | 🍷 | 10 |

> Total: **10 kategori alergen**, **166+ nama derivative/turunan** yang bisa dideteksi.

**Precautionary Statements yang Dideteksi:**

- "may contain"
- "may contain traces of"
- "produced in a facility that also processes"
- "manufactured on equipment that processes"
- "made in a facility that handles"
- "traces of"
- "packed on shared equipment"
- "shared lines with"

#### F5: Result Screen (Halaman Hasil Analisis)

| Aspek | Detail |
|---|---|
| **Deskripsi** | Menampilkan hasil lengkap analisis alergen setelah scan/input |
| **Risk Banner** | Banner visual besar dengan warna sesuai risk level dan ikon, menampilkan jumlah alergen terdeteksi dan nama profil aktif |
| **Critical Allergens** | Daftar detail setiap alergen yang terdeteksi: kata yang cocok (*matched word*), apakah derivative atau direct match, nama kategori alergen |
| **Extracted Text** | Teks lengkap dari label ditampilkan dengan **highlighting** — kata berbahaya ditandai merah (DANGER) atau kuning (WARNING) |
| **Safe Ingredients** | Daftar chip/badge hijau untuk bahan yang tidak cocok dengan alergen manapun |
| **Execution Time** | Waktu proses analisis ditampilkan dalam milidetik (misalnya "Processed in 32ms") |
| **Share** | Tombol share untuk membagikan hasil analisis melalui platform sharing native OS |
| **Save to History** | Hasil otomatis tersimpan ke riwayat scan |
| **Scan Again** | CTA untuk kembali ke Scanner dan memindai produk lain |

#### F6: Scan History (Riwayat Pemindaian)

| Aspek | Detail |
|---|---|
| **Deskripsi** | Catatan lengkap seluruh produk yang pernah dipindai |
| **Penyimpanan** | AsyncStorage (lokal di device) dengan key `@safora_scan_history` |
| **Data per Record** | ID unik, profile ID & name, nama produk, timestamp, dan full `AllergenAnalysisResult` |
| **Filter** | Filter pills berdasarkan risk level: ALL, DANGER, WARNING, SAFE — masing-masing menampilkan jumlah record |
| **Card Item** | Setiap record menampilkan: nama produk, profil yang digunakan, tanggal scan, jumlah alergen terdeteksi, badge risk level |
| **Aksi** | Hapus per record (swipe/tap delete), Clear All dengan konfirmasi dialog |
| **Empty State** | Pesan informatif dengan panduan cara mulai scanning |

#### F7: Multi-Profile Management (Profil Keluarga)

| Aspek | Detail |
|---|---|
| **Deskripsi** | Sistem manajemen profil untuk anggota keluarga, masing-masing dengan daftar alergen independen |
| **Sub-Profile** | Setiap profil memiliki: ID, nama, avatar, relationship (Self/Child/Partner/Family/Other), daftar alergen, catatan, timestamp |
| **Default Profile** | Saat register, otomatis dibuat profil "Self" sebagai default |
| **CRUD** | Tambah profil baru, edit nama & relationship, hapus profil, switch profil aktif |
| **Active Profile** | Profil aktif menentukan set alergen mana yang digunakan saat scanning |
| **Profile Selector** | UI horizontal scrollable cards untuk memilih profil aktif |
| **Persistence** | Disimpan di AsyncStorage (lokal) + Firestore (cloud sync saat login) |

#### F8: Allergen Configuration

| Aspek | Detail |
|---|---|
| **Deskripsi** | Konfigurasi daftar alergen per sub-profile |
| **Catalog Grid** | Grid visual dari 10 alergen standar (Big 9 + Sulfites) — tap untuk toggle on/off per profil |
| **Custom Allergen** | Input field untuk menambahkan alergen kustom/langka (misalnya: mustard, strawberry) yang tidak ada di katalog standar |
| **Allergen Info** | Modal detail per alergen: deskripsi, kategori, daftar derivative — untuk edukasi pengguna |
| **Swipe to Delete** | Alergen yang sudah terdaftar bisa dihapus dengan swipe ke kiri |
| **Count Badge** | Pill menampilkan jumlah alergen aktif untuk profil yang sedang dipilih |

#### F9: Account Management

| Aspek | Detail |
|---|---|
| **Deskripsi** | Pengaturan akun pengguna |
| **Edit Account** | Ubah nama lengkap, email, dan password melalui modal editor |
| **Re-authentication** | Firebase memerlukan re-auth (password saat ini) untuk perubahan email dan password |
| **Profile Sync** | Perubahan nama akun otomatis sync ke profil "Self" |
| **Logout** | Konfirmasi dialog sebelum logout dari Firebase |
| **Firestore Sync** | User document (`users/{uid}`) dan sub-profiles (`users/{uid}/subProfiles/{id}`) di-sync ke Firestore |

#### F10: OpenFoodFacts Integration (Barcode Lookup)

| Aspek | Detail |
|---|---|
| **Deskripsi** | Layanan untuk mencari data produk berdasarkan barcode menggunakan Open Food Facts API |
| **API** | `https://world.openfoodfacts.org/api/v2` |
| **Data yang Diambil** | Nama produk, teks ingredients, allergen tags, traces tags, brand, URL gambar produk |
| **Taxonomy Matching** | Cross-reference allergen tags dari OpenFoodFacts taxonomy dengan daftar alergen user |
| **Timeout** | 8 detik |
| **Fallback** | Return null jika produk tidak ditemukan atau koneksi gagal |

---

## 6. Data Model

### 6.1 Entity Relationship

```mermaid
erDiagram
    USER ||--o{ SUB_PROFILE : "has many"
    SUB_PROFILE ||--o{ ALLERGEN : "tracks"
    USER ||--o{ SCAN_HISTORY : "owns"
    SCAN_HISTORY ||--|| ANALYSIS_RESULT : "contains"
    ANALYSIS_RESULT ||--o{ MATCHED_ALLERGEN : "found"
    ANALYSIS_RESULT ||--o{ HIGHLIGHT_TOKEN : "has"

    USER {
        string uid PK
        string email
        string displayName
        string activeSubProfileId FK
        timestamp createdAt
        timestamp updatedAt
    }

    SUB_PROFILE {
        string id PK
        string name
        string avatar
        string relationship
        string[] allergens
        string notes
        number createdAt
    }

    SCAN_HISTORY {
        string id PK
        string profileId FK
        string profileName
        string productName
        number timestamp
        AllergenAnalysisResult result
    }

    ANALYSIS_RESULT {
        RiskLevel overallRisk
        string rawText
        MatchedAllergen[] matchedAllergens
        string[] safeIngredients
        HighlightToken[] highlightedTokens
        number executionTimeMs
        number timestamp
        SourceType sourceType
    }

    MATCHED_ALLERGEN {
        string allergenId
        string allergenName
        string matchedWord
        boolean isDerivative
        boolean isPrecautionary
        AllergenSeverity severity
    }

    HIGHLIGHT_TOKEN {
        string text
        boolean isDangerous
        boolean isWarning
        string matchedAllergenName
    }
```

### 6.2 Enumerasi

| Type | Values |
|---|---|
| `RiskLevel` | `SAFE` \| `WARNING` \| `DANGER` |
| `AllergenSeverity` | `HIGH` \| `MODERATE` \| `LOW` |
| `SourceType` | `CAMERA_OCR` \| `MANUAL_INPUT` \| `BARCODE_API` |
| `Relationship` | `Self` \| `Child` \| `Partner` \| `Family` \| `Other` |

---

## 7. Arsitektur Teknis

### 7.1 Technology Stack

| Layer | Technology |
|---|---|
| **Framework** | React Native 0.86 + Expo SDK 57 |
| **Language** | TypeScript 6.0 |
| **Routing** | Expo Router (file-based) |
| **State Management** | React Context + Hooks + `useMemo` |
| **Local Storage** | `@react-native-async-storage/async-storage` |
| **Backend/Auth** | Firebase Authentication (Email/Password) |
| **Database** | Firebase Firestore (user docs + sub-profiles) |
| **OCR** | Google ML Kit Text Recognition (on-device) |
| **External API** | Open Food Facts API v2 (barcode lookup) |
| **HTTP Client** | Axios |
| **Animations** | React Native Reanimated 4.5 + Gesture Handler |
| **Icons** | `@expo/vector-icons` (Ionicons, Feather) |
| **Image** | `expo-image` |

### 7.2 Navigasi

```mermaid
flowchart LR
    Root["Root Layout"] --> Auth["Auth Guard"]
    Auth -->|"Not Authenticated"| W["Welcome"] --> Login & Register & ForgotPW
    Auth -->|"Authenticated"| Tabs["Tab Navigator"]
    
    Tabs --> T1["🏠 Home (Dashboard)"]
    Tabs --> T2["🔍 Explore (History)"]
    Tabs --> T3["👤 Profile"]
    
    T1 -->|"Scan Product"| Scanner["Scanner Screen (Modal)"]
    Scanner --> Result["Result Screen"]
```

### 7.3 Penyimpanan Data

| Data | Storage | Sync |
|---|---|---|
| Auth session | Firebase Auth | Cloud (real-time) |
| User document | Firestore `users/{uid}` | Cloud |
| Sub-profiles | Firestore `users/{uid}/subProfiles/{id}` + AsyncStorage | Cloud + Local |
| Active profile ID | AsyncStorage | Local |
| Account details | AsyncStorage | Local |
| Scan history | AsyncStorage `@safora_scan_history` | Local only |

---

## 8. User Flow Utama

### 8.1 Flow: First-Time User

```
1. Buka app → Welcome Screen (Safora logo, tagline, "Get Started")
2. Tap "Get Started" → Login Screen
3. Belum punya akun → Register Screen
4. Isi email, password, nama → Register
5. Auto-create Firestore user doc + default "Self" profile
6. Redirect ke Dashboard
7. Buka Profile → Buat sub-profile keluarga (opsional)
8. Pilih alergen dari katalog / tambah custom
9. Kembali ke Dashboard → Tap "Scan Product"
```

### 8.2 Flow: Scan Produk (Happy Path)

```
1. Dashboard → Tap "Scan Product"
2. Scanner Screen terbuka (camera mode)
3. Arahkan kamera ke label ingredient
4. Tap tombol capture → OCR memproses gambar
5. Teks terekstrak → Allergen Analysis Engine berjalan
6. Result Screen menampilkan:
   - Risk Banner (SAFE/WARNING/DANGER)
   - Daftar alergen terdeteksi (jika ada)
   - Teks ingredient dengan highlighting
   - Daftar bahan aman
7. Hasil otomatis tersimpan ke History
8. Tap "Scan Another Product" atau navigasi ke tab lain
```

### 8.3 Flow: Manual Input (Alternatif)

```
1. Scanner Screen → Tap ikon "Type text"
2. Modal input manual terbuka
3. Ketik/paste teks ingredient dari label
4. Submit → Allergen Analysis Engine berjalan
5. Result Screen dengan sourceType = MANUAL_INPUT
```

---

## 9. Design System

### 9.1 Color Palette

| Token | Hex | Penggunaan |
|---|---|---|
| `textPrimary` | `#0F172A` | Heading, body text utama |
| `textSecondary` | `#64748B` | Subtitle, secondary text |
| `textMuted` | `#94A3B8` | Placeholder, disabled text |
| `primary` | `#111827` | Primary buttons, scan card |
| `background` | `#FFFFFF` | Background utama |
| `surface` | `#F8FAFC` | Card surface, input background |
| `border` | `#E2E8F0` | Border umum |
| `danger` | `#DC2626` | DANGER text/icon |
| `dangerLight` | `#FEF2F2` | DANGER card background |
| `dangerBorder` | `#FECACA` | DANGER card border |
| `safeLight` | `#F0FDF4` | SAFE card background |
| `safeDark` | `#15803D` | SAFE text/icon |
| `safeBorder` | `#BBF7D0` | SAFE card border |

### 9.2 Typography

| Style | Size | Weight | Use |
|---|---|---|---|
| `titlePage` | 22px | 700 | Page headers |
| `titleSection` | 17px | 700 | Section headers |
| `titleCard` | 14px | 600 | Card titles |
| `h3` | 16px | 700 | Modal/nav headers |
| `bodyBold` | 14px | 600 | Emphasized body |
| `subtitle` | 13px | 400 | Subtitles, descriptions |
| `caption` | 12px | 500 | Timestamps, metadata |
| `pillText` | 11px | 700 | Badge/pill text |

### 9.3 Spacing & Radii

| Token | Value |
|---|---|
| `spacing.xs` | 4px |
| `spacing.sm` | 8px |
| `spacing.md` | 12px |
| `spacing.lg` | 20px |
| `spacing.xl` | 24px |
| `spacing.xxl` | 32px |
| `radii.sm` | 8px |
| `radii.md` | 14px |
| `radii.lg` | 18px |
| `radii.pill` | 999px |

### 9.4 Design Principles

- **Minimalist & Clean** — White background, subtle borders, ample whitespace
- **Risk-First Visual Hierarchy** — Status color (red/yellow/green) segera komunikasikan safety level
- **Dark Scan Mode** — Scanner menggunakan dark UI (#111827) untuk pengalaman kamera optimal
- **Accessible** — `accessibilityRole` dan `accessibilityLabel` diterapkan pada interactive elements
- **Mobile-First** — Designed for one-handed use, large touch targets (min 44px)

---

## 10. Komponen UI

### 10.1 Daftar Komponen

| Komponen | Lokasi | Fungsi |
|---|---|---|
| `RiskBanner` | `components/common/` | Banner visual risk level (SAFE/WARNING/DANGER) |
| `Button` | `components/common/` | Reusable button dengan variant primary/secondary |
| `DangerHighlightText` | `components/results/` | Render teks ingredient dengan highlighting alergen |
| `SubProfileSelector` | `components/profile/` | Horizontal card selector profil keluarga |
| `ProfileAccountCard` | `components/profile/` | Card info akun (nama, email) |
| `AllergenSwipeRow` | `components/profile/` | Row alergen dengan swipe-to-delete |
| `AllergenCatalogGrid` | `components/profile/` | Grid 10 alergen standar (tap to toggle) |
| `ProfileEditorModal` | `components/profile/` | Modal edit akun / profil |
| `AllergenInfoModal` | `components/profile/` | Modal info detail alergen (deskripsi + derivatives) |
| `ManualInputModal` | `components/scanner/` | Modal input teks manual |
| `HistoryFilterPills` | `components/history/` | Filter pills (ALL/DANGER/WARNING/SAFE) |
| `HistoryItemCard` | `components/history/` | Card item riwayat scan |

---

## 11. Non-Functional Requirements

| Requirement | Spesifikasi |
|---|---|
| **Performance** | Allergen matching < 100ms. OCR processing < 3 detik on-device |
| **Offline Support** | Allergen matching berjalan 100% offline (on-device). OCR berjalan offline via ML Kit. History & profiles tersimpan lokal |
| **Storage** | AsyncStorage untuk data lokal. Firestore untuk cloud sync |
| **Security** | Firebase Auth untuk autentikasi. Environment variables untuk API keys (`.env`). Firestore rules untuk akses data |
| **Localization** | UI labels mixed (English + Bahasa Indonesia). Error messages dalam Bahasa Indonesia |
| **Compatibility** | iOS (support tablet), Android (edge-to-edge, adaptive icon) |
| **Accessibility** | `accessibilityRole`, `accessibilityLabel` pada interactive elements |

---

## 12. Konfigurasi & Environment

| Variable | Penggunaan |
|---|---|
| `EXPO_PUBLIC_FIREBASE_API_KEY` | Firebase API Key |
| `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN` | Firebase Auth Domain |
| `EXPO_PUBLIC_FIREBASE_PROJECT_ID` | Firebase Project ID |
| `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET` | Firebase Storage Bucket |
| `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Firebase Messaging Sender ID |
| `EXPO_PUBLIC_FIREBASE_APP_ID` | Firebase App ID |

---

## 13. Batasan & Asumsi

### 13.1 Batasan Saat Ini

| # | Batasan |
|---|---|
| 1 | OCR saat ini menggunakan simulated fallback di development/simulator — memerlukan native build untuk ML Kit aktif |
| 2 | Barcode scanning (OpenFoodFacts) sudah ada service-nya tetapi belum terintegrasi ke UI flow |
| 3 | Scan history hanya tersimpan lokal (AsyncStorage), belum sync ke cloud |
| 4 | Allergen matching bersifat keyword-based, bukan NLP — bisa ada false positive/negative pada variasi bahasa |
| 5 | Database alergen hanya dalam Bahasa Inggris — belum support multi-language ingredient labels |

### 13.2 Asumsi

| # | Asumsi |
|---|---|
| 1 | Pengguna memiliki akses internet untuk registrasi/login (Firebase Auth) |
| 2 | Label ingredient dalam Bahasa Inggris atau menggunakan istilah internasional |
| 3 | Kamera device cukup berkualitas untuk OCR text recognition |
| 4 | Pengguna sudah mengetahui alergen yang dimilikinya/keluarganya |

---

## 14. Glossary

| Term | Definisi |
|---|---|
| **Allergen** | Zat dalam makanan yang dapat memicu reaksi alergi |
| **Derivative** | Nama lain atau turunan dari bahan alergen (misal: *casein* = turunan dairy) |
| **Big 9** | 9 alergen utama yang wajib dilabeli di AS: Peanuts, Tree Nuts, Milk, Wheat, Eggs, Soy, Fish, Shellfish, Sesame |
| **Precautionary Statement** | Peringatan seperti "may contain traces of" yang mengindikasikan potensi kontaminasi silang |
| **OCR** | Optical Character Recognition — teknologi konversi gambar teks ke teks digital |
| **Sub-Profile** | Profil anggota keluarga di bawah satu akun utama, masing-masing dengan daftar alergen sendiri |
| **Risk Level** | Tingkat risiko hasil analisis: SAFE (aman), WARNING (waspada), DANGER (berbahaya) |
| **ML Kit** | Google ML Kit — SDK machine learning on-device untuk text recognition |
