# 06 — Logging

Logging yang baik membuat bug di tangan pengguna bisa dilacak tanpa menebak. Modul ini mengatur library logging per platform, level log, dan batas data yang tidak boleh pernah dicatat.

## Aturan

### Pilih library sesuai platform

- Gunakan **Kermit** (`co.touchlab:kermit`) untuk kode Kotlin Multiplatform dan kode bersama. Satu API untuk Android, iOS, desktop, dan web.
- Gunakan **SLF4J + Logback** untuk server JVM (Ktor, Spring). Kode hanya bergantung pada API SLF4J, bukan implementasinya.
- Gunakan **Timber** hanya untuk aplikasi Android murni yang tidak berbagi kode. Di project KMP, pakai Kermit agar konsisten.
- Jangan pernah memakai `println` untuk logging di kode produksi. `println` tidak punya level, tidak bisa dimatikan, dan mengotori output.
- Jangan membuat abstraksi logging sendiri. Library di atas sudah cukup dan dikenal luas.

### Level log dan kapan memakainya

- **Verbose/Trace** — detail sangat halus untuk menelusuri alur langkah demi langkah. Hanya untuk debugging lokal, tidak pernah aktif di rilis.
- **Debug** — informasi pengembangan: nilai variabel, masuk/keluar fungsi penting, hasil query. Mati di rilis.
- **Info** — peristiwa normal yang penting: aplikasi mulai, login berhasil, job selesai, server menerima konfigurasi. Aktif di rilis, jumlahnya hemat.
- **Warn** — keadaan tidak normal tetapi aplikasi masih bisa jalan: retry jaringan, cache kosong, konfigurasi memakai nilai default, API deprecated dipakai.
- **Error** — operasi gagal dan butuh perhatian: exception tidak tertangani, gagal menyimpan data, pembayaran gagal. Selalu sertakan exception-nya.
- Jika ragu antara debug dan info, pilih debug. Log rilis yang berisik sama buruknya dengan tidak ada log.
- Satu peristiwa penting cukup satu baris log. Jangan mencatat peristiwa yang sama di tiga lapisan.

### Larangan mutlak: data sensitif

- **Jangan pernah mencatat password**, dalam bentuk apa pun, termasuk yang sudah di-hash.
- **Jangan pernah mencatat token**: access token, refresh token, API key, session cookie, header `Authorization`.
- **Jangan mencatat data pribadi pengguna**: email, nomor telepon, alamat, NIK, nomor kartu, isi pesan pribadi.
- **Jangan mencatat seluruh request/response body** di rilis. Body bisa berisi data sensitif di atas.
- Jika butuh korelasi, catat ID yang tidak sensitif (mis. `userId`, `orderId`, `requestId`), bukan datanya.
- Anggap log akan dibaca orang lain dan tersimpan lama. Tulis hanya yang aman dibaca siapa pun di tim.

### Isi log yang berguna

- Setiap log error wajib menyertakan exception agar stack trace tercatat, bukan hanya `e.message`.
- Beri konteks: operasi apa, ID terkait, dan nilai kunci yang relevan. "Gagal" saja tidak berguna.
- Gunakan tag/nama logger per kelas atau per fitur, bukan satu tag global untuk semua.
- Tulis pesan dalam bahasa yang konsisten di satu project (Indonesia atau Inggris, pilih satu).
- Untuk server, gunakan log terstruktur (key-value/JSON) bila memungkinkan agar mudah dicari dan difilter.
- Sertakan `requestId`/correlation ID pada log server agar satu request bisa ditelusuri dari awal sampai akhir.
- Jangan mencatat di dalam loop panas (hot loop) tanpa batas; log bisa membanjiri disk dan memperlambat aplikasi.

### Konfigurasi rilis

- Matikan level verbose dan debug di build rilis. Di Android, tanam tree Timber/Kermit yang hanya meneruskan info ke atas saat `BuildConfig.DEBUG` false.
- Di server, atur level lewat konfigurasi/environment, bukan hardcode. Default produksi: `INFO`.
- Pastikan log error benar-benar sampai ke tempat yang dipantau (file, journald, atau layanan agregasi), bukan hilang.
- Atur rotasi dan retensi log file di server agar disk tidak penuh.

## Contoh

```kotlin
// SALAH: println, tanpa level, membocorkan token
fun login(email: String, password: String) {
    println("login $email password=$password")
    val token = api.login(email, password)
    println("token=$token")
}

// BENAR: Kermit, level tepat, tanpa data sensitif
import co.touchlab.kermit.Logger

class AuthRepository(private val api: AuthApi) {
    private val log = Logger.withTag("AuthRepository")

    suspend fun login(email: String, password: String): Result<User> {
        log.d { "Memulai login" }
        return runCatching { api.login(email, password) }
            .onSuccess { user -> log.i { "Login berhasil userId=${user.id}" } }
            .onFailure { e -> log.e(e) { "Login gagal" } }
    }
}
```

```kotlin
// SALAH: error tanpa exception, tanpa konteks
try {
    repository.save(order)
} catch (e: Exception) {
    Timber.e("gagal simpan")
}

// BENAR: exception dan konteks ikut tercatat
try {
    repository.save(order)
} catch (e: Exception) {
    Timber.e(e, "Gagal menyimpan order orderId=%s item=%d", order.id, order.items.size)
    throw e
}
```

```kotlin
// BENAR: SLF4J di server, placeholder bukan konkatenasi string
import org.slf4j.LoggerFactory

class OrderService {
    private val log = LoggerFactory.getLogger(OrderService::class.java)

    fun process(orderId: String) {
        log.info("Memproses order orderId={}", orderId)
        log.debug("Detail order orderId={} status={}", orderId, "baru")
    }
}
```

```kotlin
// BENAR: matikan log debug di rilis Android (Timber)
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

- [ ] Tidak ada `println` untuk logging di kode produksi.
- [ ] Library sesuai platform: Kermit (KMP), SLF4J/Logback (server JVM), Timber (Android murni).
- [ ] Level log tepat: debug untuk pengembangan, info hemat, warn untuk anomali, error untuk kegagalan.
- [ ] Tidak ada password, token, API key, atau data pribadi di log mana pun.
- [ ] Setiap log error menyertakan exception dan konteks (operasi + ID terkait).
- [ ] Tag/logger per kelas atau fitur, bukan satu tag global.
- [ ] Log verbose/debug mati di build rilis; level server diatur lewat konfigurasi.
- [ ] Log error rilis sampai ke tempat yang dipantau dan ada rotasi/retensi di server.
