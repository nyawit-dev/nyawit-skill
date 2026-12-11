# Platform — Kotlin CLI dan Library

CLI dan library adalah produk yang dipakai orang lain dari terminal dan dari kode mereka. Modul ini mengatur struktur CLI yang sopan dan API library yang stabil.

## Aturan

### Struktur CLI

- Fungsi `main` tipis: parse argumen, panggil logika, tentukan exit code. Logika inti berada di kelas/fungsi yang bisa ditest tanpa menjalankan proses.
- Gunakan library parsing argumen yang matang (Clikt atau kotlinx-cli) untuk CLI yang tumbuh; parsing manual hanya untuk alat sekali pakai.
- Sediakan `--help` yang jelas untuk setiap perintah dan subperintah, dengan contoh pemakaian.
- Pisahkan output: hasil utama ke **stdout**, pesan diagnostik dan error ke **stderr**. Ini membuat CLI bisa di-pipe dengan benar.
- Dukung mode senyap/verbose (`--quiet`, `--verbose`) dan matikan warna saat output bukan terminal atau ada flag `--no-color`.

### Exit code dan error

- Exit code `0` hanya untuk sukses. Kegagalan memakai kode bukan nol yang konsisten: `1` untuk error umum, `2` untuk kesalahan pemakaian argumen.
- Pesan error untuk pengguna harus manusiawi: apa yang salah dan bagaimana memperbaikinya. Stack trace hanya muncul pada mode `--verbose`/debug.
- Validasi argumen di awal dan gagal cepat sebelum melakukan pekerjaan sebagian.
- Operasi yang mengubah data penting menyediakan `--dry-run` dan/atau konfirmasi, kecuali ada flag `--force` eksplisit.
- CLI tidak boleh menggantung tanpa kabar pada operasi lama: tampilkan progres atau status berkala.

### API publik library

- Aktifkan **explicit API mode** (`explicitApi()`) agar setiap deklarasi publik wajib menyatakan visibilitas dan tipe return secara eksplisit. API tidak bocor tanpa sengaja.
- Permukaan API sekecil mungkin: yang tidak perlu publik dibuat `internal` atau `private`.
- Ikuti semantic versioning secara ketat: perubahan yang merusak kompatibilitas menaikkan major; penambahan API menaikkan minor; bugfix menaikkan patch.
- Deprekasi sebelum menghapus: tandai `@Deprecated` dengan pesan dan penggantinya minimal satu rilis sebelum penghapusan.
- Hindari mengekspos tipe dari dependensi transitif di API publik; bungkus dengan tipe sendiri agar bebas mengganti implementasi.
- Fungsi publik memvalidasi argumen dan melempar exception yang terdokumentasi, bukan crash acak.

### Dokumentasi dan publikasi

- Setiap deklarasi publik punya **KDoc**: apa fungsinya, parameter, return, dan exception yang mungkin. Sertakan contoh singkat untuk API utama.
- README berisi: kegunaan, instalasi (koordinat Maven/Gradle), contoh pemakaian minimal yang benar-benar jalan, dan lisensi.
- Publikasikan ke Maven Central (atau GitHub Packages) dengan metadata lengkap: nama, deskripsi, lisensi, URL repo, dan artifact sources/javadoc.
- Tandatangani artifact rilis sesuai syarat Maven Central; kredensial publikasi disimpan sebagai secret CI, bukan di repo.
- Rilis dibuat dari tag Git lewat CI, sama seperti aplikasi: tidak ada unggahan manual dari laptop.
- Sediakan CHANGELOG yang mencatat perubahan per versi, terutama perubahan yang merusak.

### Pengujian

- Logika inti CLI ditest sebagai unit test biasa; parsing argumen dan exit code ditest terpisah.
- Library ditest dari sudut pandang pemakai: hanya API publik yang disentuh test integrasi.
- Uji kompatibilitas biner bila library dipakai luas (mis. binary-compatibility-validator) agar perubahan API tidak sengaja terdeteksi di CI.

## Contoh

```kotlin
// SALAH: semua di main, error dan hasil bercampur, exit code selalu 0
fun main(args: Array<String>) {
    val file = File(args[0]) // crash bila argumen kosong
    println("Memproses...")
    println(file.readText().uppercase())
}

// BENAR: main tipis, exit code jelas, error ke stderr
fun main(args: Array<String>) {
    exitProcess(run(args))
}

fun run(args: Array<String>): Int {
    if (args.isEmpty()) {
        System.err.println("Pemakaian: nyawit-upper <file>")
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
// BENAR: CLI dengan Clikt, help dan validasi bawaan
class UpperCommand : CliktCommand(name = "nyawit-upper") {
    private val file by argument(help = "File teks yang akan diubah")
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
// SALAH: API publik bocor tanpa tipe dan visibilitas jelas
fun hitungTotal(items: List<Int>) = items.sum() // tipe return implisit

// BENAR: explicit API mode, KDoc lengkap, validasi argumen
/**
 * Menghitung total harga seluruh item.
 *
 * @param items daftar harga per item, tidak boleh negatif.
 * @return jumlah seluruh harga.
 * @throws IllegalArgumentException bila ada harga negatif.
 */
public fun hitungTotal(items: List<Int>): Int {
    require(items.all { it >= 0 }) { "Harga tidak boleh negatif" }
    return items.sum()
}
```

```kotlin
// BENAR: explicit API mode diaktifkan di build library
kotlin {
    explicitApi()
}
```

## Checklist

- [ ] `main` tipis; logika inti terpisah dan bisa ditest.
- [ ] Parsing argumen memakai Clikt/kotlinx-cli; `--help` jelas dengan contoh.
- [ ] Hasil ke stdout, diagnostik/error ke stderr; warna bisa dimatikan.
- [ ] Exit code benar: 0 sukses, bukan nol untuk gagal, 2 untuk salah pakai.
- [ ] Pesan error manusiawi; stack trace hanya di mode verbose.
- [ ] Operasi berisiko punya `--dry-run`/konfirmasi.
- [ ] Library memakai explicit API mode; permukaan API minimal.
- [ ] Semantic versioning ketat; deprekasi sebelum penghapusan.
- [ ] KDoc lengkap untuk API publik; README dengan contoh yang jalan.
- [ ] Publikasi Maven dari CI bertag, artifact ditandatangani, CHANGELOG terawat.
