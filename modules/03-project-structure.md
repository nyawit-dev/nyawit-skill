# 03 — Struktur Folder dan Project

Modul ini mengatur tata letak project agar mudah dinavigasi manusia maupun AI, dan tetap rapi saat project membesar. Struktur yang konsisten adalah separuh dari produk profesional.

## Aturan

### Prinsip umum

- Kelompokkan kode **per fitur** (feature-based), bukan per layer teknis, untuk project aplikasi. Semua file satu fitur tinggal berdekatan.
- Di dalam fitur, pisahkan layer bila perlu: `presentation`, `domain`, `data`. Layer hanya dibuat bila isinya nyata, bukan folder kosong demi pola.
- Nama package huruf kecil semua, tanpa underscore, mengikuti reverse domain: `dev.nyawit.app.feature.home`.
- Nama modul Gradle huruf kecil dengan tanda hubung: `:feature:home`, `:core:network`, `:shared`.
- Satu modul satu tanggung jawab yang bisa dijelaskan dalam satu kalimat. Modul tidak boleh saling bergantung melingkar (circular dependency).
- Kode bersama masuk modul `core`/`shared`; fitur tidak boleh mengimpor fitur lain secara langsung. Komunikasi antar-fitur lewat antarmuka di modul bersama atau navigasi.
- File konfigurasi rahasia (keystore, `local.properties`, token) tidak pernah di-commit. Sediakan `local.properties.example` tanpa nilai asli.

### Struktur aplikasi Android / Compose

```text
app/
  src/main/java/dev/nyawit/app/
    MainActivity.kt
    NyawitApplication.kt
    navigation/          # definisi rute dan NavHost
    di/                  # modul dependency injection aplikasi
    feature/
      home/
        HomeScreen.kt
        HomeViewModel.kt
        HomeUiState.kt
      profile/
        ProfileScreen.kt
        ProfileViewModel.kt
        ProfileUiState.kt
    core/
      designsystem/      # tema, warna, komponen UI bersama
      network/           # client HTTP, interceptor
      database/          # Room, DAO, entity
      model/             # model domain bersama
      util/              # ekstensi dan helper murni
  src/test/              # unit test, struktur package meniru src/main
  src/androidTest/       # instrumented test
```

- Untuk project besar, pecah `feature/*` dan `core/*` menjadi modul Gradle terpisah; untuk project kecil, package saja cukup. Jangan memodularisasi berlebihan sejak hari pertama.

### Struktur Kotlin Multiplatform (KMP)

```text
shared/
  src/
    commonMain/kotlin/dev/nyawit/shared/
      domain/            # model, use case, antarmuka repository
      data/              # implementasi repository, DTO, mapper
      presentation/      # ViewModel/state bersama (bila dipakai)
    commonTest/kotlin/   # test logika bersama
    androidMain/kotlin/  # actual untuk Android
    iosMain/kotlin/      # actual untuk iOS
    jvmMain/kotlin/      # actual untuk desktop/server bila ada
androidApp/              # entry point Android
iosApp/                  # entry point iOS (Xcode)
desktopApp/              # entry point Compose Desktop
```

- Sebanyak mungkin logika tinggal di `commonMain`. `expect`/`actual` hanya untuk kemampuan yang benar-benar berbeda per platform (file system, kripto, driver database).
- Jangan menaruh dependensi khusus Android (Context, Intent) di `commonMain`.
- Nama source set mengikuti konvensi: `commonMain`, `androidMain`, `iosMain`, `jvmMain`, `jsMain`, `wasmJsMain`, dan padanan test-nya.

### Struktur Ktor server

```text
src/main/kotlin/dev/nyawit/server/
  Application.kt         # entry point dan pemasangan plugin
  plugins/               # Routing, Serialization, Security, Monitoring
  routes/                # definisi endpoint per sumber daya
  service/               # logika bisnis
  repository/            # akses data
  model/                 # DTO request/response dan model domain
  di/                    # modul Koin
src/main/resources/
  application.conf       # atau application.yaml
  logback.xml
src/test/kotlin/         # test dengan testApplication
```

- Route hanya menangani HTTP (parsing, status code); logika bisnis di `service`, akses data di `repository`.
- Konfigurasi lingkungan dibaca dari environment variable, bukan ditulis keras di kode.

### Version catalog dan build

- Semua versi dan dependensi dikelola terpusat di `gradle/libs.versions.toml`.
- File `build.gradle.kts` modul hanya mereferensikan katalog: `implementation(libs.ktor.server.core)`.
- Plugin dinyatakan di katalog pada bagian `[plugins]` dan diterapkan dengan alias.
- Gunakan convention plugin di `build-logic/` bila konfigurasi yang sama berulang di banyak modul.
- `settings.gradle.kts` mendaftarkan semua modul secara eksplisit; tidak ada modul tersembunyi.
- Aktifkan Gradle wrapper dan commit folder `gradle/wrapper`. Build harus bisa jalan dari clone bersih dengan `./gradlew`.

### Penamaan file

- File class: sama dengan nama class, `HomeViewModel.kt`.
- File berisi beberapa fungsi bebas sekelompok: nama deskriptif `PascalCase`, misalnya `DateFormatters.kt`.
- File ekstensi: nama tipe target + `Ext`, misalnya `StringExt.kt`, `FlowExt.kt`.
- File test: nama class yang diuji + `Test`, misalnya `HomeViewModelTest.kt`, di package yang sama dengan class-nya.

## Contoh

```text
# SALAH: per layer teknis, satu fitur tersebar di mana-mana,
# mengubah satu fitur berarti membuka lima folder jauh
src/main/java/dev/nyawit/app/
  activities/   HomeActivity.kt, ProfileActivity.kt, SettingsActivity.kt
  fragments/    HomeFragment.kt, ProfileFragment.kt
  viewmodels/   HomeViewModel.kt, ProfileViewModel.kt
  adapters/     HomeAdapter.kt, ProfileAdapter.kt
  utils/        Utils.kt, Helper.kt, Misc.kt
```

```text
# BENAR: per fitur, semua kebutuhan satu fitur berdekatan,
# kode bersama jelas tempatnya di core
src/main/java/dev/nyawit/app/
  feature/home/      HomeScreen.kt, HomeViewModel.kt, HomeUiState.kt
  feature/profile/   ProfileScreen.kt, ProfileViewModel.kt, ProfileUiState.kt
  core/designsystem/ Theme.kt, Color.kt, Type.kt
  core/network/      ApiClient.kt
  core/model/        User.kt, Order.kt
```

```kotlin
// SALAH: versi tersebar dan berbeda-beda di tiap modul
dependencies {
    implementation("io.ktor:ktor-server-core:3.0.0")
    implementation("io.insert-koin:koin-core:4.0.0")
}

// BENAR: referensi ke version catalog terpusat
dependencies {
    implementation(libs.ktor.server.core)
    implementation(libs.koin.core)
}
```

```kotlin
// SALAH: logika platform bocor ke commonMain KMP
// commonMain
expect class FileStorage(context: android.content.Context)

// BENAR: antarmuka bersih di commonMain, detail platform di actual
// commonMain
expect class FileStorage() {
    fun read(name: String): String?
    fun write(name: String, content: String)
}

// androidMain
actual class FileStorage {
    actual fun read(name: String): String? { /* implementasi Android */ }
    actual fun write(name: String, content: String) { /* implementasi Android */ }
}
```

## Checklist

- [ ] Kode dikelompokkan per fitur; kode bersama berada di `core`/`shared`.
- [ ] Tidak ada dependensi melingkar dan fitur tidak mengimpor fitur lain langsung.
- [ ] Nama package huruf kecil reverse-domain; nama modul huruf kecil bertanda hubung.
- [ ] Struktur KMP menaruh logika di `commonMain`; `expect`/`actual` seperlunya saja.
- [ ] Struktur Ktor memisahkan route, service, dan repository.
- [ ] Semua versi terpusat di `gradle/libs.versions.toml`; tidak ada versi tertulis di file build modul.
- [ ] Gradle wrapper ter-commit; build jalan dari clone bersih.
- [ ] Tidak ada file rahasia ter-commit; contoh konfigurasi disediakan tanpa nilai asli.
- [ ] Struktur folder test meniru struktur kode utama.
