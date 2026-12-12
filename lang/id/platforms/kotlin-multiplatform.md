# Platform — Kotlin Multiplatform (KMP)

KMP berbagi logika bisnis antarplatform tanpa memaksakan UI bersama. Modul ini mengatur batas kode bersama, expect/actual, dan pemilihan library multiplatform.

## Aturan

### Pilihan pengguna

UI bersama atau native dan database adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah menggunakan suatu pendekatan, ikuti pendekatan tersebut. Jangan pernah bermigrasi tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `shared-ui: yes|no` dan/atau `database: sqldelight|room`, ikuti pilihan tersebut tanpa bertanya lagi.
3. **Tanyakan kepada pengguna.** Jika keduanya tidak ada, tawarkan opsi-opsi di bawah ini beserta trade-off-nya, tunggu keputusan pengguna, lalu catat keputusan tersebut di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Paling cocok untuk | Trade-off |
|---|---|---|
| **UI bersama** (`shared-ui: yes`) | Tim kecil yang menginginkan satu codebase UI (misalnya Compose Multiplatform) | Duplikasi UI lebih sedikit; tampilan dan nuansa platform perlu adaptasi yang disengaja |
| **UI native per platform** (`shared-ui: no`) | Aplikasi yang mengutamakan nuansa native | Pengalaman platform terbaik; UI ditulis lebih dari satu kali |
| **SQLDelight** | Kode database bersama antar target | SQL type-safe yang dihasilkan untuk multiplatform; alur kerja SQL-first yang perlu dipelajari |
| **Room (KMP)** | Tim yang sudah berinvestasi di Room/AndroidX | API Room yang familiar; dukungan multiplatform dan penyiapannya harus diverifikasi per target |

Default jika pengguna menyerahkan keputusan: selalu berbagi logika; tanyakan soal UI bersama alih-alih mengasumsikannya, dan gunakan SQLDelight untuk database bersama.

### Tanya sebelum menambahkan

- Sebelum menambahkan target (iOS, desktop, atau web), modul bersama, atau permukaan expect/actual baru, berhenti dan tanyakan kepada pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan ditambahkan, mengapa hal itu dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun atau menggunakan kembali yang sudah ada — dan biayanya (dependensi baru, pemeliharaan, dampak runtime atau migrasi, lock-in, dan biaya uang bila relevan).
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan tersebut atau laporkan dengan jelas keterbatasan yang timbul.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` berarti bertanya tentang setiap penambahan satu per satu, `balanced` berarti bertanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang disebutkan dengan jelas — apa pun di luar paket yang disetujui tersebut tetap memerlukan pertanyaan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: default-nya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa default tersebut.

### Batas kode bersama

- Letakkan di `commonMain`: logika bisnis, model domain, repository, use case, validasi, dan pengelolaan state. Inilah yang paling berharga untuk dibagikan.
- Letakkan di source set platform (`androidMain`, `iosMain`, `desktopMain`, `wasmJsMain`): apa pun yang menyentuh API platform — sistem file, notifikasi, izin, sensor, penyimpanan aman.
- **Bagikan logika; jangan paksakan UI bersama.** UI dapat berbeda per platform agar terasa native; saat menggunakan Compose Multiplatform, tetap sesuaikan pola navigasi dan interaksi per platform.
- Kode `commonMain` tidak boleh mengimpor API platform (misalnya `android.*`, `java.io.File`). Jika dibutuhkan, buatlah abstraksi.
- Struktur source set mengikuti hierarki target; gunakan source set perantara (`appleMain`, `jvmMain`) untuk kode yang dibagikan oleh sebagian platform.

### expect/actual

- Gunakan `expect`/`actual` hanya untuk kapabilitas platform yang implementasinya benar-benar berbeda (misalnya `expect fun platformName(): String`, penyimpanan key-value, UUID).
- Utamakan interface + dependency injection daripada expect/actual bila perilaku dapat di-inject; interface lebih mudah diuji dengan fake.
- Setiap `expect` harus memiliki `actual` di semua target; target baru tidak boleh tertinggal hingga build merah dalam waktu lama.
- Jaga permukaan expect sekecil mungkin. Semakin besar permukaannya, semakin sulit pemeliharaannya.

### Library multiplatform

- Networking: **Ktor client** dengan engine per platform (OkHttp di Android, Darwin di iOS, CIO/JVM di desktop).
- Serialisasi: **kotlinx.serialization** di semua target.
- Database lokal: **SQLDelight** atau **Room KMP**; pilih satu dan konsistenlah.
- DI: **Koin** untuk multiplatform. Logging: **Kermit**. Tanggal/waktu: **kotlinx-datetime**. Pengaturan sederhana: **multiplatform-settings**.
- Hindari library khusus JVM di `commonMain` (misalnya Gson, Retrofit, `java.time`). Periksa dukungan target sebelum menambahkan dependensi.
- Semua versi dikelola di version catalog, termasuk plugin KMP dan Compose Multiplatform.

### Target dan pengujian

- Deklarasikan target secara eksplisit di `build.gradle.kts`: `androidTarget()`, `iosArm64()`, `iosSimulatorArm64()`, `jvm("desktop")`, `wasmJs()` sesuai kebutuhan nyata, bukan semua target sekaligus tanpa alasan.
- Uji logika bersama di `commonTest` dengan `kotlin.test` agar berjalan di semua target.
- Build dan uji setidaknya satu target non-Android di CI agar kode bersama tidak diam-diam bergantung pada Android.
- Untuk iOS, hasilkan XCFramework dan integrasikan melalui Swift Package Manager/CocoaPods dengan cara yang terdokumentasi.
- Waspadai perbedaan threading dan memori Kotlin/Native: hindari state global mutable yang dibagikan antarthread tanpa sinkronisasi.

### Arsitektur

- Layer domain tidak mengetahui platform apa pun; layer data menyembunyikan sumbernya (jaringan/database) di balik interface repository.
- ViewModel/presenter bersama dapat digunakan bila library mendukungnya (misalnya lifecycle-viewmodel KMP), tetapi lifecycle UI tetap merupakan urusan platform.
- Error platform diterjemahkan menjadi error domain di batas repository, tidak dibocorkan ke UI bersama.

## Contoh

```kotlin
// SALAH: API Android bocor ke commonMain
// commonMain
import android.content.Context
class Settings(private val context: Context) {
    fun save(token: String) =
        context.getSharedPreferences("app", 0).edit().putString("token", token).apply()
}

// BENAR: interface di commonMain, implementasi per platform melalui DI
// commonMain
interface TokenStorage {
    fun save(token: String)
    fun read(): String?
}

// androidMain
class AndroidTokenStorage(context: Context) : TokenStorage {
    private val prefs = context.getSharedPreferences("app", Context.MODE_PRIVATE)
    override fun save(token: String) = prefs.edit().putString("token", token).apply()
    override fun read(): String? = prefs.getString("token", null)
}
```

```kotlin
// BENAR: expect/actual kecil untuk kapabilitas platform
// commonMain
expect fun randomUuid(): String

// androidMain / desktopMain (JVM)
actual fun randomUuid(): String = java.util.UUID.randomUUID().toString()

// iosMain
actual fun randomUuid(): String = platform.Foundation.NSUUID().UUIDString
```

```kotlin
// BENAR: target dideklarasikan secara eksplisit sesuai kebutuhan
kotlin {
    androidTarget()
    iosArm64()
    iosSimulatorArm64()
    jvm("desktop")

    sourceSets {
        commonMain.dependencies {
            implementation(libs.ktor.client.core)
            implementation(libs.kotlinx.serialization.json)
            implementation(libs.koin.core)
            implementation(libs.kermit)
        }
        androidMain.dependencies {
            implementation(libs.ktor.client.okhttp)
        }
        iosMain.dependencies {
            implementation(libs.ktor.client.darwin)
        }
    }
}
```

## Checklist

- [ ] `commonMain` hanya berisi logika bersama, bebas dari impor API platform.
- [ ] UI tidak dipaksakan identik; perbedaan platform dihormati.
- [ ] expect/actual kecil dan lengkap di semua target; interface + DI diutamakan.
- [ ] Library multiplatform: Ktor client, kotlinx.serialization, SQLDelight/Room KMP, Koin, Kermit.
- [ ] Tidak ada library khusus JVM di kode bersama.
- [ ] Target dideklarasikan secara eksplisit sesuai kebutuhan nyata.
- [ ] Logika diuji di `commonTest`; CI mem-build setidaknya satu target non-Android.
- [ ] Error platform diterjemahkan menjadi error domain di batas repository.
- [ ] Pilihan adalah milik pengguna: pola proyek yang sudah ada, config yang tercatat di `.nyawit-skill/config.md`, atau ditanyakan, diputuskan, dan dicatat — bukan diputuskan sepihak.
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu dan menerima persetujuan.
