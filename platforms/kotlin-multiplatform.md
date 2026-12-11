# Platform — Kotlin Multiplatform (KMP)

KMP berbagi logika bisnis antar-platform tanpa memaksa UI yang sama. Modul ini mengatur batas kode bersama, expect/actual, dan pilihan library multiplatform.

## Aturan

### Batas kode bersama

- Taruh di `commonMain`: logika bisnis, model domain, repository, use case, validasi, dan state management. Inilah yang paling berharga untuk dibagi.
- Taruh di source set platform (`androidMain`, `iosMain`, `desktopMain`, `wasmJsMain`): hal yang menyentuh API platform — file system, notifikasi, izin, sensor, penyimpanan aman.
- **Berbagi logika, jangan memaksa berbagi UI.** UI boleh berbeda per platform agar terasa native; bila memakai Compose Multiplatform, tetap sesuaikan navigasi dan pola interaksi per platform.
- Kode `commonMain` tidak boleh mengimpor API platform (mis. `android.*`, `java.io.File`). Jika butuh, buat abstraksi.
- Struktur source set mengikuti hierarki target; manfaatkan source set perantara (`appleMain`, `jvmMain`) untuk kode yang dibagi sebagian platform.

### expect/actual

- Gunakan `expect`/`actual` hanya untuk kemampuan platform yang benar-benar berbeda implementasinya (mis. `expect fun platformName(): String`, penyimpanan key-value, UUID).
- Utamakan interface + dependency injection daripada expect/actual bila perilaku bisa disuntikkan; interface lebih mudah ditest dengan fake.
- Setiap `expect` wajib punya `actual` di semua target; target baru tidak boleh tertinggal sampai build merah lama.
- Jaga permukaan expect sekecil mungkin. Semakin besar, semakin sulit dipelihara.

### Library multiplatform

- Jaringan: **Ktor client** dengan engine per platform (OkHttp Android, Darwin iOS, CIO/JVM desktop).
- Serialisasi: **kotlinx.serialization** di semua target.
- Database lokal: **SQLDelight** atau **Room KMP**; pilih satu dan konsisten.
- DI: **Koin** untuk multiplatform. Logging: **Kermit**. Tanggal/waktu: **kotlinx-datetime**. Pengaturan sederhana: **multiplatform-settings**.
- Hindari library JVM-only di `commonMain` (mis. Gson, Retrofit, `java.time`). Periksa dukungan target sebelum menambahkan dependensi.
- Semua versi dikelola di version catalog, termasuk plugin KMP dan Compose Multiplatform.

### Target dan pengujian

- Nyatakan target secara eksplisit di `build.gradle.kts`: `androidTarget()`, `iosArm64()`, `iosSimulatorArm64()`, `jvm("desktop")`, `wasmJs()` sesuai kebutuhan nyata, bukan semua target sekaligus tanpa alasan.
- Test logika bersama di `commonTest` dengan `kotlin.test` agar berjalan di semua target.
- Build dan test minimal satu target non-Android di CI agar kode bersama tidak diam-diam bergantung pada Android.
- Untuk iOS, hasilkan XCFramework dan integrasikan lewat Swift Package Manager/CocoaPods secara terdokumentasi.
- Perhatikan perbedaan threading dan memori Kotlin/Native: hindari state global mutable yang dibagi antar-thread tanpa sinkronisasi.

### Arsitektur

- Lapisan domain tidak tahu platform apa pun; lapisan data menyembunyikan sumber (jaringan/database) di balik repository interface.
- ViewModel/presenter bersama boleh dipakai bila memakai library yang mendukungnya (mis. lifecycle-viewmodel KMP), tetapi siklus hidup UI tetap urusan platform.
- Kesalahan platform diterjemahkan menjadi error domain di batas repository, bukan bocor ke UI bersama.

## Contoh

```kotlin
// SALAH: API Android bocor ke commonMain
// commonMain
import android.content.Context
class Settings(private val context: Context) {
    fun save(token: String) =
        context.getSharedPreferences("app", 0).edit().putString("token", token).apply()
}

// BENAR: interface di commonMain, implementasi per platform via DI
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
// BENAR: expect/actual kecil untuk kemampuan platform
// commonMain
expect fun randomUuid(): String

// androidMain / desktopMain (JVM)
actual fun randomUuid(): String = java.util.UUID.randomUUID().toString()

// iosMain
actual fun randomUuid(): String = platform.Foundation.NSUUID().UUIDString
```

```kotlin
// BENAR: target dinyatakan eksplisit sesuai kebutuhan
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

- [ ] `commonMain` hanya berisi logika bersama, bebas impor API platform.
- [ ] UI tidak dipaksa sama; perbedaan platform dihormati.
- [ ] expect/actual kecil dan lengkap di semua target; interface+DI diutamakan.
- [ ] Library multiplatform: Ktor client, kotlinx.serialization, SQLDelight/Room KMP, Koin, Kermit.
- [ ] Tidak ada library JVM-only di kode bersama.
- [ ] Target dinyatakan eksplisit sesuai kebutuhan nyata.
- [ ] Test logika di `commonTest`; CI membangun minimal satu target non-Android.
- [ ] Error platform diterjemahkan menjadi error domain di batas repository.
