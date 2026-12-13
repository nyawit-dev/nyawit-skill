# Platform — IntelliJ / Android Studio Plugins

Plugin IDE berjalan di dalam editor orang lain, pada kode mereka, di bawah aturan threading yang ketat: bekukan UI atau rusak pohon PSI dan pengguna akan langsung meng-uninstall. Modul ini mengatur platform SDK, action dan tool window, akses PSI, threading read/write action, UI Jewel, plugin verifier, dan publishing ke marketplace.

## Aturan

### Pilihan pengguna

Toolkit UI plugin adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika plugin sudah menggunakan suatu toolkit, ikuti itu. Jangan pernah menulis ulang toolkit UI tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `plugin-ui: jewel|swing`, ikuti tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Konsekuensi |
|---|---|---|
| **Jewel** (`plugin-ui: jewel`) | Plugin baru, UI deklaratif gaya Compose yang selaras dengan tema IDE | Permukaan API lebih baru; sebagian komponen masih berkembang; runtime Compose di dalam plugin |
| **Swing** (`plugin-ui: swing`) | Plugin yang sudah ada, komponen custom yang kompleks, kematangan platform maksimum | UI imperatif yang bertele-tele; perawatan tema/mode gelap manual melalui komponen platform |

Bawaan jika pengguna menyerahkan keputusan: Jewel untuk plugin baru, pertahankan Swing di tempat yang sudah bekerja.

### Tanya sebelum menambahkan

- Sebelum menambahkan dependensi platform, registrasi extension point baru, tugas indexing latar belakang, telemetri, atau listing marketplace, berhenti dan tanya pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan ditambahkan, mengapa dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun atau memakai ulang yang sudah ada — dan biayanya (beban startup/indexing IDE pada setiap pengguna, permukaan kompatibilitas antarversi IDE, pemeliharaan, dan biaya uang bila relevan).
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan itu atau laporkan keterbatasan yang dihasilkan dengan jelas.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, bawaan `balanced`): `strict` berarti tanya untuk setiap penambahan satu per satu, `balanced` berarti tanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang terdaftar dengan jelas — apa pun di luar paket yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: bawaannya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa bawaan tersebut.

### Platform SDK dan struktur

- Bangun dengan **Gradle IntelliJ Platform Plugin**; deklarasikan `sinceBuild`/`untilBuild` dengan jujur dan targetkan IDE yang benar-benar Anda uji (IntelliJ IDEA, Android Studio) — Android Studio tertinggal dari versi platform IntelliJ.
- Daftarkan semuanya di `plugin.xml`: action, tool window, service, extension point. Tidak ada registrasi melalui efek samping atau trik refleksi.
- Utamakan service tingkat proyek daripada singleton tingkat aplikasi; dispose listener dan sumber daya dengan `Disposable` proyek. Listener yang bocor membuat proyek yang sudah ditutup tetap hidup.
- Jaga startup tetap ringan: service lazy, tidak ada pekerjaan berat di `postStartupActivity`, tidak ada kontribusi indexing kecuali fitur benar-benar membutuhkannya. Ukur dengan diagnostik startup IDE.

### Threading: read/write action

- Pembacaan PSI dan VFS terjadi di dalam **read action**; modifikasi di dalam **write action** (biasanya melalui `WriteCommandAction` agar undo bekerja). Jangan pernah menyentuh PSI dari thread latar belakang mentah.
- Jangan pernah memblokir EDT: tidak ada IO, jaringan, atau komputasi lama pada thread UI. Gunakan tugas latar belakang (`Task.Backgroundable`) atau coroutine dengan dispatcher platform, dan tampilkan progres dengan pembatalan.
- Read action dapat dibatalkan saat write sedang menunggu — tulis kode yang menoleransi restart (`ReadAction.nonBlocking(...).inSmartMode(project)` untuk pekerjaan yang bergantung pada index) alih-alih mengasumsikan satu lintasan tanpa gangguan.
- Periksa `DumbService.isDumb(project)` sebelum menggunakan index; selama indexing, turunkan kualitas dengan anggun atau tunggu smart mode.

### PSI dan manipulasi kode

- Bekerjalah dengan elemen PSI, bukan offset teks dan regex, kapan pun bahasa memiliki dukungan PSI. Bedah teks rusak pada komentar, string, dan pemformatan.
- Hasilkan kode melalui factory elemen PSI agar import, pemformatan, dan referensi tetap benar; jalankan formatter platform pada kode yang dihasilkan.
- Intention, inspection, dan quick fix mengikuti konvensi platform: inspection lokal cepat dan bebas efek samping, quick fix dapat di-undo, dan keduanya memiliki data uji dengan file before/after.
- Jangan pernah memodifikasi file yang tidak diminta pengguna; refactoring yang menyentuh file tambahan harus menyatakannya dalam preview/dialog-nya.

### UI: action dan tool window

- Action mendeklarasikan tempat, ikon, dan pengaktifannya dengan jujur: `update()` murah, sering berjalan, dan tidak pernah melakukan IO atau penelusuran PSI.
- Tool window dibuat secara lazy saat pertama dibuka, memulihkan statusnya, dan menghormati tema IDE (tema Jewel atau komponen Swing platform — tidak ada warna yang ditulis langsung yang rusak dalam mode gelap).
- Hormati konvensi UX platform: pintasan keyboard tidak bentrok dengan bawaan, dialog modal hanya bila memang harus, notifikasi menggunakan sistem notifikasi alih-alih popup.
- Semua string yang terlihat pengguna melalui message bundle untuk lokalisasi.

### Verifikasi dan publishing

- Jalankan **Plugin Verifier** terhadap versi IDE yang Anda klaim didukung sebelum setiap rilis; perbaiki masalah kompatibilitas alih-alih mempersempit `untilBuild` secara diam-diam.
- Uji dengan framework uji platform (`BasePlatformTestCase`): transformasi PSI dengan data uji before/after, action melalui `myFixture`, inspection dengan assertion highlighting.
- Terbitkan ke JetBrains Marketplace dengan metadata lengkap: deskripsi, catatan perubahan, screenshot, dan kontak dukungan. Tanda tangani plugin bila marketplace mewajibkannya.
- Kompatibilitas versi adalah janji: memperluas dukungan `sinceBuild` berarti menguji di sana, bukan sekadar mengedit `plugin.xml`.

## Contoh

```kotlin
// SALAH: PSI disentuh pada thread latar belakang, EDT terblokir, tidak ada undo
class BadAction : AnAction() {
    override fun actionPerformed(e: AnActionEvent) {
        val file = e.getData(CommonDataKeys.PSI_FILE) ?: return
        Thread {
            file.classes.forEach { it.name = "Renamed" } // PSI di luar thread, tidak ada write action
        }.start()
        Thread.sleep(5_000) // EDT membeku
    }
}

// BENAR: baca di bawah read action, modifikasi di bawah WriteCommandAction (dapat di-undo)
class RenameAction : AnAction() {
    override fun actionPerformed(e: AnActionEvent) {
        val project = e.project ?: return
        val file = e.getData(CommonDataKeys.PSI_FILE) ?: return
        val targets = ReadAction.compute<List<PsiClass>, RuntimeException> {
            file.classes.filter { it.name?.endsWith("Impl") == true }
        }
        WriteCommandAction.runWriteCommandAction(project, "Rename Impl classes", null, {
            targets.forEach { it.name = it.name!!.removeSuffix("Impl") }
        })
    }

    override fun update(e: AnActionEvent) {
        // murah: tidak ada IO, tidak ada penelusuran PSI
        e.presentation.isEnabledAndVisible = e.project != null
    }
}
```

```kotlin
// SALAH: pekerjaan berat dan akses index selama dumb mode, pada EDT
fun refresh(project: Project) {
    val all = FilenameIndex.getAllFilesByExt(project, "kt") // index mungkin belum ada
    all.forEach { analyze(it) }                              // loop lama pada EDT
}

// BENAR: read action non-blocking, smart mode, dapat dibatalkan, di luar EDT
fun refresh(project: Project, scope: CoroutineScope) {
    scope.launch {
        val results = ReadAction.nonBlocking<List<Analysis>> {
            FilenameIndex.getAllFilesByExt(project, "kt").map { analyze(it) }
        }.inSmartMode(project)
            .expireWith(project)
            .executeSynchronously()
        withContext(Dispatchers.EDT) { toolWindow.show(results) }
    }
}
```

```kotlin
// BENAR: tool window lazy dengan UI Jewel, bertema IDE
class ReportToolWindowFactory : ToolWindowFactory {
    override fun createToolWindowContent(project: Project, toolWindow: ToolWindow) {
        val content = ContentFactory.getInstance().createContent(
            JewelComposePanel {
                ReportView(viewModel = project.service<ReportViewModel>())
            },
            null, false
        )
        toolWindow.contentManager.addContent(content)
    }
}
```

## Checklist

- [ ] Dibangun dengan Gradle IntelliJ Platform Plugin; `sinceBuild`/`untilBuild` selaras dengan IDE yang benar-benar diuji, termasuk ketertinggalan Android Studio.
- [ ] Semuanya terdaftar di `plugin.xml`; service tercakup proyek dan di-dispose dengan benar.
- [ ] Startup ringan: service lazy, tidak ada `postStartupActivity` yang berat, tidak ada indexing yang tidak dibutuhkan.
- [ ] Pembacaan PSI/VFS berjalan dalam read action, modifikasi dalam `WriteCommandAction`; tidak ada yang memblokir EDT.
- [ ] Pekerjaan yang bergantung pada index menghormati dumb mode dan menoleransi pembatalan/restart read action.
- [ ] Perubahan kode melalui PSI (bukan bedah teks), terformat, dapat di-undo, dan tercakup pada apa yang diminta pengguna.
- [ ] `update()` action murah; tool window lazy, menyimpan status, dan benar secara tema dalam mode terang dan gelap.
- [ ] Test platform mencakup transformasi PSI dan inspection dengan data uji before/after.
- [ ] Plugin Verifier lulus terhadap setiap versi IDE yang diklaim sebelum rilis; metadata marketplace lengkap.
- [ ] Pilihan adalah pilihan pengguna: pola proyek yang sudah ada, konfigurasi yang tercatat di `.nyawit-skill/config.md`, atau ditanyakan, diputuskan, dan dicatat — bukan diputuskan secara sepihak.
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu dan menerima persetujuan.
