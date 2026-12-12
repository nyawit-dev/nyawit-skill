# Platform — CLI dan Library Kotlin

CLI dan library adalah produk yang digunakan orang lain dari terminal dan dari kode mereka. Modul ini mengatur struktur CLI yang berperilaku baik dan API library yang stabil.

## Aturan

### Pilihan pengguna

Framework CLI dan target publikasi adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah menggunakan suatu pendekatan, ikuti pendekatan tersebut. Jangan pernah bermigrasi tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `cli-framework: clikt|manual` dan/atau `publishing: maven-central|github-packages|private|none`, ikuti pilihan tersebut tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta trade-off-nya, tunggu keputusan pengguna, lalu catat keputusan tersebut di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Trade-off |
|---|---|---|
| **Clikt** | CLI yang akan berkembang dengan subcommand/opsi | Parsing, bantuan, dan completion yang matang; satu dependensi tambahan |
| **Parsing manual** | Tool kecil, sekali pakai, atau tanpa dependensi | Tanpa dependensi; bantuan/error/validasi dibuat sendiri |
| **Maven Central** | Library publik untuk seluruh ekosistem | Jangkauan maksimum; persyaratan penandatanganan rilis dan namespace |
| **GitHub Packages** | Library yang dibagikan dalam tim berbasis GitHub | Mudah dengan GitHub Actions; konsumen memerlukan autentikasi GitHub |
| **Repositori privat** | Library internal/perusahaan | Kontrol akses; infrastruktur yang harus dijalankan atau dibayar |
| **Tanpa publikasi** (`publishing: none`) | Aplikasi/CLI yang didistribusikan hanya sebagai binary | Tidak ada yang perlu dipelihara; tidak ada penggunaan ulang sebagai library |

Default jika pengguna menyerahkan keputusan: Clikt untuk CLI yang berkembang; tanyakan target publikasi alih-alih berasumsi, dengan default Maven Central hanya untuk library yang benar-benar publik.

### Tanya sebelum menambahkan

- Sebelum menambahkan dependensi CLI, target publikasi, atau permukaan API publik baru, berhenti dan tanya pengguna terlebih dahulu. Sebutkan secara persis apa yang akan ditambahkan, mengapa dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun atau menggunakan kembali yang sudah ada — dan biayanya (dependensi baru, pemeliharaan, dampak runtime atau migrasi, lock-in, dan biaya uang jika relevan).
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan atas penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan tersebut atau laporkan dengan jelas keterbatasan yang dihasilkan.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` berarti tanyakan setiap penambahan secara individual, `balanced` berarti tanyakan sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup bundel yang tercantum dengan jelas — apa pun di luar bundel yang disetujui tersebut tetap memerlukan pertanyaan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: default-nya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa default tersebut.

### Struktur CLI

- Jaga fungsi `main` tetap tipis: parse argumen, panggil logika, tentukan exit code. Logika inti berada di class/fungsi yang dapat diuji tanpa menjalankan proses.
- Gunakan library parsing argumen yang matang (Clikt atau kotlinx-cli) untuk CLI yang berkembang; parsing manual hanya untuk tool sekali pakai.
- Sediakan `--help` yang jelas untuk setiap command dan subcommand, beserta contoh penggunaan.
- Pisahkan output: hasil utama ke **stdout**, pesan diagnostik dan error ke **stderr**. Hal ini memungkinkan CLI di-pipe dengan benar.
- Dukung mode quiet/verbose (`--quiet`, `--verbose`) dan nonaktifkan warna ketika output bukan terminal atau `--no-color` diberikan.

### Exit code dan error

- Exit code `0` hanya untuk keberhasilan. Kegagalan menggunakan kode non-nol yang konsisten: `1` untuk error umum, `2` untuk error penggunaan argumen.
- Pesan error untuk pengguna harus manusiawi: apa yang salah dan bagaimana memperbaikinya. Stack trace hanya muncul dalam mode `--verbose`/debug.
- Validasi argumen di awal dan gagal dengan cepat sebelum melakukan pekerjaan sebagian.
- Operasi yang mengubah data penting menyediakan `--dry-run` dan/atau konfirmasi, kecuali flag `--force` eksplisit diberikan.
- CLI tidak boleh menggantung diam-diam pada operasi yang lama: tampilkan progres atau status berkala.

### API library publik

- Aktifkan **mode explicit API** (`explicitApi()`) agar setiap deklarasi publik harus menyatakan visibilitas dan tipe return-nya secara eksplisit. API tidak bocor secara tidak sengaja.
- Jaga permukaan API sekecil mungkin: apa pun yang tidak perlu publik adalah `internal` atau `private`.
- Ikuti semantic versioning secara ketat: breaking change menaikkan major; penambahan API menaikkan minor; perbaikan bug menaikkan patch.
- Lakukan deprecation sebelum menghapus: tandai dengan `@Deprecated`, beserta pesan dan penggantinya, setidaknya satu rilis sebelum penghapusan.
- Hindari mengekspos tipe dari dependensi transitif dalam API publik; bungkus tipe tersebut dalam tipe Anda sendiri agar Anda bebas mengubah implementasinya.
- Fungsi publik memvalidasi argumen dan melempar exception yang terdokumentasi, bukan crash acak.

### Dokumentasi dan publikasi

- Setiap deklarasi publik memiliki **KDoc**: apa fungsinya, parameter, nilai return, dan exception yang mungkin terjadi. Sertakan contoh singkat untuk API utama.
- README berisi: tujuan, instalasi (koordinat Maven/Gradle), contoh penggunaan minimal yang benar-benar berjalan, dan lisensi.
- Publikasikan ke Maven Central (atau GitHub Packages) dengan metadata lengkap: nama, deskripsi, lisensi, URL repo, dan artefak sources/javadoc.
- Tandatangani artefak rilis sebagaimana diwajibkan Maven Central; kredensial publikasi disimpan sebagai secret CI, bukan di repo.
- Rilis dibuat dari tag Git melalui CI, sama seperti aplikasi: tidak ada unggahan manual dari laptop.
- Sediakan CHANGELOG yang mencatat perubahan per versi, terutama breaking change.

### Pengujian

- Logika inti CLI diuji sebagai unit test biasa; parsing argumen dan exit code diuji secara terpisah.
- Library diuji dari sudut pandang pengguna: integration test hanya menyentuh API publik.
- Periksa kompatibilitas binary ketika library banyak digunakan (mis. binary-compatibility-validator) agar perubahan API yang tidak disengaja tertangkap di CI.

## Contoh

```kotlin
// SALAH: semuanya di main, error dan hasil tercampur, exit code selalu 0
fun main(args: Array<String>) {
    val file = File(args[0]) // crash ketika argumen kosong
    println("Memproses...")
    println(file.readText().uppercase())
}

// BENAR: main tipis, exit code jelas, error ke stderr
fun main(args: Array<String>) {
    exitProcess(run(args))
}

fun run(args: Array<String>): Int {
    if (args.isEmpty()) {
        System.err.println("Penggunaan: nyawit-upper <file>")
        return 2
    }
    val file = File(args[0])
    if (!file.isFile) {
        System.err.println("File tidak ditemukan: ${file.path}")
        return 1
    }
    println(file.readText().uppercase())
    return 0
}
```

```kotlin
// BENAR: CLI dengan Clikt, bantuan dan validasi bawaan
class UpperCommand : CliktCommand(name = "nyawit-upper") {
    private val file by argument(help = "File teks yang akan ditransformasikan")
        .file(mustExist = true, canBeDir = false)
    private val verbose by option("--verbose").flag()

    override fun run() {
        if (verbose) echo("Memproses ${file.path}", err = true)
        echo(file.readText().uppercase())
    }
}

fun main(args: Array<String>) = UpperCommand().main(args)
```

```kotlin
// SALAH: API publik bocor tanpa tipe dan visibilitas yang jelas
fun hitungTotal(items: List<Int>) = items.sum() // tipe return implisit

// BENAR: mode explicit API, KDoc lengkap, validasi argumen
/**
 * Menghitung total harga semua item.
 *
 * @param items harga setiap item; tidak boleh negatif.
 * @return jumlah semua harga.
 * @throws IllegalArgumentException jika ada harga yang negatif.
 */
public fun hitungTotal(items: List<Int>): Int {
    require(items.all { it >= 0 }) { "Harga tidak boleh negatif" }
    return items.sum()
}
```

```kotlin
// BENAR: mode explicit API diaktifkan dalam build library
kotlin {
    explicitApi()
}
```

## Checklist

- [ ] `main` tipis; logika inti terpisah dan dapat diuji.
- [ ] Parsing argumen menggunakan Clikt/kotlinx-cli; `--help` jelas beserta contoh.
- [ ] Hasil ke stdout, diagnostik/error ke stderr; warna dapat dinonaktifkan.
- [ ] Exit code benar: 0 untuk keberhasilan, non-nol untuk kegagalan, 2 untuk error penggunaan.
- [ ] Pesan error manusiawi; stack trace hanya muncul dalam mode verbose.
- [ ] Operasi berisiko memiliki `--dry-run`/konfirmasi.
- [ ] Library menggunakan mode explicit API; permukaan API minimal.
- [ ] Semantic versioning ketat; deprecation mendahului penghapusan.
- [ ] KDoc lengkap untuk API publik; README memiliki contoh yang berfungsi.
- [ ] Publikasi Maven berjalan dari CI bertag, artefak ditandatangani, CHANGELOG dipelihara.
- [ ] Pilihan adalah milik pengguna: pola proyek yang ada, config yang tercatat di `.nyawit-skill/config.md`, atau ditanyakan, diputuskan, dan dicatat — bukan diputuskan sepihak.
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu dan menerima persetujuan.
