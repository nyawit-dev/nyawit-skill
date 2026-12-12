# 06 — Logging

Logging yang baik membuat bug di tangan pengguna dapat ditelusuri tanpa menebak-nebak. Modul ini mengatur pustaka logging per platform, level log, dan data yang tidak boleh dicatat sama sekali.

## Aturan

### Pilihan pengguna

Pustaka logging adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah menggunakan suatu pendekatan, ikuti pendekatan tersebut. Jangan pernah bermigrasi tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `logging: kermit|timber|slf4j|napier`, ikuti pilihan itu tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan pilihan di bawah ini beserta komprominya, tunggu keputusan pengguna, lalu catat keputusan tersebut di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Paling cocok untuk | Kompromi |
|---|---|---|
| **Kermit** | Kotlin Multiplatform dan kode bersama | Satu API untuk semua target; dependensi tambahan pada proyek Android/JVM murni |
| **Timber** | Aplikasi Android murni | Sederhana dan familier di Android; hanya untuk Android |
| **SLF4J** (+ Logback) | Server JVM (Ktor, Spring) | Ekosistem dan konfigurasi JVM standar; hanya untuk JVM |
| **Napier** | Proyek Kotlin Multiplatform yang lebih menyukai API-nya | Logging multiplatform yang ringan; ekosistem lebih kecil daripada Kermit |

Default jika pengguna menyerahkan keputusan: Kermit untuk kode multiplatform/bersama, SLF4J untuk server JVM, Timber untuk Android murni.

### Tanya sebelum menambahkan

- Sebelum menambahkan pustaka logging, layanan agregasi log atau pelaporan crash, atau tujuan log baru, berhenti dan tanya pengguna terlebih dahulu. Sebutkan secara persis apa yang akan ditambahkan, mengapa hal itu dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun atau menggunakan kembali yang sudah ada — dan biayanya (dependensi baru, pemeliharaan, dampak runtime atau migrasi, ketergantungan pada vendor, dan biaya uang bila relevan).
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan tersebut atau laporkan keterbatasan yang timbul secara jelas.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` berarti tanyakan setiap penambahan satu per satu, `balanced` berarti tanyakan sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang disebutkan dengan jelas — apa pun di luar paket yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar yang kaku: default-nya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` mengesampingkan default tersebut.

### Pilih pustaka berdasarkan platform

- Gunakan **Kermit** (`co.touchlab:kermit`) untuk Kotlin Multiplatform dan kode bersama. Satu API untuk Android, iOS, desktop, dan web.
- Gunakan **SLF4J + Logback** untuk server JVM (Ktor, Spring). Kode hanya bergantung pada API SLF4J, bukan implementasinya.
- Gunakan **Timber** hanya untuk aplikasi Android murni yang tidak berbagi kode. Pada proyek KMP, gunakan Kermit demi konsistensi.
- Jangan pernah menggunakan `println` untuk logging pada kode produksi. `println` tidak memiliki level, tidak dapat dimatikan, dan mengotori output.
- Jangan membuat abstraksi logging sendiri. Pustaka-pustaka di atas sudah memadai dan dikenal luas.

### Level log dan kapan menggunakannya

- **Verbose/Trace** — detail sangat halus untuk menelusuri alur langkah demi langkah. Hanya untuk debugging lokal, tidak pernah diaktifkan pada rilis.
- **Debug** — informasi pengembangan: nilai variabel, masuk/keluar fungsi penting, hasil kueri. Mati pada rilis.
- **Info** — peristiwa normal yang penting: aplikasi dimulai, login berhasil, pekerjaan selesai, server menerima konfigurasi. Aktif pada rilis, gunakan sehemat mungkin.
- **Warn** — kondisi tidak normal yang masih memungkinkan aplikasi berjalan: percobaan ulang jaringan, cache kosong, konfigurasi kembali ke default, penggunaan API yang sudah deprecated.
- **Error** — suatu operasi gagal dan memerlukan perhatian: exception yang tidak tertangani, penyimpanan data gagal, pembayaran gagal. Selalu sertakan exception-nya.
- Jika ragu antara debug dan info, pilih debug. Log rilis yang berisik sama buruknya dengan tidak ada log sama sekali.
- Satu peristiwa penting cukup dicatat dalam satu baris log. Jangan mencatat peristiwa yang sama di tiga lapisan.

### Larangan mutlak: data sensitif

- **Jangan pernah mencatat kata sandi**, dalam bentuk apa pun, termasuk yang sudah di-hash.
- **Jangan pernah mencatat token**: token akses, token refresh, API key, cookie sesi, header `Authorization`.
- **Jangan mencatat data pribadi pengguna**: email, nomor telepon, alamat, NIK, nomor kartu, isi pesan pribadi.
- **Jangan mencatat seluruh body request/response** pada rilis. Body dapat mengandung data sensitif di atas.
- Jika korelasi diperlukan, catat ID yang tidak sensitif (mis. `userId`, `orderId`, `requestId`), bukan datanya sendiri.
- Anggap log akan dibaca orang lain dan disimpan dalam waktu lama. Tulis hanya hal yang aman dibaca siapa pun di tim.

### Isi log yang berguna

- Setiap log error harus menyertakan exception agar stack trace tercatat, bukan hanya `e.message`.
- Berikan konteks: operasi apa, ID terkait, dan nilai kunci yang relevan. Kata "Gagal" saja tidak berguna.
- Gunakan tag/nama logger per kelas atau per fitur, bukan satu tag global untuk semuanya.
- Tulis pesan dalam satu bahasa yang konsisten per proyek (Bahasa Indonesia atau Inggris, pilih satu).
- Untuk server, gunakan structured logging (key-value/JSON) bila memungkinkan agar log mudah dicari dan difilter.
- Sertakan `requestId`/ID korelasi dalam log server agar satu request dapat ditelusuri dari awal sampai akhir.
- Jangan mencatat log di dalam loop panas tanpa batas; log dapat membanjiri disk dan memperlambat aplikasi.

### Konfigurasi rilis

- Matikan level verbose dan debug pada build rilis. Di Android, tanam tree Timber/Kermit yang hanya meneruskan info ke atas ketika `BuildConfig.DEBUG` bernilai false.
- Di server, atur level melalui konfigurasi/environment, bukan hardcode. Default produksi: `INFO`.
- Pastikan log error benar-benar sampai ke tempat yang dipantau (file, journald, atau layanan agregasi), bukan hilang begitu saja.
- Atur rotasi dan retensi file log di server agar disk tidak penuh.

## Contoh

```kotlin
// SALAH: println, tanpa level, membocorkan token
fun login(email: String, password: String) {
    println("login $email password=$password")
    val token = api.login(email, password)
    println("token=$token")
}

// BENAR: Kermit, level yang tepat, tanpa data sensitif
import co.touchlab.kermit.Logger

class AuthRepository(private val api: AuthApi) {
    private val log = Logger.withTag("AuthRepository")

    suspend fun login(email: String, password: String): Result<User> {
        log.d { "Starting login" }
        return runCatching { api.login(email, password) }
            .onSuccess { user -> log.i { "Login succeeded userId=${user.id}" } }
            .onFailure { e -> log.e(e) { "Login failed" } }
    }
}
```

```kotlin
// SALAH: error tanpa exception, tanpa konteks
try {
    repository.save(order)
} catch (e: Exception) {
    Timber.e("save failed")
}

// BENAR: exception dan konteks tercatat
try {
    repository.save(order)
} catch (e: Exception) {
    Timber.e(e, "Failed to save order orderId=%s item=%d", order.id, order.items.size)
    throw e
}
```

```kotlin
// BENAR: SLF4J di server, placeholder alih-alih penggabungan string
import org.slf4j.LoggerFactory

class OrderService {
    private val log = LoggerFactory.getLogger(OrderService::class.java)

    fun process(orderId: String) {
        log.info("Processing order orderId={}", orderId)
        log.debug("Order detail orderId={} status={}", orderId, "new")
    }
}
```

```kotlin
// BENAR: matikan log debug pada rilis Android (Timber)
class App : Application() {
    override fun onCreate() {
        super.onCreate()
        if (BuildConfig.DEBUG) {
            Timber.plant(Timber.DebugTree())
        } else {
            Timber.plant(CrashReportingTree()) // hanya warn/error
        }
    }
}
```

## Checklist

- [ ] Tidak ada `println` untuk logging pada kode produksi.
- [ ] Pustaka sesuai platform: Kermit (KMP), SLF4J/Logback (server JVM), Timber (Android murni).
- [ ] Level log tepat: debug untuk pengembangan, info sehemat mungkin, warn untuk anomali, error untuk kegagalan.
- [ ] Tidak ada kata sandi, token, API key, atau data pribadi dalam log mana pun.
- [ ] Setiap log error menyertakan exception dan konteks (operasi + ID terkait).
- [ ] Tag/logger per kelas atau fitur, bukan satu tag global.
- [ ] Log verbose/debug mati pada build rilis; level server diatur melalui konfigurasi.
- [ ] Log error rilis sampai ke tempat yang dipantau, dengan rotasi/retensi di server.
- [ ] Pilihan adalah milik pengguna: pola proyek yang ada, konfigurasi tercatat di `.nyawit-skill/config.md`, atau ditanyakan, diputuskan, dan dicatat — bukan diputuskan sepihak.
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu dan menerima persetujuan.
