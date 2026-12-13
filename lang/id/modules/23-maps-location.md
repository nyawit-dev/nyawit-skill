# 23 — Peta dan Lokasi

Lokasi termasuk data paling sensitif yang dapat dimiliki aplikasi: ia mengungkap tempat seseorang tinggal, bekerja, dan pergi. Modul ini mengatur minimisasi izin, disiplin baterai, pilihan penyedia peta, dan perilaku privasi yang jujur.

## Aturan

### Pilihan pengguna

Apakah dan bagaimana aplikasi menggunakan peta dan lokasi adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah memiliki penyiapan peta/lokasi, ikuti penyiapan tersebut. Jangan pernah menambahkan atau mengganti penyedia peta tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `maps-provider: google|osm|none`, ikuti tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Konsekuensi |
|---|---|---|
| **Google Maps** | Aplikasi Android yang membutuhkan peta, tempat, dan petunjuk arah yang rapi | Kunci API, penagihan di luar tingkat gratis, ketergantungan pada Google, Play services wajib ada |
| **OSM (OpenStreetMap)** | Aplikasi data terbuka, tile offline, tanpa penagihan per permintaan | Kebijakan hosting tile harus dihormati; kerapian dan data tempat bervariasi |
| **Tidak ada** | Aplikasi yang hanya membutuhkan kota/wilayah yang diketik atau dipilih pengguna | Tidak ada peta langsung — sering kali cukup, dan risiko lokasi nol |

Bawaan jika pengguna menyerahkan keputusan: tidak ada sampai fitur konkret membutuhkan peta; kemudian penyedia yang sesuai dengan platform dan anggaran yang disetujui pengguna.

### Tanya sebelum menambahkan

- Sebelum meminta lokasi latar belakang, mengumpulkan riwayat lokasi, menambahkan SDK peta pihak ketiga, atau mengirim lokasi ke server mana pun, berhenti dan tanya pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan ditambahkan, mengapa dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun atau memakai lokasi kasar/manual — dan biayanya (risiko privasi, gesekan prompt izin, deklarasi kebijakan toko aplikasi, baterai, penagihan API, dan biaya uang bila relevan).
- Lokasi latar belakang adalah standar yang terpisah dan lebih tinggi: peninjauan platform, pengungkapan yang menonjol, dan fitur yang benar-benar tidak dapat bekerja tanpanya. "Mungkin berguna nanti" bukanlah pembenaran.
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan itu atau laporkan keterbatasan yang dihasilkan dengan jelas.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, bawaan `balanced`): `strict` berarti tanya untuk setiap penambahan satu per satu, `balanced` berarti tanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang terdaftar dengan jelas — apa pun di luar paket yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: bawaannya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa bawaan tersebut.

### Minimisasi izin

- Minta lokasi paling sedikit yang dapat menyelesaikan pekerjaan: kasar (perkiraan) sebelum halus (presisi), latar depan sebelum latar belakang, satu kali sebelum berkelanjutan. Jika fitur bekerja dengan nama kota, ia tidak membutuhkan koordinat GPS.
- Minta izin sesuai konteks, pada saat pengguna menjalankan fitur lokasi, dengan penjelasan berbahasa sederhana terlebih dahulu. Jangan pernah meminta lokasi saat pertama kali dibuka "untuk berjaga-jaga".
- Aplikasi harus tetap berguna saat izin ditolak atau diberikan secara perkiraan: pencarian tempat manual, wilayah bawaan, atau fungsi yang dikurangi — tidak pernah jalan buntu atau pengingat berulang yang mengganggu.
- Periksa ulang status izin saat digunakan, bukan hanya saat diminta: pengguna mencabut izin di pengaturan, dan pemberian lokasi perkiraan mengubah makna hasil penentuan lokasi Anda.

### Disiplin baterai dan pembaruan

- Pembaruan lokasi adalah anggaran baterai: tetapkan interval terpanjang dan perpindahan terbesar yang dapat ditoleransi fitur, utamakan akurasi daya seimbang kecuali navigasi benar-benar membutuhkan akurasi tinggi, dan hentikan pembaruan begitu fitur tidak lagi membutuhkannya.
- Utamakan geofencing platform dan API perubahan signifikan daripada polling terus-menerus untuk fitur "beri tahu saya saat tiba" — dan hormati batasnya (jumlah geofence, radius minimum, latensi) alih-alih menjanjikan presisi yang tidak dapat mereka berikan.
- Kelompokkan dan tunda unggahan: titik lokasi diantrekan dan dikirim bersama lalu lintas sinkronisasi lain (lihat modul 11), bukan dialirkan satu permintaan per hasil lokasi.
- Simpan lokasi terakhir yang diketahui beserta cap waktu dan akurasinya di cache, dan tampilkan kebasiannya secara jujur alih-alih berpura-pura hasil lama adalah yang terkini.

### Peta di UI

- Peta adalah permukaan yang berat: inisialisasi secara malas, lepaskan bersama siklus hidup, dan jaga penanda/pengelompokan tetap wajar pada skala besar — sepuluh ribu penanda tanpa pengelompokan akan membekukan perangkat kelas bawah (lihat modul 12).
- Hormati ketentuan penyedia: atribusi tetap terlihat, tile tidak di-scrape atau diunduh massal di luar kebijakan penyedia, dan kunci API dibatasi (tanda tangan aplikasi + cakupan API) serta tidak pernah di-commit tanpa batasan (lihat modul 10).
- Peta offline adalah komitmen penyimpanan dan lisensi: ukuran wilayah, irama pembaruan, dan kebijakan sumber tile diputuskan bersama pengguna sebelum implementasi, dan unduhan terjadi pada koneksi tanpa kuota sebagai bawaan.
- Setiap fitur peta memiliki padanan non-peta bila memungkinkan: tampilan daftar, petunjuk arah teks, tampilan alamat. Peta saja mengecualikan pengguna dengan pembaca layar atau penglihatan rendah (lihat modul 13).

### Privasi dan penanganan data

- Data lokasi adalah data pribadi: kumpulkan seminimal mungkin, simpan sesingkat mungkin, enkripsi saat transit dan saat tersimpan, dan jangan pernah mencatat koordinat presisi di log (lihat modul 06 dan 10).
- Ungkapkan secara jelas, di aplikasi dan daftar toko aplikasi, lokasi apa yang dikumpulkan, mengapa, berapa lama disimpan, dan siapa yang menerimanya. Kebijakan privasi, deklarasi keamanan data, dan perilaku sebenarnya harus selaras.
- Riwayat lokasi, jika pengguna secara eksplisit menyetujuinya, terlihat oleh pengguna, dapat diekspor, dan dapat dihapus — termasuk penghapusan di sisi server, bukan hanya menyembunyikannya di UI.
- Jangan pernah menjual atau membagikan data lokasi kepada pihak ketiga melampaui yang disetujui pengguna dan dinyatakan dalam pengungkapan. SDK yang diam-diam mengumpulkan lokasi dihapus, bukan diakali lewat konfigurasi.

## Contoh

```kotlin
// SALAH: lokasi halus + latar belakang diminta saat aplikasi dibuka,
// pembaruan akurasi tinggi terus-menerus selamanya
requestPermissions(
    arrayOf(
        Manifest.permission.ACCESS_FINE_LOCATION,
        Manifest.permission.ACCESS_BACKGROUND_LOCATION,
    ), 1,
)
locationManager.requestLocationUpdates(GPS_PROVIDER, 0L, 0f, listener)
```

```kotlin
// BENAR: kasar, latar depan, sesuai konteks, daya seimbang,
// pembaruan berhenti bersama fitur
fun onShowNearbyTapped() {
    if (!hasCoarseLocationPermission()) {
        showLocationRationale(
            onAccept = { requestCoarseLocation() },
            onDecline = { showManualCityPicker() },
        )
        return
    }
    val request = LocationRequest.Builder(Priority.PRIORITY_BALANCED_POWER_ACCURACY, 60_000)
        .setMinUpdateDistanceMeters(100f)
        .build()
    fusedClient.requestLocationUpdates(request, callback, Looper.getMainLooper())
}

fun onNearbyClosed() {
    fusedClient.removeLocationUpdates(callback)
}
```

```kotlin
// SALAH: koordinat presisi di log dan analitik
Log.d("loc", "user at ${location.latitude}, ${location.longitude}")
analytics.track("location", mapOf("lat" to location.latitude, "lng" to location.longitude))

// BENAR: tidak ada koordinat di log; analitik paling banyak mendapat wilayah kasar
Log.d("loc", "location fix received, accuracy=${location.accuracy}m")
```

```kotlin
// SALAH: hasil lokasi basi ditampilkan sebagai kebenaran terkini
Text("You are at ${lastKnown.latitude}, ${lastKnown.longitude}")

// BENAR: kebasian dan akurasi adalah bagian dari UI
val ageMinutes = (now - lastKnown.time) / 60_000
Text("Last known area (±${lastKnown.accuracy.toInt()} m, $ageMinutes min ago)")
```

## Checklist

- [ ] Pilihan pengguna diikuti: pola proyek, konfigurasi `maps-provider:` yang tercatat, atau ditanyakan dan dicatat — tidak pernah diputuskan sepihak.
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu dan menerima persetujuan, terutama lokasi latar belakang dan riwayat lokasi.
- [ ] Lokasi paling sedikit yang diminta: kasar sebelum halus, latar depan sebelum latar belakang, sesuai konteks dengan alasan, jalur penolakan yang anggun.
- [ ] Interval/perpindahan/akurasi pembaruan dianggarkan; pembaruan berhenti saat fitur berhenti; unggahan dikelompokkan.
- [ ] Siklus hidup peta dikelola, penanda berkelompok pada skala besar, atribusi terlihat, kunci API dibatasi dan tidak di-commit.
- [ ] Tidak ada koordinat presisi di log atau analitik; retensi minimal; pengungkapan sesuai perilaku sebenarnya.
- [ ] Riwayat lokasi, jika disetujui, terlihat, dapat diekspor, dan dapat dihapus di sisi server.
- [ ] Padanan non-peta ada bila memungkinkan; kebasian dan akurasi ditampilkan secara jujur.
- [ ] Tidak ada placeholder, TODO, atau kode mati; kompilasi dan tes terverifikasi, atau ketiadaan verifikasi dinyatakan dengan jelas.
