# 08 — Build, CI, dan Signing

Build yang rapi dan rilis yang dapat direproduksi adalah syarat produk profesional. Modul ini mengatur version catalog, GitHub Actions, versioning, dan aturan signing Android yang tidak boleh dilanggar sama sekali.

## Aturan

### Pilihan pengguna

Penyedia CI, kepemilikan signing rilis, dan kebijakan upgrade adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah menggunakan suatu pendekatan, ikuti pendekatan tersebut. Jangan pernah bermigrasi tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `ci-provider: github-actions|gitlab-ci|other`, `signing-owner: user|store|none`, dan/atau `version-policy: ...` (lihat modul 02 untuk kebijakan upgrade), ikuti pilihan itu tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan pilihan di bawah ini beserta komprominya, tunggu keputusan pengguna, lalu catat keputusan tersebut di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

Tidak ada flag installer tetap untuk penyedia CI; catat keputusan pengguna sebagai `ci-provider: ...` di `.nyawit-skill/config.md`.

| Pilihan | Paling cocok untuk | Kompromi |
|---|---|---|
| **GitHub Actions** | Repository yang dihosting di GitHub | Integrasi native dan ekosistem action yang besar; terikat pada GitHub |
| **GitLab CI** | Repository yang dihosting di GitLab | Pipeline dan runner native GitLab; terikat pada GitLab |
| **CI lain** | Infrastruktur perusahaan/self-hosted yang sudah ada | Sesuai dengan operasional yang ada; penyiapan dan pemeliharaan menjadi tanggung jawab pengguna |
| **Signing milik pengguna** | Rilis yang harus dapat direproduksi dan diperbarui oleh pengguna | Kendali penuh melalui keystore stabil di secret CI; pengguna harus mencadangkannya dengan aman |
| **Signing dikelola store** | Distribusi store yang tersedia (mis. Play App Signing) | Store melindungi kunci signing akhir; aturan upload key dan store tetap berlaku |
| **Belum ada signing rilis** | Hanya build internal/debug | Belum ada yang perlu dikelola; tidak dapat dirilis sebagai rilis yang dapat diperbarui |

Default jika pengguna menyerahkan keputusan: CI native dari host repository (GitHub Actions di GitHub), keystore rilis stabil milik pengguna yang disimpan sebagai secret CI dengan cadangan yang aman, dan `version-policy` yang tercatat di modul 02.

### Tanya sebelum menambahkan

- Sebelum menambahkan job CI, plugin build, otomasi signing atau rilis, atau flavor build baru, berhenti dan tanya pengguna terlebih dahulu. Sebutkan secara persis apa yang akan ditambahkan, mengapa hal itu dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun atau menggunakan kembali yang sudah ada — dan biayanya (dependensi baru, pemeliharaan, dampak runtime atau migrasi, ketergantungan pada vendor, dan biaya uang bila relevan).
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan tersebut atau laporkan keterbatasan yang timbul secara jelas.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` berarti tanyakan setiap penambahan satu per satu, `balanced` berarti tanyakan sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang disebutkan dengan jelas — apa pun di luar paket yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar yang kaku: default-nya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` mengesampingkan default tersebut.

### Gradle dan version catalog

- Kelola semua versi dependensi di **version catalog** (`gradle/libs.versions.toml`). Jangan menyebarkan versi ke banyak file `build.gradle.kts`.
- Gunakan Gradle Kotlin DSL (`build.gradle.kts`), bukan Groovy, untuk proyek baru.
- Satu versi per pustaka di seluruh proyek. Selesaikan konflik versi di catalog, bukan dengan `force` diam-diam.
- Perbarui dependensi secara berkala dan terpisah dari perubahan fitur, agar sumber masalah jelas jika build rusak.
- Kunci versi Gradle melalui wrapper (`gradlew`) dan commit wrapper tersebut. Semua orang dan CI menggunakan versi yang sama.
- Aktifkan configuration cache dan build cache bila proyek mendukungnya; build yang lambat membuat orang enggan menjalankan test.

### Build type dan flavor

- Minimal, miliki `debug` dan `release`. Build `release` harus memiliki: minify/shrink aktif untuk Android, log debug mati, tidak debuggable.
- Tambahkan flavor hanya jika benar-benar ada varian produk (mis. `free`/`paid`, staging/production). Flavor tanpa kebutuhan hanya menambah kompleksitas.
- Konfigurasi per-environment (base URL, API key publik) melalui `buildConfigField`/environment, bukan edit manual di kode sebelum rilis.
- Secret tidak pernah masuk repo: tidak di kode, tidak di `gradle.properties` yang ter-commit, tidak di file konfigurasi contoh.

### GitHub Actions

- Setiap push dan pull request menjalankan: compile, unit test, dan lint/detekt. PR tidak boleh merge selama CI merah.
- Pisahkan workflow: `ci.yml` untuk build+test, `release.yml` untuk rilis bertag. Jangan mencampur keduanya.
- Gunakan cache Gradle di CI untuk build yang cepat, dan kunci versi action yang digunakan (mis. `actions/checkout@v4`).
- Artefak build (APK/AAB) diunggah sebagai artefak workflow agar dapat diperiksa.
- Secret CI disimpan di secret GitHub Actions, tidak pernah ditulis di file workflow.

### Signing Android — aturan yang tidak boleh dilanggar

- **Keystore rilis harus STABIL**: satu keystore yang sama digunakan untuk setiap rilis sepanjang umur aplikasi. Simpan sebagai secret (base64) di CI: `KEYSTORE_PATH`/`KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`.
- **JANGAN PERNAH membuat keystore acak/ephemeral pada setiap build.** Keystore baru berarti tanda tangan berbeda, dan Android menolak update aplikasi yang terinstal dengan `INSTALL_FAILED_UPDATE_INCOMPATIBLE`. Pengguna terpaksa uninstall dan kehilangan datanya.
- **Workflow harus GAGAL KERAS jika secret signing hilang.** Jangan diam-diam kembali ke kunci debug atau membuat keystore pengganti. Rilis yang terlihat gagal lebih baik daripada rilis bertanda tangan salah yang dikirim ke pengguna.
- File keystore dan kata sandinya **tidak boleh ter-commit ke repo**, termasuk repo privat. Sekali ter-commit, anggap bocor dan buat keystore baru sebelum rilis pertama.
- Simpan cadangan keystore dan kata sandinya di tempat aman di luar repo (password manager). Kehilangan keystore berarti tidak akan pernah bisa merilis update untuk aplikasi yang sama lagi.
- Verifikasi tanda tangan APK yang dihasilkan CI sebelum rilis (mis. `apksigner verify --print-certs`) dan catat fingerprint-nya.
- Untuk Google Play, gunakan Play App Signing bila memungkinkan, tetapi upload key tetap harus stabil dan terlindungi.

### Versioning dan rilis

- `versionName` mengikuti semantic versioning yang mudah dibaca manusia (mis. `1.4.2`); naikkan patch untuk perbaikan bug, minor untuk fitur, major untuk perubahan besar.
- `versionCode` (Android) selalu naik secara monoton dan tidak pernah digunakan ulang, termasuk untuk rilis yang gagal.
- Setiap rilis dibuat dari tag Git (mis. `v1.4.2`) yang menunjuk commit yang sama yang dibangun CI. Jangan merilis dari working tree yang kotor.
- Rilis harus dapat direproduksi: commit yang sama + perintah yang sama menghasilkan artefak yang setara, tanpa langkah manual tersembunyi.
- Tulis changelog per rilis: apa yang berubah bagi pengguna, bukan daftar commit mentah.
- Jangan mengubah isi rilis yang sudah dikirim ke pengguna; perbaiki dengan rilis versi baru.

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
# SALAH: membuat keystore baru pada setiap build — update pengguna akan ditolak
- name: Create keystore
  run: |
    keytool -genkeypair -keystore release.jks -alias app \
      -storepass acak123 -keypass acak123 -dname "CN=App" -validity 10000
```

```yaml
# BENAR: keystore stabil dari secret, gagal keras jika secret hilang
- name: Set up signing from secrets
  env:
    KEYSTORE_BASE64: ${{ secrets.KEYSTORE_BASE64 }}
    KEYSTORE_PASSWORD: ${{ secrets.KEYSTORE_PASSWORD }}
    KEY_ALIAS: ${{ secrets.KEY_ALIAS }}
    KEY_PASSWORD: ${{ secrets.KEY_PASSWORD }}
  run: |
    if [ -z "$KEYSTORE_BASE64" ] || [ -z "$KEYSTORE_PASSWORD" ] \
       || [ -z "$KEY_ALIAS" ] || [ -z "$KEY_PASSWORD" ]; then
      echo "::error::Signing secrets are incomplete. Release cancelled."
      echo "Do not create an ephemeral keystore: updates will be rejected with INSTALL_FAILED_UPDATE_INCOMPATIBLE."
      exit 1
    fi
    echo "$KEYSTORE_BASE64" | base64 -d > "$RUNNER_TEMP/release.jks"
    echo "KEYSTORE_PATH=$RUNNER_TEMP/release.jks" >> "$GITHUB_ENV"
```

```kotlin
// BENAR: konfigurasi signing membaca dari environment, bukan hardcode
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
- [ ] Build rilis: minify aktif, log debug mati, tidak debuggable.
- [ ] Flavor hanya untuk varian produk nyata; tidak ada secret di repo.
- [ ] CI menjalankan compile + test + lint pada setiap push/PR dan memblokir merge selama merah.
- [ ] Keystore rilis stabil, disimpan sebagai secret CI, tidak ter-commit, dengan cadangan yang aman.
- [ ] Tidak ada pembuatan keystore ephemeral di workflow mana pun.
- [ ] Workflow rilis gagal keras jika secret signing hilang, alih-alih diam-diam menggunakan kunci debug.
- [ ] `versionCode` selalu naik; `versionName` adalah semver; rilis berasal dari tag Git dengan changelog.
- [ ] Tanda tangan artefak rilis diverifikasi sebelum dikirim ke pengguna.
- [ ] Pilihan adalah milik pengguna: pola proyek yang ada, konfigurasi tercatat di `.nyawit-skill/config.md`, atau ditanyakan, diputuskan, dan dicatat — bukan diputuskan sepihak.
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu dan menerima persetujuan.
