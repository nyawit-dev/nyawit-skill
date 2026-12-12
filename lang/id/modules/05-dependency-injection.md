# 05 — Dependency Injection

Modul ini mengatur bagaimana objek menerima dependensinya di semua framework Kotlin. Dependency injection yang benar menjaga kode tetap loosely coupled, mudah diuji, dan bebas dari singleton tersembunyi. Pendekatan DI yang digunakan adalah **pilihan pengguna**, bukan keputusan sepihak AI.

## Aturan

### Konsep inti

- Dependensi disediakan dari luar melalui constructor. Class tidak membuat dependensi beratnya sendiri (repository, klien HTTP, basis data) di dalam badannya.
- Berprogramlah terhadap antarmuka, bukan implementasi konkret, untuk dependensi yang memiliki lebih dari satu implementasi atau perlu diganti dalam test.
- Ada satu **composition root**: satu tempat saat aplikasi dimulai di mana seluruh graf objek dirakit. Di luar itu, tidak ada yang merakit dependensi secara manual.
- Service locator tersembunyi dilarang: memanggil `ServiceLocator.get()`, `KoinJavaComponent.get()`, atau singleton global dari tengah logika bisnis. Dependensi harus terlihat di constructor.
- Jangan menginjeksi sesuatu yang tidak digunakan, dan jangan menginjeksi seluruh container ke dalam class.

### Pilihan pengguna

Pendekatan DI ditentukan oleh pengguna. Tugas AI adalah menawarkan opsi-opsi beserta pertukarannya (trade-off), bukan memutuskan sendiri:

1. **Periksa terlebih dahulu.** Jika proyek sudah menggunakan pendekatan tertentu, ikuti pendekatan tersebut. Jangan pernah memigrasikan DI tanpa permintaan eksplisit dari pengguna.
2. **Periksa konfigurasi.** Jika `.nyawit-skill/config.md` ada dengan baris `dependency-injection: ...`, itu adalah pilihan pengguna yang tercatat — gunakan tanpa bertanya lagi.
3. **Tanya pengguna.** Jika ini proyek baru tanpa pilihan yang tercatat, tawarkan opsi-opsi di bawah ini beserta rekomendasi untuk platformnya, lalu tunggu keputusan pengguna sebelum menulis kode DI.
4. **Catat pilihan.** Setelah pengguna memilih, tulis pilihan tersebut ke `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Cocok untuk | Pertukaran |
|---|---|---|
| **Koin** | KMP, Compose Multiplatform, Ktor, CLI, Android | Berjalan di semua target Kotlin, DSL ringan; error binding hanya muncul saat runtime |
| **Hilt** | Android murni, integrasi Jetpack yang mendalam (WorkManager, Navigation, SavedState) | Aman saat waktu kompilasi, standar Android; hanya Android, boilerplate anotasi |
| **Manual** | Proyek kecil, library, contoh, CLI sederhana | Paling transparan, tanpa dependensi; perakitan manual rawan error seiring pertumbuhan graf |
| **Kodein** | Multiplatform yang memerlukan DI berbasis DSL yang type-safe | Alternatif Koin; komunitas lebih kecil dan contoh lebih sedikit |

Rekomendasi default jika pengguna menyerahkan keputusan kepada AI: Koin untuk multiplatform/Ktor/CLI, Hilt untuk Android murni, manual untuk proyek kecil/library.

Aturan lain:

- Satu proyek, satu pendekatan utama. Jangan mencampur Koin dan Hilt dalam satu aplikasi tanpa alasan tertulis yang kuat.
- Library yang Anda terbitkan tidak boleh memaksakan framework DI tertentu kepada penggunanya; sediakan constructor publik dan biarkan pengguna merakitnya sendiri.

### Tanya sebelum menambahkan

- Sebelum menambahkan framework atau library DI (Koin, Hilt, Kodein, atau apa pun) ke proyek yang belum memilikinya, tanya pengguna terlebih dahulu: nyatakan apa yang ingin ditambahkan, mengapa constructor injection saja tidak cukup, alternatifnya (termasuk tidak menambahkan apa pun dan melakukan wiring manual di composition root), serta biayanya dalam dependensi, penyiapan build, dan kurva pembelajaran — lalu tunggu persetujuan.
- Sebelum menambahkan binding, modul, atau scope baru di luar kebutuhan tugas, tanya terlebih dahulu; setiap binding adalah permukaan yang harus dipelihara pengguna, jadi jangan mendaftarkan objek "untuk berjaga-jaga".
- Jangan pernah menambahkan pendekatan DI kedua di samping yang sudah ada tanpa persetujuan eksplisit, bahkan untuk satu fitur saja.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict` | `balanced` | `flexible`, default `balanced`): `strict` berarti tanya sebelum penambahan apa pun, `balanced` berarti tanya sebelum apa pun di luar cakupan tugas, dan `flexible` berarti penambahan yang telah disetujui pengguna sebelumnya di `.nyawit-skill/custom/` boleh dilanjutkan tetapi tetap harus dilaporkan.
- Default modul ini adalah rekomendasi, bukan standar yang dipaksakan pada proyek: pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpanya kapan pun keduanya berbeda.

### Koin

- Definisikan binding di `module { }` per fitur/layer, misalnya `dataModule`, `domainModule`, `featureHomeModule`.
- Gunakan `single { }` untuk objek berumur aplikasi (klien HTTP, basis data, repository), `factory { }` untuk objek baru per permintaan, dan `viewModel { }` untuk ViewModel.
- Gunakan `bind` untuk mengikat implementasi ke antarmukanya: `single<ItemRepository> { ItemRepositoryImpl(get()) }`.
- Panggil `startKoin { modules(...) }` sekali di titik masuk aplikasi (class Application Android, `main()` untuk Ktor/desktop/CLI).
- Di Compose, peroleh ViewModel dengan `koinViewModel()`; di kode non-Compose, utamakan constructor injection dan biarkan Koin mengisinya melalui `get()` hanya di dalam definisi modul.
- Tambahkan qualifier `named("...")` ketika dua binding berbagi tipe yang sama, misalnya dua `CoroutineDispatcher` yang berbeda.

### Hilt (Android)

- Anotasikan Application dengan `@HiltAndroidApp`, Activity/Fragment dengan `@AndroidEntryPoint`, ViewModel dengan `@HiltViewModel` dan `@Inject constructor`.
- Ikat antarmuka ke implementasi dengan `@Binds` di modul abstrak; sediakan objek library pihak ketiga dengan `@Provides`.
- Gunakan qualifier (`@IoDispatcher`, `@ApplicationContext`) untuk membedakan binding bertipe sama.
- Scope mengikuti komponen Hilt: `@Singleton` untuk umur aplikasi, `@ViewModelScoped` untuk umur ViewModel, `@ActivityRetainedScoped` ketika harus bertahan melewati rotasi.
- Jangan menggunakan field injection (`@Inject lateinit var`) di class biasa; itu hanya untuk class yang dibuat framework (Activity, Fragment, Service, Worker).

### DI Manual

- Rakit graf objek di composition root, misalnya class `AppContainer` yang dibuat di `main()` atau Application, lalu lewatkan dependensi melalui constructor.
- Pendekatan ini harus dipahami sebelum menggunakan framework: framework DI hanya mengotomatiskan perakitan yang sama.
- Cocok untuk CLI, library, dan aplikasi kecil; ketika graf tumbuh dan perakitan manual menjadi rawan error, migrasikan ke Koin/Hilt.

### Scope dan siklus hidup

- Umur dependensi tidak boleh secara tidak sengaja melampaui umur penggunanya. Objek berumur aplikasi tidak boleh memegang Context Activity/UI — itu adalah kebocoran memori.
- Di Android, injeksikan `applicationContext`, bukan context Activity, ke singleton.
- Objek per permintaan di server (Ktor) dibuat per panggilan (`factory`/scope permintaan), bukan singleton yang memegang state pengguna.
- Tutup sumber daya yang membuka koneksi (klien HTTP, basis data) ketika aplikasi berhenti, terutama di server dan CLI.
- Untuk test, ganti binding dengan fake melalui modul test (Koin `loadKoinModules`/override, Hilt `@TestInstallIn`, atau konstruksi manual). Kode produksi tidak boleh diubah demi test.

## Contoh

```kotlin
// SALAH: class membuat dependensinya sendiri dan mengambil
// singleton global di tengah logika — tidak dapat diuji
class HomeViewModel : ViewModel() {
    private val repository = ItemRepositoryImpl(ApiClient.create())
    fun load() {
        val logger = ServiceLocator.get<Logger>()
        logger.log("loading")
    }
}

// BENAR: semua dependensi datang melalui constructor
class HomeViewModel(
    private val getItems: GetItems,
    private val logger: Logger,
) : ViewModel() {
    fun load() {
        logger.log("loading")
    }
}
```

```kotlin
// BENAR: Koin — modul per layer, binding ke antarmuka,
// startKoin sekali di titik masuk
val dataModule = module {
    single { HttpClient(CIO) { install(ContentNegotiation) { json() } } }
    single { ItemApi(get()) }
    single<ItemRepository> { ItemRepositoryImpl(get()) }
}

val domainModule = module {
    factory { GetItems(get()) }
}

val homeModule = module {
    viewModel { HomeViewModel(get(), get()) }
}

// Di Application (Android) atau main() (Ktor/desktop/CLI)
fun initDi() {
    startKoin {
        modules(dataModule, domainModule, homeModule)
    }
}
```

```kotlin
// BENAR: Hilt — @Inject constructor, @Binds untuk antarmuka,
// qualifier untuk dispatcher
@HiltViewModel
class HomeViewModel @Inject constructor(
    private val getItems: GetItems,
) : ViewModel()

@Module
@InstallIn(SingletonComponent::class)
abstract class RepositoryModule {
    @Binds
    abstract fun bindItemRepository(impl: ItemRepositoryImpl): ItemRepository
}

class ItemRepositoryImpl @Inject constructor(
    private val api: ItemApi,
    @IoDispatcher private val ioDispatcher: CoroutineDispatcher,
) : ItemRepository
```

```kotlin
// SALAH: singleton memegang Activity — kebocoran memori
class AnalyticsTracker(private val activity: Activity)

// BENAR: singleton menggunakan applicationContext
class AnalyticsTracker(private val context: Context) // diisi dengan applicationContext
```

```kotlin
// BENAR: DI manual — composition root merakit seluruh graf,
// tanpa framework, transparan untuk proyek kecil/CLI
class AppContainer {
    private val httpClient = HttpClient(CIO) {
        install(ContentNegotiation) { json() }
    }
    private val itemApi = ItemApi(httpClient)
    private val itemRepository: ItemRepository = ItemRepositoryImpl(itemApi)
    val getItems = GetItems(itemRepository)
}

fun main() {
    val container = AppContainer()
    // lewatkan container.getItems ke konsumen melalui constructor
}
```

```kotlin
// SALAH: menarik dependensi dari container di tengah logika
class SubmitOrder {
    private val repository = KoinJavaComponent.get<ItemRepository>(ItemRepository::class.java)
}

// BENAR: dependensi terlihat jelas di constructor
class SubmitOrder(
    private val repository: ItemRepository,
)
```

## Checklist

- [ ] Semua dependensi datang melalui constructor; tidak ada pembuatan dependensi berat di dalam class.
- [ ] Tidak ada pengambilan service locator atau singleton global di tengah logika.
- [ ] Satu composition root; `startKoin`/`@HiltAndroidApp` hanya di titik masuk.
- [ ] Pendekatan DI adalah pilihan pengguna: mengikuti proyek/konfigurasi yang sudah ada, atau ditanyakan dan dicatat di `.nyawit-skill/config.md` — tidak pernah diputuskan sepihak.
- [ ] Binding antarmuka-ke-implementasi eksplisit (`single<Interface>`, `@Binds`).
- [ ] Scope benar: singleton untuk umur aplikasi, factory/per-permintaan untuk state sementara.
- [ ] Singleton tidak memegang Context Activity/UI.
- [ ] Qualifier digunakan untuk binding bertipe sama.
- [ ] Test dapat mengganti dependensi dengan fake tanpa mengubah kode produksi.
- [ ] Sumber daya pemegang koneksi ditutup ketika aplikasi berhenti.
- [ ] Tidak ada yang ditambahkan pada tahap ini — tidak ada framework/library DI dan tidak ada binding di luar tugas — tanpa bertanya kepada pengguna terlebih dahulu.
