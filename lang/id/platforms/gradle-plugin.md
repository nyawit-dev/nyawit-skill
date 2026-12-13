# Platform — Gradle Plugins & Build Logic

Plugin Gradle adalah kode yang berjalan di dalam build setiap consumer: plugin yang lambat atau eager membebani setiap build, dan perubahan yang breaking merusak build yang tidak akan pernah Anda lihat. Modul ini mengatur convention plugin, konfigurasi lazy, penghindaran task, functional test TestKit, publishing, dan kompatibilitas antarversi.

## Aturan

### Pilihan pengguna

Tempat plugin diterbitkan adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah menerbitkan di suatu tempat atau hanya logika build internal, ikuti itu. Jangan pernah mengubah target publishing tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `plugin-publishing: gradle-portal|maven|internal`, ikuti tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Konsekuensi |
|---|---|---|
| **Gradle Plugin Portal** (`plugin-publishing: gradle-portal`) | Plugin publik yang dapat diterapkan siapa pun berdasarkan ID | Review portal dan persyaratan metadata; API publik menjadi komitmen kompatibilitas |
| **Repositori Maven** (`plugin-publishing: maven`) | Library yang juga mengirim plugin, repo privat/enterprise | Consumer membutuhkan wiring repositori + classpath; tidak ada kemudahan ditemukan di portal |
| **Hanya internal** (`plugin-publishing: internal`) | Convention plugin di `buildSrc`/`build-logic` untuk satu build | Beban publishing nol; tidak dapat dipakai ulang di luar build tanpa ekstraksi |

Bawaan jika pengguna menyerahkan keputusan: convention plugin internal untuk logika build satu proyek; Plugin Portal hanya bila plugin benar-benar dimaksudkan untuk build orang lain.

### Tanya sebelum menambahkan

- Sebelum menambahkan dependensi plugin, task baru yang berjalan di build consumer, target publishing, atau kenaikan versi minimum Gradle, berhenti dan tanya pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan ditambahkan, mengapa dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun atau memakai ulang yang sudah ada — dan biayanya (beban waktu build pada setiap consumer, permukaan kompatibilitas, pemeliharaan, dan biaya uang bila relevan).
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan itu atau laporkan keterbatasan yang dihasilkan dengan jelas.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, bawaan `balanced`): `strict` berarti tanya untuk setiap penambahan satu per satu, `balanced` berarti tanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang terdaftar dengan jelas — apa pun di luar paket yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: bawaannya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa bawaan tersebut.

### Convention plugin dan struktur

- Ekstrak logika build yang berulang ke **convention plugin** (precompiled script plugin di `build-logic` atau binary plugin), satu untuk setiap perhatian (`android-app`, `kotlin-library`, `publishing`), alih-alih blok `build.gradle.kts` hasil salin-tempel.
- Convention plugin menerapkan dan mengonfigurasi plugin lain; ia tidak menyembunyikan perilaku yang mengejutkan. Jika consumer tidak dapat memprediksi apa yang dilakukannya dari nama dan dokumentasinya, plugin itu melakukan terlalu banyak.
- Jaga API publik plugin tetap kecil: satu extension dengan properti bernama baik lebih baik daripada belasan task dan properti yang hubungannya longgar.
- Versi berada di version catalog, tidak ditulis langsung di dalam plugin, agar consumer dapat menimpanya.

### Konfigurasi lazy dan penghindaran task

- Konfigurasikan secara lazy: gunakan `tasks.register`, `configureEach`, dan provider (`Property`, `Provider`, `layout`) — tidak pernah `tasks.create`, `all {}`, atau realisasi eager atas konfigurasi dan source set.
- Jangan pernah me-resolve dependensi, membaca file, atau menjalankan proses selama fase konfigurasi. Pekerjaan termasuk dalam aksi task; konfigurasi hanya menghubungkan input dan output.
- Deklarasikan input dan output task dengan tepat (`@Input`, `@InputFile`, `@OutputDirectory`, `@CacheableTask` bila jujur) agar pemeriksaan up-to-date dan build cache benar-benar bekerja.
- Hindari `afterEvaluate` dan konfigurasi lintas proyek (`allprojects {}`, `subprojects {}`); bereaksilah terhadap plugin dengan `plugins.withId` dan hubungkan dengan provider sebagai gantinya.
- Dukung configuration cache: tidak ada referensi ke `Project` saat eksekusi, tidak ada system property yang dibaca di dalam task tanpa mendeklarasikannya sebagai input. Uji dengan `--configuration-cache` diaktifkan.

### Kompatibilitas

- Nyatakan versi minimum Gradle yang didukung dan uji terhadapnya serta rilis saat ini; jangan gunakan API yang lebih baru dari minimum yang dinyatakan.
- Perlakukan ID plugin, properti extension, dan nama task sebagai API publik: mengganti nama atau menghapusnya adalah perubahan breaking yang membutuhkan kenaikan major version dan catatan migrasi.
- Compile terhadap Gradle API (`gradleApi()`), bukan internal distribusi tertentu; hindari API incubating kecuali fitur benar-benar membutuhkannya, dan nyatakan demikian di dokumentasi.
- Plugin tidak boleh menggagalkan atau memperlambat build yang tidak menggunakan fiturnya: tidak ada pekerjaan eager untuk consumer yang hanya menerapkannya secara transitif.

### Pengujian

- Unit-test logika murni (parsing versi, transformasi file) sebagai Kotlin biasa.
- Functional-test plugin dengan **Gradle TestKit**: hasilkan proyek sementara, terapkan plugin, jalankan build, periksa file output dan hasil task — termasuk kasus kegagalan dan run kedua yang inkremental.
- Uji matriks yang penting: Gradle minimum dan saat ini, configuration cache aktif, dan consumer yang menimpa bawaan Anda.
- Perubahan plugin tanpa test TestKit yang akan menangkap perilaku lama belumlah selesai.

### Publishing

- Terbitkan dengan plugin `com.gradle.plugin-publish` (Portal) atau `maven-publish` (Maven), dengan metadata lengkap: deskripsi, tag, website, URL VCS, dan README dengan contoh apply/penggunaan.
- Tanda tangani rilis bila target mendukungnya; jangan pernah menerbitkan dari working tree yang kotor atau build yang hanya ada lokal.
- Entri changelog menyebutkan perubahan breaking dan kenaikan versi minimum secara eksplisit; consumer mem-pin versi plugin dan membacanya sebelum upgrade.

## Contoh

```kotlin
// SALAH: pembuatan task eager, pekerjaan saat konfigurasi, Project ditangkap
class BadPlugin : Plugin<Project> {
    override fun apply(project: Project) {
        val version = File(project.rootDir, "version.txt").readText() // IO saat konfigurasi
        project.tasks.create("generateVersion") {                     // eager
            doLast { File(project.buildDir, "version.txt").writeText(version) }
        }
        project.allprojects { /* konfigurasi lintas proyek */ }
    }
}

// BENAR: registrasi lazy, input/output terdeklarasi, hanya provider
abstract class GenerateVersionTask : DefaultTask() {
    @get:Input abstract val version: Property<String>
    @get:OutputFile abstract val outputFile: RegularFileProperty

    @TaskAction fun generate() = outputFile.get().asFile.writeText(version.get())
}

class VersionPlugin : Plugin<Project> {
    override fun apply(project: Project) {
        val extension = project.extensions.create<VersionExtension>("versionInfo")
        project.tasks.register<GenerateVersionTask>("generateVersion") {
            version.convention(extension.version) // wiring provider, tidak ada pembacaan eager
            outputFile.convention(project.layout.buildDirectory.file("version.txt"))
        }
    }
}
```

```kotlin
// SALAH: bereaksi dengan afterEvaluate dan merealisasikan semuanya
project.afterEvaluate {
    project.tasks.withType<Test>().all { useJUnitPlatform() }
}

// BENAR: konfigurasi lazy yang hanya menyentuh task saat direalisasikan
project.tasks.withType<Test>().configureEach {
    useJUnitPlatform()
    testLogging { events("failed") }
}
project.plugins.withId("org.jetbrains.kotlin.jvm") {
    // hubungkan bawaan khusus Kotlin hanya saat plugin Kotlin hadir
}
```

```kotlin
// BENAR: functional test TestKit, termasuk run kedua yang inkremental
@Test fun `generates version file and is up-to-date on rerun`() {
    val projectDir = createTempProject(
        """
        plugins { id("com.example.version") }
        versionInfo { version.set("1.2.3") }
        """.trimIndent()
    )
    val first = GradleRunner.create()
        .withProjectDir(projectDir)
        .withPluginClasspath()
        .withArguments("generateVersion", "--configuration-cache")
        .build()
    assertEquals(TaskOutcome.SUCCESS, first.task(":generateVersion")?.outcome)
    assertEquals("1.2.3", projectDir.resolve("build/version.txt").readText())

    val second = GradleRunner.create()
        .withProjectDir(projectDir)
        .withPluginClasspath()
        .withArguments("generateVersion", "--configuration-cache")
        .build()
    assertEquals(TaskOutcome.UP_TO_DATE, second.task(":generateVersion")?.outcome)
}
```

## Checklist

- [ ] Logika build yang berulang berada di convention plugin, satu perhatian untuk masing-masing, dengan perilaku yang dapat diprediksi.
- [ ] Konfigurasi bersifat lazy: `register`/`configureEach`/provider; tidak ada `create`, `all {}`, `afterEvaluate`, atau konfigurasi lintas proyek.
- [ ] Tidak ada IO, resolusi dependensi, atau eksekusi proses selama fase konfigurasi.
- [ ] Input/output task terdeklarasi; pemeriksaan up-to-date, build cache, dan configuration cache bekerja dan teruji.
- [ ] Versi minimum Gradle dinyatakan dan diuji bersama rilis saat ini.
- [ ] ID plugin, extension, dan nama task diperlakukan sebagai API publik; perubahan breaking menaikkan major version dengan catatan migrasi.
- [ ] Functional test TestKit mencakup kasus berhasil, gagal, override, dan rerun inkremental.
- [ ] Metadata publishing lengkap (deskripsi, tag, website, VCS, contoh README) untuk target yang dipilih.
- [ ] Pilihan adalah pilihan pengguna: pola proyek yang sudah ada, konfigurasi yang tercatat di `.nyawit-skill/config.md`, atau ditanyakan, diputuskan, dan dicatat — bukan diputuskan secara sepihak.
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu dan menerima persetujuan.
