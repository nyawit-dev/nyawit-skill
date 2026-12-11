# 02 — Dokumentasi dan Versi Terbaru

Modul ini memastikan kode yang kamu hasilkan memakai API dan versi library yang masih berlaku, bukan ingatan lama yang sudah kedaluwarsa. Produk profesional tidak dibangun di atas API yang sudah deprecated.

## Aturan

### Wajib memeriksa dokumentasi resmi

- Sebelum memakai API, anotasi, atau konfigurasi yang tidak kamu yakini 100%, periksa dokumentasi resminya terlebih dahulu. Menebak dilarang.
- Jika dokumentasi dan ingatanmu bertentangan, dokumentasi resmi yang menang.
- Perhatikan penanda `Deprecated`, `Experimental`, dan catatan migrasi. API deprecated tidak boleh dipakai di kode baru.
- API beranotasi `@Experimental...` hanya boleh dipakai bila tidak ada alternatif stabil, dan wajib dicatat alasannya di komentar serta dilaporkan ke pengguna.
- Untuk setiap library baru yang ditambahkan, baca halaman "getting started" dan changelog rilis terakhirnya sebelum menulis kode integrasi.

### Sumber resmi yang diakui

- Kotlin bahasa dan stdlib: <https://kotlinlang.org/docs/>
- Kotlin Multiplatform: <https://kotlinlang.org/docs/multiplatform.html>
- Android dan Jetpack: <https://developer.android.com/>
- Jetpack Compose: <https://developer.android.com/jetpack/compose>
- Compose Multiplatform: <https://www.jetbrains.com/lp/compose-multiplatform/>
- Ktor: <https://ktor.io/docs/>
- Koin: <https://insert-koin.io/docs/>
- Gradle: <https://docs.gradle.org/current/userguide/userguide.html>
- Maven Central untuk memeriksa versi rilis library JVM/Android: <https://central.sonatype.com/>
- Google Maven untuk library AndroidX: <https://maven.google.com/>

Blog, forum, dan jawaban AI lain bukan sumber kebenaran untuk versi dan API. Gunakan hanya sebagai petunjuk awal, lalu verifikasi ke sumber resmi di atas.

### Versi stabil yang diketahui

Versi berikut adalah patokan awal saat modul ini ditulis. **Wajib verifikasi ulang sebelum dipakai**, karena versi berubah setiap beberapa bulan:

| Komponen | Patokan stabil | Cara verifikasi |
|---|---|---|
| Kotlin | 2.2.x | kotlinlang.org, halaman rilis |
| Android Gradle Plugin (AGP) | 8.x | developer.android.com, catatan rilis AGP |
| Jetpack Compose (BOM) | 2025.x | developer.android.com, Compose BOM |
| Compose Multiplatform | 1.8.x | jetbrains.com, rilis GitHub |
| Ktor | 3.x | ktor.io, changelog |
| Koin | 4.x | insert-koin.io, rilis GitHub |
| Coroutines | 1.10.x | GitHub kotlinx.coroutines |
| Room | 2.7.x | developer.android.com, rilis Room |
| Navigation Compose | 2.9.x | developer.android.com |

- Jangan menyalin angka versi dari tabel ini ke project tanpa memeriksa sumber resminya pada saat pengerjaan.
- Bila project yang dikerjakan sudah punya versi terkunci, hormati versi project itu. Jangan menaikkan versi diam-diam di tengah tugas lain.

### Kebijakan versi untuk produksi

- Gunakan hanya rilis stabil untuk kode produksi. Versi `alpha`, `beta`, `rc`, dan `SNAPSHOT` dilarang kecuali pengguna memintanya secara eksplisit.
- Pin versi secara eksplisit. Dilarang memakai versi dinamis seperti `+`, `latest.release`, atau rentang versi terbuka.
- Satu library satu versi di seluruh project. Kelola lewat version catalog (lihat modul 03), bukan tersebar di banyak file build.
- Gunakan BOM (Bill of Materials) bila tersedia, misalnya Compose BOM, agar versi antar-artefak konsisten.
- Pasangan versi harus kompatibel: versi Kotlin, plugin Compose, AGP, dan JDK saling terkait. Periksa tabel kompatibilitas resminya sebelum mengubah salah satu.

### Kebijakan upgrade

- Upgrade dilakukan sebagai tugas tersendiri, bukan disisipkan ke fitur lain, agar mudah ditinjau dan di-rollback.
- Baca changelog dan panduan migrasi resmi sebelum upgrade mayor.
- Naikkan satu komponen besar dalam satu waktu, lalu jalankan seluruh test dan build.
- Setelah upgrade, periksa peringatan deprecation baru dan selesaikan, jangan dibiarkan menumpuk.
- Catat versi sebelum dan sesudah di pesan commit, misalnya `chore(deps): Kotlin 2.1.20 -> 2.2.0`.

### Cara memverifikasi versi terbaru

1. Buka halaman rilis resmi komponen (tautan di atas) dan catat versi stabil terakhir beserta tanggal rilisnya.
2. Untuk library di Maven Central/Google Maven, periksa metadata artefaknya dan pastikan versi tersebut benar-benar terbit, bukan hanya diumumkan.
3. Periksa syarat minimumnya: versi JDK, Gradle, Kotlin, dan `compileSdk`/`minSdk` untuk Android.
4. Cocokkan dengan versi yang sudah ada di `libs.versions.toml` project.
5. Bila tidak bisa mengakses internet, nyatakan dengan jujur bahwa versi belum terverifikasi dan gunakan versi yang sudah terkunci di project. Jangan mengarang nomor versi.

## Contoh

```toml
# SALAH: versi dinamis dan alpha masuk produksi, build tidak reproduksibel
[versions]
kotlin = "2.2.0-alpha01"
ktor = "+"

[libraries]
ktor-server-core = { module = "io.ktor:ktor-server-core", version.ref = "ktor" }
```

```toml
# BENAR: versi stabil terpin eksplisit di version catalog
# (angka contoh — verifikasi ulang ke sumber resmi sebelum dipakai)
[versions]
kotlin = "2.2.0"
ktor = "3.1.2"
koin = "4.0.4"

[libraries]
ktor-server-core = { module = "io.ktor:ktor-server-core", version.ref = "ktor" }
koin-core = { module = "io.insert-koin:koin-core", version.ref = "koin" }
```

```kotlin
// SALAH: API lama yang sudah deprecated, ditebak dari ingatan
@Composable
fun Screen() {
    val state = remember { mutableStateOf(0) }
    // memakai API navigasi lama yang sudah tidak dianjurkan
}

// BENAR: pola terkini sesuai dokumentasi resmi Compose
@Composable
fun Screen() {
    var count by remember { mutableIntStateOf(0) }
    Button(onClick = { count++ }) {
        Text("Klik: $count")
    }
}
```

```kotlin
// SALAH: mengarang nama API library yang belum pernah diperiksa
val client = KtorClient.create { enableMagicCache() }

// BENAR: API sesuai dokumentasi resmi Ktor 3.x
val client = HttpClient(CIO) {
    install(ContentNegotiation) {
        json()
    }
}
```

## Checklist

- [ ] Setiap API yang tidak diyakini sudah diperiksa ke dokumentasi resmi.
- [ ] Tidak ada API deprecated atau eksperimental tanpa alasan tertulis.
- [ ] Semua versi terpin eksplisit, stabil, dan terverifikasi dari sumber resmi saat pengerjaan.
- [ ] Tidak ada versi dinamis (`+`, `latest`) atau SNAPSHOT di build produksi.
- [ ] Versi dikelola terpusat di version catalog; BOM dipakai bila tersedia.
- [ ] Kompatibilitas Kotlin–Compose–AGP–JDK sudah dicocokkan.
- [ ] Upgrade dilakukan terpisah, dengan changelog dibaca dan seluruh test dijalankan.
- [ ] Bila versi tidak bisa diverifikasi, hal itu dinyatakan jujur, bukan dikarang.
