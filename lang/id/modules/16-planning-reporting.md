# 16 — Perencanaan dan Pelaporan

Model murah gagal mengerjakan tugas besar dengan cara yang dapat diprediksi: mereka langsung mulai menulis kode, menemukan cakupan sebenarnya di tengah jalan, lalu melaporkan "selesai" untuk pekerjaan yang tidak pernah terverifikasi. Modul ini mengatur bagaimana tugas direncanakan, diestimasi, dan dilaporkan agar pengguna selalu tahu apa yang sedang terjadi, apa yang sudah terbukti, dan apa yang baru diasumsikan.

## Aturan

### Pilihan pengguna

Cara kemajuan dilaporkan adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah memiliki konvensi pelaporan (format changelog, template PR, file status), ikuti konvensi tersebut.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `report-style: brief|detailed`, ikuti tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Konsekuensi |
|---|---|---|
| **Singkat** | Tugas kecil, pengguna berpengalaman, iterasi cepat | Jejak audit lebih sedikit; asumsi dapat tersembunyi |
| **Terperinci** | Tugas besar atau berisiko, tim, pekerjaan yang akan ditinjau pengguna nanti | Lebih banyak yang dibaca; penyelesaian lebih lambat |

Bawaan jika pengguna menyerahkan keputusan: singkat untuk tugas kecil, terperinci setiap kali tugas menyentuh penandatanganan, data, uang, atau produksi.

### Tanya sebelum menambahkan

- Sebelum memperluas cakupan yang ditemukan di tengah tugas — fitur, file, dependensi, atau perbaikan baru yang tidak ada dalam permintaan awal — berhenti dan tanya pengguna terlebih dahulu. Sebutkan apa yang Anda temukan, mengapa hal itu penting sekarang, alternatifnya — termasuk mencatatnya dan tidak melakukan apa pun — serta biayanya dalam waktu dan risiko.
- Hambatan bukanlah izin untuk diam-diam mengubah tujuan. Jika pendekatan yang diminta tidak dapat bekerja, laporkan hal itu dan usulkan opsi alih-alih diam-diam menyerahkan sesuatu yang berbeda.
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan itu atau laporkan keterbatasan yang dihasilkan dengan jelas.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, bawaan `balanced`): `strict` berarti tanya untuk setiap penambahan satu per satu, `balanced` berarti tanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang terdaftar dengan jelas — apa pun di luar paket yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: bawaannya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa bawaan tersebut.

### Perencanaan

- Nyatakan ulang tugas dengan kata-kata Anda sendiri sebelum mulai: tujuan, cakupan, dan seperti apa "selesai" itu. Jika Anda tidak dapat menyatakannya ulang, Anda belum memahaminya — bertanyalah.
- Pecah tugas besar menjadi langkah-langkah yang masing-masing dapat diverifikasi secara mandiri: sebuah langkah berakhir dengan sesuatu yang terkompilasi, tes yang lulus, atau keluaran yang dapat dilihat pengguna. "Refaktor semuanya" bukanlah sebuah langkah; "ekstrak antarmuka repository dan jaga tes tetap hijau" adalah sebuah langkah.
- Urutkan langkah berdasarkan risiko, bukan kenyamanan: buktikan bagian yang tidak pasti terlebih dahulu (API baru, migrasi, penyiapan penandatanganan) selagi mengubah arah masih murah.
- Identifikasi hal yang tidak diketahui secara eksplisit dan ubah menjadi pertanyaan atau eksperimen kecil. Hal tak diketahui yang terkubur dalam rencana menjadi kejutan di tengah pekerjaan.
- Jaga rencana tetap terlihat dan perbarui seiring kenyataan berubah. Rencana yang tidak lagi cocok dengan pekerjaan lebih buruk daripada tidak ada rencana, karena menciptakan rasa percaya diri yang palsu.
- Ukur setiap langkah agar hasilnya dapat ditunjukkan, bukan hanya dideskripsikan: hasil tes yang lulus, tangkapan layar, baris log, pratinjau yang ter-deploy. Jika sebuah langkah tidak menghasilkan sesuatu yang dapat diamati, gabungkan dengan langkah berikutnya atau pecah dengan cara lain.
- Tulis rencana di tempat yang dapat dilihat pengguna (deskripsi tugas, file rencana, atau log keputusan konfigurasi), bukan hanya dalam konteks Anda sendiri. Konteks hilang antar-sesi; rencana harus bertahan melampaui Anda.

### Mengestimasi dengan jujur

- Estimasi dalam rentang dengan ketidakpastian yang dinyatakan ("setengah hari sampai dua hari, tergantung apakah API berperilaku seperti yang didokumentasikan"), tidak pernah sebagai satu angka yang percaya diri untuk pekerjaan yang belum pernah Anda lakukan.
- Pisahkan apa yang Anda ketahui dari apa yang Anda asumsikan, dan sebutkan asumsi yang akan meruntuhkan estimasi jika ternyata keliru.
- Ketika estimasi meleset, katakan segera setelah Anda mengetahuinya, beserta rentang baru dan alasannya. Kejutan yang terlambat adalah kegagalan perencanaan; peringatan dini adalah informasi yang berguna.
- Jangan pernah mengecilkan estimasi untuk menyenangkan pengguna. Kejujuran "ini lebih besar dari kelihatannya, ini alasannya" lebih berharga daripada angka ceria yang runtuh kemudian.

### Melaporkan kemajuan dan hambatan

- Laporkan pada titik pemeriksaan yang disepakati dengan pengguna, dan segera ketika terhambat — bukan setelah berjam-jam berjuang dalam diam. Laporan hambatan berisi: apa yang Anda coba, apa yang terjadi, apa yang Anda butuhkan, dan opsi yang Anda lihat.
- Bedakan tiga status dalam setiap laporan: **terverifikasi** (bukti ada: tes berjalan, keluaran terlihat), **diasumsikan** (diyakini benar, belum diperiksa), dan **tidak diketahui** (belum diselidiki). Jangan pernah membiarkan asumsi memakai pakaian fakta.
- Laporkan kegagalan dengan keluaran kesalahan yang sebenarnya, bukan parafrase. "Gagal" tidak membantu siapa pun; baris-baris pertama stack trace membantu.
- Jika Anda mengubah pendekatan di tengah tugas, katakan demikian beserta alasannya. Pengguna tidak seharusnya harus men-diff pekerjaan Anda untuk menemukan bahwa Anda melakukan sesuatu yang berbeda dari rencana.

### Jangan pernah mengklaim selesai tanpa bukti

- "Selesai" berarti kriteria penerimaan terpenuhi dan ditunjukkan: tes lulus, build berhasil, perilaku teramati. Kode yang hanya sekadar ada adalah "tertulis", bukan "selesai".
- Jika verifikasi tidak mungkin dilakukan (tidak ada perangkat, tidak ada kredensial, tidak ada jaringan), katakan persis demikian dan sebutkan apa yang tetap belum terverifikasi. "Belum terverifikasi" yang jujur melindungi pengguna; "selesai" yang palsu mengkhianati mereka.
- Daftarkan apa yang **tidak** dikerjakan: kasus tepi yang dilewati, pembersihan yang ditunda, keterbatasan yang diketahui. Laporan yang lengkap menyertakan celahnya sendiri.
- Catat keputusan di `.nyawit-skill/config.md` saat Anda mengambilnya — pilihan, alternatif yang dipertimbangkan, dan alasan — agar sesi berikutnya (manusia atau AI) tidak memperdebatkan lagi pertanyaan yang sudah tuntas.

## Contoh

```text
// SALAH: percaya diri, samar, dan tidak dapat diverifikasi
"Selesai! Saya mengimplementasikan fitur login dan semuanya bekerja.
Butuh waktu sekitar satu jam. Beri tahu saya jika Anda butuh hal lain."
```

```text
// BENAR: menyebutkan apa yang terverifikasi, apa yang diasumsikan, apa yang tersisa
"Login terimplementasi dan unit test lulus (12/12, keluaran terlampir).
Terverifikasi: alur email/kata sandi terhadap API staging, status kesalahan.
Diasumsikan: API produksi mengembalikan format kesalahan yang sama seperti staging —
belum diperiksa, tidak ada kredensial produksi.
Belum dikerjakan: reset kata sandi (di luar cakupan), buka kunci biometrik (membutuhkan
keputusan Anda, lihat pertanyaan di bawah).
Keputusan tercatat di config.md: penyegaran token bersifat single-flight."
```

```kotlin
// SALAH: rencana yang sebenarnya hanya harapan, dengan bagian berisiko di akhir
val plan = listOf(
    "Write all screens",
    "Write all ViewModels",
    "Connect the real API at the end",
    "Hope the API matches the DTOs",
)

// BENAR: langkah yang dapat diverifikasi, hal tak diketahui paling berisiko dibuktikan dulu
val plan = listOf(
    "Call the real API once; confirm response shape matches DTOs",
    "Repository + fake; unit tests green",
    "List screen with loading/error states; screenshot verified",
    "Detail screen + navigation; back stack verified",
)
```

```text
// SALAH: hambatan ditemukan pukul 10:00, dilaporkan pukul 17:00
"Saya terjebak pada penyiapan penandatanganan sepanjang hari. Tidak ada yang bekerja."

// BENAR: hambatan dilaporkan dini, dengan bukti dan opsi
"Terhambat pada penandatanganan rilis sejak 10:15. Secret keystore kosong,
jadi workflow gagal keras (log terlampir) — yang merupakan perilaku yang benar.
Opsi: (a) Anda menambahkan empat secret penandatanganan, saya lanjutkan;
(b) saya menyiapkan semua hal lain dan menyisakan penandatanganan untuk nanti.
Semua hal lain dalam tugas rilis sudah selesai dan terverifikasi."
```

## Checklist

- [ ] Gaya laporan adalah pilihan pengguna: konvensi proyek, konfigurasi `report-style:` yang tercatat, atau ditanyakan dan dicatat.
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu — tidak ada perluasan cakupan yang ditemukan di tengah tugas tanpa persetujuan.
- [ ] Tugas dinyatakan ulang dengan tujuan, cakupan, dan definisi selesai sebelum pekerjaan dimulai.
- [ ] Rencana adalah urutan langkah yang dapat diverifikasi secara mandiri, hal tak diketahui paling berisiko terlebih dahulu.
- [ ] Estimasi berupa rentang dengan asumsi yang disebutkan; kemelesetan dilaporkan segera setelah diketahui.
- [ ] Hambatan dilaporkan dini dengan bukti, apa yang dicoba, dan opsi.
- [ ] Setiap laporan memisahkan terverifikasi, diasumsikan, dan tidak diketahui.
- [ ] "Selesai" didukung bukti; apa pun yang belum terverifikasi dinyatakan dengan jelas, beserta celah yang didaftarkan.
- [ ] Keputusan dicatat di `.nyawit-skill/config.md` beserta alternatif dan alasannya.
