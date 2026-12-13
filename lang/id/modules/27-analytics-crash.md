# 27 — Analitik & Pelaporan Crash

Analitik dan pelaporan crash memberi tahu Anda bagaimana produk berperilaku di dunia nyata — dan keduanya mengumpulkan data tentang orang sungguhan. Jika dilakukan sembarangan, keduanya membocorkan informasi pribadi, melanggar hukum privasi, dan tetap gagal menjawab pertanyaan yang menjadi alasan penambahannya. Modul ini mengatur apa yang dikumpulkan, dengan persetujuan siapa, dan bagaimana menjaganya tetap jujur.

## Aturan

### Pilihan pengguna

Pendekatan analitik adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah menggunakan stack analitik/crash, ikuti stack tersebut. Jangan pernah menambahkan stack kedua atau bermigrasi tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `analytics: none|firebase|self-hosted`, ikuti tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Konsekuensi |
|---|---|---|
| **Tidak ada** | Produk yang mengutamakan privasi, basis pengguna kecil, konteks yang diatur ketat | Tidak ada visibilitas penggunaan; bug hanya ditemukan dari laporan pengguna |
| **Firebase** | Penyiapan cepat, pelaporan crash + analitik dalam satu paket, tingkatan gratis yang longgar | Data pergi ke Google; pengungkapan persetujuan/privasi wajib dilakukan |
| **Self-hosted** | Kepemilikan data, kebutuhan privasi/kepatuhan yang ketat | Anda menjalankan dan membayar infrastruktur beserta uptime-nya |

Bawaan jika pengguna menyerahkan keputusan: tidak ada sampai ada pertanyaan yang harus dijawab analitik; pelaporan crash saja (tanpa analitik perilaku) adalah langkah tengah yang masuk akal — tetap keputusan pengguna.

### Tanya sebelum menambahkan

- Sebelum menambahkan SDK analitik atau pelaporan crash apa pun, berhenti dan tanya pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan ditambahkan, data apa yang dikumpulkannya secara bawaan, mengapa dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun — dan biayanya (kewajiban privasi, ukuran APK, ketergantungan pada vendor, biaya uang).
- Sebelum mengumpulkan kategori event baru, atau melampirkan pengenal pengguna ke event, tanya terlebih dahulu. "Satu event lagi saja" adalah awal dari pengawasan yang merayap.
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan itu atau laporkan keterbatasan yang dihasilkan dengan jelas.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, bawaan `balanced`): `strict` berarti tanya untuk setiap penambahan satu per satu, `balanced` berarti tanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang terdaftar dengan jelas — apa pun di luar paket yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: bawaannya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa bawaan tersebut.

### Persetujuan dan privasi

- Kumpulkan hanya dengan persetujuan yang diwajibkan hukum yang berlaku dan kebijakan toko aplikasi, dan hormati penolakan sepenuhnya: tidak ada event, tidak ada pengenal, tidak ada pelacakan bayangan "anonim" setelah pengguna memilih keluar.
- Jangan pernah memasukkan PII ke event atau laporan crash: tidak ada nama, email, nomor telepon, konten pengguna berupa teks bebas, lokasi presisi, atau token. Parameter event adalah enum dan hitungan, bukan data pengguna (lihat modul 06 dan 10).
- Pengenal pengguna, bila pengguna memang menyetujuinya, adalah ID internal yang opak — tidak pernah alamat email atau nomor seri perangkat. Mereset identitas saat logout wajib dilakukan pada perangkat bersama.
- Hormati hak atas data: batas retensi dikonfigurasi, permintaan penghapusan benar-benar menghapus (termasuk dari vendor analitik), dan kebijakan privasi menyebutkan apa yang dikumpulkan. Kode dan kebijakan harus cocok.

### Taksonomi event

- Event menjawab pertanyaan produk yang disebutkan namanya. Event tanpa pertanyaan di baliknya adalah derau yang menghabiskan privasi dan biaya; jangan tambahkan.
- Satu konvensi penamaan (`object_action`, misalnya `checkout_completed`), didokumentasikan dalam daftar taksonomi di repo. Mengganti nama event memutus riwayat — perlakukan nama sebagai API publik.
- Properti bertipe dan terbatas (enum, boolean, hitungan, durasi). String bebas dalam properti menjadi wadah PII yang tidak disengaja.
- Pelacakan tampilan layar dilakukan dengan sengaja: pelacakan otomatis setiap layar membocorkan pola navigasi (misalnya layar kesehatan atau keuangan) — masukkan layar yang penting ke allowlist.

### Pelaporan crash

- Laporan crash harus dapat disimbolkan/dibaca: unggah file mapping (R8/ProGuard) untuk setiap build rilis, dan verifikasi crash pengujian tiba dalam keadaan terbaca sebelum merilis (lihat modul 08).
- Lampirkan hanya konteks yang aman: versi aplikasi, versi OS, model perangkat, nama layar, breadcrumb yang tidak sensitif. Jangan pernah melampirkan isi permintaan, isi formulir, atau path file yang mengandung nama pengguna.
- Kesalahan non-fatal dilaporkan secara selektif untuk kondisi yang akan ditindaklanjuti tim. Melaporkan setiap exception yang tertangkap menenggelamkan crash sungguhan dalam derau.
- Sampling, bila digunakan demi biaya, adalah keputusan yang tercatat dengan tingkatnya dituliskan — sampling crash secara diam-diam menyembunyikan kegagalan yang langka tetapi parah pada perangkat minoritas.

### Debug vs rilis

- Build debug tidak mengirim analitik atau crash ke proyek produksi. Gunakan proyek/flavor debug terpisah atau nonaktifkan pengumpulan di debug; pengujian pengembang tidak boleh mencemari data pengguna.
- Kill switch / penonaktifan jarak jauh untuk pengumpulan tersedia bila insiden privasi mengharuskan penghentian segera (lihat modul 28).
- Verifikasi perilaku pengumpulan build rilis sebelum merilis: persetujuan mati berarti nol panggilan jaringan ke vendor, diperiksa pada artefak rilis yang sebenarnya, bukan diasumsikan.

## Contoh

```kotlin
// SALAH: PII di event, properti bebas, melacak sebelum ada persetujuan
analytics.logEvent("user_action", bundleOf(
    "email" to user.email,
    "note_text" to note.body,
    "screen" to currentScreenName,
))

// BENAR: dibatasi persetujuan, properti enum, tanpa konten pengguna
if (consent.analyticsGranted) {
    analytics.logEvent("note_created", mapOf(
        "source" to NoteSource.EDITOR.name,
        "has_attachment" to note.hasAttachment.toString(),
    ))
}
```

```kotlin
// SALAH: konteks crash penuh data sensitif
crashReporter.setCustomKey("last_request_body", requestBodyJson)
crashReporter.setUserId(user.email)

// BENAR: hanya konteks aman, ID opak, direset saat logout
crashReporter.setCustomKey("screen", "checkout")
crashReporter.setUserId(user.opaqueId)
// saat logout: crashReporter.setUserId(null)
```

```kotlin
// SALAH: analitik diinisialisasi dan mengumpulkan pada build debug
class App : Application() {
    override fun onCreate() { FirebaseAnalytics.getInstance(this) }
}

// BENAR: pengumpulan mengikuti tipe build dan persetujuan
class App : Application() {
    override fun onCreate() {
        analytics.setCollectionEnabled(!BuildConfig.DEBUG && consent.analyticsGranted)
    }
}
```

## Checklist

- [ ] Pilihan itu adalah pilihan pengguna (pola proyek, konfigurasi yang tercatat, atau ditanyakan dan dicatat).
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu dan menerima persetujuan.
- [ ] Pengumpulan dibatasi persetujuan; memilih keluar berarti nol event dan nol pengenal.
- [ ] Tidak ada PII di event, properti, konteks crash, atau ID pengguna.
- [ ] Event mengikuti taksonomi yang terdokumentasi dan masing-masing menjawab pertanyaan yang disebutkan namanya.
- [ ] Laporan crash disimbolkan (file mapping diunggah) dan terverifikasi terbaca.
- [ ] Retensi dan penghapusan dikonfigurasi; kebijakan privasi cocok dengan pengumpulan yang sebenarnya.
- [ ] Build debug tidak pernah mencemari analitik produksi; kill switch pengumpulan tersedia.
