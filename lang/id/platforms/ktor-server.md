# Platform — Ktor Server

Ktor adalah framework server Kotlin yang ringan dan coroutine-native. Modul ini mengatur struktur routing, plugin wajib, penanganan error, dan deployment yang aman.

## Aturan

### Pilihan pengguna

Database, serialisasi, dan pendekatan autentikasi adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah menggunakan suatu pendekatan, ikuti pendekatan tersebut. Jangan pernah bermigrasi tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `database: exposed|none`, `serialization: kotlinx|jackson`, dan/atau `auth: ...`, ikuti pilihan tersebut tanpa bertanya lagi.
3. **Tanyakan kepada pengguna.** Jika keduanya tidak ada, tawarkan opsi-opsi di bawah ini beserta trade-off-nya, tunggu keputusan pengguna, lalu catat keputusan tersebut di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Paling cocok untuk | Trade-off |
|---|---|---|
| **Exposed** | Server yang membutuhkan database relasional | Akses SQL/DAO yang idiomatik Kotlin; migrasi dan pooling tetap perlu diperhatikan |
| **Tanpa database** (`database: none`) | API stateless, proxy, atau front end layanan eksternal | Operasional paling sederhana; tidak ada persistensi sendiri |
| **kotlinx.serialization** | API Kotlin-first dan DTO multiplatform | Compile-time, native Kotlin; lebih ketat soal anotasi model |
| **Jackson** | Interop dengan ekosistem JVM/Jackson yang sudah ada | Sangat fleksibel dan familiar di JVM; jebakan konfigurasi reflection/modul |
| **Autentikasi JWT** (`auth: jwt`) | API stateless dan klien mobile | Skalabel tanpa sesi server; pencabutan (revocation) membutuhkan desain tambahan |
| **Autentikasi sesi** (`auth: session`) | Aplikasi berbasis browser | Pencabutan dan alur cookie mudah; penyimpanan sesi di sisi server diperlukan |
| **OAuth/OIDC** (`auth: oauth`) | Mendelegasikan identitas ke provider eksternal | Tidak menangani password sendiri; kompleksitas integrasi provider |

Default jika pengguna menyerahkan keputusan: Exposed bila persistensi dibutuhkan, kotlinx.serialization, dan JWT untuk API / sesi untuk aplikasi browser.

### Tanya sebelum menambahkan

- Sebelum menambahkan plugin, mekanisme autentikasi, tabel atau migrasi database, atau layanan eksternal, berhenti dan tanyakan kepada pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan ditambahkan, mengapa hal itu dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun atau menggunakan kembali yang sudah ada — dan biayanya (dependensi baru, pemeliharaan, dampak runtime atau migrasi, lock-in, dan biaya uang bila relevan).
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan tersebut atau laporkan dengan jelas keterbatasan yang timbul.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` berarti bertanya tentang setiap penambahan satu per satu, `balanced` berarti bertanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang disebutkan dengan jelas — apa pun di luar paket yang disetujui tersebut tetap memerlukan pertanyaan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: default-nya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa default tersebut.

### Struktur proyek dan routing

- Pisahkan layer: `routes` (HTTP), `service` (logika bisnis), `repository` (data), `model` (DTO dan domain). Route tidak mengakses database secara langsung.
- Kelompokkan route per fitur dalam extension function (`fun Route.orderRoutes(service: OrderService)`) dan daftarkan di `Application.module()`.
- Gunakan routing terstruktur dengan `route("/api/v1/orders") { ... }`; versi API ada di path sejak awal.
- Validasi input di batas route (path param, query, body) sebelum masuk ke service. Input yang tidak valid menghasilkan `400`, bukan exception mentah.
- DTO request/response terpisah dari model domain dan entitas database. Jangan mengekspos entitas database secara langsung sebagai JSON.

### Plugin wajib

- **ContentNegotiation** dengan JSON kotlinx.serialization untuk semua body.
- **StatusPages** untuk penanganan error terpusat: exception diterjemahkan menjadi respons error yang konsisten.
- **CallLogging** untuk mencatat method, path, status, dan durasi; jangan mencatat body atau header sensitif.
- **Authentication** (JWT/sesi) untuk endpoint terlindungi; endpoint publik dideklarasikan secara eksplisit, bukan karena kelalaian.
- Tambahkan **CORS** hanya bila ada klien browser, dengan origin yang dibatasi, bukan `anyHost()` di produksi.
- Pasang plugin di `Application.module()`, bukan tersebar di route.

### Respons error yang konsisten

- Semua error menggunakan format yang sama, misalnya `{ "error": { "code": "ORDER_NOT_FOUND", "message": "..." } }`.
- Petakan exception domain ke status HTTP yang benar: tidak ditemukan `404`, konflik `409`, belum terautentikasi `401`, tidak berwenang `403`, validasi `400`.
- Error tak terduga menghasilkan `500` dengan pesan generik ke klien; detail dan stack trace hanya ada di log server.
- Jangan membocorkan pesan exception internal, query SQL, atau struktur file dalam respons.

### Database dan konfigurasi

- Akses database dengan **Exposed** (atau library sekelasnya) di layer repository; transaksi dibuka di service/repository, bukan di route.
- Migrasi skema dikelola oleh alat migrasi (Flyway) dan dijalankan secara terkendali, bukan melalui `SchemaUtils.create` secara diam-diam di produksi.
- Konfigurasi (port, URL database, secret JWT) dibaca dari **variabel lingkungan** atau file konfigurasi di luar repo. Secret tidak pernah di-hardcode atau di-commit.
- Sediakan endpoint health check (`/health`) untuk pemantauan dan load balancer.
- Batasi ukuran body request dan tetapkan timeout pada panggilan keluar agar server tidak digantung oleh klien.

### Deployment dan pengujian

- Kemas sebagai fat JAR atau image Docker; jalankan di belakang reverse proxy (Nginx/Caddy) dengan HTTPS.
- Server berjalan sebagai pengguna non-root; catat log ke stdout agar platform mengelola log tersebut.
- Uji route dengan `testApplication` Ktor: verifikasi status, body, dan jalur error tanpa membuka port sungguhan.
- Uji service dengan fake repository; jangan mensyaratkan database sungguhan untuk unit test.

## Contoh

```kotlin
// SALAH: route mengakses database, error bocor, tanpa validasi
fun Route.orderRoutes() {
    get("/orders/{id}") {
        val id = call.parameters["id"]!!
        val order = transaction { Orders.selectAll().where { Orders.id eq id.toInt() }.single() }
        call.respond(order.toString())
    }
}

// BENAR: route tipis, service memegang logika, error ditangani StatusPages
fun Route.orderRoutes(service: OrderService) {
    route("/api/v1/orders") {
        get("/{id}") {
            val id = call.parameters["id"]?.toLongOrNull()
                ?: throw BadRequestException("id harus berupa angka")
            call.respond(service.getOrder(id))
        }
        post {
            val request = call.receive<CreateOrderRequest>()
            val created = service.createOrder(request)
            call.respond(HttpStatusCode.Created, created)
        }
    }
}
```

```kotlin
// BENAR: plugin terpusat dan respons error yang konsisten
fun Application.module(service: OrderService) {
    install(ContentNegotiation) { json() }
    install(CallLogging)
    install(StatusPages) {
        exception<NotFoundException> { call, cause ->
            call.respond(
                HttpStatusCode.NotFound,
                ErrorResponse("NOT_FOUND", cause.message ?: "Tidak ditemukan")
            )
        }
        exception<BadRequestException> { call, cause ->
            call.respond(
                HttpStatusCode.BadRequest,
                ErrorResponse("BAD_REQUEST", cause.message ?: "Permintaan tidak valid")
            )
        }
        exception<Throwable> { call, cause ->
            call.application.log.error("Error tak terduga", cause)
            call.respond(
                HttpStatusCode.InternalServerError,
                ErrorResponse("INTERNAL", "Terjadi error pada server")
            )
        }
    }
    routing {
        get("/health") { call.respond(mapOf("status" to "ok")) }
        orderRoutes(service)
    }
}

@Serializable
data class ErrorResponse(val code: String, val message: String)
```

```kotlin
// BENAR: konfigurasi dari lingkungan, secret tidak di-hardcode
fun main() {
    val port = System.getenv("PORT")?.toIntOrNull() ?: 8080
    val jwtSecret = System.getenv("JWT_SECRET")
        ?: error("JWT_SECRET harus ditetapkan melalui lingkungan")
    embeddedServer(Netty, port = port) {
        module(orderService = buildOrderService(jwtSecret))
    }.start(wait = true)
}
```

## Checklist

- [ ] Layer routes/service/repository terpisah; route tidak menyentuh database.
- [ ] Routing terstruktur per fitur dengan versi API di path.
- [ ] Plugin dipasang secara terpusat: ContentNegotiation, StatusPages, CallLogging, Authentication.
- [ ] Respons error menggunakan satu format; status HTTP benar; detail internal tidak bocor.
- [ ] DTO terpisah dari entitas database; input divalidasi di batas route.
- [ ] Database diakses melalui Exposed di repository; migrasi terkendali.
- [ ] Secret dan konfigurasi berasal dari lingkungan, tidak di-hardcode/di-commit.
- [ ] Ada endpoint `/health`; deployment HTTPS di belakang reverse proxy, sebagai pengguna non-root.
- [ ] Route diuji dengan `testApplication`, termasuk jalur error.
- [ ] Pilihan adalah milik pengguna: pola proyek yang sudah ada, config yang tercatat di `.nyawit-skill/config.md`, atau ditanyakan, diputuskan, dan dicatat — bukan diputuskan sepihak.
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu dan menerima persetujuan.
