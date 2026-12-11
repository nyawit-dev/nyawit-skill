# Platform — Ktor Server

Ktor adalah framework server Kotlin yang ringan dan coroutine-native. Modul ini mengatur struktur routing, plugin wajib, penanganan error, dan deployment yang aman.

## Aturan

### Struktur project dan routing

- Pisahkan lapisan: `routes` (HTTP), `service` (logika bisnis), `repository` (data), `model` (DTO dan domain). Route tidak mengakses database langsung.
- Kelompokkan route per fitur dalam fungsi ekstensi (`fun Route.orderRoutes(service: OrderService)`) dan daftarkan di `Application.module()`.
- Gunakan routing terstruktur dengan `route("/api/v1/orders") { ... }`; versi API ada di path sejak awal.
- Validasi input di batas route (path param, query, body) sebelum masuk service. Input tidak valid menghasilkan `400`, bukan exception mentah.
- DTO request/response terpisah dari model domain dan entitas database. Jangan mengekspos entitas database langsung sebagai JSON.

### Plugin wajib

- **ContentNegotiation** dengan kotlinx.serialization JSON untuk semua body.
- **StatusPages** untuk penanganan error terpusat: exception diterjemahkan menjadi response error yang konsisten.
- **CallLogging** untuk mencatat method, path, status, dan durasi; jangan mencatat body atau header sensitif.
- **Authentication** (JWT/session) untuk endpoint terlindungi; endpoint publik dinyatakan eksplisit, bukan karena lupa.
- Tambahkan **CORS** hanya bila ada klien browser, dengan origin yang dibatasi, bukan `anyHost()` di produksi.
- Pasang plugin di `Application.module()`, bukan tersebar di route.

### Error response konsisten

- Semua error memakai format yang sama, misalnya `{ "error": { "code": "ORDER_NOT_FOUND", "message": "..." } }`.
- Petakan exception domain ke status HTTP yang tepat: tidak ditemukan `404`, konflik `409`, tidak terautentikasi `401`, tidak berwenang `403`, validasi `400`.
- Error tak terduga menghasilkan `500` dengan pesan generik ke klien; detail dan stack trace hanya di log server.
- Jangan membocorkan pesan exception internal, query SQL, atau struktur file ke response.

### Database dan konfigurasi

- Akses database dengan **Exposed** (atau library sekelas) di lapisan repository; transaksi dibuka di service/repository, bukan di route.
- Migrasi skema dikelola alat migrasi (Flyway) dan dijalankan terkontrol, bukan `SchemaUtils.create` diam-diam di produksi.
- Konfigurasi (port, URL database, secret JWT) dibaca dari **environment variable** atau file konfigurasi di luar repo. Secret tidak pernah hardcode atau ter-commit.
- Sediakan endpoint health check (`/health`) untuk pemantauan dan load balancer.
- Batasi ukuran body request dan beri timeout pada panggilan keluar agar server tidak digantung klien.

### Deployment dan pengujian

- Kemas sebagai fat JAR atau image Docker; jalankan di belakang reverse proxy (Nginx/Caddy) dengan HTTPS.
- Server berjalan sebagai user non-root; log ke stdout agar dikelola platform.
- Test route dengan `testApplication` dari Ktor: uji status, body, dan error path tanpa membuka port sungguhan.
- Test service dengan fake repository; jangan membutuhkan database sungguhan untuk unit test.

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
                ?: throw BadRequestException("id harus angka")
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
// BENAR: plugin terpusat dan error response konsisten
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
                ErrorResponse("INTERNAL", "Terjadi kesalahan di server")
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
// BENAR: konfigurasi dari environment, secret tidak hardcode
fun main() {
    val port = System.getenv("PORT")?.toIntOrNull() ?: 8080
    val jwtSecret = System.getenv("JWT_SECRET")
        ?: error("JWT_SECRET wajib diatur lewat environment")
    embeddedServer(Netty, port = port) {
        module(orderService = buildOrderService(jwtSecret))
    }.start(wait = true)
}
```

## Checklist

- [ ] Lapisan routes/service/repository terpisah; route tidak menyentuh database.
- [ ] Routing terstruktur per fitur dengan versi API di path.
- [ ] Plugin terpasang terpusat: ContentNegotiation, StatusPages, CallLogging, Authentication.
- [ ] Error response satu format; status HTTP tepat; detail internal tidak bocor.
- [ ] DTO terpisah dari entitas database; input divalidasi di batas route.
- [ ] Database lewat Exposed di repository; migrasi terkontrol.
- [ ] Secret dan konfigurasi dari environment, tidak hardcode/ter-commit.
- [ ] Ada `/health`; deployment HTTPS di belakang reverse proxy, user non-root.
- [ ] Route ditest dengan `testApplication`, termasuk error path.
