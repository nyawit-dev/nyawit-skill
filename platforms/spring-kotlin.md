# Platform — Spring Boot dengan Kotlin

Spring Boot tetap pilihan utama di banyak perusahaan; Kotlin membuatnya lebih ringkas dan aman. Modul ini mengatur pola controller/service/repository dan jebakan khas Kotlin di Spring.

## Aturan

### Struktur lapisan

- Pisahkan **controller** (HTTP), **service** (logika bisnis dan transaksi), dan **repository** (data, Spring Data JPA/JDBC). Controller tidak mengakses repository langsung.
- Suntikkan dependensi lewat **constructor injection**. Hindari `@Autowired` di field; constructor membuat kelas mudah ditest dan dependensi terlihat jelas.
- DTO request/response terpisah dari entitas JPA. Jangan mengembalikan entitas langsung dari controller.
- Gunakan `data class` untuk DTO; aktifkan modul Jackson Kotlin (`jackson-module-kotlin`) agar deserialisasi dan nilai default bekerja benar.
- Validasi input dengan Bean Validation (`@Valid`, `@NotBlank`, `@Email`) di DTO; kegagalan validasi menghasilkan `400` yang rapi.

### Jebakan Kotlin di Spring

- Kelas Spring (controller, service, konfigurasi) harus bisa di-proxy: gunakan plugin `kotlin-spring` (all-open) agar kelas dan method-nya terbuka untuk CGLIB.
- Plugin `kotlin-jpa` (no-arg) diperlukan agar entitas JPA punya konstruktor tanpa argumen.
- Entitas JPA jangan `data class`: `equals`/`hashCode`/`toString` hasil generate bermasalah dengan lazy loading dan identitas entitas. Gunakan class biasa dengan `equals` berbasis ID bila perlu.
- Hati-hati nilai `null` dari Java: nyatakan nullability secara eksplisit di batas API dan DTO.
- Properti `lateinit` untuk dependensi adalah tanda constructor injection dilewati; hindari.

### Coroutine vs blocking

- Spring MVC bersifat blocking: jangan memanggil fungsi `suspend` sembarangan di dalamnya. Untuk stack reaktif gunakan WebFlux + coroutine (`suspend` controller didukung).
- Pilih satu model per project: MVC blocking yang sederhana, atau WebFlux bila memang butuh konkurensi tinggi. Jangan mencampur keduanya tanpa alasan.
- Panggilan blocking (JDBC/JPA) tidak boleh berjalan di dispatcher coroutine yang tidak tepat; gunakan `Dispatchers.IO`/`withContext` bila terpaksa menjembatani.
- Transaksi (`@Transactional`) diletakkan di service, bukan controller, dan hanya bekerja lewat proxy: panggilan method dalam kelas yang sama tidak membuka transaksi baru.

### Konfigurasi dan keamanan

- Konfigurasi lewat `application.yml` + environment variable untuk secret; gunakan `@ConfigurationProperties` bertipe kuat, bukan `@Value` tersebar.
- Profil (`dev`, `prod`) memisahkan konfigurasi lingkungan; secret produksi tidak pernah masuk repo.
- Keamanan dengan Spring Security: endpoint terlindungi secara default, yang publik dinyatakan eksplisit.
- Error ditangani terpusat dengan `@RestControllerAdvice` dan format response yang konsisten; jangan membocorkan stack trace ke klien.
- Aktifkan Actuator health endpoint untuk pemantauan, tetapi batasi endpoint sensitif di produksi.

### Pengujian

- Test service dengan unit test biasa dan fake/mock repository; tidak perlu konteks Spring.
- Test controller dengan `@WebMvcTest` + **MockMvc** untuk status, validasi, dan format JSON.
- Gunakan `@SpringBootTest` seperlunya untuk uji integrasi alur penting; test ini lambat, jangan jadikan default.
- Database test memakai Testcontainers bila perilaku database nyata penting; H2 bisa menyembunyikan perbedaan SQL.

## Contoh

```kotlin
// SALAH: field injection, entitas dikembalikan langsung, tanpa validasi
@RestController
class OrderController {
    @Autowired lateinit var repository: OrderRepository

    @PostMapping("/orders")
    fun create(@RequestBody order: OrderEntity) = repository.save(order)
}

// BENAR: constructor injection, DTO terpisah, validasi, status tepat
@RestController
@RequestMapping("/api/v1/orders")
class OrderController(private val service: OrderService) {

    @PostMapping
    fun create(@Valid @RequestBody request: CreateOrderRequest): ResponseEntity<OrderResponse> {
        val created = service.createOrder(request)
        return ResponseEntity.status(HttpStatus.CREATED).body(created)
    }

    @GetMapping("/{id}")
    fun get(@PathVariable id: Long): OrderResponse = service.getOrder(id)
}

data class CreateOrderRequest(
    @field:NotBlank val customerName: String,
    @field:Positive val total: Long
)

data class OrderResponse(val id: Long, val customerName: String, val total: Long)
```

```kotlin
// BENAR: service memegang transaksi dan logika, repository hanya data
@Service
class OrderService(private val repository: OrderRepository) {

    @Transactional
    fun createOrder(request: CreateOrderRequest): OrderResponse {
        val saved = repository.save(
            OrderEntity(customerName = request.customerName, total = request.total)
        )
        return OrderResponse(saved.id, saved.customerName, saved.total)
    }

    @Transactional(readOnly = true)
    fun getOrder(id: Long): OrderResponse =
        repository.findById(id)
            .map { OrderResponse(it.id, it.customerName, it.total) }
            .orElseThrow { NotFoundException("Order $id tidak ditemukan") }
}
```

```kotlin
// BENAR: penanganan error terpusat, format konsisten
@RestControllerAdvice
class ApiExceptionHandler {
    @ExceptionHandler(NotFoundException::class)
    fun handleNotFound(e: NotFoundException): ResponseEntity<ErrorResponse> =
        ResponseEntity.status(HttpStatus.NOT_FOUND)
            .body(ErrorResponse("NOT_FOUND", e.message ?: "Tidak ditemukan"))
}

data class ErrorResponse(val code: String, val message: String)
```

```kotlin
// BENAR: test controller dengan MockMvc
@WebMvcTest(OrderController::class)
class OrderControllerTest(@Autowired val mockMvc: MockMvc) {

    @MockkBean
    lateinit var service: OrderService

    @Test
    fun `POST orders dengan data valid menghasilkan 201`() {
        every { service.createOrder(any()) } returns OrderResponse(1, "Budi", 50_000)
        mockMvc.post("/api/v1/orders") {
            contentType = MediaType.APPLICATION_JSON
            content = """{"customerName":"Budi","total":50000}"""
        }.andExpect {
            status { isCreated() }
            jsonPath("$.id") { value(1) }
        }
    }
}
```

## Checklist

- [ ] Lapisan controller/service/repository terpisah; constructor injection di mana-mana.
- [ ] DTO terpisah dari entitas JPA; validasi Bean Validation aktif.
- [ ] Plugin `kotlin-spring` dan `kotlin-jpa` terpasang; entitas bukan data class.
- [ ] Model blocking (MVC) atau reaktif (WebFlux) dipilih sadar, tidak dicampur sembarangan.
- [ ] `@Transactional` di service dan dipahami batas proxy-nya.
- [ ] Konfigurasi bertipe kuat; secret dari environment, tidak masuk repo.
- [ ] Error terpusat via `@RestControllerAdvice` dengan format konsisten.
- [ ] Test berlapis: unit service, `@WebMvcTest`+MockMvc, `@SpringBootTest` seperlunya.
