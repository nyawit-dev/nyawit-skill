# 09 — Loop Debugging dan Verifikasi

Debugging yang profesional adalah proses sistematis, bukan menebak-nebak. Modul ini mengatur alur dari membaca error sampai membuktikan perbaikan benar-benar bekerja sebelum mengklaim selesai.

## Aturan

### Baca error dengan benar

- Baca pesan error dari **baris pertama**: jenis exception dan pesannya biasanya sudah menyebut penyebabnya.
- Temukan frame pertama di stack trace yang berasal dari kode sendiri, bukan dari library. Di situlah penyelidikan dimulai.
- Catat pesan error persisnya sebelum mengubah apa pun. Pesan yang sama setelah perubahan berarti perubahan itu tidak menyentuh penyebabnya.
- Untuk error compile, perbaiki error pertama dulu lalu compile ulang; error berikutnya sering hanya efek berantai.
- Jangan mengabaikan warning yang berkaitan dengan area yang sedang dikerjakan.

### Reproduksi sebelum memperbaiki

- Reproduksi masalah secara konsisten sebelum mengubah kode: langkah apa, input apa, hasil salahnya apa.
- Tulis test yang gagal karena bug tersebut bila memungkinkan. Test itu menjadi bukti perbaikan sekaligus penjaga regresi.
- Jika masalah tidak bisa direproduksi, kumpulkan data dulu (log, versi, perangkat, langkah pengguna) sebelum menyentuh kode.
- Persempit ruang lingkup: apakah bug terjadi selalu atau kadang, di semua perangkat atau satu, sejak kapan.

### Hipotesis satu per satu

- Rumuskan **satu hipotesis** penyebab, lalu uji dengan perubahan atau pemeriksaan terkecil yang bisa membuktikan/menyangkalnya.
- **Jangan mengubah banyak hal sekaligus.** Jika tiga perubahan dilakukan bersamaan dan bug hilang, tidak ada yang tahu mana yang memperbaikinya — dan mana yang mungkin menimbulkan bug baru.
- Gunakan log sementara atau breakpoint untuk memeriksa nilai nyata, bukan asumsi tentang nilai.
- Jika hipotesis salah, kembalikan perubahan percobaan itu sebelum mencoba hipotesis berikutnya. Kode tidak boleh menumpuk sisa eksperimen.
- Periksa hal membosankan lebih dulu: typo, file yang salah diedit, build lama yang belum ter-refresh, konfigurasi lingkungan, versi dependensi.

### Perubahan terkecil

- Perbaiki akar masalah, bukan gejalanya. Menelan exception agar error hilang bukan perbaikan.
- Buat perubahan sekecil mungkin yang menyelesaikan masalah; refactor besar dipisah ke pekerjaan tersendiri.
- Jika perbaikan menyentuh perilaku lain, sebutkan dan uji perilaku tersebut juga.
- Jangan menghapus test yang gagal agar build hijau. Test gagal adalah informasi, bukan gangguan.

### Verifikasi sebelum klaim selesai

- Setelah perubahan: **compile ulang dan jalankan test terkait**, minimal modul yang diubah, idealnya seluruh unit test.
- Jalankan ulang langkah reproduksi awal dan buktikan hasilnya sekarang benar.
- Periksa tidak ada regresi: test lain tetap lulus, alur utama aplikasi tetap jalan.
- Klaim "selesai" wajib disertai bukti: perintah yang dijalankan dan hasilnya (build sukses, test lulus, output/versi artifact).
- Jika verifikasi tidak bisa dilakukan (tidak ada perangkat, akses, atau kredensial), katakan dengan jelas apa yang belum terverifikasi dan kenapa.

### Kapan berhenti dan melaporkan blocker

- Berhenti menebak setelah beberapa hipotesis gagal; rangkum yang sudah diketahui dan yang sudah dicoba, lalu laporkan.
- Laporkan blocker dengan format: masalahnya, bukti yang ada, yang sudah dicoba, dan apa yang dibutuhkan untuk melanjutkan.
- Jangan mengarang hasil, versi, atau status. "Belum terverifikasi" selalu lebih baik daripada klaim palsu.
- Jika masalah ternyata di luar kendali (layanan pihak ketiga mati, hardware rusak, akses ditolak), buktikan dengan data lalu serahkan keputusan ke manusia.

### Alat bantu penyelidikan

- Gunakan log yang sudah ada sebelum menambah log baru; log error yang menyertakan exception dan konteks biasanya sudah menjawab separuh pertanyaan.
- `git bisect` untuk menemukan commit penyebab regresi bila bug muncul setelah perubahan yang tidak jelas.
- `git log`/`git blame` pada baris yang bermasalah untuk memahami kenapa kode itu ditulis, sebelum mengubahnya.
- Profiler dan heap dump untuk masalah performa/memori; jangan menebak bottleneck tanpa pengukuran.
- Untuk masalah jaringan, periksa status dan body respons mentah (curl/log) sebelum menyalahkan kode klien.
- Bandingkan lingkungan yang bekerja vs yang gagal: versi aplikasi, versi OS, konfigurasi, data. Perbedaannya sering adalah penyebabnya.
- Catat temuan selama penyelidikan di issue/PR agar orang berikutnya tidak mengulang jalan buntu yang sama.

## Contoh

Alur debugging yang benar untuk error `INSTALL_FAILED_UPDATE_INCOMPATIBLE` saat update aplikasi:

1. **Baca error**: pesan menyebut tanda tangan paket yang terinstal tidak cocok dengan versi baru. Penyebabnya soal signing, bukan kode aplikasi.
2. **Reproduksi**: instal versi lama, lalu instal versi baru di atasnya — gagal konsisten dengan pesan yang sama.
3. **Hipotesis**: keystore rilis berubah antar-build. Uji: bandingkan fingerprint sertifikat kedua APK dengan `apksigner verify --print-certs`. Hasil: fingerprint berbeda. Hipotesis terbukti.
4. **Perubahan terkecil**: pasang satu keystore stabil sebagai secret CI dan buat workflow gagal keras bila secret hilang. Tidak mengubah kode aplikasi sama sekali.
5. **Verifikasi**: build rilis baru dari CI, periksa fingerprint sama dengan rilis berikutnya, instal di atas versi sebelumnya — berhasil tanpa uninstall.
6. **Bukti**: laporkan fingerprint, versi yang terinstal, dan hasil instalasi, bukan sekadar "sudah beres".

```text
// SALAH: menebak dan mengubah banyak hal sekaligus
"Error-nya mungkin cache. Saya hapus cache, upgrade semua dependensi,
ganti konfigurasi Gradle, dan refactor repository-nya sekalian."
-> Build hijau, tapi tidak ada yang tahu penyebab aslinya,
   dan tiga perubahan lain belum teruji dampaknya.

// BENAR: satu hipotesis, satu perubahan, lalu verifikasi
"Hipotesis: versi library X 2.0 mengubah format respons.
Uji: pin versi ke 1.9 hanya di satu modul, jalankan test terkait."
-> Test lulus. Penyebab terkonfirmasi, perbaikan bisa direncanakan
   dengan benar (adaptasi kode ke format baru), bukan sekadar pin versi.
```

```kotlin
// SALAH: menelan exception agar error "hilang"
fun loadUser(): User? = try {
    api.fetchUser()
} catch (e: Exception) {
    null // bug disembunyikan, pemanggil tidak tahu apa yang terjadi
}

// BENAR: tangani secara eksplisit dan catat penyebabnya
fun loadUser(): Result<User> = runCatching { api.fetchUser() }
    .onFailure { e -> log.e(e) { "Gagal memuat pengguna" } }
```

Contoh kedua — aplikasi crash hanya di perangkat pengguna:

1. **Kumpulkan data**: minta versi aplikasi, versi Android, dan langkah persis sebelum crash; periksa log crash (stack trace) dari laporan pengguna/Play Console.
2. **Baca stack trace**: frame pertama dari kode sendiri menunjuk `ProfileViewModel.load()` baris pemanggilan repository; exception `NullPointerException` pada field yang diasumsikan selalu ada.
3. **Reproduksi**: buat data uji dengan field tersebut kosong — crash terulang konsisten. Tulis unit test yang gagal dengan data itu.
4. **Hipotesis**: API versi baru kadang tidak mengirim field tersebut. Uji dengan respons contoh dari server: terbukti field bisa absen.
5. **Perubahan terkecil**: buat field nullable di DTO dan tangani nilai kosong di mapper; tidak mengubah layar lain.
6. **Verifikasi**: unit test baru lulus, seluruh test modul lulus, langkah reproduksi tidak lagi crash.
7. **Bukti**: laporkan stack trace awal, test regresi yang ditambahkan, dan hasil menjalankan test.

## Checklist

- [ ] Pesan error dibaca dari baris pertama dan frame kode sendiri di stack trace ditemukan.
- [ ] Masalah direproduksi secara konsisten sebelum kode diubah.
- [ ] Ada test regresi yang gagal sebelum perbaikan dan lulus sesudahnya, bila memungkinkan.
- [ ] Hipotesis diuji satu per satu dengan perubahan terkecil; sisa eksperimen dibersihkan.
- [ ] Perbaikan menyentuh akar masalah, bukan menelan/menyembunyikan error.
- [ ] Compile dan test terkait dijalankan ulang setelah perubahan.
- [ ] Langkah reproduksi awal diuji ulang dan terbukti benar.
- [ ] Klaim selesai disertai bukti konkret (perintah dan hasil), bukan asumsi.
- [ ] Blocker dilaporkan dengan bukti dan kebutuhan yang jelas, tanpa mengarang status.
