# 15 — Jaringan

Kode jaringan gagal di produksi dengan cara yang tidak pernah terjadi di meja pengembang: token kedaluwarsa, koneksi yang tidak stabil, server yang lambat, dan percobaan ulang yang menggandakan pembayaran. Modul ini mengatur klien HTTP, autentikasi, percobaan ulang, dan penanganan kesalahan antara aplikasi dan jaringan.

## Aturan

### Pilihan pengguna

Pendekatan jaringan adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah menggunakan pustaka jaringan, ikuti pustaka tersebut. Jangan pernah bermigrasi antar-pustaka tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `networking: ktor|retrofit`, ikuti tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Konsekuensi |
|---|---|---|
| **Klien Ktor** | Kotlin Multiplatform, kode bersama, server dan klien dalam satu stack | Ekosistem khusus Android lebih kecil; pilihan engine per platform |
| **Retrofit** | Aplikasi khusus Android; ekosistem matang, interceptor OkHttp | Hanya Android/JVM; API berbasis anotasi dapat menyembunyikan perilaku |

Bawaan jika pengguna menyerahkan keputusan: Ktor untuk multiplatform atau kode bersama, Retrofit untuk khusus Android.

### Tanya sebelum menambahkan

- Sebelum menambahkan endpoint baru, layanan eksternal, interceptor, atau analitik pada lalu lintas jaringan, berhenti dan tanya pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan ditambahkan, mengapa dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun atau memakai ulang yang sudah ada — dan biayanya (dependensi baru, data yang meninggalkan perangkat, pemeliharaan, ketergantungan pada vendor, dan biaya uang bila relevan).
- Sebelum mengaktifkan certificate pinning atau mengubah perilaku TLS, tanya terlebih dahulu: pinning yang dilakukan secara keliru mengunci semua pengguna di luar saat sertifikat berganti (lihat modul 10).
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan itu atau laporkan keterbatasan yang dihasilkan dengan jelas.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, bawaan `balanced`): `strict` berarti tanya untuk setiap penambahan satu per satu, `balanced` berarti tanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang terdaftar dengan jelas — apa pun di luar paket yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: bawaannya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa bawaan tersebut.

### Penyiapan klien

- Satu instans klien HTTP bersama per aplikasi (disediakan melalui DI, lihat modul 05), dikonfigurasi di satu tempat: URL dasar, timeout, serialisasi, pencatatan log. Membuat klien per permintaan membuang koneksi dan melewatkan konfigurasi bersama.
- Tetapkan timeout secara eksplisit — koneksi, baca/permintaan, dan total bila didukung. Bawaan platform pada dasarnya adalah "menggantung selamanya" pada jaringan yang buruk; permintaan yang tidak pernah timeout adalah layar yang membeku.
- URL dasar berasal dari konfigurasi build per lingkungan (dev/staging/production), tidak pernah berupa string yang ditulis langsung dan tersebar di seluruh kode, dan tidak pernah berupa IP lokal pengembang yang di-commit ke repo.
- Serialisasi bersifat ketat di tempat yang penting: kolom yang tidak dikenal diabaikan demi kompatibilitas ke depan, tetapi kolom wajib yang hilang gagal dengan jelas saat pengembangan, bukan diam-diam diberi nilai bawaan di produksi.

### Autentikasi

- Lampirkan token akses di satu tempat — interceptor (Retrofit/OkHttp) atau plugin `Auth` Ktor — tidak pernah secara manual per lokasi panggilan. Satu tempat berarti satu tempat untuk diperbaiki.
- Penyegaran token bersifat **single-flight**: ketika beberapa permintaan gagal dengan 401 sekaligus, tepat satu penyegaran yang berjalan dan yang lain menunggu hasilnya. Penyegaran paralel saling berlomba, membatalkan token satu sama lain, dan mengeluarkan pengguna.
- Saat penyegaran gagal, bersihkan sesi dan arahkan ke login satu kali. Jangan mengulang permintaan awal dalam perulangan dengan harapan token memperbaiki dirinya sendiri.
- Token berada di penyimpanan aman, tidak pernah di preferensi biasa atau basis data biasa (lihat modul 10), dan tidak pernah di log atau URL.

### Percobaan ulang dan ketahanan

- Ulangi hanya permintaan yang **idempoten** (GET, PUT, DELETE dengan jaminan idempotensi) atau permintaan yang membawa kunci idempotensi. Mengulang POST secara membabi buta dapat membuat pesanan ganda dan tagihan ganda.
- Lakukan percobaan ulang dengan backoff eksponensial dan jitter, jumlah percobaan maksimum yang kecil, dan hanya pada kegagalan sementara: timeout, kesalahan koneksi, 429, dan 5xx. Kode 400 atau 404 akan tetap salah pada percobaan ketiga.
- Hormati `Retry-After` pada respons 429/503, bukan menghantam server yang sedang kesulitan.
- Pembatalan bukanlah kesalahan: coroutine yang dibatalkan harus meneruskan `CancellationException`, tidak pernah ditangkap lalu diulang atau diubah menjadi status kegagalan.
- Offline adalah sebuah status, bukan exception yang disembunyikan: tampilkan kehilangan konektivitas ke UI dan antrekan penulisan bila strategi sinkronisasi memerlukannya (lihat modul 11).

### Pemetaan kesalahan

- Petakan kesalahan transport dan HTTP ke kesalahan domain pada batas repository: `NetworkUnavailable`, `Unauthorized`, `NotFound`, `ServerError`, `Unknown`. Kode UI tidak pernah melihat kode status atau tipe `IOException` (lihat modul 04).
- Urai isi kesalahan server bila ada dan bawa pesan/kodenya ke dalam kesalahan domain; "Terjadi kesalahan" untuk setiap kegagalan membuat dukungan dan debugging menjadi mustahil.
- Jangan pernah menelan kesalahan menjadi daftar kosong atau null. Hasil yang kosong dan permintaan yang gagal adalah status yang berbeda dan UI harus dapat membedakannya.

### Caching

- Gunakan caching HTTP (`Cache-Control`, ETag) bila API mendukungnya sebelum menciptakan cache kustom; cache platform menangani revalidasi dengan benar.
- Cache respons kustom membutuhkan aturan invalidasi yang dinyatakan, seperti cache mana pun (lihat modul 14). Basi selamanya adalah bug, bukan fitur.
- Jangan pernah menyimpan respons terautentikasi di cache bersama yang dapat menyajikan data satu pengguna kepada pengguna lain setelah pergantian akun.

### Pencatatan log dan keamanan

- Catat permintaan hanya di build debug, dengan header dan isi yang disensor: tidak ada `Authorization`, tidak ada token, tidak ada kata sandi, tidak ada data pribadi (lihat modul 06 dan 10). Build rilis tidak mencatat apa pun pada level isi.
- HTTPS di mana-mana; lalu lintas cleartext dinonaktifkan dalam konfigurasi produksi.
- Certificate pinning hanya dengan rencana rotasi dan persetujuan pengguna: pin kunci publik, sertakan pin cadangan, dan ketahui cara Anda merilis pembaruan sebelum pin kedaluwarsa.

## Contoh

```kotlin
// SALAH: klien baru per panggilan, token dilampirkan dengan tangan,
// setiap kesalahan ditelan menjadi daftar kosong
suspend fun loadProducts(token: String): List<Product> {
    val client = HttpClient(CIO)
    return try {
        client.get("https://api.example.com/products") {
            header("Authorization", "Bearer $token")
        }.body()
    } catch (e: Exception) {
        emptyList() // offline terlihat persis seperti "tidak ada produk"
    }
}
```

```kotlin
// BENAR: satu klien terkonfigurasi dari DI, plugin auth melampirkan dan
// menyegarkan token secara single-flight, kesalahan dipetakan ke kesalahan domain
val httpClient = HttpClient(CIO) {
    install(ContentNegotiation) { json() }
    install(HttpTimeout) {
        connectTimeoutMillis = 10_000
        requestTimeoutMillis = 30_000
    }
    install(Auth) {
        bearer {
            loadTokens { tokenStore.current() }
            refreshTokens { tokenStore.refresh() } // berjalan satu kali, yang lain menunggu
        }
    }
}

suspend fun loadProducts(): Result<List<Product>> = try {
    Result.success(httpClient.get("$baseUrl/products").body())
} catch (e: CancellationException) {
    throw e
} catch (e: IOException) {
    Result.failure(DomainError.NetworkUnavailable)
} catch (e: ResponseException) {
    Result.failure(e.toDomainError())
}
```

```kotlin
// SALAH: mengulang POST yang tidak idempoten tanpa backoff —
// timeout setelah server memprosesnya membuat pesanan ganda
repeat(5) {
    try {
        return client.post("$baseUrl/orders") { setBody(order) }.body()
    } catch (e: Exception) {
        // coba lagi segera
    }
}

// BENAR: kunci idempotensi membuat percobaan ulang aman, backoff dengan jitter,
// hanya kegagalan sementara yang diulang
suspend fun submitOrder(order: Order): Result<OrderReceipt> =
    retryTransient(maxAttempts = 3) {
        client.post("$baseUrl/orders") {
            header("Idempotency-Key", order.clientId)
            setBody(order)
        }.body()
    }
```

```kotlin
// SALAH: pencatatan log isi penuh di setiap build, termasuk token
install(Logging) { level = LogLevel.ALL }

// BENAR: hanya debug, header disensor
if (BuildConfig.DEBUG) {
    install(Logging) {
        level = LogLevel.HEADERS
        sanitizeHeader { it == HttpHeaders.Authorization }
    }
}
```

## Checklist

- [ ] Pilihan jaringan adalah pilihan pengguna: pola proyek, konfigurasi `networking:` yang tercatat, atau ditanyakan dan dicatat.
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu — tidak ada endpoint, layanan, interceptor, pinning, atau analitik lalu lintas baru tanpa persetujuan.
- [ ] Satu klien bersama yang terkonfigurasi dari DI; timeout eksplisit; URL dasar dari konfigurasi build.
- [ ] Pelampiran dan penyegaran token terjadi di satu tempat; penyegaran bersifat single-flight.
- [ ] Percobaan ulang hanya untuk permintaan idempoten (atau dengan kunci idempotensi), dengan backoff, jitter, dan batas percobaan.
- [ ] `CancellationException` diteruskan; offline ditampilkan sebagai sebuah status.
- [ ] Kesalahan dipetakan ke kesalahan domain pada batas repository; tidak ada yang ditelan menjadi hasil kosong.
- [ ] Caching HTTP digunakan bila didukung; cache kustom memiliki aturan invalidasi.
- [ ] Pencatatan log hanya untuk debug dengan rahasia yang disensor; HTTPS di mana-mana; pinning hanya dengan rencana rotasi dan persetujuan.
