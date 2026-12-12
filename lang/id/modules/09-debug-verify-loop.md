# 09 — Debugging dan Lingkaran Verifikasi

Debugging profesional adalah proses sistematis, bukan tebak-tebakan. Modul ini mengatur alur dari membaca error hingga membuktikan perbaikan benar-benar bekerja sebelum menyatakan pekerjaan selesai.

## Aturan

### Pilihan pengguna

Mode perbaikan adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah menggunakan suatu pendekatan, ikuti pendekatan itu. Jangan pernah migrasi tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `fix-mode: ask|auto`, ikuti pilihan itu tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat keputusan itu di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Cocok untuk | Konsekuensi |
|---|---|---|
| **Ask** (`fix-mode: ask`) | Perbaikan besar, berisiko, mengubah perilaku, atau ambigu | Pengguna menyetujui usulan perbaikan sebelum diterapkan; lebih lambat, tetapi tidak ada kejutan. Perbaikan sepele yang sudah jelas tetap boleh diterapkan dan dilaporkan |
| **Auto** (`fix-mode: auto`) | Pengguna yang ingin perbaikan langsung diterapkan | Alur lebih cepat; pengguna meninjau setelahnya, sehingga laporan dan buktinya harus sangat jelas |

Default jika pengguna menyerahkan keputusan: `ask` untuk perubahan besar atau berisiko; terapkan dan laporkan perbaikan sepele secara langsung. Di kedua mode, bukti verifikasi wajib ada.

### Tanya sebelum menambahkan

- Sebelum menambahkan tooling debug, perubahan pada kode yang tidak terkait saat memperbaiki bug, atau perluasan cakupan perbaikan apa pun, berhenti dan tanya pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan ditambahkan, mengapa dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun atau memakai ulang yang sudah ada — dan biayanya (dependensi baru, pemeliharaan, dampak runtime atau migrasi, lock-in, dan uang bila relevan).
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukan persetujuan atas penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan itu atau laporkan dengan jelas keterbatasan yang timbul.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` berarti tanyakan setiap penambahan satu per satu, `balanced` berarti tanyakan sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan boleh mencakup bundel yang terdaftar jelas — apa pun di luar bundel yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: default-nya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa default tersebut.

### Baca error dengan benar

- Baca pesan error dari **baris pertama**: tipe exception dan pesannya biasanya sudah menyebutkan penyebabnya.
- Temukan frame pertama di stack trace yang berasal dari kode Anda sendiri, bukan dari library. Di situlah penyelidikan dimulai.
- Catat pesan error persisnya sebelum mengubah apa pun. Pesan yang sama setelah perubahan berarti perubahan itu tidak menyentuh penyebabnya.
- Untuk error compile, perbaiki error pertama terlebih dahulu lalu compile ulang; error berikutnya sering hanya efek berantai.
- Jangan abaikan warning yang terkait dengan area yang sedang dikerjakan.

### Reproduksi sebelum memperbaiki

- Reproduksi masalah secara konsisten sebelum mengubah kode: langkah apa, input apa, hasil salahnya seperti apa.
- Tulis test yang gagal karena bug itu bila memungkinkan. Test itu menjadi bukti perbaikan sekaligus penjaga regresi.
- Jika masalah tidak bisa direproduksi, kumpulkan data terlebih dahulu (log, versi, perangkat, langkah pengguna) sebelum menyentuh kode.
- Persempit cakupannya: apakah bug terjadi selalu atau kadang-kadang, di semua perangkat atau satu, sejak kapan.

### Satu hipotesis pada satu waktu

- Rumuskan **satu hipotesis** penyebabnya, lalu uji dengan perubahan atau pemeriksaan terkecil yang bisa membuktikan atau menyangkalnya.
- **Jangan mengubah banyak hal sekaligus.** Jika tiga perubahan dibuat bersamaan dan bug hilang, tidak ada yang tahu mana yang memperbaikinya — atau mana yang mungkin menimbulkan bug baru.
- Gunakan log sementara atau breakpoint untuk memeriksa nilai sebenarnya, bukan asumsi tentang nilai.
- Jika hipotesis salah, batalkan perubahan eksperimen itu sebelum mencoba hipotesis berikutnya. Kode tidak boleh menumpuk sisa eksperimen.
- Periksa hal-hal membosankan terlebih dahulu: typo, file yang salah diedit, build lama yang belum refresh, konfigurasi environment, versi dependensi.

### Perubahan terkecil

- Perbaiki akar masalah, bukan gejalanya. Menelan exception agar error hilang bukanlah perbaikan.
- Buat perubahan terkecil yang menyelesaikan masalah; refactor besar dipisah menjadi pekerjaan tersendiri.
- Jika perbaikan menyentuh perilaku lain, sebutkan perilaku itu dan uji juga.
- Jangan menghapus test yang gagal agar build hijau. Test yang gagal adalah informasi, bukan gangguan.

### Verifikasi sebelum menyatakan selesai

- Setelah perubahan: **compile ulang dan jalankan test terkait**, minimal modul yang diubah, idealnya semua unit test.
- Jalankan ulang langkah reproduksi awal dan buktikan hasilnya sekarang benar.
- Periksa regresi: test lain tetap lulus, alur utama aplikasi tetap bekerja.
- Klaim "selesai" harus disertai bukti: perintah yang dijalankan dan hasilnya (build berhasil, test lulus, output/versi artefak).
- Jika verifikasi tidak bisa dilakukan (tidak ada perangkat, akses, atau kredensial), sebutkan dengan jelas apa yang belum terverifikasi dan mengapa.

### Kapan berhenti dan melaporkan hambatan

- Berhenti menebak setelah beberapa hipotesis gagal; ringkas apa yang diketahui dan apa yang sudah dicoba, lalu laporkan.
- Laporkan hambatan dalam format ini: masalahnya, bukti yang tersedia, apa yang sudah dicoba, dan apa yang dibutuhkan untuk melanjutkan.
- Jangan mengarang hasil, versi, atau status. "Belum terverifikasi" selalu lebih baik daripada klaim palsu.
- Jika masalah ternyata di luar kendali Anda (layanan pihak ketiga down, hardware rusak, akses ditolak), buktikan dengan data dan serahkan keputusan kepada manusia.

### Alat investigasi

- Gunakan log yang sudah ada sebelum menambahkan log baru; log error yang memuat exception dan konteks biasanya menjawab separuh pertanyaan.
- `git bisect` untuk menemukan commit penyebab regresi ketika bug muncul setelah perubahan yang tidak jelas.
- `git log`/`git blame` pada baris bermasalah untuk memahami mengapa kode itu ditulis, sebelum mengubahnya.
- Profiler dan heap dump untuk masalah performa/memori; jangan menebak bottleneck tanpa pengukuran.
- Untuk masalah jaringan, periksa status dan body respons mentah (curl/log) sebelum menyalahkan kode klien.
- Bandingkan environment yang bekerja vs yang gagal: versi aplikasi, versi OS, konfigurasi, data. Perbedaannya sering adalah penyebabnya.
- Catat temuan selama investigasi di issue/PR agar orang berikutnya tidak mengulang jalan buntu yang sama.

## Contoh

Alur debugging yang benar untuk error `INSTALL_FAILED_UPDATE_INCOMPATIBLE` saat memperbarui aplikasi:

1. **Baca error**: pesannya menyebutkan tanda tangan paket terinstal tidak cocok dengan versi baru. Penyebabnya signing, bukan kode aplikasi.
2. **Reproduksi**: instal versi lama, lalu instal versi baru di atasnya — gagal secara konsisten dengan pesan yang sama.
3. **Hipotesis**: keystore rilis berubah antar-build. Uji: bandingkan fingerprint sertifikat kedua APK dengan `apksigner verify --print-certs`. Hasil: fingerprint berbeda. Hipotesis terbukti.
4. **Perubahan terkecil**: pasang satu keystore stabil sebagai secret CI dan buat workflow gagal keras jika secret hilang. Tidak ada perubahan kode aplikasi sama sekali.
5. **Verifikasi**: build rilis baru dari CI, periksa fingerprint cocok dengan rilis berikutnya, instal di atas versi sebelumnya — berhasil tanpa uninstall.
6. **Bukti**: laporkan fingerprint, versi terinstal, dan hasil instalasi, bukan hanya "sudah beres".

```text
// SALAH: menebak dan mengubah banyak hal sekaligus
"Errornya mungkin cache. Saya bersihkan cache, upgrade semua dependensi,
ubah konfigurasi Gradle, dan sekalian refactor repository."
-> Build hijau, tetapi tidak ada yang tahu penyebab sebenarnya,
   dan dampak tiga perubahan lainnya belum teruji.

// BENAR: satu hipotesis, satu perubahan, lalu verifikasi
"Hipotesis: library X 2.0 mengubah format respons.
Uji: pin versi ke 1.9 di satu modul saja, jalankan test terkait."
-> Test lulus. Penyebab terkonfirmasi, dan perbaikan bisa direncanakan
   dengan benar (menyesuaikan kode ke format baru), bukan sekadar pin versi.
```

```kotlin
// SALAH: menelan exception agar error "hilang"
fun loadUser(): User? = try {
    api.fetchUser()
} catch (e: Exception) {
    null // bug tersembunyi, pemanggil tidak tahu apa yang terjadi
}

// BENAR: tangani secara eksplisit dan log penyebabnya
fun loadUser(): Result<User> = runCatching { api.fetchUser() }
    .onFailure { e -> log.e(e) { "Gagal memuat pengguna" } }
```

Contoh kedua — aplikasi crash hanya di perangkat pengguna:

1. **Kumpulkan data**: minta versi aplikasi, versi Android, dan langkah persis sebelum crash; periksa log crash (stack trace) dari laporan pengguna/Play Console.
2. **Baca stack trace**: frame pertama dari kode sendiri menunjuk ke `ProfileViewModel.load()` di baris pemanggilan repository; `NullPointerException` pada field yang diasumsikan selalu ada.
3. **Reproduksi**: buat data uji dengan field itu kosong — crash berulang secara konsisten. Tulis unit test yang gagal dengan data itu.
4. **Hipotesis**: versi API baru kadang tidak mengirim field itu. Uji dengan contoh respons dari server: terbukti, field bisa tidak ada.
5. **Perubahan terkecil**: buat field nullable di DTO dan tangani nilai kosong di mapper; jangan ubah layar lain.
6. **Verifikasi**: unit test baru lulus, semua test modul lulus, langkah reproduksi tidak lagi crash.
7. **Bukti**: laporkan stack trace awal, test regresi yang ditambahkan, dan hasil menjalankan test.

## Checklist

- [ ] Pesan error dibaca dari baris pertama dan frame kode sendiri di stack trace ditemukan.
- [ ] Masalah direproduksi secara konsisten sebelum kode diubah.
- [ ] Ada test regresi yang gagal sebelum perbaikan dan lulus sesudahnya, bila memungkinkan.
- [ ] Hipotesis diuji satu per satu dengan perubahan terkecil; sisa eksperimen dibersihkan.
- [ ] Perbaikan menangani akar masalah, bukan menelan/menyembunyikan error.
- [ ] Kompilasi dan test terkait dijalankan ulang setelah perubahan.
- [ ] Langkah reproduksi awal diuji ulang dan terbukti benar.
- [ ] Klaim selesai disertai bukti konkret (perintah dan hasil), bukan asumsi.
- [ ] Hambatan dilaporkan dengan bukti dan kebutuhan yang jelas, tanpa mengarang status.
- [ ] Pilihan adalah milik pengguna: pola proyek yang ada, config tercatat di `.nyawit-skill/config.md`, atau ditanyakan, diputuskan, dan dicatat — bukan diputuskan sepihak.
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu dan menerima persetujuan.
