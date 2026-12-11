# 05 — Dependency Injection

Modul ini mengatur cara objek mendapatkan dependensinya di semua framework Kotlin. Dependency injection yang benar membuat kode longgar, mudah diuji, dan bebas dari singleton tersembunyi. Pendekatan DI yang dipakai adalah **pilihan pengguna**, bukan keputusan sepihak AI.

## Aturan

### Konsep dasar

- Dependensi diberikan dari luar lewat constructor. Class tidak membuat sendiri dependensi beratnya (repository, client HTTP, database) di dalam badannya.
- Programlah terhadap antarmuka, bukan implementasi konkret, untuk dependensi yang punya lebih dari satu implementasi atau perlu diganti saat test.
- Ada satu **composition root**: satu tempat di awal aplikasi tempat seluruh graf objek dirakit. Di luar itu, tidak ada yang merakit dependensi secara manual.
- Dilarang service locator tersembunyi: memanggil `ServiceLocator.get()`, `KoinJavaComponent.get()`, atau singleton global dari tengah logika bisnis. Dependensi harus terlihat di constructor.
- Jangan meng-inject sesuatu yang tidak dipakai, dan jangan meng-inject seluruh container ke dalam class.

### Memilih pendekatan — pilihan pengguna

Pendekatan DI ditentukan pengguna. Tugas AI adalah menawarkan pilihan dengan trade-off-nya, bukan memutuskan sendiri:

1. **Periksa dulu.** Kalau project sudah memakai pendekatan tertentu, ikuti itu. Jangan migrasi DI tanpa permintaan eksplisit pengguna.
2. **Periksa konfigurasi.** Kalau ada `.nyawit-skill/config.md` dengan baris `dependency-injection: ...`, itu pilihan pengguna yang sudah tercatat — pakai itu tanpa bertanya lagi.
3. **Tanya pengguna.** Kalau project baru dan belum ada pilihan tercatat, tawarkan pilihan di bawah ini beserta rekomendasi untuk platformnya, lalu tunggu keputusan pengguna sebelum menulis kode DI.
4. **Catat pilihan.** Setelah pengguna memilih, tulis ke `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Cocok untuk | Trade-off |
|---|---|---|
| **Koin** | KMP, Compose Multiplatform, Ktor, CLI, Android | Jalan di semua target Kotlin, DSL ringan; kesalahan binding baru ketahuan saat runtime |
| **Hilt** | Android murni, integrasi Jetpack dalam (WorkManager, Navigation, SavedState) | Aman compile-time, standar Android; hanya Android, boilerplate anotasi |
| **Manual** | Project kecil, library, contoh, CLI sederhana | Paling transparan, tanpa dependensi; perakitan manual rawan salah saat graf membesar |
| **Kodein** | Multiplatform yang butuh DI type-safe berbasis DSL | Alternatif Koin; komunitas dan contoh lebih sedikit |

Rekomendasi bawaan bila pengguna menyerahkan keputusan ke AI: Koin untuk multiplatform/Ktor/CLI, Hilt untuk Android murni, manual untuk project kecil/library.

Aturan lain:

- Satu project satu pendekatan utama. Jangan mencampur Koin dan Hilt dalam satu aplikasi tanpa alasan tertulis yang kuat.
- Library yang kamu terbitkan tidak boleh memaksa framework DI tertentu ke pemakai; sediakan constructor publik dan biarkan pemakai merakitnya.

### Koin

- Definisikan binding dalam `module { }` per fitur/layer, misalnya `dataModule`, `domainModule`, `featureHomeModule`.
- Gunakan `single { }` untuk objek berumur aplikasi (client HTTP, database, repository), `factory { }` untuk objek baru tiap permintaan, dan `viewModel { }` untuk ViewModel.
- Gunakan `bind` untuk mengikat implementasi ke antarmukanya: `single<ItemRepository> { ItemRepositoryImpl(get()) }`.
- Panggil `startKoin { modules(...) }` satu kali di entry point aplikasi (Application class Android, `main()` Ktor/desktop/CLI).
- Di Compose, ambil ViewModel dengan `koinViewModel()`; di kode non-Compose, utamakan constructor injection dan biarkan Koin yang mengisi lewat `get()` di dalam definisi module saja.
- Beri `named("...")` qualifier bila ada dua binding bertipe sama, misalnya dua `CoroutineDispatcher` berbeda.

### Hilt (Android)

- Anotasi Application dengan `@HiltAndroidApp`, Activity/Fragment dengan `@AndroidEntryPoint`, ViewModel dengan `@HiltViewModel` dan `@Inject constructor`.
- Binding antarmuka ke implementasi memakai `@Binds` di module abstrak; penyediaan objek dari library pihak ketiga memakai `@Provides`.
- Gunakan qualifier (`@IoDispatcher`, `@ApplicationContext`) untuk membedakan binding bertipe sama.
- Scope mengikuti komponen Hilt: `@Singleton` untuk umur aplikasi, `@ViewModelScoped` untuk umur ViewModel, `@ActivityRetainedScoped` bila perlu bertahan melewati rotasi.
- Jangan memakai field injection (`@Inject lateinit var`) di class biasa; itu hanya untuk class yang dibuat framework (Activity, Fragment, Service, Worker).

### DI manual

- Rakit graf objek di composition root, misalnya class `AppContainer` yang dibuat di `main()` atau Application, lalu teruskan dependensi lewat constructor.
- Pendekatan ini wajib dipahami sebelum memakai framework: framework DI hanya mengotomatiskan perakitan yang sama.
- Cocok untuk CLI, library, dan aplikasi kecil; bila graf membesar dan perakitan manual mulai rawan salah, migrasi ke Koin/Hilt.

### Scope dan lifecycle

- Umur dependensi tidak boleh lebih panjang dari yang memakainya secara tidak sengaja. Objek berumur aplikasi tidak boleh memegang Activity/Context UI — itu kebocoran memori.
- Di Android, inject `applicationContext`, bukan Activity context, ke singleton.
- Objek per-request di server (Ktor) dibuat per panggilan (`factory`/scope request), bukan singleton yang menyimpan state pengguna.
- Tutup sumber daya yang membuka koneksi (client HTTP, database) saat aplikasi berhenti, terutama di server dan CLI.
- Untuk test, ganti binding dengan fake lewat module test (Koin `loadKoinModules`/override, Hilt `@TestInstallIn`, atau konstruksi manual). Kode produksi tidak boleh diubah demi test.

## Contoh

```kotlin
// SALAH: class membuat dependensinya sendiri dan mengambil
// singleton global dari tengah logika — tidak bisa diuji
class HomeViewModel : ViewModel() {
    private val repository = ItemRepositoryImpl(ApiClient.create())
    fun load() {
        val logger = ServiceLocator.get<Logger>()
        logger.log("memuat")
    }
}

// BENAR: semua dependensi masuk lewat constructor
class HomeViewModel(
    private val getItems: GetItems,
    private val logger: Logger,
) : ViewModel() {
    fun load() {
        logger.log("memuat")
    }
}
```

```kotlin
// BENAR: Koin — module per layer, binding ke antarmuka,
// startKoin satu kali di entry point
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

// BENAR: singleton memakai applicationContext
class AnalyticsTracker(private val context: Context) // diisi applicationContext
```

```kotlin
// BENAR: DI manual — composition root merakit seluruh graf,
// tanpa framework, transparan untuk project kecil/CLI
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
    // teruskan container.getItems ke pemakai lewat constructor
}
```

```kotlin
// SALAH: mengambil dependensi dari container di tengah logika
class SubmitOrder {
    private val repository = KoinJavaComponent.get<ItemRepository>(ItemRepository::class.java)
}

// BENAR: dependensi terlihat jelas di constructor
class SubmitOrder(
    private val repository: ItemRepository,
)
```

## Checklist

- [ ] Semua dependensi masuk lewat constructor; tidak ada pembuatan dependensi berat di dalam class.
- [ ] Tidak ada service locator atau pengambilan singleton global di tengah logika.
- [ ] Satu composition root; `startKoin`/`@HiltAndroidApp` hanya di entry point.
- [ ] Pendekatan DI adalah pilihan pengguna: mengikuti project/config yang ada, atau ditanyakan dan dicatat di `.nyawit-skill/config.md` — bukan diputuskan sepihak.
- [ ] Binding antarmuka ke implementasi eksplisit (`single<Interface>`, `@Binds`).
- [ ] Scope benar: singleton untuk umur aplikasi, factory/per-request untuk state sesaat.
- [ ] Singleton tidak memegang Activity/Context UI.
- [ ] Qualifier dipakai untuk binding bertipe sama.
- [ ] Test bisa mengganti dependensi dengan fake tanpa mengubah kode produksi.
- [ ] Sumber daya berkoneksi ditutup saat aplikasi berhenti.
