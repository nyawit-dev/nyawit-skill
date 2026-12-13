# Platform — Desktop (Compose Desktop & JavaFX)

Aplikasi desktop Kotlin berjalan di Windows, macOS, dan Linux dari satu codebase. Modul ini mengatur pengelolaan window dan status, packaging dan distribusi native, integrasi OS, serta detail khusus desktop yang biasanya dilupakan model murah: pintasan keyboard, HiDPI, dan auto-update.

## Aturan

### Pilihan pengguna

Toolkit UI desktop adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah menggunakan suatu toolkit, ikuti toolkit tersebut. Jangan pernah bermigrasi tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `desktop-ui: compose|javafx`, ikuti tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Konsekuensi |
|---|---|---|
| **Compose Desktop** (`desktop-ui: compose`) | Aplikasi baru, UI bersama dengan Android/KMP, status deklaratif | Ekosistem lebih muda; sebagian widget native (rich text, web view) membutuhkan interop; runtime lebih besar |
| **JavaFX** (`desktop-ui: javafx`) | Set widget yang matang, tim FXML/CSS, formulir dan tabel yang padat data | Scene graph imperatif; kode UI terpisah dari mobile; TornadoFX adalah legacy — jangan memulai pekerjaan baru di atasnya |

Pilihan terkait yang dicatat dengan cara yang sama: distribusi (`distribution: jpackage|conveyor|store`), auto-update (`auto-update: conveyor|manual|none`), dan tema (Material 3, Jewel untuk tampilan IntelliJ, AtlantaFX untuk JavaFX). Lihat `docs/frameworks.md` untuk katalog pustaka.

Bawaan jika pengguna menyerahkan keputusan: Compose Desktop dengan Material 3, installer jpackage, dan pemeriksaan update manual.

### Tanya sebelum menambahkan

- Sebelum menambahkan fitur integrasi OS (ikon tray, hotkey global, autostart, asosiasi file), mesin auto-update, pipeline code signing/notarisasi, atau pustaka native, berhenti dan tanya pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan ditambahkan, mengapa dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun atau memakai ulang yang sudah ada — dan biayanya (dependensi baru, pemeliharaan per-OS, sertifikat signing dan biaya uang bila relevan).
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan itu atau laporkan keterbatasan yang dihasilkan dengan jelas.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, bawaan `balanced`): `strict` berarti tanya untuk setiap penambahan satu per satu, `balanced` berarti tanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang terdaftar dengan jelas — apa pun di luar paket yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: bawaannya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa bawaan tersebut.

### Window dan status

- Satu entry point `application { }` memiliki siklus hidup window; menutup window terakhir mengakhiri aplikasi kecuali mode tray dipilih secara eksplisit.
- Status window (ukuran, posisi, maximized) di-hoist dan disimpan, dipulihkan pada peluncuran berikutnya, dan dibatasi agar tetap di layar yang terlihat — window yang dipulihkan di luar layar adalah bug.
- Status UI berada di ViewModel/state holder di luar composable; composable menggambar status dan memancarkan peristiwa. Tidak ada logika bisnis di click handler.
- Pekerjaan panjang berjalan di dispatcher latar belakang dengan progres dan pembatalan di UI. Jangan pernah memblokir thread UI dengan IO file atau jaringan.
- Beberapa window/dokumen berbagi satu status aplikasi; menutup satu dokumen tidak boleh mematikan layanan bersama yang masih dipakai window lain.
- Prompt perubahan belum tersimpan saat menutup wajib ada untuk aplikasi bergaya dokumen; jangan pernah membuang pekerjaan pengguna secara diam-diam.

### Packaging dan distribusi native

- Package dengan distribusi native plugin Gradle Compose (jpackage): `.msi`/`.exe` di Windows, `.dmg`/`.pkg` di macOS, `.deb`/`.rpm` di Linux. Fat JAR polos bukanlah rilis desktop.
- Tetapkan nama package yang stabil, versi, set ikon per OS, dan `mainClass`. Uji installer yang sudah di-package di setiap OS target, bukan hanya `gradle run`.
- Distribusi macOS di luar App Store membutuhkan signing dan notarisasi; Windows membutuhkan signing Authenticode untuk menghindari peringatan SmartScreen. Keduanya membutuhkan biaya uang dan waktu — sampaikan hal ini sebelum menjanjikan tanggal rilis.
- **Conveyor** adalah alternatif populer ketika auto-update dan distribusi lintas platform dari satu konfigurasi penting; ini adalah alat berbayar/komersial untuk banyak penggunaan — itu keputusan pengguna, bukan bawaan.
- Auto-update adalah pilihan, bukan asumsi: `conveyor`, `manual` (periksa endpoint versi, tautkan ke unduhan), atau `none`. Jangan pernah mengunduh dan mengganti binary yang sedang berjalan secara diam-diam dengan kode buatan sendiri.
- Jaga JRE tetap terbundel (jpackage melakukan ini); jangan pernah mewajibkan pengguna menginstal Java.

### Integrasi OS

- Dialog buka/simpan file menggunakan dialog native (AWT `FileDialog` atau padanan toolkit), dimulai dari direktori terakhir yang digunakan.
- Ikon tray, notifikasi desktop, dan autostart adalah fitur opt-in dengan toggle pengaturan; aplikasi tray harus tetap bisa ditutup dari menu tray.
- Hormati konvensi OS: penempatan menu bar (menu aplikasi macOS vs di dalam window), pintasan standar (`Ctrl/Cmd+Q`, `Ctrl/Cmd+,` untuk pengaturan), mode gelap mengikuti tema sistem.
- Simpan data aplikasi di lokasi standar OS (`%APPDATA%`, `~/Library/Application Support`, `~/.config`), jangan pernah di samping executable atau di working directory.
- Perilaku single-instance: meluncurkan salinan kedua memfokuskan window yang sedang berjalan atau membuka file di dalamnya, kecuali multi-instance yang dipilih.

### Keyboard, HiDPI, dan aksesibilitas

- Setiap aksi utama memiliki pintasan keyboard, ditampilkan di menu/tooltip; navigasi keyboard penuh (urutan Tab, fokus terlihat) berfungsi tanpa mouse.
- Desain dalam satuan yang tidak bergantung pada kepadatan; uji pada penskalaan 100%, 150%, dan 200% serta di monitor kedua dengan penskalaan berbeda. Ikon bitmap dikirim dalam beberapa resolusi atau sebagai vektor.
- Teks berskala mengikuti pengaturan ukuran font OS; layout bergulir atau mengalir ulang alih-alih terpotong pada font besar.
- Ukuran window minimum ditetapkan agar layout tidak pernah runtuh ke status yang tidak dapat digunakan.

## Contoh

```kotlin
// SALAH: logika di click handler, thread UI terblokir, status window hilang
fun main() = application {
    Window(onCloseRequest = ::exitApplication) {
        Button(onClick = {
            val data = File("report.csv").readText() // memblokir UI, lokasi salah
            sendToServer(data)                        // jaringan di thread UI
        }) { Text("Send") }
    }
}

// BENAR: status di-hoist dan disimpan, pekerjaan di luar thread UI, dialog native
fun main() = application {
    val windowState = rememberWindowState(width = 1100.dp, height = 720.dp)
    val viewModel = remember { ReportViewModel() }
    Window(
        onCloseRequest = { if (viewModel.confirmClose()) exitApplication() },
        state = windowState,
        title = "Report Sender",
    ) {
        MenuBar {
            Menu("File") {
                Item("Open…", shortcut = KeyShortcut(Key.O, ctrl = true)) {
                    viewModel.openFile(pickFileNative())
                }
                Item("Quit", shortcut = KeyShortcut(Key.Q, ctrl = true)) {
                    if (viewModel.confirmClose()) exitApplication()
                }
            }
        }
        ReportScreen(viewModel) // menggambar status, memancarkan peristiwa; IO di viewModelScope
    }
}
```

```kotlin
// BENAR: distribusi native dikonfigurasi per OS, versi dari satu tempat
compose.desktop {
    application {
        mainClass = "com.example.MainKt"
        nativeDistributions {
            targetFormats(TargetFormat.Dmg, TargetFormat.Msi, TargetFormat.Deb)
            packageName = "ReportSender"
            packageVersion = "1.4.0"
            macOS { bundleID = "com.example.reportsender" }
            windows { menuGroup = "Report Sender" }
        }
    }
}
```

## Checklist

- [ ] Status window di-hoist, disimpan, dipulihkan di layar; pekerjaan belum tersimpan tidak pernah dibuang diam-diam.
- [ ] Tidak ada IO atau pekerjaan berat di thread UI; progres dan pembatalan terlihat.
- [ ] Installer native dibangun dan diuji per OS target; JRE terbundel; status signing/notarisasi dinyatakan dengan jujur.
- [ ] Strategi auto-update adalah pilihan yang tercatat (`conveyor|manual|none`), bukan penggantian diam-diam buatan sendiri.
- [ ] Dialog file native, direktori data standar OS, perilaku single-instance, tray/notifikasi hanya jika dipilih.
- [ ] Pintasan keyboard untuk aksi utama, navigasi keyboard penuh, diuji pada penskalaan 100/150/200%.
- [ ] Pilihan adalah pilihan pengguna: pola proyek yang sudah ada, konfigurasi yang tercatat di `.nyawit-skill/config.md`, atau ditanyakan, diputuskan, dan dicatat — bukan diputuskan secara sepihak.
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu dan menerima persetujuan.
