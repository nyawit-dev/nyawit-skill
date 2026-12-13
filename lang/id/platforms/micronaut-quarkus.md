# Platform — Micronaut & Quarkus

Micronaut dan Quarkus adalah framework JVM yang dibangun di sekitar dependency injection saat kompilasi dan native image GraalVM opsional: startup cepat, memori rendah, deployment cloud-native. Modul ini mengatur pemilihan di antara keduanya (dan versus Spring/Ktor), disiplin DI, konsekuensi native-image, data, konfigurasi, dan pengujian.

## Aturan

### Pilihan pengguna

Framework JVM adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah menggunakan suatu framework, ikuti framework tersebut. Jangan pernah bermigrasi tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `jvm-framework: micronaut|quarkus`, ikuti tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Konsekuensi |
|---|---|---|
| **Micronaut** (`jvm-framework: micronaut`) | DI/AOP saat kompilasi, Micronaut Data, native GraalVM, polyglot (Kotlin/Java/Groovy) | Ekosistem lebih kecil daripada Spring; kompleksitas build pemrosesan anotasi |
| **Quarkus** (`jvm-framework: quarkus`) | Standar Jakarta EE + MicroProfile, Panache ORM, live reload mode dev, native image | Gravitasi ekosistem Red Hat; model extension yang harus dipelajari |
| **Spring Boot sebagai gantinya** | Ekosistem terbesar, tim sudah mengenal Spring, starter yang kaya | Startup/memori lebih berat; lihat `platforms/spring-kotlin.md` |
| **Ktor sebagai gantinya** | API ringan yang native coroutine, magic minimal, kode bersama KMP | Anda merakit lebih banyak bagian sendiri; lihat `platforms/ktor-server.md` |

Bawaan jika pengguna menyerahkan keputusan: Micronaut untuk microservice Kotlin baru yang menginginkan native image; Quarkus ketika standar Jakarta EE atau Panache penting. Lihat `docs/frameworks.md` untuk katalognya.

### Tanya sebelum menambahkan

- Sebelum menambahkan extension/modul framework, pipeline build native-image, infrastruktur messaging/database, atau layanan cloud, berhenti dan tanya pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan ditambahkan, mengapa dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun atau memakai ulang yang sudah ada — dan biayanya (waktu build, batasan native-image, pemeliharaan, ketergantungan pada vendor, dan biaya uang bila relevan).
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan itu atau laporkan keterbatasan yang dihasilkan dengan jelas.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, bawaan `balanced`): `strict` berarti tanya untuk setiap penambahan satu per satu, `balanced` berarti tanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang terdaftar dengan jelas — apa pun di luar paket yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: bawaannya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa bawaan tersebut.

### Disiplin DI saat kompilasi

- Bean ditemukan saat kompilasi (`@Singleton`, `@Factory`, injeksi konstruktor `@Inject`). Tidak ada asumsi pemindaian classpath saat runtime, tidak ada wiring berbasis refleksi buatan sendiri.
- Hanya injeksi konstruktor; tidak ada injeksi field, tidak ada pencarian service-locator yang tersebar di seluruh kode bisnis.
- Class Kotlin bersifat final secara bawaan: bean yang membutuhkan proxying (transaksi, AOP) harus `open` atau menggunakan plugin compiler all-open framework — konfigurasikan sekali, jangan menaburkan `open` secara acak.
- Jaga pelapisan: controller/resource (HTTP) → service (logika, transaksi) → repository (data). Controller tidak pernah menyentuh database.
- DTO terpisah dari entity; validasi input di batas (`@Valid`, Bean Validation) dan petakan kesalahan ke respons yang konsisten.

### Konsekuensi native image

- Native image (GraalVM) membeli startup milidetik dan memori rendah; biayanya adalah build yang panjang, tidak ada refleksi runtime/proxy dinamis kecuali didaftarkan, dan debugging yang lebih sulit.
- Putuskan secara eksplisit dan catat (`native-image: yes|no` di konfigurasi). "Kita mungkin mengompilasi native nanti" tetap membatasi pilihan pustaka hari ini — sampaikan hal itu.
- Setiap pustaka harus kompatibel dengan native atau memiliki metadata reachability; verifikasi dengan build native di CI, bukan pada hari rilis.
- Refleksi, resource, dan serialisasi untuk build native dideklarasikan (`@Introspected`, `@RegisterForReflection`, konfigurasi resource), jangan pernah diasumsikan.
- Jika waktu startup tidak benar-benar penting untuk deployment (server yang berumur panjang), build JVM polos lebih sederhana dan lebih cepat dibangun — jangan membayar biaya native demi gaya.

### Data, konfigurasi, dan operasi

- Micronaut Data atau Quarkus Panache/Hibernate ORM untuk persistensi; migrasi skema melalui Flyway/Liquibase, dijalankan dengan cara yang terkendali — jangan pernah auto-DDL diam-diam di produksi.
- Konfigurasi melalui `application.yml` + override environment (`@ConfigurationProperties` / MicroProfile Config). Rahasia berasal dari environment atau secret manager, jangan pernah di-commit.
- Endpoint health dan readiness diaktifkan (Micronaut Management / SmallRye Health) dan dihubungkan ke probe platform; liveness tidak boleh bergantung pada layanan downstream.
- Logging terstruktur ke stdout; metrik/tracing (Micrometer/OpenTelemetry) hanya ketika dipilih, dengan sampling dan biaya yang dinyatakan.
- Pool koneksi, timeout klien HTTP, dan retry dikonfigurasi secara eksplisit; bawaan bukanlah strategi produksi.

### Pengujian

- `@MicronautTest` / `@QuarkusTest` untuk tes integrasi dengan kontainer DI nyata; tes unit polos dengan fake untuk logika service.
- Testcontainers untuk integrasi database/messaging; jangan pernah mem-mock database dan menyebutnya tes integrasi.
- Lapisan HTTP diuji melalui klien tes framework: status, body, dan jalur kesalahan.
- Jika native image dipilih, setidaknya smoke test berjalan terhadap binary native di CI.

## Contoh

```kotlin
// SALAH: injeksi field, controller mengakses database, entity bocor sebagai JSON
@Controller("/orders")
class OrderController {
    @Inject lateinit var repository: OrderRepository

    @Get("/{id}")
    fun get(id: Long): OrderEntity = repository.findById(id).get() // 500 saat tidak ada
}

// BENAR: injeksi konstruktor, controller tipis, DTO keluar, kesalahan dipetakan
@Controller("/api/v1/orders")
class OrderController(private val service: OrderService) {

    @Get("/{id}")
    fun get(id: Long): OrderDto = service.getOrder(id) // melempar NotFound -> handler 404

    @Post
    @Status(HttpStatus.CREATED)
    fun create(@Body @Valid request: CreateOrderRequest): OrderDto =
        service.createOrder(request)
}

@Singleton
class OrderService(private val repository: OrderRepository) {
    fun getOrder(id: Long): OrderDto =
        repository.findById(id).map { it.toDto() }
            .orElseThrow { NotFoundException("Order $id not found") }
}
```

```kotlin
// BENAR: konfigurasi bertipe dari environment, rahasia tidak di-hardcode
@ConfigurationProperties("app")
class AppConfig {
    var jwtSecret: String = "" // terikat dari APP_JWT_SECRET di environment
    var pageSize: Int = 50
}
```

```kotlin
// BENAR: tes integrasi dengan kontainer nyata dan klien tes
@MicronautTest
class OrderControllerTest(private val client: HttpClient) {

    @Test
    fun `missing order returns 404`() {
        val response = assertThrows<HttpClientResponseException> {
            client.toBlocking().exchange("/api/v1/orders/999", OrderDto::class.java)
        }
        assertEquals(HttpStatus.NOT_FOUND, response.status)
    }
}
```

## Checklist

- [ ] Pilihan framework (Micronaut/Quarkus vs Spring/Ktor) adalah pilihan pengguna, dengan konsekuensi yang dinyatakan.
- [ ] Hanya injeksi konstruktor; DI saat kompilasi dihormati; all-open dikonfigurasi sekali di tempat proxying dibutuhkan.
- [ ] Lapisan controller/service/repository terpisah; DTO keluar, input divalidasi, kesalahan dipetakan secara konsisten.
- [ ] Native image adalah keputusan eksplisit yang tercatat; jika ya, CI membangun dan melakukan smoke-test binary native.
- [ ] Migrasi terkendali (Flyway/Liquibase); tidak ada auto-DDL di produksi; rahasia dari environment.
- [ ] Endpoint health/readiness terhubung; pool, timeout, retry dikonfigurasi secara eksplisit.
- [ ] Tes integrasi `@MicronautTest`/`@QuarkusTest` ditambah tes unit berbasis fake; Testcontainers di tempat infrastruktur terlibat.
- [ ] Pilihan adalah pilihan pengguna: pola proyek yang sudah ada, konfigurasi yang tercatat di `.nyawit-skill/config.md`, atau ditanyakan, diputuskan, dan dicatat — bukan diputuskan secara sepihak.
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu dan menerima persetujuan.
