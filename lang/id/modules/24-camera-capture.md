# 24 — Kamera & Pengambilan Media

Fitur kamera menyentuh izin, keanehan perangkat keras, file privat, dan metadata yang dapat mengungkap tempat tinggal pengguna. Modul ini mengatur pengambilan foto dan video agar hasilnya benar, privat, dan tidak rusak pada deretan panjang perangkat nyata.

## Aturan

### Pilihan pengguna

Pendekatan pengambilan adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah mengambil media dengan cara tertentu, ikuti cara tersebut. Jangan pernah bermigrasi antar-pendekatan tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `camera: camerax|intent`, ikuti tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Konsekuensi |
|---|---|---|
| **CameraX** | UI pengambilan di dalam aplikasi, overlay pratinjau, pemindaian, perekaman video | Kode dan penanganan siklus hidup lebih banyak; perilaku keanehan perangkat menjadi tanggung jawab Anda |
| **Intent** | Alur sederhana "ambil foto", mendelegasikan ke aplikasi kamera sistem | Tidak ada kendali atas UI atau kualitas; penanganan hasil berbeda-beda menurut perangkat |

Bawaan jika pengguna menyerahkan keputusan: intent untuk satu lampiran foto, CameraX ketika kamera adalah bagian dari pengalaman produk.

### Tanya sebelum menambahkan

- Sebelum menambahkan ML Kit atau SDK penglihatan/pengenalan wajah apa pun, berhenti dan tanya pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan ditambahkan, mengapa dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun — dan biayanya (ukuran APK, unduhan model, data yang meninggalkan perangkat, pemeliharaan, dan biaya uang bila relevan).
- Sebelum mengunggah media yang diambil ke layanan cloud apa pun, atau menambahkan tujuan baru untuk media tersebut, tanya terlebih dahulu: foto dan video termasuk data paling sensitif yang dapat dimiliki sebuah aplikasi.
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan itu atau laporkan keterbatasan yang dihasilkan dengan jelas.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, bawaan `balanced`): `strict` berarti tanya untuk setiap penambahan satu per satu, `balanced` berarti tanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang terdaftar dengan jelas — apa pun di luar paket yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: bawaannya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa bawaan tersebut.

### Izin

- Minta izin kamera pada saat digunakan, dengan penjelasan singkat yang ditampilkan terlebih dahulu bila platform mengizinkannya — jangan pernah saat aplikasi pertama kali diluncurkan sebelum pengguna tahu alasannya.
- Tangani penolakan dengan anggun: jelaskan apa yang tidak tersedia, tawarkan fallback berbasis intent atau tautan pengaturan, dan jangan pernah mengulang dialog izin dalam perulangan. Izin yang ditolak adalah sebuah status, bukan crash.
- Minta hanya yang dibutuhkan fitur. Pengambilan foto tidak membutuhkan izin mikrofon atau lokasi; video dengan audio membutuhkan mikrofon, dan itu adalah permintaan terpisah yang dapat dijelaskan.
- Di Android, utamakan photo picker / alur intent ketika pengguna hanya perlu melampirkan gambar yang sudah ada — itu tidak membutuhkan izin sama sekali.

### Siklus hidup CameraX

- Ikat use case (`Preview`, `ImageCapture`, `VideoCapture`, `ImageAnalysis`) ke pemilik siklus hidup dan lepaskan ikatannya ketika layar ditinggalkan. Kamera yang dibiarkan terbuka di latar belakang menguras baterai dan memblokir aplikasi lain.
- Konfigurasikan hanya use case yang dibutuhkan fitur. Menjalankan `ImageAnalysis` "untuk berjaga-jaga" menghabiskan CPU dan panas pada setiap frame.
- Tangani perpindahan kamera depan/belakang dan status flash/senter secara eksplisit; tidak setiap perangkat memiliki kedua kamera atau unit flash.
- Perkirakan keanehan perangkat: uji pengambilan pada perangkat keras kelas bawah, tangani `ImageCaptureException` sebagai kesalahan yang dapat dipulihkan dengan percobaan ulang, dan jangan pernah mengasumsikan rasio aspek pratinjau sama dengan rasio aspek gambar yang diambil.

### Penyimpanan dan privasi

- Simpan hasil pengambilan ke penyimpanan privat aplikasi secara bawaan. Menulis ke penyimpanan bersama / MediaStore membuat media terlihat oleh setiap aplikasi dan galeri — lakukan itu hanya ketika pengguna secara eksplisit ingin menyimpannya di sana.
- Hapus metadata EXIF sebelum unggahan atau berbagi, terutama koordinat GPS. Foto sebuah produk tidak boleh menerbitkan lokasi rumah penjualnya (lihat modul 10).
- Beri file nama yang tidak dapat ditebak dan bersihkan hasil pengambilan sementara yang dibuang pengguna; foto yatim menumpuk diam-diam.
- Ketika pengguna menghapus hasil pengambilan di aplikasi, hapus juga filenya — "terhapus" yang hanya menyembunyikan barisnya adalah bug privasi.

### Kompresi dan unggahan

- Kompres dan perkecil sebelum unggahan ke ukuran yang benar-benar dibutuhkan server. Mengunggah asli 12 MP melalui data seluler itu lambat, mahal bagi pengguna, dan biasanya tidak ada gunanya.
- Hormati orientasi: terapkan rotasi EXIF saat mendekode, atau foto akan tiba miring di server.
- Unggahan mengikuti aturan jaringan dan sinkronisasi (modul 15 dan 11): ulangi hanya bila aman, antrekan saat offline, tampilkan progres untuk file besar, dan biarkan pengguna membatalkannya.
- Simpan aslinya sampai unggahan terkonfirmasi; menghapus satu-satunya salinan sebelum server mengakuinya akan menghilangkan data pengguna pada koneksi yang tidak stabil.

## Contoh

```kotlin
// SALAH: izin diminta saat startup, hasil pengambilan disimpan ke penyimpanan bersama,
// EXIF (dengan GPS) diunggah tanpa disentuh, asli ukuran penuh melalui data seluler
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        requestPermissions(arrayOf(Manifest.permission.CAMERA), 1) // tanpa penjelasan, tanpa konteks
    }
    fun onPhotoTaken(file: File) {
        MediaStore.Images.Media.insertImage(contentResolver, file.path, "photo", null)
        api.upload(file) // asli 8 MB, termasuk koordinat GPS
    }
}

// BENAR: izin pada saat digunakan dengan penjelasan, penyimpanan privat,
// metadata dihapus, diperkecil sebelum unggahan
suspend fun captureAndUpload(capture: ImageCapture, context: Context) {
    val file = File(context.filesDir, "capture_${UUID.randomUUID()}.jpg")
    capture.takePicture(file) // penyimpanan privat aplikasi
    val prepared = ImagePrep.downscaleAndStripExif(file, maxDimension = 1600)
    uploadQueue.enqueue(prepared) // aman saat offline, dikonfirmasi sebelum asli dihapus
}
```

```kotlin
// SALAH: use case terikat selamanya, analisis berjalan tanpa alasan
cameraProvider.bindToLifecycle(owner, selector, preview, imageCapture, imageAnalysis)

// BENAR: hanya use case yang dibutuhkan fitur, dilepaskan bersama layar
val camera = cameraProvider.bindToLifecycle(owner, selector, preview, imageCapture)
// saat dibuang: cameraProvider.unbindAll()
```

```kotlin
// SALAH: penolakan diperlakukan sebagai jalan buntu
if (!granted) finish()

// BENAR: penolakan adalah status dengan fallback
if (!granted) {
    showRationale(
        message = "Camera access lets you photograph the item.",
        fallback = { launchSystemCameraIntent() },
    )
}
```

## Checklist

- [ ] Pilihan adalah pilihan pengguna (pola proyek, konfigurasi yang tercatat, atau ditanyakan dan dicatat).
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu dan menerima persetujuan.
- [ ] Izin diminta pada saat digunakan dengan penjelasan; penolakan memiliki fallback yang anggun.
- [ ] Hanya izin yang dibutuhkan yang diminta; mikrofon/lokasi adalah permintaan terpisah yang beralasan.
- [ ] Use case kamera terikat ke siklus hidup dan dilepaskan; hanya use case yang dibutuhkan yang berjalan.
- [ ] Hasil pengambilan masuk ke penyimpanan privat aplikasi kecuali pengguna memilih penyimpanan bersama.
- [ ] Metadata EXIF/GPS dihapus sebelum unggahan atau berbagi.
- [ ] Gambar diperkecil/dikompres sebelum unggahan; orientasi diterapkan.
- [ ] Asli disimpan sampai unggahan terkonfirmasi; hasil pengambilan yang dibuang dibersihkan.
