# 28 — Feature Flags & Eksperimen

Feature flag memisahkan deployment kode dari peluncuran perilaku — dan, jika dibiarkan tanpa pengelolaan, flag menjadi basis kode kedua yang tidak terlihat, penuh cabang mati yang tidak berani dihapus siapa pun. Modul ini mengatur siklus hidup flag, bawaan yang aman, kill switch, dan etika bereksperimen pada pengguna.

## Aturan

### Pilihan pengguna

Pendekatan feature flag adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah menggunakan sistem flag, ikuti sistem tersebut. Jangan pernah menambahkan sistem kedua atau bermigrasi tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `feature-flags: none|remote-config|self-hosted`, ikuti tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Konsekuensi |
|---|---|---|
| **None** | Aplikasi kecil, ritme rilis cepat, peluncuran terkontrol toko sudah cukup | Tidak ada kill switch jarak jauh; rilis yang buruk menunggu peninjauan toko |
| **Remote config** | Layanan terkelola, penargetan dan peluncuran bertahap sudah tersedia | Ketergantungan pada vendor; pengambilan dan caching konfigurasi harus benar |
| **Self-hosted** | Kepemilikan data, produk offline/LAN, tanpa panggilan pihak ketiga | Anda membangun sendiri penargetan, caching, dan permukaan adminnya |

Bawaan jika pengguna menyerahkan keputusan: none sampai sebuah rilis benar-benar membutuhkan kill switch atau peluncuran bertahap; setelah itu remote config demi kesederhanaan terkelola.

### Tanya sebelum menambahkan

- Sebelum menambahkan SDK eksperimen atau remote-config, berhenti dan tanya pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan ditambahkan, mengapa dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun — dan biayanya (dependensi, panggilan jaringan saat startup, ketergantungan pada vendor, uang).
- Sebelum menjalankan uji A/B atau peluncuran bertahap pada pengguna nyata, tanya terlebih dahulu: apa hipotesisnya, metrik apa yang menentukan, berapa bagian pengguna yang terlibat, dan kapan berakhirnya. Bereksperimen pada pengguna tanpa persetujuan eksplisit pemilik bukanlah keputusan AI.
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan itu atau laporkan keterbatasan yang dihasilkan dengan jelas.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, bawaan `balanced`): `strict` berarti tanya untuk setiap penambahan satu per satu, `balanced` berarti tanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang terdaftar dengan jelas — apa pun di luar paket yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: bawaannya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa bawaan tersebut.

### Siklus hidup flag

- Setiap flag dibuat dengan pemilik, tujuan, dan tanggal atau kondisi penghapusan, dicatat di tempat flag didefinisikan. Flag tanpa rencana penghapusan adalah utang teknis permanen sejak hari pertama.
- Flag dihapus segera setelah peluncuran penuh: hapus flag, cabang yang kalah, dan pengujiannya. Flag basi melipatgandakan jalur kode dan membuat setiap perubahan berikutnya lebih berisiko.
- Nama flag menggambarkan perilakunya (`new_checkout_flow`), bukan tiket atau orangnya (`flag_john_2`). Nilainya bertipe (boolean/enum/number) dengan satu titik akses di kode, tidak pernah berupa pencarian stringly-typed yang tersebar di seluruh aplikasi.
- Flag bersarang dan flag yang bergantung pada flag lain adalah tanda masalah: jika perilaku membutuhkan tiga flag untuk dijelaskan, perilaku itu membutuhkan keputusan desain, bukan flag keempat.

### Bawaan aman dan kegagalan

- Setiap flag memiliki bawaan lokal yang merupakan perilaku **aman**: jika remote config gagal, timeout, atau belum pernah diambil (peluncuran pertama, offline), aplikasi berperilaku seperti versi terakhir yang diketahui baik.
- Pengambilan flag tidak pernah memblokir startup. Gunakan nilai cache segera, segarkan di latar belakang, dan terapkan perubahan pada batas yang aman (peluncuran berikutnya atau layar berikutnya), bukan di tengah alur di bawah jari pengguna.
- Kill switch tersedia untuk fitur berisiko: flag yang dapat menonaktifkan fitur rusak dari jarak jauh, diuji sebelum dibutuhkan. Kill switch yang belum diuji adalah harapan, bukan saklar.
- **Jangan pernah menempatkan perbaikan keamanan, perbaikan privasi, atau perbaikan kehilangan data di balik flag.** Perbaikan itu dirilis ke semua orang, segera, tanpa syarat (lihat modul 10).

### Eksperimen dan etika

- Eksperimen memiliki hipotesis, metrik utama, durasi/sampel minimum, dan aturan keputusan yang ditulis sebelum dimulai. Mengintip dan berhenti lebih awal saat hasil terlihat bagus adalah menipu diri sendiri.
- Pengguna dalam eksperimen mendapatkan pengalaman yang koheren: penugasan stabil per pengguna (tidak diacak ulang per peluncuran), dan eksperimen yang saling berinteraksi dikoordinasikan agar hasilnya tetap dapat ditafsirkan.
- Jangan pernah bereksperimen dengan dark pattern, penipuan harga, atau menahan peningkatan keamanan/privasi dari kelompok kontrol. Jika kelompok kontrol dirugikan by design, itu bukan eksperimen, itu keputusan untuk merugikan.
- Data eksperimen mengikuti aturan analitik (modul 27): persetujuan, tanpa PII, batas retensi. ID penugasan bersifat opaque.
- Ketika eksperimen berakhir, hasil dan keputusannya dicatat, varian pemenang menjadi kode, dan flag dihapus. Eksperimen yang tidak disimpulkan siapa pun hanyalah dua produk yang harus dipelihara.

### Peluncuran bertahap

- Luncurkan secara bertahap dengan masa soak di setiap tahap (misalnya 1% → 10% → 50% → 100%), sambil memantau tingkat crash, tingkat kesalahan, dan metrik fitur itu sendiri sebelum memperluas. Langsung melompat ke 100% karena jam pertama terlihat tenang adalah cara bug perangkat langka menjangkau semua orang.
- Tetapkan pemicu rollback sebelum memulai: metriknya, ambangnya, dan siapa yang boleh menarik kill switch. Memutuskan saat insiden, di bawah tekanan, menghasilkan keterlambatan sekaligus kepanikan.
- Persentase peluncuran bukan pengganti pengujian. Jalur flag mati, jalur flag menyala, dan transisi di antara keduanya (data yang ditulis jalur baru dibaca jalur lama) semuanya diverifikasi sebelum pengguna pertama melihatnya.
- Perubahan perilaku yang digerakkan server mengikuti disiplin yang sama: perubahan remote config adalah sebuah rilis, dengan pemilik dan entri changelog, bukan penyesuaian diam-diam.

### Pengujian

- Kedua status flag diuji untuk perilaku yang penting; jalur bawaan (flag mati) diuji setidaknya sebaik jalur baru, karena jalur itu adalah fallback di produksi.
- Pengujian menetapkan flag secara eksplisit melalui satu titik akses — tidak ada pengujian yang bergantung pada apa pun yang kebetulan dikembalikan remote config hari ini.
- Verifikasi rilis mencakup jalur kill switch: flag mati dalam konfigurasi produksi tetap menghasilkan aplikasi yang berfungsi.

## Contoh

```kotlin
// SALAH: flag stringly-typed, tanpa bawaan, diambil dengan memblokir saat startup,
// perbaikan keamanan di balik flag
val enabled = remoteConfig.getBoolean("flag2") // memblokir? bawaan false? tidak ada yang tahu
if (enabled) applySecurityPatch()

// BENAR: flag bertipe, bawaan lokal aman, perbaikan keamanan tanpa syarat
object Flags {
    val newCheckoutFlow = BooleanFlag(key = "new_checkout_flow", default = false)
}
applySecurityPatch() // selalu, untuk semua orang
if (flags.isEnabled(Flags.newCheckoutFlow)) showNewCheckout() else showCurrentCheckout()
```

```kotlin
// SALAH: flag tanpa pemilik, tanpa rencana penghapusan, kondisi bersarang
if (config.getBoolean("exp_a") && !config.getBoolean("exp_b_v2")) { /* ... */ }

// BENAR: siklus hidup terdokumentasi, satu titik akses, kondisi penghapusan tercatat
// Flag: new_checkout_flow — pemilik: payments, dibuat 2026-12-12,
// hapus setelah peluncuran 100% selama 2 minggu tanpa regresi.
val checkoutVariant = flags.variant(Flags.newCheckoutFlow)
```

```kotlin
// SALAH: penugasan eksperimen diacak ulang setiap peluncuran
val group = if (Random.nextBoolean()) "A" else "B"

// BENAR: penugasan stabil per ID pengguna opaque, dicatat bersama eksperimen
val group = experiments.assign(experiment = "checkout_layout", subjectId = user.opaqueId)
```

## Checklist

- [ ] Pilihan adalah pilihan pengguna (pola proyek, konfigurasi tercatat, atau ditanyakan dan dicatat).
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu dan menerima persetujuan.
- [ ] Setiap flag memiliki pemilik, tujuan, dan tanggal/kondisi penghapusan; flag basi dihapus bersama cabang yang kalah.
- [ ] Flag bertipe, dinamai berdasarkan perilaku, dan dibaca melalui satu titik akses.
- [ ] Bawaan lokal adalah perilaku aman; pengambilan flag tidak pernah memblokir startup atau mengubah UI di tengah alur.
- [ ] Kill switch tersedia untuk fitur berisiko dan diuji sebelum dibutuhkan.
- [ ] Perbaikan keamanan/privasi/kehilangan data tidak pernah ditempatkan di balik flag.
- [ ] Eksperimen memiliki hipotesis, metrik, penugasan stabil, dan kesimpulan tercatat; kedua status flag diuji.
- [ ] Peluncuran berjalan bertahap dengan masa soak dan pemicu rollback yang ditetapkan sebelumnya.
