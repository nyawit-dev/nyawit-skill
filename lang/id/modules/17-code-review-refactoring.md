# 17 — Tinjauan Kode dan Refactoring

Meninjau dan me-refactor kode orang lain — atau kode Anda sendiri dari bulan lalu — adalah tempat niat baik menimbulkan kerusakan terbesar: "pembersihan" yang merusak produksi, komentar tinjauan yang memicu pertengkaran, penulisan ulang yang tidak pernah dirilis. Modul ini mengatur bagaimana kode ditinjau, dikritik, dan ditingkatkan dengan aman.

## Aturan

### Pilihan pengguna

Seberapa ketat tinjauan dan refactor adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah memiliki konvensi tinjauan (template PR, aturan lint, file kepemilikan), ikuti konvensi tersebut.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `review-strictness: standard|strict`, ikuti tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Konsekuensi |
|---|---|---|
| **Standar** | Pekerjaan fitur sehari-hari, tim kecil | Sebagian gaya dan masalah minor lolos |
| **Ketat** | Kode yang sensitif terhadap keamanan, pembayaran, atau API publik | Tinjauan lebih lambat; lebih banyak gesekan pada perubahan kecil |

Bawaan jika pengguna menyerahkan keputusan: standar, meningkat menjadi ketat untuk jalur penandatanganan, autentikasi, penghapusan data, dan uang terlepas dari pengaturannya.

### Tanya sebelum menambahkan

- Sebelum memulai refactor besar, migrasi, atau penulisan ulang apa pun, berhenti dan tanya pengguna terlebih dahulu. Sebutkan apa yang akan berubah, mengapa sekarang, alternatifnya — termasuk membiarkan kode apa adanya — dan biayanya dalam waktu, risiko, dan beban tinjauan.
- Perubahan hanya-gaya pada kode yang tidak disentuh tugas (memformat ulang, mengganti nama, mengurutkan ulang import di file yang tidak disentuh) selalu memerlukan pertanyaan: hal itu mencemari diff, merusak riwayat blame, dan menciptakan konflik merge untuk keuntungan fungsional nol.
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan itu atau laporkan keterbatasan yang dihasilkan dengan jelas.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, bawaan `balanced`): `strict` berarti tanya untuk setiap penambahan satu per satu, `balanced` berarti tanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang terdaftar dengan jelas — apa pun di luar paket yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: bawaannya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa bawaan tersebut.

### Meninjau kode

- Tinjau dalam urutan ini: kebenaran terlebih dahulu (apakah ia melakukan apa yang diklaim, termasuk kasus tepi), lalu keamanan (rahasia, injeksi, pemeriksaan autentikasi — lihat modul 10), lalu tes (apakah tes membuktikan perilaku, termasuk jalur kegagalan), lalu keterbacaan dan gaya. Bug yang diformat dengan indah tetaplah bug.
- Periksa apa yang **tidak** dilakukan perubahan: penanganan kesalahan yang hilang, cabang yang tidak teruji, lokasi panggilan yang terlupakan, migrasi tanpa rollback, fitur tanpa pemeriksaan izin yang dimiliki saudara-saudaranya.
- Verifikasi klaim alih-alih memercayainya: jika deskripsi mengatakan "tes lulus", cari hasil tesnya; jika mengatakan "tidak ada perubahan perilaku", periksa diff untuk perubahan perilaku.
- Perubahan kecil dan terfokus ditinjau; diff raksasa hanya dibaca sekilas. Jika perubahan terlalu besar untuk ditinjau dengan benar, katakan demikian dan minta dipecah alih-alih menyetujuinya begitu saja.
- Baca tes secermat kode produksi: tes yang tidak menegaskan apa pun, me-mock hal yang diklaim diuji, atau dilemahkan agar perubahan lulus adalah temuan yang memblokir, bukan detail.
- Periksa juga file yang membosankan — konfigurasi build, katalog versi, workflow CI, dan deklarasi izin. Kesalahan rantai pasokan dan penandatanganan bersembunyi di sana, bukan di kode fitur (lihat modul 08 dan 10).

### Berkomentar secara konstruktif

- Setiap komentar membawa tingkat keparahan: **memblokir** (harus diperbaiki: bug, celah keamanan, kehilangan data), **sebaiknya-diperbaiki** (masalah nyata, tidak fatal), atau **nit** (preferensi). Penulis tidak boleh harus menebak komentar mana yang memblokir merge.
- Kritik kodenya, jangan pernah orangnya, dan jelaskan *mengapa*-nya: "ini dapat deadlock karena lock ditahan melintasi titik suspensi" mengajar; "ini salah" hanya melukai.
- Sarankan, jangan mendikte, bila ada lebih dari satu jawaban benar: tunjukkan alternatif dan konsekuensinya, lalu biarkan penulis memilih (lihat aturan pilihan pengguna — penulis juga pengguna).
- Puji apa yang benar-benar baik, secara spesifik. Tinjauan yang hanya mendaftar kesalahan melatih orang untuk takut pada tinjauan dan menyembunyikan pekerjaan.
- Jika Anda tidak yakin apakah sesuatu adalah bug, tanyakan sebagai pertanyaan beserta penalaran Anda, bukan sebagai vonis.

### Me-refactor dengan aman

- Tes terlebih dahulu: jika kode yang di-refactor tidak memiliki tes, tulis tes karakterisasi yang menetapkan perilaku saat ini sebelum mengubah apa pun. Me-refactor tanpa jaring pengaman hanyalah mengedit dan berharap.
- Langkah kecil yang terverifikasi: satu transformasi pada satu waktu (ekstrak, ganti nama, pindahkan, inline), kompilasi dan jalankan tes setelah masing-masing. Langkah yang tidak dapat Anda verifikasi adalah langkah yang terlalu besar.
- Pisahkan refactoring dari perubahan perilaku. Sebuah commit menata ulang atau mengubah apa yang dilakukan kode — tidak pernah keduanya, agar regresi apa pun memiliki tepat satu tersangka.
- Jaga API publik tetap stabil selama refactoring internal kecuali mengubahnya adalah poin pekerjaan yang disepakati; mematahkan pemanggil secara diam-diam adalah perubahan perilaku yang menyamar.
- Berhenti ketika sudah cukup baik. Refactoring memiliki hasil yang semakin berkurang, dan setiap putaran ekstra adalah risiko tanpa pelanggan.
- Tinggalkan kode lebih mudah diubah daripada saat Anda menemukannya, tetapi ukur itu dari tugas orang berikutnya, bukan dari kemurnian abstrak. Refactor yang tidak dapat ditinjau siapa pun dengan percaya diri telah membuat keadaan lebih buruk, seberapa elegan pun kelihatannya.
- Catat keputusan refactoring yang signifikan dan alasannya di tempat pemelihara berikutnya akan menemukannya — pesan commit, log keputusan di `.nyawit-skill/config.md`, atau catatan singkat dalam kode — agar lahan yang sama tidak diperdebatkan lagi setiap kuartal.

### Migrasi tanpa big bang

- Migrasi Java→Kotlin dan Views→Compose terjadi secara bertahap, file demi file atau layar demi layar, dengan lama dan baru hidup berdampingan di balik antarmuka yang stabil. Penulisan ulang big-bang dilarang tanpa persetujuan eksplisit pengguna: hal itu membekukan pekerjaan fitur, membatalkan setiap estimasi, dan biasanya dirilis terlambat atau tidak pernah.
- Migrasikan kode yang sudah Anda sentuh untuk sebuah fitur terlebih dahulu; kode stabil yang tidak disentuh dimigrasikan terakhir, jika pernah. Kode yang bekerja memiliki nilai yang harus diperoleh kembali oleh penulisan ulang.
- Konverter otomatis menghasilkan titik awal, bukan kode jadi: kode hasil konversi mempertahankan idiom Java dalam sintaks Kotlin dan harus ditinjau seperti kode tulisan tangan.
- Setiap langkah migrasi menjaga tes tetap hijau dan aplikasi dapat dirilis. Jika sebuah langkah tidak dapat dirilis sendiri, langkah itu terlalu besar.
- Ukur kemajuan migrasi dari layar atau file yang benar-benar dirilis pada stack baru, bukan dari branch yang dibuat atau kode yang dikonversi secara lokal. Pekerjaan migrasi yang belum dirilis adalah inventaris, bukan kemajuan.
- Hapus kode lama saat setiap bagian diganti. Migrasi yang membiarkan kedua implementasi hidup tanpa batas telah menggandakan permukaan pemeliharaan alih-alih memindahkannya.

## Contoh

```text
// SALAH: samar, personal, tanpa tingkat keparahan, tanpa alasan
"Ini buruk. Tulis ulang. Penamaannya juga mengerikan."

// BENAR: tingkat keparahan, alasan, dan alternatif yang disarankan
"Memblokir: token dibaca dari preferensi biasa di sini — modul 10
memerlukan penyimpanan aman, dan ini adalah token sesi.
Sebaiknya-diperbaiki: penyegaran dapat berjalan dua kali bersamaan; Mutex di sekitar
panggilan penyegaran akan membuatnya single-flight (lihat modul 15).
Nit: `data2` bisa menjadi `cachedRates` agar jelas — terserah Anda.
Pemetaan kesalahan ke kesalahan domain bersih, kerja bagus."
```

```kotlin
// SALAH: "refactor" yang mengubah struktur, perilaku, dan API sekaligus,
// tanpa tes — jika total berubah, tidak ada yang tahu edit mana yang melakukannya
class CartManager {
    fun compute(items: List<Item>?, discount: Double = 0.1): Double =
        items.orEmpty().sumOf { it.price * it.quantity } * (1 - discount)
}

// BENAR: langkah 1 menetapkan perilaku saat ini dengan tes, langkah 2 hanya
// menata ulang, perubahan perilaku (diskon) adalah langkah terpisah yang disetujui
class Cart(private val items: List<Item> = emptyList()) {
    fun total(): Int = items.sumOf { it.price * it.quantity }
}
```

```kotlin
// SALAH: migrasi big-bang — setiap layar dikonversi dalam satu perubahan,
// tidak ada yang dapat dirilis sampai semuanya bekerja
// (2.000 file berubah, aplikasi rusak selama tiga minggu)

// BENAR: satu layar pada satu waktu di balik navigasi yang ada,
// lama dan baru hidup berdampingan, setiap langkah dirilis
class ProductDetailFragment : Fragment() {
    override fun onCreateView(...): View = ComposeView(requireContext()).apply {
        setContent { ProductDetailScreen(viewModel) } // layar yang dimigrasikan
    }
}
// ProductListFragment tetap Views sampai langkah migrasinya sendiri.
```

## Checklist

- [ ] Ketatnya tinjauan adalah pilihan pengguna: konvensi proyek, konfigurasi `review-strictness:` yang tercatat, atau ditanyakan dan dicatat.
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu — tidak ada refactor besar, migrasi, atau perubahan hanya-gaya pada kode yang tidak disentuh tanpa persetujuan.
- [ ] Tinjauan mencakup kebenaran, keamanan, dan tes sebelum gaya; klaim dalam deskripsi perubahan terverifikasi.
- [ ] Setiap komentar memiliki tingkat keparahan, alasan, dan mengkritik kode alih-alih orang.
- [ ] Refactoring memiliki tes terlebih dahulu, langkah kecil terverifikasi, dan perubahan struktur terpisah dari perubahan perilaku.
- [ ] Migrasi bersifat bertahap dan dapat dirilis pada setiap langkah; tidak ada penulisan ulang big-bang tanpa persetujuan eksplisit.
- [ ] API publik tetap stabil kecuali mengubahnya adalah poin pekerjaan yang disepakati.
- [ ] Kode lama yang diganti dihapus pada langkah yang sama; tidak ada implementasi paralel yang dibiarkan hidup tanpa batas.
