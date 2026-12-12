# 03 — Struktur Folder dan Proyek

Modul ini mengatur tata letak proyek agar tetap mudah dinavigasi manusia dan AI, serta tetap rapi seiring pertumbuhan proyek. Struktur yang konsisten adalah separuh dari produk profesional.

## Aturan

### Pilihan pengguna

Struktur proyek adalah pilihan pengguna, bukan AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah memiliki struktur yang mapan, ikuti struktur tersebut. Jangan pernah menyusun ulang atau memodularisasi ulang proyek yang sudah ada tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` memiliki baris `project-structure: ...`, itu adalah pilihan pengguna yang tercatat — ikuti tanpa bertanya lagi.
3. **Tanya pengguna.** Untuk proyek baru tanpa pilihan yang tercatat, tawarkan opsi-opsi di bawah ini beserta pertukarannya (trade-off), tunggu keputusan pengguna, lalu catat keputusan tersebut di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Paling cocok untuk | Pertukaran |
|---|---|---|
| **feature-first** | Aplikasi yang akan tumbuh fitur demi fitur | Segala sesuatu untuk satu fitur berada bersama; kode bersama memerlukan rumah `core` yang jelas |
| **layer-first** | Aplikasi kecil dan tim yang terbiasa dengan tata letak MVC/MVVM klasik | Akrab dan sederhana pada awalnya; satu fitur akhirnya tersebar di folder-folder yang berjauhan |
| **multi-module** | Aplikasi besar, waktu build lama, batas fitur yang ketat | Build inkremental cepat, batas ditegakkan; konfigurasi build yang harus dipelihara lebih banyak |
| **single-module** | Aplikasi kecil, prototipe, alat CLI, library | Penyiapan paling sederhana; tidak ada batas waktu kompilasi seiring pertumbuhan kode |

Rekomendasi default jika pengguna menyerahkan keputusan: **feature-first** dalam satu modul, beralih ke **multi-module** hanya ketika waktu build atau ukuran tim menuntutnya.

### Tanya sebelum menambahkan

- Sebelum menambahkan modul, package, atau folder tingkat atas baru di luar kebutuhan tugas, tanya pengguna terlebih dahulu: nyatakan apa yang ingin ditambahkan, mengapa struktur yang ada tidak dapat menampungnya, alternatifnya (termasuk tidak menambahkan apa pun dan menempatkan kode di modul/package yang sudah ada), serta biayanya dalam kompleksitas build dan beban navigasi — lalu tunggu persetujuan.
- Sebelum menyusun ulang atau memindahkan folder/package yang sudah ada, tanya terlebih dahulu dan tampilkan tata letak sebelum/sesudah; penyusunan ulang mengacaukan import dan riwayat, jadi tidak pernah menjadi efek samping diam-diam dari tugas fitur.
- Jangan membuat folder kosong, modul placeholder, atau layer "untuk penggunaan di masa depan" tanpa persetujuan; struktur ditambahkan ketika konten nyata membutuhkannya.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict` | `balanced` | `flexible`, default `balanced`): `strict` berarti tanya sebelum penambahan apa pun, `balanced` berarti tanya sebelum apa pun di luar cakupan tugas, dan `flexible` berarti penambahan yang telah disetujui pengguna sebelumnya di `.nyawit-skill/custom/` boleh dilanjutkan tetapi tetap harus dilaporkan.
- Default modul ini adalah rekomendasi, bukan standar yang dipaksakan pada proyek: pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpanya kapan pun keduanya berbeda.

### Prinsip umum

- Kelompokkan kode **berdasarkan fitur** (feature-based), bukan berdasarkan layer teknis, untuk proyek aplikasi. Semua berkas untuk satu fitur berada berdekatan.
- Di dalam fitur, pisahkan layer bila diperlukan: `presentation`, `domain`, `data`. Buat layer hanya ketika memiliki konten nyata, bukan sebagai folder kosong demi pola.
- Nama package semuanya huruf kecil, tanpa garis bawah, mengikuti domain terbalik: `dev.nyawit.app.feature.home`.
- Nama modul Gradle huruf kecil dengan tanda hubung: `:feature:home`, `:core:network`, `:shared`.
- Satu modul, satu tanggung jawab yang dapat dijelaskan dalam satu kalimat. Modul tidak boleh saling bergantung secara melingkar.
- Kode bersama masuk ke modul `core`/`shared`; fitur tidak boleh mengimpor fitur lain secara langsung. Komunikasi antarfitur dilakukan melalui antarmuka di modul bersama atau melalui navigasi.
- Berkas konfigurasi rahasia (keystore, `local.properties`, token) tidak pernah di-commit. Sediakan `local.properties.example` tanpa nilai asli.

### Struktur aplikasi Android / Compose

```text
app/
  src/main/java/dev/nyawit/app/
    MainActivity.kt
    NyawitApplication.kt
    navigation/          # definisi route dan NavHost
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
      network/           # klien HTTP, interceptor
      database/          # Room, DAO, entitas
      model/             # model domain bersama
      util/              # ekstensi dan helper murni
  src/test/              # unit test, struktur package mencerminkan src/main
  src/androidTest/       # instrumented test
```

- Untuk proyek besar, pisahkan `feature/*` dan `core/*` menjadi modul Gradle terpisah; untuk proyek kecil, package sudah cukup. Jangan memodularisasi berlebihan sejak hari pertama.

### Struktur Kotlin Multiplatform (KMP)

```text
shared/
  src/
    commonMain/kotlin/dev/nyawit/shared/
      domain/            # model, use case, antarmuka repository
      data/              # implementasi repository, DTO, mapper
      presentation/      # ViewModel/state bersama (jika digunakan)
    commonTest/kotlin/   # test untuk logika bersama
    androidMain/kotlin/  # actual untuk Android
    iosMain/kotlin/      # actual untuk iOS
    jvmMain/kotlin/      # actual untuk desktop/server jika ada
androidApp/              # titik masuk Android
iosApp/                  # titik masuk iOS (Xcode)
desktopApp/              # titik masuk Compose Desktop
```

- Sebanyak mungkin logika berada di `commonMain`. Gunakan `expect`/`actual` hanya untuk kemampuan yang benar-benar berbeda per platform (sistem berkas, kripto, driver basis data).
- Jangan menempatkan dependensi khusus Android (Context, Intent) di `commonMain`.
- Nama source set mengikuti konvensi: `commonMain`, `androidMain`, `iosMain`, `jvmMain`, `jsMain`, `wasmJsMain`, dan pasangan test-nya.

### Struktur server Ktor

```text
src/main/kotlin/dev/nyawit/server/
  Application.kt         # titik masuk dan pemasangan plugin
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

- Route hanya menangani HTTP (parsing, kode status); logika bisnis berada di `service`, akses data di `repository`.
- Konfigurasi lingkungan dibaca dari variabel lingkungan, tidak di-hard-code di dalam kode.

### Katalog versi dan build

- Semua versi dan dependensi dikelola secara terpusat di `gradle/libs.versions.toml`.
- Berkas `build.gradle.kts` modul hanya mereferensikan katalog: `implementation(libs.ktor.server.core)`.
- Plugin dideklarasikan di bagian `[plugins]` katalog dan diterapkan melalui alias.
- Gunakan convention plugin di `build-logic/` ketika konfigurasi yang sama berulang di banyak modul.
- `settings.gradle.kts` mendaftarkan semua modul secara eksplisit; tidak ada modul tersembunyi.
- Aktifkan Gradle wrapper dan commit folder `gradle/wrapper`. Build harus dapat berjalan dari clone bersih dengan `./gradlew`.

### Penamaan berkas

- Berkas class: nama sama dengan class-nya, `HomeViewModel.kt`.
- Berkas dengan beberapa fungsi tingkat atas yang terkait: nama `PascalCase` deskriptif, misalnya `DateFormatters.kt`.
- Berkas ekstensi: nama tipe target + `Ext`, misalnya `StringExt.kt`, `FlowExt.kt`.
- Berkas test: nama class yang diuji + `Test`, misalnya `HomeViewModelTest.kt`, di package yang sama dengan class-nya.

## Contoh

```text
# SALAH: berdasarkan layer teknis, satu fitur tersebar di mana-mana;
# mengubah satu fitur berarti membuka lima folder yang berjauhan
src/main/java/dev/nyawit/app/
  activities/   HomeActivity.kt, ProfileActivity.kt, SettingsActivity.kt
  fragments/    HomeFragment.kt, ProfileFragment.kt
  viewmodels/   HomeViewModel.kt, ProfileViewModel.kt
  adapters/     HomeAdapter.kt, ProfileAdapter.kt
  utils/        Utils.kt, Helper.kt, Misc.kt
```

```text
# BENAR: berdasarkan fitur, segala sesuatu yang dibutuhkan satu fitur berdekatan,
# kode bersama memiliki rumah yang jelas di core
src/main/java/dev/nyawit/app/
  feature/home/      HomeScreen.kt, HomeViewModel.kt, HomeUiState.kt
  feature/profile/   ProfileScreen.kt, ProfileViewModel.kt, ProfileUiState.kt
  core/designsystem/ Theme.kt, Color.kt, Type.kt
  core/network/      ApiClient.kt
  core/model/        User.kt, Order.kt
```

```kotlin
// SALAH: versi tersebar dan tidak konsisten antar modul
dependencies {
    implementation("io.ktor:ktor-server-core:3.0.0")
    implementation("io.insert-koin:koin-core:4.0.0")
}

// BENAR: referensikan katalog versi terpusat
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

- [ ] Struktur proyek adalah pilihan pengguna: pola proyek yang sudah ada, konfigurasi tercatat (`project-structure`), atau ditanyakan dan dicatat di `.nyawit-skill/config.md`.
- [ ] Kode dikelompokkan berdasarkan fitur; kode bersama berada di `core`/`shared`.
- [ ] Tidak ada dependensi melingkar, dan fitur tidak mengimpor fitur lain secara langsung.
- [ ] Nama package adalah domain terbalik huruf kecil; nama modul huruf kecil dan bertanda hubung.
- [ ] Struktur KMP menjaga logika di `commonMain`; `expect`/`actual` hanya di tempat yang diperlukan.
- [ ] Struktur Ktor memisahkan routes, service, dan repository.
- [ ] Semua versi terpusat di `gradle/libs.versions.toml`; tidak ada versi yang ditulis di berkas build modul.
- [ ] Gradle wrapper ter-commit; build berjalan dari clone bersih.
- [ ] Tidak ada berkas rahasia yang ter-commit; konfigurasi contoh disediakan tanpa nilai asli.
- [ ] Struktur folder test mencerminkan struktur kode utama.
- [ ] Tidak ada yang ditambahkan pada tahap ini — tidak ada modul, package, atau penyusunan ulang folder baru — tanpa bertanya kepada pengguna terlebih dahulu.
