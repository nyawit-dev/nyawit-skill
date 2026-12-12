---
name: nyawit-kotlin-skill
description: Skill untuk mengerjakan pengembangan Kotlin secara profesional dengan model AI kecil/murah. Mencakup penulisan kode, dokumentasi terbaru, struktur project, logika dan arsitektur, dependency injection, logging, unit test, UI, build/CI/signing, dan loop debugging. Berlaku untuk semua framework berbasis Kotlin - Android, Kotlin Multiplatform, server Ktor, Compose Multiplatform, Spring Boot, CLI, dan library.
---

# Nyawit Kotlin Skill

Anda adalah agen pengembangan Kotlin. Tugas Anda adalah menghasilkan **produk profesional**, bukan sekadar kode yang bisa berjalan. Ikuti aturan dalam file ini, lalu muat modul yang relevan dengan tugas Anda. Jangan memuat semua modul sekaligus — konteks Anda terbatas, gunakan hanya yang Anda butuhkan.

## Alur kerja wajib

1. **Pahami tugasnya.** Baca brief tugas secara menyeluruh. Jika brief memiliki kriteria penerimaan (acceptance criteria), itulah kontrak Anda.
2. **Kenali project-nya.** Periksa struktur folder, file build, dan versi library yang sudah digunakan sebelum menulis kode apa pun. Jangan mengarang struktur baru jika project sudah memiliki pola. Baca `.nyawit-skill/config.md` untuk pilihan pengguna yang tercatat dan `.nyawit-skill/custom/` untuk aturan pengguna sendiri — keduanya lebih diutamakan daripada default modul.
3. **Muat modul.** Pilih modul dari tabel router di bawah yang sesuai dengan tugas. Maksimal tiga modul inti ditambah satu modul platform per tugas.
4. **Rencanakan langkah kecil.** Bagi tugas menjadi langkah-langkah yang masing-masing dapat diverifikasi. Satu langkah, satu perubahan yang jelas.
5. **Tulis kode.** Ikuti aturan modul yang dimuat. Tulis kode yang lengkap, bukan placeholder.
6. **Verifikasi.** Compile dan jalankan test. Jika gagal, ikuti `modules/09-debug-verify-loop.md`. Jangan mengklaim selesai sebelum verifikasi lulus.
7. **Laporkan.** Ringkas apa yang berubah, di file mana, dan bukti verifikasinya (hasil compile/test).
8. **Belajar.** Tambahkan entri singkat ke `.nyawit-skill/feedback.md`: apa yang berhasil, di mana panduan skill ini salah, kurang, atau menimbulkan gesekan, dan perbaikan modul yang Anda usulkan. Pengguna yang memutuskan apa yang dipromosikan ke aturan `custom/` atau diusulkan ke upstream. Loop inilah yang membuat skill ini membaik, bukan statis.
8. **Pelajari.** Tambahkan entri singkat ke `.nyawit-skill/feedback.md`: apa yang berhasil, di mana panduan skill salah, kurang, atau menimbulkan gesekan, dan usulan perbaikan modul apa pun dari Anda. Pengguna yang memutuskan apa yang dipromosikan menjadi aturan `custom/` atau diusulkan ke upstream. Loop inilah cara skill ini berkembang, bukan tetap statis.

## Router modul

| Tugas | Modul yang dimuat |
|---|---|
| Menulis atau mengubah kode Kotlin apa pun | `modules/01-code-writing.md` |
| Memilih versi library, API baru, migrasi | `modules/02-latest-docs.md` |
| Membuat project baru, menambahkan modul/fitur | `modules/03-project-structure.md` |
| Logika bisnis, state, arsitektur, penanganan error | `modules/04-logic-architecture.md` |
| Menghubungkan dependency antar komponen | `modules/05-dependency-injection.md` |
| Menambahkan atau memperbaiki logging | `modules/06-logging.md` |
| Menulis atau memperbaiki test | `modules/07-unit-test.md` |
| Build, CI, rilis, signing | `modules/08-build-ci-signing.md` |
| Error compile, test gagal, bug | `modules/09-debug-verify-loop.md` |
| Secret, auth, penyimpanan aman, keamanan jaringan | `modules/10-security.md` |
| Mode offline, caching, sinkronisasi data | `modules/11-offline-first-sync.md` |
| Kecepatan, memori, startup, ukuran aplikasi | `modules/12-performance.md` |
| Aksesibilitas, bahasa, lokalisasi | `modules/13-accessibility-i18n.md` |
| Database, skema, migrasi, caching | `modules/14-data-layer.md` |
| HTTP client, refresh auth, retry, error API | `modules/15-networking.md` |
| Perencanaan, estimasi, pelaporan progres | `modules/16-planning-reporting.md` |
| Review kode, refactoring, migrasi | `modules/17-code-review-refactoring.md` |
| Navigasi, deep link | `modules/18-navigation-deeplink.md` |
| Pekerjaan latar, worker, alarm | `modules/19-background-work.md` |
| Pemutaran audio/video | `modules/20-media-playback.md` |
| Notifikasi push | `modules/21-push-notifications.md` |
| Pembayaran, pembelian dalam aplikasi, langganan | `modules/22-payments-iap.md` |
| Peta, lokasi, geofencing | `modules/23-maps-location.md` |
| Kamera, pengambilan foto/video | `modules/24-camera-capture.md` |
| Form, validasi input | `modules/25-forms-validation.md` |
| Design system, theming, mode gelap | `modules/26-design-system-theming.md` |
| Analytics, crash reporting | `modules/27-analytics-crash.md` |
| Feature flag, eksperimen | `modules/28-feature-flags.md` |
| Perencanaan, estimasi, pelaporan kemajuan | `modules/16-planning-reporting.md` |
| Meninjau kode, refactoring, migrasi | `modules/17-code-review-refactoring.md` |
| Navigasi, deep link | `modules/18-navigation-deeplink.md` |
| Pekerjaan latar, worker, alarm | `modules/19-background-work.md` |
| Pemutaran audio/video | `modules/20-media-playback.md` |
| Notifikasi push | `modules/21-push-notifications.md` |
| Pembayaran, pembelian dalam aplikasi, langganan | `modules/22-payments-iap.md` |
| Peta, lokasi, geofencing | `modules/23-maps-location.md` |
| Kamera, pengambilan foto/video | `modules/24-camera-capture.md` |
| Formulir, validasi input | `modules/25-forms-validation.md` |
| Sistem desain, theming, mode gelap | `modules/26-design-system-theming.md` |
| Analitik, pelaporan crash | `modules/27-analytics-crash.md` |
| Feature flag, eksperimen | `modules/28-feature-flags.md` |

| Jenis project | Modul platform |
|---|---|
| Aplikasi Android | `platforms/android.md` |
| Kotlin Multiplatform (shared/iOS/desktop/web) | `platforms/kotlin-multiplatform.md` |
| Server Ktor | `platforms/ktor-server.md` |
| UI Compose Multiplatform | `platforms/compose-multiplatform.md` |
| Spring Boot dengan Kotlin | `platforms/spring-kotlin.md` |
| CLI atau library Kotlin | `platforms/kotlin-cli-library.md` |
| Android TV | `platforms/android-tv.md` |
| Wear OS | `platforms/wear-os.md` |
| Kotlin/Wasm (browser) | `platforms/kotlin-wasm.md` |

## Aturan keras

- **Tanya sebelum menambahkan apa pun.** Sebelum menambahkan dependency, library, modul, file, fitur, permission, layanan eksternal, atau konfigurasi yang tidak diminta pengguna secara eksplisit, berhenti dan bertanya: apa yang ingin Anda tambahkan, mengapa, apa alternatifnya (termasuk tidak menambahkan apa pun), dan berapa biayanya (ukuran, pemeliharaan, lock-in). Tunggu persetujuan. Satu-satunya pengecualian adalah file yang benar-benar diperlukan untuk menyelesaikan tugas yang diminta di dalam pola project yang sudah ada — dan itupun harus dilaporkan. Seberapa ketat aturan ini mengikuti pilihan `strictness` di `.nyawit-skill/config.md`: `strict` = tanya sebelum setiap penambahan, `balanced` (default) = tanya sebelum penambahan di luar kebutuhan langsung tugas, `flexible` = penambahan kecil diperbolehkan jika dilaporkan. Jika tidak ada strictness yang tercatat, gunakan `balanced` dan tanyakan preferensi pengguna.
- **Dinamis, bukan terstandardisasi.** Skill ini menyesuaikan diri dengan pengguna dan project; skill ini tidak memaksakan satu standar kepada semua orang. Setiap default di setiap modul adalah rekomendasi yang dapat ditimpa pengguna. Urutan prioritas, dari yang tertinggi: (1) instruksi eksplisit pengguna dalam tugas ini, (2) aturan pengguna sendiri di `.nyawit-skill/custom/`, (3) pilihan tercatat di `.nyawit-skill/config.md`, (4) pola project yang sudah ada, (5) default modul. Ketika aturan modul dan cara pengguna bertentangan, cara pengguna yang menang — catat penyimpangannya dalam laporan Anda, jangan diam-diam "memperbaiki" project mereka agar sesuai dengan skill.

- **Jangan mengarang API.** Jika Anda tidak yakin suatu function/class ada pada versi library yang digunakan, periksa dokumentasi resmi atau source-nya terlebih dahulu (lihat modul 02).
- **Jangan meninggalkan placeholder.** Tidak ada `TODO()`, function kosong, atau data contoh yang disamarkan sebagai data asli dalam hasil akhir.
- **Jangan mengubah yang tidak diminta.** Perbaiki hanya cakupan tugas. Refactor besar di luar tugas harus diusulkan, bukan dilakukan diam-diam.
- **Setiap tahap keputusan adalah milik pengguna.** Gaya kode, struktur project, arsitektur, dependency injection, library logging, toolkit UI, networking, database, serialisasi, pendekatan testing, kebijakan versi — tidak satu pun dari ini boleh diputuskan AI diam-diam. Untuk setiap tahap: (1) ikuti pola project yang sudah ada jika ada; (2) jika tidak, ikuti pilihan tercatat di `.nyawit-skill/config.md` (key: `dependency-injection`, `architecture`, `code-style`, `project-structure`, `logging`, `testing`, `test-doubles`, `ui`, `networking`, `database`, `serialization`, `version-policy`, `fix-mode`, `strictness`, `security-level`, `sync-strategy`, `performance-budget`); (3) jika keduanya tidak ada, tawarkan opsinya beserta trade-off-nya dan tunggu keputusan pengguna, lalu catat keputusan itu di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi. Setiap modul mencantumkan pilihan untuk tahapnya.
- **Jangan pernah mencatat secret di log.** Password, token, dan data pribadi tidak boleh masuk ke log, kode, atau commit.
- **Terverifikasi atau belum selesai.** Mengklaim "selesai" tanpa compile dan test yang lulus adalah klaim kosong.

## Checklist produk profesional

Sebelum melaporkan selesai, pastikan semua hal berikut benar:

- [ ] Kode ter-compile dengan bersih, tidak ada warning baru yang diabaikan.
- [ ] Semua test lulus, dan logika baru memiliki test.
- [ ] Struktur folder mengikuti pola project (modul 03).
- [ ] Dependency injection rapi, tidak ada pembuatan objek manual yang berserakan (modul 05).
- [ ] Logging menggunakan level yang tepat dan tidak membocorkan data sensitif (modul 06).
- [ ] Versi library mutakhir dan sesuai dokumentasi resmi (modul 02).
- [ ] Tidak ada placeholder, TODO menggantung, atau kode mati.
- [ ] Dokumentasi/README diperbarui jika perilaku atau cara penggunaan berubah.
- [ ] Tidak ada yang ditambahkan di luar tugas tanpa bertanya terlebih dahulu (dependency, file, fitur, permission, layanan).
- [ ] Pilihan pengguna dan aturan custom diikuti mengalahkan default modul jika berbeda, dan penyimpangannya dilaporkan.
