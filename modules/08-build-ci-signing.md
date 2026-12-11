# 08 — Build, CI, dan Signing

Build yang rapi dan rilis yang bisa direproduksi adalah syarat produk profesional. Modul ini mengatur version catalog, GitHub Actions, versioning, dan aturan signing Android yang tidak boleh dilanggar.

## Aturan

### Gradle dan version catalog

- Kelola semua versi dependensi di **version catalog** (`gradle/libs.versions.toml`). Jangan menulis versi tersebar di banyak `build.gradle.kts`.
- Gunakan Gradle Kotlin DSL (`build.gradle.kts`), bukan Groovy, untuk project baru.
- Satu versi untuk satu library di seluruh project. Konflik versi diselesaikan di catalog, bukan dengan `force` diam-diam.
- Perbarui dependensi secara berkala dan terpisah dari perubahan fitur, agar sumber masalah jelas bila build rusak.
- Kunci versi Gradle lewat wrapper (`gradlew`) dan commit wrapper-nya. Semua orang dan CI memakai versi yang sama.
- Aktifkan configuration cache dan build cache bila project mendukungnya; build lambat membuat orang malas menjalankan test.

### Build types dan flavor

- Minimal ada `debug` dan `release`. Build `release` wajib: minify/shrink aktif untuk Android, log debug mati, tanpa debuggable.
- Tambahkan flavor hanya bila benar-benar ada varian produk (mis. `free`/`paid`, staging/production). Flavor tanpa kebutuhan hanya menambah kompleksitas.
- Konfigurasi per lingkungan (base URL, API key publik) lewat `buildConfigField`/environment, bukan diubah manual di kode sebelum rilis.
- Rahasia tidak pernah masuk repo: tidak di kode, tidak di `gradle.properties` yang ter-commit, tidak di file konfigurasi contoh.

### GitHub Actions

- Setiap push dan pull request menjalankan: compile, unit test, dan lint/detekt. PR tidak boleh merge bila CI merah.
- Pisahkan workflow: `ci.yml` untuk build+test, `release.yml` untuk rilis bertag. Jangan mencampur keduanya.
- Gunakan cache Gradle di CI agar build cepat, dan kunci versi action yang dipakai (mis. `actions/checkout@v4`).
- Artifact hasil build (APK/AAB) diunggah sebagai artifact workflow agar bisa diperiksa.
- Rahasia CI disimpan di GitHub Actions secrets, tidak pernah ditulis di file workflow.

### Signing Android — aturan yang tidak boleh dilanggar

- **Keystore rilis harus STABIL**: satu keystore yang sama dipakai untuk semua rilis sepanjang umur aplikasi. Simpan sebagai secret (base64) di CI: `KEYSTORE_PATH`/`KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`.
- **JANGAN PERNAH membuat keystore acak/ephemeral tiap build.** Keystore baru berarti tanda tangan berbeda, dan Android menolak update aplikasi yang sudah terinstal dengan error `INSTALL_FAILED_UPDATE_INCOMPATIBLE`. Pengguna terpaksa uninstall dan kehilangan data.
- **Workflow harus GAGAL KERAS bila secret signing hilang.** Jangan diam-diam jatuh ke debug key atau membuat keystore pengganti. Rilis yang gagal terlihat lebih baik daripada rilis bertanda tangan salah yang terkirim ke pengguna.
- File keystore dan password-nya **tidak boleh ter-commit ke repo**, termasuk repo privat. Sekali ter-commit, anggap bocor dan buat keystore baru sebelum rilis pertama.
- Simpan cadangan keystore dan password-nya di tempat aman di luar repo (password manager). Kehilangan keystore berarti tidak bisa lagi merilis update untuk aplikasi yang sama.
- Verifikasi tanda tangan APK hasil CI sebelum rilis (mis. `apksigner verify --print-certs`) dan catat fingerprint-nya.
- Untuk Google Play, gunakan Play App Signing bila memungkinkan, tetapi upload key tetap harus stabil dan terjaga.

### Versioning dan rilis

- `versionName` mengikuti semantic versioning yang terbaca manusia (mis. `1.4.2`); naikkan patch untuk bugfix, minor untuk fitur, major untuk perubahan besar.
- `versionCode` (Android) selalu naik monoton dan tidak pernah dipakai ulang, termasuk untuk rilis yang gagal.
- Setiap rilis dibuat dari tag Git (mis. `v1.4.2`) yang menunjuk commit yang sama dengan yang dibangun CI. Jangan merilis dari working tree kotor.
- Rilis harus bisa direproduksi: commit yang sama + perintah yang sama menghasilkan artifact yang setara, tanpa langkah manual tersembunyi.
- Tulis changelog per rilis: apa yang berubah untuk pengguna, bukan daftar commit mentah.
- Jangan mengubah isi rilis yang sudah terkirim ke pengguna; perbaiki dengan rilis versi baru.

## Contoh

```toml
# BENAR: gradle/libs.versions.toml — satu sumber versi
[versions]
kotlin = "2.1.0"
compose-bom = "2025.01.00"
koin = "4.0.0"

[libraries]
koin-android = { module = "io.insert-koin:koin-android", version.ref = "koin" }
compose-bom = { module = "androidx.compose:compose-bom", version.ref = "compose-bom" }
```

```yaml
# SALAH: membuat keystore baru tiap build — update pengguna akan ditolak
- name: Buat keystore
  run: |
    keytool -genkeypair -keystore release.jks -alias app \
      -storepass acak123 -keypass acak123 -dname "CN=App" -validity 10000
```

```yaml
# BENAR: keystore stabil dari secret, gagal keras bila secret hilang
- name: Siapkan signing dari secret
  env:
    KEYSTORE_BASE64: ${{ secrets.KEYSTORE_BASE64 }}
    KEYSTORE_PASSWORD: ${{ secrets.KEYSTORE_PASSWORD }}
    KEY_ALIAS: ${{ secrets.KEY_ALIAS }}
    KEY_PASSWORD: ${{ secrets.KEY_PASSWORD }}
  run: |
    if [ -z "$KEYSTORE_BASE64" ] || [ -z "$KEYSTORE_PASSWORD" ] \
       || [ -z "$KEY_ALIAS" ] || [ -z "$KEY_PASSWORD" ]; then
      echo "::error::Secret signing tidak lengkap. Rilis dibatalkan."
      echo "Jangan membuat keystore ephemeral: update akan ditolak INSTALL_FAILED_UPDATE_INCOMPATIBLE."
      exit 1
    fi
    echo "$KEYSTORE_BASE64" | base64 -d > "$RUNNER_TEMP/release.jks"
    echo "KEYSTORE_PATH=$RUNNER_TEMP/release.jks" >> "$GITHUB_ENV"
```

```kotlin
// BENAR: signing config membaca dari environment, bukan hardcode
android {
    signingConfigs {
        create("release") {
            storeFile = file(System.getenv("KEYSTORE_PATH") ?: "missing.jks")
            storePassword = System.getenv("KEYSTORE_PASSWORD")
            keyAlias = System.getenv("KEY_ALIAS")
            keyPassword = System.getenv("KEY_PASSWORD")
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            signingConfig = signingConfigs.getByName("release")
        }
    }
    defaultConfig {
        versionCode = 42
        versionName = "1.4.2"
    }
}
```

```yaml
# BENAR: CI build + test pada setiap push/PR (.github/workflows/ci.yml)
name: CI
on: [push, pull_request]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: 17
      - uses: gradle/actions/setup-gradle@v4
      - run: ./gradlew test lint assembleDebug
```

## Checklist

- [ ] Semua versi dependensi di `gradle/libs.versions.toml`; wrapper Gradle ter-commit.
- [ ] Build release: minify aktif, log debug mati, tidak debuggable.
- [ ] Flavor hanya bila ada varian produk nyata; rahasia tidak masuk repo.
- [ ] CI menjalankan compile + test + lint pada setiap push/PR dan memblokir merge bila merah.
- [ ] Keystore rilis stabil, disimpan sebagai secret CI, tidak ter-commit, ada cadangan aman.
- [ ] Tidak ada pembuatan keystore ephemeral di workflow mana pun.
- [ ] Workflow rilis gagal keras bila secret signing hilang, bukan memakai debug key diam-diam.
- [ ] `versionCode` selalu naik; `versionName` semver; rilis dari tag Git dengan changelog.
- [ ] Tanda tangan artifact rilis diverifikasi sebelum dikirim ke pengguna.
