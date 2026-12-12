# Platform — Spring Boot dengan Kotlin

Spring Boot tetap menjadi pilihan utama di banyak perusahaan; Kotlin membuatnya lebih ringkas dan lebih aman. Modul ini mengatur pola controller/service/repository dan jebakan khusus Kotlin di Spring.

## Aturan

### Pilihan pengguna

Stack web dan serialisasi adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah menggunakan suatu pendekatan, ikuti pendekatan tersebut. Jangan pernah bermigrasi tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `spring-web: mvc|webflux` dan/atau `serialization: jackson|kotlinx`, ikuti pilihan tersebut tanpa bertanya lagi.
3. **Tanyakan kepada pengguna.** Jika keduanya tidak ada, tawarkan opsi-opsi di bawah ini beserta trade-off-nya, tunggu keputusan pengguna, lalu catat keputusan tersebut di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Paling cocok untuk | Trade-off |
|---|---|---|
| **Spring MVC** (`spring-web: mvc`) | Sebagian besar API CRUD/bisnis dan stack JDBC/JPA blocking | Matang, model threading sederhana; satu thread per request |
| **WebFlux** (`spring-web: webflux`) | Konkurensi tinggi, streaming, atau stack yang sepenuhnya reaktif | Efisien di bawah beban; kompleksitas pemrograman reaktif, dan panggilan blocking tidak boleh menyusup |
| **Jackson** | Penanganan JSON default Spring Boot | Integrasi Spring terbaik; membutuhkan modul Kotlin yang dikonfigurasi dengan benar |
| **kotlinx.serialization** | DTO Kotlin-first yang dibagikan dengan target Kotlin lain | Compile-time dan multiplatform; integrasi Spring kurang mulus |

Default jika pengguna menyerahkan keputusan: Spring MVC dengan Jackson (modul Kotlin), kecuali ada kebutuhan reaktif yang konkret.

### Tanya sebelum menambahkan

- Sebelum menambahkan starter atau dependensi lain, profile, atau infrastruktur seperti cache atau antrean (queue), berhenti dan tanyakan kepada pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan ditambahkan, mengapa hal itu dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun atau menggunakan kembali yang sudah ada — dan biayanya (dependensi baru, pemeliharaan, dampak runtime atau migrasi, lock-in, dan biaya uang bila relevan).
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan tersebut atau laporkan dengan jelas keterbatasan yang timbul.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` berarti bertanya tentang setiap penambahan satu per satu, `balanced` berarti bertanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang disebutkan dengan jelas — apa pun di luar paket yang disetujui tersebut tetap memerlukan pertanyaan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: default-nya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa default tersebut.

### Struktur layer

- Pisahkan **controller** (HTTP), **service** (logika bisnis dan transaksi), dan **repository** (data, Spring Data JPA/JDBC). Controller tidak mengakses repository secara langsung.
- Inject dependensi melalui **constructor injection**. Hindari `@Autowired` pada field; constructor membuat class mudah diuji dan dependensi terlihat jelas.
- DTO request/response terpisah dari entitas JPA. Jangan mengembalikan entitas secara langsung dari controller.
- Gunakan `data class` untuk DTO; aktifkan modul Jackson Kotlin (`jackson-module-kotlin`) agar deserialisasi dan nilai default bekerja dengan benar.
- Validasi input dengan Bean Validation (`@Valid`, `@NotBlank`, `@Email`) pada DTO; kegagalan validasi menghasilkan `400` yang bersih.

### Jebakan Kotlin di Spring

- Class Spring (controller, service, konfigurasi) harus dapat di-proxy: gunakan plugin `kotlin-spring` (all-open) agar class dan method-nya open untuk CGLIB.
- Plugin `kotlin-jpa` (no-arg) diperlukan agar entitas JPA memiliki constructor tanpa argumen.
- Entitas JPA tidak boleh berupa `data class`: `equals`/`hashCode`/`toString` yang dihasilkan menimbulkan masalah dengan lazy loading dan identitas entitas. Gunakan class biasa dengan `equals` berbasis ID bila diperlukan.
- Berhati-hatilah dengan nilai `null` dari Java: deklarasikan nullability secara eksplisit di batas API dan DTO.
- Properti `lateinit` untuk dependensi adalah tanda constructor injection dilewati; hindarilah.

### Coroutine vs blocking

- Spring MVC bersifat blocking: jangan memanggil fungsi `suspend` secara sembarangan di dalamnya. Untuk stack reaktif, gunakan WebFlux + coroutine (controller `suspend` didukung).
- Pilih satu model per proyek: MVC blocking yang sederhana, atau WebFlux bila konkurensi tinggi benar-benar dibutuhkan. Jangan mencampur keduanya tanpa alasan.
- Panggilan blocking (JDBC/JPA) tidak boleh berjalan di dispatcher coroutine yang tidak tepat; gunakan `Dispatchers.IO`/`withContext` bila menjembatani tidak dapat dihindari.
- Transaksi (`@Transactional`) berada di service, bukan controller, dan hanya bekerja melalui proxy: panggilan method dalam class yang sama tidak membuka transaksi baru.

### Konfigurasi dan keamanan

- Konfigurasikan melalui `application.yml` + variabel lingkungan untuk secret; gunakan `@ConfigurationProperties` yang strongly typed, bukan `@Value` yang tersebar.
- Profile (`dev`, `prod`) memisahkan konfigurasi lingkungan; secret produksi tidak pernah masuk ke repo.
- Keamanan dengan Spring Security: endpoint terlindungi secara default; yang publik dideklarasikan secara eksplisit.
- Error ditangani secara terpusat dengan `@RestControllerAdvice` dan format respons yang konsisten; jangan membocorkan stack trace ke klien.
- Aktifkan endpoint health Actuator untuk pemantauan, tetapi batasi endpoint sensitif di produksi.

### Pengujian

- Uji service dengan unit test biasa dan fake/mock repository; tidak perlu konteks Spring.
- Uji controller dengan `@WebMvcTest` + **MockMvc** untuk status, validasi, dan format JSON.
- Gunakan `@SpringBootTest` secara hemat untuk pengujian integrasi alur penting; pengujian ini lambat, jangan jadikan default.
- Pengujian database menggunakan Testcontainers bila perilaku database sungguhan penting; H2 dapat menyembunyikan perbedaan SQL.

## Contoh

```kotlin
// SALAH: field injection, entitas dikembalikan langsung, tanpa validasi
@RestController
class OrderController {
    @Autowired lateinit var repository: OrderRepository

    @PostMapping("/orders")
    fun create(@RequestBody order: OrderEntity) = repository.save(order)
}

// BENAR: constructor injection, DTO terpisah, validasi, status yang benar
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
            .orElseThrow { NotFoundException("Pesanan $id tidak ditemukan") }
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
// BENAR: pengujian controller dengan MockMvc
@WebMvcTest(OrderController::class)
class OrderControllerTest(@Autowired val mockMvc: MockMvc) {

    @MockkBean
    lateinit var service: OrderService

    @Test
    fun `POST orders dengan data valid mengembalikan 201`() {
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

- [ ] Layer controller/service/repository terpisah; constructor injection di mana-mana.
- [ ] DTO terpisah dari entitas JPA; Bean Validation aktif.
- [ ] Plugin `kotlin-spring` dan `kotlin-jpa` terpasang; entitas bukan data class.
- [ ] Model blocking (MVC) atau reaktif (WebFlux) dipilih dengan sengaja, tidak dicampur sembarangan.
- [ ] `@Transactional` ada di service dan batas proxy-nya dipahami.
- [ ] Konfigurasi strongly typed; secret berasal dari lingkungan dan tidak pernah masuk ke repo.
- [ ] Error terpusat melalui `@RestControllerAdvice` dengan format yang konsisten.
- [ ] Pengujian berlayer: unit test service, `@WebMvcTest`+MockMvc, `@SpringBootTest` secara hemat.
- [ ] Pilihan adalah milik pengguna: pola proyek yang sudah ada, config yang tercatat di `.nyawit-skill/config.md`, atau ditanyakan, diputuskan, dan dicatat — bukan diputuskan sepihak.
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu dan menerima persetujuan.
