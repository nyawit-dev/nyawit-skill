# 02 — Dokumentasi dan Versi Mutakhir

Modul ini memastikan kode yang Anda hasilkan menggunakan API dan versi library yang masih mutakhir, bukan ingatan yang usang. Produk profesional tidak dibangun di atas API yang deprecated.

## Aturan

### Pilihan pengguna

Kebijakan versi adalah pilihan pengguna, bukan pilihan AI:

1. **Periksa project terlebih dahulu.** Jika project sudah mengunci versi dengan cara tertentu, ikuti pola itu. Jangan pernah melakukan upgrade major tanpa persetujuan eksplisit pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` memiliki baris `version-policy: ...`, itulah pilihan pengguna yang tercatat — ikuti tanpa bertanya lagi.
3. **Tanya pengguna.** Untuk project baru tanpa pilihan tercatat, tawarkan opsi di bawah beserta trade-off-nya, tunggu keputusan pengguna, lalu catat di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Paling cocok untuk | Trade-off |
|---|---|---|
| **latest-stable** | Project baru dan aplikasi yang dipelihara aktif | API dan perbaikan terbaru; upgrade sering datang dan dapat merusak build |
| **conservative** | Sistem produksi di mana stabilitas mengalahkan kebaruan | Lebih sedikit kejutan; perbaikan keamanan dan API baru tiba lebih lambat |
| **match-project** | Menambahkan kode ke project yang sudah ada tanpa menyentuh versinya | Tanpa gangguan; utang teknis tetap ada sampai ada tugas upgrade khusus |

Apa pun kebijakan yang dipilih, **upgrade versi major selalu memerlukan persetujuan eksplisit pengguna** terlebih dahulu, dengan changelog dan breaking change yang diringkas.

Rekomendasi default jika pengguna mendelegasikan keputusan: **latest-stable** untuk project baru, **match-project** ketika bergabung dengan codebase yang sudah ada.

### Tanya sebelum menambahkan

- Sebelum menambahkan library atau dependency baru apa pun, tanya pengguna terlebih dahulu: nyatakan apa itu, mengapa diperlukan, alternatifnya (termasuk tidak menambahkan apa pun dan menggunakan standard library atau dependency yang sudah ada), dan biayanya — ukuran unduhan/binary, beban pemeliharaan dan pembaruan, dan lisensi — lalu tunggu persetujuan.
- Sebelum meng-upgrade versi apa pun melampaui kebutuhan tugas, tanya terlebih dahulu dengan ringkasan changelog, breaking change, dan alternatif tetap pada versi saat ini; kenaikan versi adalah penambahan risiko, bukan perbaikan gratis.
- Jangan pernah menambahkan dependency hanya karena populer atau familier; jika dependency yang sudah ada mencakup kebutuhannya, usulkan menggunakannya kembali.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict` | `balanced` | `flexible`, default `balanced`): `strict` berarti tanya sebelum penambahan apa pun, `balanced` berarti tanya sebelum apa pun di luar cakupan tugas, dan `flexible` berarti penambahan yang telah disetujui pengguna sebelumnya di `.nyawit-skill/custom/` boleh dilanjutkan tetapi tetap harus dilaporkan.
- Default modul ini adalah rekomendasi, bukan standar yang dipaksakan kepada project: pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpanya kapan pun berbeda.

### Selalu periksa dokumentasi resmi

- Sebelum menggunakan API, anotasi, atau konfigurasi yang tidak Anda yakini 100%, periksa dokumentasi resminya terlebih dahulu. Menebak dilarang.
- Jika dokumentasi dan ingatan Anda berbeda, dokumentasi resmi yang menang.
- Perhatikan penanda `Deprecated` dan `Experimental` serta catatan migrasi. API deprecated tidak boleh digunakan dalam kode baru.
- API beranotasi `@Experimental...` hanya boleh digunakan ketika tidak ada alternatif stabil, dan alasannya harus dicatat dalam komentar dan dilaporkan kepada pengguna.
- Untuk setiap library baru yang ditambahkan, baca halaman "getting started" dan changelog rilis terbarunya sebelum menulis kode integrasi.

### Sumber resmi yang diakui

- Bahasa Kotlin dan stdlib: <https://kotlinlang.org/docs/>
- Kotlin Multiplatform: <https://kotlinlang.org/docs/multiplatform.html>
- Android dan Jetpack: <https://developer.android.com/>
- Jetpack Compose: <https://developer.android.com/jetpack/compose>
- Compose Multiplatform: <https://www.jetbrains.com/lp/compose-multiplatform/>
- Ktor: <https://ktor.io/docs/>
- Koin: <https://insert-koin.io/docs/>
- Gradle: <https://docs.gradle.org/current/userguide/userguide.html>
- Maven Central, untuk memeriksa versi rilis library JVM/Android: <https://central.sonatype.com/>
- Google Maven untuk library AndroidX: <https://maven.google.com/>

Blog, forum, dan jawaban AI lain bukan sumber kebenaran untuk versi dan API. Gunakan hanya sebagai petunjuk awal, lalu verifikasi terhadap sumber resmi di atas.

### Versi stabil yang diketahui

Versi di bawah adalah baseline ketika modul ini ditulis. **Selalu verifikasi ulang sebelum digunakan**, karena versi berubah setiap beberapa bulan:

| Komponen | Baseline stabil | Cara memverifikasi |
|---|---|---|
| Kotlin | 2.2.x | kotlinlang.org, halaman rilis |
| Android Gradle Plugin (AGP) | 8.x | developer.android.com, catatan rilis AGP |
| Jetpack Compose (BOM) | 2025.x | developer.android.com, Compose BOM |
| Compose Multiplatform | 1.8.x | jetbrains.com, rilis GitHub |
| Ktor | 3.x | ktor.io, changelog |
| Koin | 4.x | insert-koin.io, rilis GitHub |
| Coroutines | 1.10.x | GitHub kotlinx.coroutines |
| kotlinx-serialization | 1.9.x | GitHub kotlinx.serialization |
| Kermit | 2.x | GitHub touchlab/Kermit |
| SQLDelight | 2.1.x | GitHub sqldelight/sqldelight |
| Room | 2.7.x | developer.android.com, rilis Room |
| Navigation Compose | 2.9.x | developer.android.com |

- Jangan pernah menyalin nomor versi dari tabel ini ke project tanpa memeriksa sumber resmi pada saat pengerjaan.
- Jika project yang dikerjakan sudah memiliki versi terkunci, hormati versi itu. Jangan menaikkan versi diam-diam di tengah tugas lain.

### Kebijakan versi untuk produksi

- Gunakan hanya rilis stabil untuk kode produksi. Versi `alpha`, `beta`, `rc`, dan `SNAPSHOT` dilarang kecuali pengguna memintanya secara eksplisit.
- Kunci versi secara eksplisit. Versi dinamis seperti `+`, `latest.release`, atau rentang versi terbuka dilarang.
- Satu library, satu versi di seluruh project. Kelola versi melalui version catalog (lihat modul 03), bukan berserakan di file build.
- Gunakan BOM (Bill of Materials) bila tersedia, misalnya Compose BOM, agar versi artefak tetap konsisten.
- Pasangan versi harus kompatibel: versi Kotlin, plugin Compose, AGP, dan JDK saling berkaitan. Periksa tabel kompatibilitas resmi sebelum mengubah salah satunya.

### Kebijakan upgrade

- Upgrade adalah tugasnya sendiri, tidak diselipkan ke fitur lain, agar mudah ditinjau dan di-rollback.
- Baca changelog dan panduan migrasi resmi sebelum upgrade major.
- Naikkan satu komponen major dalam satu waktu, lalu jalankan seluruh test suite dan build.
- Setelah upgrade, tinjau warning deprecation baru dan selesaikan; jangan biarkan menumpuk.
- Catat versi sebelum/sesudah dalam pesan commit, misalnya `chore(deps): Kotlin 2.1.20 -> 2.2.0`.

### Cara memverifikasi versi terbaru

1. Buka halaman rilis resmi komponen (tautan di atas) dan catat versi stabil terbaru beserta tanggal rilisnya.
2. Untuk library di Maven Central/Google Maven, periksa metadata artefaknya dan pastikan versinya benar-benar diterbitkan, bukan sekadar diumumkan.
3. Periksa persyaratan minimumnya: versi JDK, Gradle, dan Kotlin, ditambah `compileSdk`/`minSdk` untuk Android.
4. Bandingkan dengan versi yang sudah ada di `libs.versions.toml` project.
5. Jika Anda tidak dapat mengakses internet, nyatakan dengan jujur bahwa versinya belum terverifikasi dan gunakan versi yang sudah terkunci di project. Jangan pernah mengarang nomor versi.

## Contoh

```toml
# SALAH: versi dinamis dan alpha dalam produksi, build tidak dapat direproduksi
[versions]
kotlin = "2.2.0-alpha01"
ktor = "+"

[libraries]
ktor-server-core = { module = "io.ktor:ktor-server-core", version.ref = "ktor" }
```

```toml
# BENAR: versi stabil dikunci secara eksplisit dalam version catalog
# (angka contoh — verifikasi ulang terhadap sumber resmi sebelum digunakan)
[versions]
kotlin = "2.2.0"
ktor = "3.1.2"
koin = "4.0.4"

[libraries]
ktor-server-core = { module = "io.ktor:ktor-server-core", version.ref = "ktor" }
koin-core = { module = "io.insert-koin:koin-core", version.ref = "koin" }
```

```kotlin
// SALAH: API lama yang deprecated, ditebak dari ingatan
@Composable
fun Screen() {
    val state = remember { mutableStateOf(0) }
    // menggunakan API navigasi lama yang tidak lagi direkomendasikan
}

// BENAR: pola mutakhir menurut dokumentasi resmi Compose
@Composable
fun Screen() {
    var count by remember { mutableIntStateOf(0) }
    Button(onClick = { count++ }) {
        Text("Clicks: $count")
    }
}
```

```kotlin
// SALAH: mengarang nama API library yang tidak pernah diperiksa
val client = KtorClient.create { enableMagicCache() }

// BENAR: API menurut dokumentasi resmi Ktor 3.x
val client = HttpClient(CIO) {
    install(ContentNegotiation) {
        json()
    }
}
```

## Checklist

- [ ] Kebijakan versi adalah pilihan pengguna: pola project yang sudah ada, konfigurasi tercatat (`version-policy`), atau ditanyakan dan dicatat di `.nyawit-skill/config.md`; upgrade major disetujui secara eksplisit.
- [ ] Setiap API yang tidak pasti telah diperiksa terhadap dokumentasi resmi.
- [ ] Tidak ada API deprecated atau experimental tanpa alasan tertulis.
- [ ] Semua versi dikunci secara eksplisit, stabil, dan terverifikasi dari sumber resmi pada saat pengerjaan.
- [ ] Tidak ada versi dinamis (`+`, `latest`) atau SNAPSHOT dalam build produksi.
- [ ] Versi dikelola terpusat dalam version catalog; BOM digunakan bila tersedia.
- [ ] Kompatibilitas Kotlin–Compose–AGP–JDK diperiksa silang.
- [ ] Upgrade dilakukan terpisah, dengan changelog dibaca dan seluruh test suite dijalankan.
- [ ] Jika versi tidak dapat diverifikasi, hal itu dinyatakan dengan jujur, tidak dikarang.
- [ ] Tidak ada yang ditambahkan pada tahap ini — tidak ada library/dependency baru dan tidak ada upgrade versi — tanpa bertanya kepada pengguna terlebih dahulu, dengan biaya ukuran, pemeliharaan, dan lisensi dinyatakan.
