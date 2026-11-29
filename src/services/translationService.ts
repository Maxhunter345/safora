import AsyncStorage from "@react-native-async-storage/async-storage";

export type SupportedLanguage = "id" | "en";

const CACHE_STORAGE_KEY = "@safora_translation_cache_v1";

// Base dictionary for instant zero-latency UI rendering
const BASE_DICTIONARY: Record<SupportedLanguage, Record<string, string>> = {
  id: {
    // Navigation & Tabs
    "tab.home": "Beranda",
    "tab.scanner": "Scanner",
    "tab.scan": "Scan",
    "tab.history": "Riwayat",
    "tab.profile": "Profil",
    "tab.settings": "Pengaturan",

    // Dashboard
    "dashboard.appName": "Safora",
    "dashboard.greeting": "Hi, ",
    "dashboard.goodMorning": "Selamat Pagi",
    "dashboard.goodAfternoon": "Selamat Siang",
    "dashboard.goodEvening": "Selamat Malam",
    "dashboard.totalScans": "Total Scan",
    "dashboard.clean": "Aman",
    "dashboard.flagged": "Bermasalah",
    "dashboard.scanProduct": "Scan Produk",
    "dashboard.scanProductSubtitle": "Periksa komposisi dan kemasan",
    "dashboard.scanHistory": "Riwayat Scan",
    "dashboard.scanHistorySubtitle": "Lihat semua riwayat scan Anda",
    "dashboard.didYouKnow": "Tahukah Kamu?",
    "dashboard.recentScans": "Pemindaian Terbaru",
    "dashboard.viewHistory": "Lihat Histori",
    "dashboard.risk.safe": "AMAN",
    "dashboard.risk.warning": "PERINGATAN",
    "dashboard.risk.danger": "BAHAYA",

    // Scanner
    "scanner.title": "Arahkan kamera ke label komposisi",
    "scanner.subtitle": "Pastikan teks terlihat jelas dan terang",
    "scanner.manualInput": "Input Manual Komposisi",
    "scanner.manualTitle": "Input Komposisi Manual",
    "scanner.manualInstruction": "Ketik atau tempel daftar komposisi di bawah untuk memeriksa alergen:",
    "scanner.quickPresets": "⚡ PRESET UJI CEPAT:",
    "scanner.analyzeIngredients": "Analisis Komposisi",
    "scanner.processing": "Memproses teks label...",
    "scanner.cancel": "Batal",
    "scanner.scanNow": "Scan Sekarang",
    "scanner.ready": "Siap",
    "scanner.torch": "Nyalakan lampu",
    "scanner.cameraPermission":
      "Izinkan akses kamera untuk memindai komposisi makanan.",
    "scanner.grantPermission": "Izinkan Kamera",
    "scanner.openSettings": "Buka Pengaturan",
    "scanner.cameraPermissionDenied": "Akses kamera ditolak. Silakan buka pengaturan perangkat untuk memberikan izin kamera ke Safora.",
    "scanner.cameraUnavailable":
      "Kamera tidak tersedia. Gunakan input manual pada perangkat ini.",
    "scanner.captureFailed": "Foto gagal diambil. Coba lagi.",
    "scanner.ocrErrorTitle": "Teks Tidak Terbaca",
    "scanner.noText":
      "Tidak ada teks yang terdeteksi. Dekatkan kamera dan pastikan label terang.",
    "scanner.ocrFailed": "Gagal membaca label. Silakan foto ulang.",
    "scanner.nativeBuildRequired":
      "Google ML Kit memerlukan development build aplikasi. OCR tidak tersedia di Expo Go.",
    "scanner.headingMissingTitle": "Komposisi Tidak Ditemukan",
    "scanner.headingMissing":
      "Judul komposisi tidak terdeteksi. Foto ulang bagian daftar bahan, atau analisis semua teks yang terbaca.",
    "scanner.retake": "Foto Ulang",
    "scanner.analyzeAll": "Analisis Teks",

    // Result
    "result.title": "Hasil Evaluasi Keamanan",
    "result.safeTitle": "Produk Aman Dikonsumsi",
    "result.safeSubtitle": "Tidak ditemukan bahan yang memicu alergi Anda.",
    "result.warningTitle": "Perhatian: Ada Bahan Waspada",
    "result.dangerTitle": "BAHAYA: Mengandung Alergen Anda!",
    "result.dangerSubtitle": "Alergen berbahaya terdeteksi untuk",
    "result.warningBannerTitle": "PERINGATAN",
    "result.warningSubtitle":
      "Ditemukan kemungkinan jejak alergen atau kontaminasi silang fasilitas.",
    "result.safeBannerTitle": "AMAN DIKONSUMSI",
    "result.safeBannerSubtitle": "Tidak ditemukan alergen yang cocok untuk",
    "result.matchedAllergens": "Alergen Terdeteksi",
    "result.safeIngredients": "Bahan Aman",
    "result.rawText": "Teks Komposisi Asli",
    "result.back": "Kembali",

    // History
    "history.title": "Scan History",
    "history.clearLog": "Hapus Semua",
    "history.filter.all": "Semua",
    "history.filter.danger": "Bahaya",
    "history.filter.warning": "Waspada",
    "history.filter.safe": "Aman",
    "history.searchPlaceholder": "Cari produk riwayat...",
    "history.emptySearchTitle": "Produk Tidak Ditemukan",
    "history.emptySearch": "Tidak ada riwayat pemindaian yang cocok dengan pencarian Anda.",
    "history.totalScans": "produk tersimpan",
    "history.today": "HARI INI",
    "history.yesterday": "KEMARIN",
    "history.contains": "Mengandung",
    "history.precautionary": "Jejak fasilitas",
    "history.safeSummary": "Bebas alergen aktif",
    "history.empty": "Belum ada riwayat pemindaian",
    "history.clearConfirmTitle": "Hapus Semua Riwayat",
    "history.clearConfirmMsg":
      "Apakah Anda yakin ingin menghapus seluruh catatan riwayat scan?",
    "history.emptyHint":
      "Setiap produk yang kamu periksa akan otomatis tersimpan di sini lengkap dengan hasil analisis komposisi dan profil yang terdampak.",
    "history.emptyFiltered": "Tidak ada produk dengan kategori",
    "history.emptyFilteredTitle": "Tidak Ditemukan Riwayat",
    "history.startScan": "Mulai Pindai Sekarang",
    "history.resetFilter": "Tampilkan Semua Riwayat",
    "history.benefitHeading": "KEUNTUNGAN RIWAYAT PANDAI",
    "history.feature1Title": "Deteksi Turunan Alergen",
    "history.feature1Desc": "Mencakup nama ilmiah & risiko jejak produksi.",
    "history.feature2Title": "Atribusi Multi-Profil",
    "history.feature2Desc": "Mengetahui persis anggota keluarga yang aman.",
    "history.feature3Title": "Referensi Offline Cepat",
    "history.feature3Desc": "Buka kembali catatan belanjaan tanpa internet.",
    "history.safeNotice": "Tidak ditemukan alergen berbahaya untuk profil ini",
    "history.viewDetails": "Lihat Detail Analisis",
    "history.delete": "Hapus riwayat",
    "history.deleteConfirmTitle": "Hapus Riwayat",
    "history.deleteConfirmMsg":
      "Apakah Anda yakin ingin menghapus catatan riwayat scan ini?",
    "history.clearSearch": "Hapus Pencarian",
    "history.unnamedProduct": "Produk Tanpa Nama",

    // Profile
    "profile.title": "Profil & Pengaturan",
    "profile.swipeToDelete": "Geser untuk hapus",
    "profile.addCustom": "Tambah Alergen Kustom / Langka",
    "profile.addCustomPlaceholder": "Contoh: mustard, stroberi...",
    "profile.add": "Tambah",
    "profile.catalogTitle": "Katalog Alergen Populer",
    "profile.logout": "Keluar",
    "profile.logoutConfirm": "Apakah Anda yakin ingin keluar dari akun?",
    "profile.profiles": "Profil",
    "profile.allergen": "Alergen",
    "profile.allergens": "Alergen",
    "profile.createFirst": "Buat Profil",
    "profile.addMember": "Tambah Anggota",
    "profile.member": "Anggota",
    "profile.active": "Aktif",
    "profile.inactive": "Nonaktif",
    "profile.disabledFromScan": "⚠️ Profil ini sedang nonaktif dari pemindaian",
    "profile.deleteMember": "Hapus Profil Anggota",
    "profile.deleteMemberConfirmTitle": "Hapus Profil Anggota",
    "profile.deleteMemberConfirmMsg":
      "Apakah Anda yakin ingin menghapus profil anggota ini beserta daftar alergennya?",
    "profile.customSectionTitle": "Alergen Kustom",
    "profile.customSectionSubtitle": "Bahan tambahan yang kamu atur sendiri",
    "profile.customCategory": "Kustom",
    "profile.customDefaultDesc":
      "Alergen kustom yang dipantau secara otomatis saat pemindaian komposisi makanan.",
    "profile.addCustomBtnTitle": "Tambah Alergen Kustom",
    "profile.addCustomBtnSubtitle":
      "Atur nama, logo, dan penjelasan bahan sendiri",
    "profile.addCustomModalSubtitle":
      "Atur nama, logo, dan penjelasan bahan yang ingin kamu hindari.",
    "profile.customNameLabel": "Nama Alergen *",
    "profile.customNamePlaceholder": "Misal: Kopi, Stroberi, MSG...",
    "profile.customIconLabel": "Pilih Logo / Ikon",
    "profile.customIconSelected": "Terpilih",
    "profile.customIconHint":
      "Pilih ikon yang paling menggambarkan bahan makanan ini:",
    "profile.customDerivativesLabel":
      "Turunan Tersembunyi / Nama Lain (Opsional)",
    "profile.customDerivativesHint":
      "Kata turunan yang ingin ikut dicocokkan pemindai (pisahkan dengan koma):",
    "profile.customDerivativesPlaceholder":
      "Misal: espresso, kafein, robusta, latte",
    "profile.customDescLabel": "Penjelasan / Catatan (Opsional)",
    "profile.customDescPlaceholder":
      "Misal: Menyebabkan reaksi gatal, jantung berdebar, atau asam lambung...",
    "profile.customAllergen": "Tambah Alergen Kustom / Langka",
    "profile.customPlaceholder": "Contoh: mustard, stroberi...",
    "profile.registeredAllergens": "Alergen Terdaftar:",
    "profile.noProfile":
      "Belum ada profil alergen. Buat profil untuk mulai menambahkan alergen.",
    "profile.createNew": "+ Buat Profil Baru",
    "profile.noAllergens": "Belum ada alergen yang ditambahkan ke profil ini.",
    "profile.popularAllergens": "Pilih dari Alergen Populer:",
    "profile.noProfileTitle": "Belum Ada Profil",
    "profile.noProfileMessage":
      "Silakan buat profil terlebih dahulu sebelum menambahkan alergen.",
    "profile.loadFailed": "Gagal memuat data dari Open Food Facts",
    "profile.editMember": "Edit Profil Anggota",
    "profile.editMemberSubtitle":
      "Perbarui nama dan peran anggota keluarga untuk pemindaian.",
    "profile.addMemberSubtitle":
      "Buat profil terpisah untuk melacak alergi anggota keluarga lain.",
    "profile.memberName": "Nama Anggota",
    "profile.memberNamePlaceholder": "Misal: Adik Noah, Sarah",
    "profile.relationship": "Hubungan",
    "profile.relationshipSelf": "Diri Sendiri",
    "profile.relationshipChild": "Anak",
    "profile.relationshipPartner": "Pasangan",
    "profile.relationshipOther": "Lainnya",
    "profile.previewUnnamed": "Nama anggota",
    "profile.chooseAvatar": "Pilih Avatar Profil",
    "profile.chooseAvatarHint":
      "Pilih gambar yang mewakili anggota keluarga ini:",
    "profile.avatarDefault": "Inisial",
    "profile.catalogHint":
      "Ketuk untuk menambahkan atau mengaktifkan alergen ke profil:",
    "allergen.peanut.description":
      "Salah satu alergen paling parah. Sering tersembunyi dalam makanan panggang, saus, dan masakan Asia.",
    "allergen.treenut.description":
      "Umumnya ditemukan dalam sereal, energy bar, pesto, dan produk gula-gula.",
    "allergen.dairy.description":
      "Mencakup laktosa, kasein, dan protein whey yang sering digunakan sebagai pengental.",
    "allergen.gluten.description":
      "Penting diperhatikan bagi penderita penyakit Celiac dan sensitivitas gluten non-Celiac.",
    "allergen.egg.description":
      "Banyak digunakan sebagai pengikat dalam pasta, makanan panggang, saus, dan vaksin.",
    "allergen.soy.description":
      "Pengemulsi yang umum, seperti lesitin kedelai, serta bahan pengisi dalam makanan olahan.",
    "allergen.fish.description":
      "Protein ikan dapat memicu reaksi alergi melalui udara atau kontak langsung.",
    "allergen.shellfish.description":
      "Protein tropomiosin dapat menyebabkan reaksi parah bahkan dalam jumlah sangat kecil.",
    "allergen.sesame.description":
      "Alergen utama ke-9 yang ditetapkan secara federal. Ditemukan pada roti dan hummus.",
    "allergen.sulfite.description":
      "Pengawet yang terdapat dalam buah kering, anggur, cuka, dan makanan acar.",

    // Settings
    "settings.title": "Pengaturan",
    "settings.languageSection": "Bahasa / Language",
    "settings.accountSection": "Informasi Akun",
    "settings.displayName": "Nama Tampilan",
    "settings.email": "Alamat Email",
    "settings.currentPassword": "Password Saat Ini",
    "settings.newPassword": "Password Baru (Opsional)",
    "settings.saveChanges": "Simpan Perubahan",
    "settings.savedSuccess": "Perubahan berhasil disimpan!",
    "settings.appInfo": "Tentang Aplikasi",
    "settings.appVersion": "Versi Aplikasi",
    "settings.appMode": "Status Akun",
    "settings.guestMode": "Mode Tamu (Offline)",
    "settings.cloudAccount": "Akun Terhubung (Firebase)",
    "settings.warning": "Perhatian",
    "settings.nameRequired": "Nama tidak boleh kosong.",
    "settings.passwordRequired":
      "Masukkan password saat ini untuk mengonfirmasi perubahan akun.",
    "settings.updateFailed": "Gagal Menyimpan",
    "settings.updateError": "Terjadi kesalahan saat memperbarui akun.",
    "settings.indonesian": "Bahasa Indonesia",
    "settings.default": "Standar (Default)",
    "settings.international": "Internasional",
    "settings.displayNamePlaceholder": "Contoh: Murni",
    "settings.localOffline": "Lokal / Siap Offline",
    "settings.firebaseSync": "Sinkronisasi Cloud Firebase",
    "settings.editAccount": "Edit Akun",
    "settings.fullName": "Nama Lengkap",
    "settings.fullNamePlaceholder": "Nama lengkap",
    "settings.securitySection": "Keamanan & Privasi",
    "settings.biometricLock": "Kunci Biometrik",
    "settings.biometricDesc": "Lindungi profil alergi keluarga dengan sidik jari atau pengenalan wajah.",
    "settings.biometricUnavailable": "Sensor biometrik tidak tersedia atau belum didaftarkan di HP ini.",
    "settings.biometricPrompt": "Pindai sidik jari atau wajah untuk verifikasi keamanan.",
    "settings.biometricEnabled": "Kunci biometrik berhasil diaktifkan.",
    "settings.biometricDisabled": "Kunci biometrik dinonaktifkan.",
    "settings.guestAccountSection": "Sinkronisasi Akun",
    "settings.guestUpgradeTitle": "Simpan & Sinkronkan Profil Alergi",
    "settings.guestUpgradeDesc":
      "Saat ini data hanya tersimpan lokal di perangkat ini. Masuk atau buat akun untuk mencadangkan profil keluarga ke cloud.",
    "settings.guestLogin": "Masuk ke Akun",
    "settings.guestRegister": "Buat Akun Baru",
    "settings.sessionSection": "Sesi & Keluar",
    "settings.guestLogout": "Keluar dari Mode Tamu",
    "settings.guestLogoutDesc":
      "Akhiri sesi tamu dan kembali ke halaman awal untuk masuk dengan akun.",
    "settings.guestLogoutConfirm":
      "Keluar dari mode tamu sekarang? Anda akan diarahkan ke halaman awal.",
    "settings.logoutAction": "Keluar dari Akun",
    "settings.logoutDesc":
      "Akhiri sesi di perangkat ini. Profil alergi Anda tetap aman di cloud.",
    "settings.dangerZoneSection": "Zona Berbahaya",
    "settings.deleteAccountTitle": "Hapus Akun Permanen",
    "settings.deleteAccountDesc":
      "Menghapus akun akan menghapus permanen akun Firebase, semua profil alergi keluarga, dan riwayat lokal. Tindakan ini tidak dapat dibatalkan.",
    "settings.deleteAccountBtn": "Hapus Akun",
    "settings.deleteModalTitle": "Konfirmasi Hapus Akun",
    "settings.deleteModalDesc":
      "Semua profil alergi keluarga dan data akun Anda akan dihapus permanen. Masukkan password saat ini untuk melanjutkan.",
    "settings.deletePasswordLabel": "Password Saat Ini",
    "settings.deletePasswordPlaceholder": "Masukkan password akun Anda",
    "settings.deleteConfirmAction": "Hapus Permanen",
    "settings.deleteSuccess": "Akun Anda berhasil dihapus secara permanen.",
    "settings.googleAccount": "Terhubung dengan Google",
    "settings.emailAccount": "Akun Email",
    "settings.emailReadOnlyHint":
      "Alamat email terikat dengan metode login dan tidak dapat diubah di sini.",
    "settings.googleManagedPasswordTitle": "Kata Sandi Dikelola Google",
    "settings.googleManagedPasswordDesc":
      "Kamu masuk menggunakan Google. Pengaturan kata sandi dan keamanan login dilakukan melalui akun Google kamu.",
    "settings.changePasswordBtn": "Ubah Kata Sandi",
    "settings.changePasswordDesc":
      "Perbarui kata sandi akun email kamu untuk menjaga keamanan.",
    "settings.changePasswordModalTitle": "Ubah Kata Sandi",
    "settings.changePasswordModalDesc":
      "Masukkan kata sandi saat ini untuk verifikasi, lalu buat kata sandi baru minimal 6 karakter.",
    "settings.newPasswordLabel": "Kata Sandi Baru",
    "settings.confirmNewPassword": "Konfirmasi Kata Sandi Baru",
    "settings.passwordMinLength": "Kata sandi baru minimal 6 karakter.",
    "settings.passwordMismatch": "Konfirmasi kata sandi baru tidak cocok.",
    "settings.passwordChangedSuccess": "Kata sandi berhasil diperbarui.",
    "settings.savePasswordAction": "Simpan Kata Sandi",
    "settings.deleteModalGoogleDesc":
      "Semua profil alergi dan data akun kamu akan dihapus permanen. Lanjutkan untuk verifikasi ulang lewat Google dan menghapus akun.",
    "settings.deleteConfirmGoogleAction": "Verifikasi Google & Hapus",

    // Common
    "common.cancel": "Batal",
    "common.save": "Simpan",
    "common.delete": "Hapus",
    "common.back": "Kembali",
    "common.guest": "Tamu (Guest)",
    "common.close": "Tutup",
    "common.clearInput": "Hapus teks",
    "common.info": "Info",
    "common.or": "ATAU",
    "common.email": "Alamat Email",
    "common.password": "Password",
    "common.login": "Masuk",
    "common.logout": "Keluar",
    "common.getStarted": "Mulai",
    "common.share": "Bagikan",
    "common.scanAnother": "Scan Produk Lain",
    "result.analysisResults": "Hasil Evaluasi Alergen",
    "result.criticalAllergens": "Alergen Terdeteksi",
    "result.precautionaryAllergens": "Jejak Fasilitas Produksi",
    "result.extractedText": "Komposisi Terdeteksi",
    "result.redDangerous": "Highlight Alergen",
    "result.unmatchedIngredients": "Bahan Lain yang Terbaca",
    "result.dangerVerdictTitle": "Tidak Aman Dikonsumsi",
    "result.dangerVerdictDesc": "Ditemukan bahan yang memicu alergi pada profil aktif.",
    "result.warningVerdictTitle": "Perhatian Diperlukan",
    "result.warningVerdictDesc": "Ditemukan potensi kontaminasi jejak fasilitas produksi.",
    "result.safeVerdictTitle": "Aman Dikonsumsi",
    "result.safeVerdictDesc": "Tidak ditemukan bahan pemicu alergi untuk profil aktif.",
    "result.savedHistory": "Tersimpan di Histori",
    "result.ingredientsLabel": "Komposisi",
    "allergen.hiddenDerivatives": "TURUNAN TERSEMBUNYI:",
    "allergen.understood": "Mengerti",
    "allergen.defaultDescription":
      "Alergen ini dipantau secara otomatis saat pemindaian komposisi makanan.",
    "allergen.deleteCustom": "Hapus Alergen Ini",
  },
  en: {
    // Navigation & Tabs
    "tab.home": "Home",
    "tab.scanner": "Scanner",
    "tab.scan": "Scan",
    "tab.history": "History",
    "tab.profile": "Profile",
    "tab.settings": "Settings",

    // Dashboard
    "dashboard.appName": "Safora",
    "dashboard.greeting": "Hi, ",
    "dashboard.goodMorning": "Good Morning",
    "dashboard.goodAfternoon": "Good Afternoon",
    "dashboard.goodEvening": "Good Evening",
    "dashboard.totalScans": "Total Scans",
    "dashboard.clean": "Clean",
    "dashboard.flagged": "Flagged",
    "dashboard.scanProduct": "Scan a Product",
    "dashboard.scanProductSubtitle": "Check ingredients and packaging",
    "dashboard.scanHistory": "Scan History",
    "dashboard.scanHistorySubtitle": "View all your past scans",
    "dashboard.didYouKnow": "Did You Know?",
    "dashboard.recentScans": "Recent Scans",
    "dashboard.viewHistory": "View History",
    "dashboard.risk.safe": "SAFE",
    "dashboard.risk.warning": "WARNING",
    "dashboard.risk.danger": "DANGER",

    // Scanner
    "scanner.title": "Point camera at ingredient label",
    "scanner.subtitle": "Ensure text is clear and well-lit",
    "scanner.manualInput": "Manual Ingredient Input",
    "scanner.manualTitle": "Manual Ingredient Input",
    "scanner.manualInstruction": "Type or paste the ingredients list below to test for allergens:",
    "scanner.quickPresets": "⚡ QUICK TEST PRESETS:",
    "scanner.analyzeIngredients": "Analyze Ingredients",
    "scanner.processing": "Processing label text...",
    "scanner.cancel": "Cancel",
    "scanner.scanNow": "Scan Now",
    "scanner.ready": "Ready",
    "scanner.torch": "Turn on light",
    "scanner.cameraPermission":
      "Allow camera access to scan the ingredient label.",
    "scanner.grantPermission": "Allow Camera",
    "scanner.openSettings": "Open Settings",
    "scanner.cameraPermissionDenied": "Camera access is denied. Please open device settings to allow camera access for Safora.",
    "scanner.cameraUnavailable":
      "Camera unavailable. Use manual input on this device.",
    "scanner.captureFailed": "Could not take a photo. Please try again.",
    "scanner.ocrErrorTitle": "Text Not Recognized",
    "scanner.noText":
      "No text was detected. Move closer and improve the lighting.",
    "scanner.ocrFailed": "Could not read the label. Please retake the photo.",
    "scanner.nativeBuildRequired":
      "Google ML Kit requires a development build. OCR is unavailable in Expo Go.",
    "scanner.headingMissingTitle": "Ingredients Not Found",
    "scanner.headingMissing":
      "The ingredients heading was not detected. Retake the ingredient panel or analyze all recognized text.",
    "scanner.retake": "Retake",
    "scanner.analyzeAll": "Analyze Text",

    // Result
    "result.title": "Safety Evaluation Result",
    "result.safeTitle": "Product is Safe to Consume",
    "result.safeSubtitle": "No matching allergens found for your profile.",
    "result.warningTitle": "Warning: Precautionary Ingredients Found",
    "result.dangerTitle": "DANGER: Contains Your Allergens!",
    "result.dangerSubtitle": "Dangerous allergen detected for",
    "result.warningBannerTitle": "CAUTION ADVISED",
    "result.warningSubtitle":
      "Potential allergen traces or facility cross-contact detected.",
    "result.safeBannerTitle": "SAFE TO CONSUME",
    "result.safeBannerSubtitle": "No matching allergens found for",
    "result.matchedAllergens": "Detected Allergens",
    "result.safeIngredients": "Safe Ingredients",
    "result.rawText": "Original Ingredients Text",
    "result.back": "Go Back",

    // History
    "history.title": "Scan History",
    "history.clearLog": "Clear All",
    "history.filter.all": "All",
    "history.filter.danger": "Danger",
    "history.filter.warning": "Warning",
    "history.filter.safe": "Safe",
    "history.searchPlaceholder": "Search scanned products...",
    "history.emptySearchTitle": "No Products Found",
    "history.emptySearch": "No scan history records match your search criteria.",
    "history.totalScans": "saved products",
    "history.today": "TODAY",
    "history.yesterday": "YESTERDAY",
    "history.contains": "Contains",
    "history.precautionary": "Facility traces",
    "history.safeSummary": "No active allergens detected",
    "history.empty": "No scan history recorded yet",
    "history.clearConfirmTitle": "Clear All History",
    "history.clearConfirmMsg":
      "Are you sure you want to clear all scan history records?",
    "history.emptyHint":
      "Every food package you check will be automatically saved here with allergen results and affected family profiles.",
    "history.emptyFiltered": "No products in category",
    "history.emptyFilteredTitle": "No Matching Records",
    "history.startScan": "Start Scanning Now",
    "history.resetFilter": "Show All Records",
    "history.benefitHeading": "SMART HISTORY BENEFITS",
    "history.feature1Title": "Hidden Ingredients Detection",
    "history.feature1Desc": "Includes scientific names & cross-contamination traces.",
    "history.feature2Title": "Multi-Profile Attribution",
    "history.feature2Desc": "Knows exactly which family members are safe.",
    "history.feature3Title": "Fast Offline Reference",
    "history.feature3Desc": "Reopen saved grocery checks anytime without internet.",
    "history.safeNotice": "No harmful allergens found for this profile",
    "history.viewDetails": "View Analysis Details",
    "history.delete": "Delete history",
    "history.deleteConfirmTitle": "Delete History",
    "history.deleteConfirmMsg":
      "Are you sure you want to delete this scan history record?",
    "history.clearSearch": "Clear Search",
    "history.unnamedProduct": "Unnamed Product",

    // Profile
    "profile.title": "Profile & Settings",
    "profile.swipeToDelete": "Swipe to delete",
    "profile.addCustom": "Add Custom / Rare Allergen",
    "profile.addCustomPlaceholder": "e.g. mustard, strawberry...",
    "profile.add": "Add",
    "profile.catalogTitle": "Popular Allergen Catalog",
    "profile.logout": "Log Out",
    "profile.logoutConfirm": "Are you sure you want to log out?",
    "profile.profiles": "Profiles",
    "profile.allergen": "Allergen",
    "profile.allergens": "Allergens",
    "profile.createFirst": "Create Profile",
    "profile.addMember": "Add Member",
    "profile.member": "Member",
    "profile.active": "Active",
    "profile.inactive": "Inactive",
    "profile.disabledFromScan": "⚠️ This profile is paused from scanning",
    "profile.deleteMember": "Delete Member Profile",
    "profile.deleteMemberConfirmTitle": "Delete Member Profile",
    "profile.deleteMemberConfirmMsg":
      "Are you sure you want to delete this member profile and its allergen list?",
    "profile.customSectionTitle": "Custom Allergens",
    "profile.customSectionSubtitle": "Additional ingredients you set yourself",
    "profile.customCategory": "Custom",
    "profile.customDefaultDesc":
      "Custom allergen automatically monitored when scanning food ingredients.",
    "profile.addCustomBtnTitle": "Add Custom Allergen",
    "profile.addCustomBtnSubtitle":
      "Set your own ingredient name, icon, and notes",
    "profile.addCustomModalSubtitle":
      "Set the name, icon, and details of an ingredient you want to avoid.",
    "profile.customNameLabel": "Allergen Name *",
    "profile.customNamePlaceholder": "e.g. Coffee, Strawberry, MSG...",
    "profile.customIconLabel": "Choose Icon",
    "profile.customIconSelected": "Selected",
    "profile.customIconHint":
      "Pick an icon that best represents this ingredient:",
    "profile.customDerivativesLabel":
      "Hidden Derivatives / Other Names (Optional)",
    "profile.customDerivativesHint":
      "Related terms the scanner should also match (comma-separated):",
    "profile.customDerivativesPlaceholder":
      "e.g. espresso, caffeine, robusta, latte",
    "profile.customDescLabel": "Description / Notes (Optional)",
    "profile.customDescPlaceholder":
      "e.g. Triggers itching, heart palpitations, or acid reflux...",
    "profile.customAllergen": "Add Custom / Rare Allergen",
    "profile.customPlaceholder": "e.g. mustard, strawberry...",
    "profile.registeredAllergens": "Registered Allergens:",
    "profile.noProfile":
      "No allergen profile yet. Create a profile to start adding allergens.",
    "profile.createNew": "+ Create New Profile",
    "profile.noAllergens": "No allergens have been added to this profile yet.",
    "profile.popularAllergens": "Choose from Popular Allergens:",
    "profile.noProfileTitle": "No Profile Yet",
    "profile.noProfileMessage":
      "Please create a profile before adding allergens.",
    "profile.loadFailed": "Failed to load data from Open Food Facts",
    "profile.editMember": "Edit Member Profile",
    "profile.editMemberSubtitle":
      "Update the family member's name and role for allergen scanning.",
    "profile.addMemberSubtitle":
      "Create a separate profile to track another family member's allergies.",
    "profile.memberName": "Member Name",
    "profile.memberNamePlaceholder": "e.g. Noah, Sarah",
    "profile.relationship": "Relationship",
    "profile.relationshipSelf": "Self",
    "profile.relationshipChild": "Child",
    "profile.relationshipPartner": "Partner",
    "profile.relationshipOther": "Other",
    "profile.previewUnnamed": "Member name",
    "profile.chooseAvatar": "Choose Profile Avatar",
    "profile.chooseAvatarHint":
      "Pick an icon that represents this family member:",
    "profile.avatarDefault": "Initials",
    "profile.catalogHint": "Tap to add or enable an allergen for the profile:",
    "allergen.peanut.description":
      "One of the most severe allergens. Often hidden in baked goods, sauces, and Asian dishes.",
    "allergen.treenut.description":
      "Commonly found in cereals, energy bars, pestos, and confectionery.",
    "allergen.dairy.description":
      "Includes lactose, casein, and whey proteins commonly used as thickeners.",
    "allergen.gluten.description":
      "Critical for Celiac disease and non-celiac gluten sensitivity.",
    "allergen.egg.description":
      "Used extensively as binders in pasta, baked goods, dressings, and vaccines.",
    "allergen.soy.description":
      "Ubiquitous emulsifier, such as soy lecithin, and filler in processed foods.",
    "allergen.fish.description":
      "Fish proteins can trigger airborne or contact allergic reactions.",
    "allergen.shellfish.description":
      "Tropomyosin protein causes severe reactions even in trace amounts.",
    "allergen.sesame.description":
      "Recently designated as the 9th major federal allergen. Found in bakery buns and hummus.",
    "allergen.sulfite.description":
      "Preservative in dried fruits, wines, vinegar, and pickled foods.",

    // Settings
    "settings.title": "Settings",
    "settings.languageSection": "Language / Bahasa",
    "settings.accountSection": "Account Information",
    "settings.displayName": "Display Name",
    "settings.email": "Email Address",
    "settings.currentPassword": "Current Password",
    "settings.newPassword": "New Password (Optional)",
    "settings.saveChanges": "Save Changes",
    "settings.savedSuccess": "Changes saved successfully!",
    "settings.appInfo": "About App",
    "settings.appVersion": "App Version",
    "settings.appMode": "Account Status",
    "settings.guestMode": "Guest Mode (Offline)",
    "settings.cloudAccount": "Connected Account (Firebase)",
    "settings.warning": "Warning",
    "settings.nameRequired": "Name cannot be empty.",
    "settings.passwordRequired":
      "Enter your current password to confirm account changes.",
    "settings.updateFailed": "Update Failed",
    "settings.updateError": "An error occurred while updating the account.",
    "settings.indonesian": "Bahasa Indonesia",
    "settings.default": "Standard (Default)",
    "settings.international": "International",
    "settings.displayNamePlaceholder": "e.g. Murni",
    "settings.localOffline": "Local / Offline Ready",
    "settings.firebaseSync": "Firebase Cloud Sync",
    "settings.editAccount": "Edit Account",
    "settings.fullName": "Full Name",
    "settings.fullNamePlaceholder": "Full name",
    "settings.securitySection": "Security & Privacy",
    "settings.biometricLock": "Biometric Lock",
    "settings.biometricDesc": "Protect family allergy profiles with fingerprint or facial recognition.",
    "settings.biometricUnavailable": "Biometric hardware is unavailable or not enrolled on this device.",
    "settings.biometricPrompt": "Scan your fingerprint or face to authenticate.",
    "settings.biometricEnabled": "Biometric lock has been enabled.",
    "settings.biometricDisabled": "Biometric lock has been disabled.",
    "settings.guestAccountSection": "Account Sync",
    "settings.guestUpgradeTitle": "Save & Sync Allergy Profiles",
    "settings.guestUpgradeDesc":
      "Your data is currently stored only on this device. Log in or create an account to back up family profiles to the cloud.",
    "settings.guestLogin": "Log In",
    "settings.guestRegister": "Create Account",
    "settings.sessionSection": "Session & Sign Out",
    "settings.guestLogout": "Exit Guest Mode",
    "settings.guestLogoutDesc":
      "End this guest session and return to the start screen to sign in with an account.",
    "settings.guestLogoutConfirm":
      "Exit guest mode now? You will return to the start screen.",
    "settings.logoutAction": "Log Out",
    "settings.logoutDesc":
      "Sign out on this device. Your allergy profiles remain safely stored in the cloud.",
    "settings.dangerZoneSection": "Danger Zone",
    "settings.deleteAccountTitle": "Delete Account Permanently",
    "settings.deleteAccountDesc":
      "Deleting your account permanently erases your Firebase account, all family allergy profiles, and local history. This action cannot be undone.",
    "settings.deleteAccountBtn": "Delete Account",
    "settings.deleteModalTitle": "Confirm Account Deletion",
    "settings.deleteModalDesc":
      "All family allergy profiles and account data will be permanently deleted. Enter your current password to continue.",
    "settings.deletePasswordLabel": "Current Password",
    "settings.deletePasswordPlaceholder": "Enter your account password",
    "settings.deleteConfirmAction": "Delete Permanently",
    "settings.deleteSuccess": "Your account has been permanently deleted.",
    "settings.googleAccount": "Connected with Google",
    "settings.emailAccount": "Email Account",
    "settings.emailReadOnlyHint":
      "Email is tied to your sign-in method and cannot be edited here.",
    "settings.googleManagedPasswordTitle": "Password Managed by Google",
    "settings.googleManagedPasswordDesc":
      "You signed in with Google. Password and login security are managed directly in your Google Account.",
    "settings.changePasswordBtn": "Change Password",
    "settings.changePasswordDesc":
      "Update your email account password to keep your account secure.",
    "settings.changePasswordModalTitle": "Change Password",
    "settings.changePasswordModalDesc":
      "Enter your current password to verify, then set a new password with at least 6 characters.",
    "settings.newPasswordLabel": "New Password",
    "settings.confirmNewPassword": "Confirm New Password",
    "settings.passwordMinLength": "New password must be at least 6 characters.",
    "settings.passwordMismatch": "New password confirmation does not match.",
    "settings.passwordChangedSuccess": "Password updated successfully.",
    "settings.savePasswordAction": "Save Password",
    "settings.deleteModalGoogleDesc":
      "All allergy profiles and account data will be permanently deleted. Continue to re-verify via Google and delete your account.",
    "settings.deleteConfirmGoogleAction": "Verify Google & Delete",

    // Common
    "common.cancel": "Cancel",
    "common.save": "Save",
    "common.delete": "Delete",
    "common.back": "Back",
    "common.guest": "Guest",
    "common.close": "Close",
    "common.clearInput": "Clear input",
    "common.info": "Info",
    "common.or": "OR",
    "common.email": "Email Address",
    "common.password": "Password",
    "common.login": "Log In",
    "common.logout": "Log Out",
    "common.getStarted": "Get Started",
    "common.share": "Share",
    "common.scanAnother": "Scan Another Product",
    "result.analysisResults": "Allergen Evaluation",
    "result.criticalAllergens": "Detected Allergens",
    "result.precautionaryAllergens": "Facility Cross-Contact Traces",
    "result.extractedText": "Detected Ingredients",
    "result.redDangerous": "Allergen Highlights",
    "result.unmatchedIngredients": "Other Ingredients Detected",
    "result.dangerVerdictTitle": "Unsafe to Consume",
    "result.dangerVerdictDesc": "Contains ingredients that match active allergen profiles.",
    "result.warningVerdictTitle": "Caution Advised",
    "result.warningVerdictDesc": "Potential facility cross-contact traces detected.",
    "result.safeVerdictTitle": "Safe to Consume",
    "result.safeVerdictDesc": "No allergens detected for your active profiles.",
    "result.savedHistory": "Saved to History",
    "result.ingredientsLabel": "Ingredients",
    "allergen.hiddenDerivatives": "HIDDEN DERIVATIVES:",
    "allergen.understood": "Got it",
    "allergen.defaultDescription":
      "This allergen is automatically monitored when scanning food ingredients.",
    "allergen.deleteCustom": "Delete This Allergen",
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
export function getStaticTranslation(
  key: string,
  lang: SupportedLanguage,
): string {
  const dict = BASE_DICTIONARY[lang];
  if (dict && dict[key]) {
    return dict[key];
  }
  const fallbackDict = BASE_DICTIONARY["id"];
  return fallbackDict[key] || key;
}

/**
 * Translates any custom string using free Google Translate API with local caching.
 */
export async function translateDynamicText(
  text: string,
  targetLang: SupportedLanguage,
): Promise<string> {
  if (!text || !text.trim()) return text;
  await loadCacheFromStorage();

  const cacheKey = `${targetLang}:${text.trim().toLowerCase()}`;
  if (runtimeCache[cacheKey]) {
    return runtimeCache[cacheKey];
  }

  // Check if it's already in base dictionary
  const baseMatch = Object.entries(BASE_DICTIONARY[targetLang] || {}).find(
    ([k]) => k.toLowerCase() === text.trim().toLowerCase(),
  );
  if (baseMatch) {
    return baseMatch[1];
  }

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLang}&dt=t&q=${encodeURIComponent(
      text.trim(),
    )}`;
    const response = await fetch(url);
    const data = await response.json();

    if (
      Array.isArray(data) &&
      Array.isArray(data[0]) &&
      data[0][0] &&
      data[0][0][0]
    ) {
      const translated = data[0].map((chunk: any) => chunk[0]).join("");
      runtimeCache[cacheKey] = translated;
      persistCache(); // asynchronously persist in background
      return translated;
    }
  } catch {
    // Fall back to original text if offline or API error
  }

  return text;
}
