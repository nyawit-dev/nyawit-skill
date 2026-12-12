# 04 — Logika dan Arsitektur

Modul ini mengatur bagaimana logika bisnis diorganisasikan agar mudah diuji, diubah, dan dipahami — di Android, KMP, Ktor, atau CLI. Arsitektur yang tepat membuat model AI kecil sekalipun sulit membuat kekacauan.

## Aturan

### Pilihan pengguna

Arsitektur adalah pilihan pengguna, bukan AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah mengikuti suatu arsitektur, tetap konsisten dengannya. Jangan pernah mengarsitekturi ulang kode yang sudah ada tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` memiliki baris `architecture: ...`, itu adalah pilihan pengguna yang tercatat — ikuti tanpa bertanya lagi.
3. **Tanya pengguna.** Untuk proyek baru tanpa pilihan yang tercatat, tawarkan opsi-opsi di bawah ini beserta pertukarannya (trade-off), tunggu keputusan pengguna, lalu catat keputusan tersebut di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Paling cocok untuk | Pertukaran |
|---|---|---|
| **mvvm** | Sebagian besar aplikasi; layar dengan state yang dapat diamati | Sederhana dan akrab; urutan interaksi yang kompleks dapat menjadi kusut |
| **mvi** | Layar dengan banyak interaksi yang saling terkait dan urutannya harus dilacak | Alur state tunggal yang dapat diprediksi; boilerplate lebih banyak per layar |
| **clean** | Produk berumur panjang dengan aturan bisnis yang kaya dan banyak sumber data | Kemampuan uji dan kemandirian maksimum; struktur terberat untuk dipelihara |
| **simple** | Aplikasi kecil, prototipe, alat CLI | Paling cepat ditulis; logika dan UI menjadi kabur seiring pertumbuhan |

Rekomendasi default jika pengguna menyerahkan keputusan: **mvvm** dengan pemisahan layer di bawah ini, beralih ke **mvi** hanya untuk layar yang membutuhkannya.

### Tanya sebelum menambahkan

- Sebelum menambahkan layer, use case, atau komponen arsitektur baru (interactor, mapper, state holder, event bus) di luar kebutuhan tugas, tanya pengguna terlebih dahulu: nyatakan apa yang ingin ditambahkan, mengapa arsitektur saat ini tidak dapat mengekspresikan perubahan tersebut, alternatifnya (termasuk tidak menambahkan apa pun dan memperluas komponen yang sudah ada), serta biayanya dalam boilerplate dan indirection — lalu tunggu persetujuan.
- Sebelum memperkenalkan pola baru (misalnya mengubah layar dari MVVM ke MVI, atau menambahkan repository di tempat yang sebelumnya tidak ada), tanya terlebih dahulu; perubahan pola menyebar melalui peniruan ke seluruh codebase.
- Jangan menambahkan abstraksi untuk kebutuhan masa depan yang hipotetis; usulkan ketika use case nyata kedua muncul, dan biarkan pengguna memutuskan saat itu.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict` | `balanced` | `flexible`, default `balanced`): `strict` berarti tanya sebelum penambahan apa pun, `balanced` berarti tanya sebelum apa pun di luar cakupan tugas, dan `flexible` berarti penambahan yang telah disetujui pengguna sebelumnya di `.nyawit-skill/custom/` boleh dilanjutkan tetapi tetap harus dilaporkan.
- Default modul ini adalah rekomendasi, bukan standar yang dipaksakan pada proyek: pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpanya kapan pun keduanya berbeda.

### Pemisahan layer

- Pisahkan tiga layer: **presentation** (UI dan ViewModel), **domain** (model bisnis, use case, antarmuka repository), **data** (implementasi repository, API, basis data, mapper).
- Dependensi selalu mengarah ke dalam: presentation → domain ← data. Domain tidak mengetahui apa pun tentang Android, Ktor, Compose, atau framework apa pun.
- UI tidak boleh memanggil API/basis data secara langsung. UI berbicara dengan ViewModel; ViewModel berbicara dengan use case/repository.
- Logika bisnis tidak boleh berada di UI (Composable, Activity, route handler). UI hanya merender state dan meneruskan event.
- DTO jaringan dan entitas basis data tidak boleh bocor ke UI. Petakan keduanya ke model domain di layer data.

### MVVM dan MVI

- Gunakan **MVVM** sebagai pola default: ViewModel memegang state, UI mengamati dan merendernya.
- Gunakan **MVI** (state tunggal + intent/event + reducer) ketika layar memiliki banyak interaksi yang saling terkait dan urutannya perlu dilacak.
- Satu layar, satu ViewModel. ViewModel tidak memegang referensi ke View/Activity/Context UI.
- ViewModel menerima dependensi melalui constructor (lihat modul 05), tidak pernah membuatnya di dalam class.

### Aliran Data Searah (Unidirectional Data Flow / UDF)

- Data mengalir satu arah: event UI → ViewModel memprosesnya → state baru → UI merender ulang.
- State UI dimodelkan sebagai satu objek immutable, idealnya `sealed interface` atau data class dengan field yang jelas.
- Event sekali jalan (navigasi, snackbar, toast) dipisahkan dari state, misalnya melalui `Channel`/`SharedFlow` effects khusus.
- UI tidak boleh memutasi state secara langsung. UI hanya mengirim event.

### Manajemen state dengan StateFlow

- ViewModel mengekspos `StateFlow<UiState>` read-only; `MutableStateFlow` selalu private.
- Perbarui state dengan `update { it.copy(...) }` agar aman dari race condition, bukan dengan membaca lalu menulis kembali secara terpisah.
- Turunkan state sekunder dengan `map` + `stateIn` bila diperlukan; jangan menduplikasi sumber kebenaran.
- State awal harus didefinisikan dengan jelas (misalnya `Loading`), bukan null yang ambigu.

### Repository dan use case

- Repository adalah satu-satunya pintu menuju data bagi layer di atasnya; repository menyembunyikan sumber data (jaringan, cache, basis data) di balik antarmuka domain.
- Repository yang memutuskan strategi caching dan sinkronisasi, bukan ViewModel.
- Buat use case ketika logika digunakan di lebih dari satu tempat atau cukup kompleks untuk diuji tersendiri. Satu use case, satu aksi, dengan `operator fun invoke`.
- Jangan asal membuat use case yang hanya meneruskan panggilan tanpa logika; untuk kasus sederhana, ViewModel boleh menggunakan repository secara langsung.
- Nama use case adalah kata kerja + objek: `GetUserProfile`, `SubmitOrder`, `ObserveCartItems`.

### Penanganan error

- Kegagalan yang diperkirakan (jaringan mati, data tidak ditemukan, validasi gagal) dimodelkan sebagai nilai, bukan exception yang dilempar melintasi layer.
- Gunakan `Result<T>` bawaan Kotlin atau class hasil sealed khusus domain ketika jenis kegagalan perlu dibedakan.
- Exception dari layer data (IOException, HttpException, SQLException) ditangkap di repository dan diterjemahkan menjadi kegagalan domain. UI tidak boleh mengetahui tipe exception layer data.
- Pesan error yang ditampilkan kepada pengguna ditulis dalam bahasa manusia; detail teknis masuk ke log (lihat modul logging).
- `CancellationException` selalu dilempar ulang, tidak pernah diubah menjadi error biasa.
- Jangan pernah menelan exception dengan blok `catch` kosong.

### Aturan logika umum

- Logika bisnis murni ditulis sebagai fungsi tanpa efek samping agar mudah di-unit-test.
- Waktu, keacakan, dan ID berasal dari dependensi yang dapat diganti (clock, generator), bukan panggilan statis di tengah logika.
- Validasi input di batas sistem dan di domain; jangan percaya data UI maupun jaringan.
- Hindari singleton global untuk state aplikasi. State bersama dipegang oleh class yang diinjeksi dengan cakupan yang jelas.

## Contoh

```kotlin
// SALAH: UI memanggil API secara langsung, logika bisnis di Composable,
// exception data bocor ke UI, state sebagai variabel bebas
@Composable
fun HomeScreen() {
    var items by remember { mutableStateOf<List<String>>(emptyList()) }
    LaunchedEffect(Unit) {
        try {
            val response = ApiClient.get("/items") // jaringan di UI
            items = response.filter { it.price > 0 }.map { it.name } // logika di UI
        } catch (e: IOException) {
            // UI mengetahui exception jaringan
        }
    }
    LazyColumn { items(items) { Text(it) } }
}
```

```kotlin
// BENAR: UDF penuh — UI hanya merender state dan mengirim event,
// logika di ViewModel + use case, error menjadi nilai domain
sealed interface HomeUiState {
    data object Loading : HomeUiState
    data class Success(val itemNames: List<String>) : HomeUiState
    data class Error(val message: String) : HomeUiState
}

class HomeViewModel(
    private val getItems: GetItems,
) : ViewModel() {
    private val _state = MutableStateFlow<HomeUiState>(HomeUiState.Loading)
    val state: StateFlow<HomeUiState> = _state.asStateFlow()

    init { load() }

    fun onRetryClicked() = load()

    private fun load() {
        viewModelScope.launch {
            _state.value = HomeUiState.Loading
            _state.value = getItems().fold(
                onSuccess = { items -> HomeUiState.Success(items.map { it.name }) },
                onFailure = { HomeUiState.Error("Failed to load data. Try again.") },
            )
        }
    }
}

@Composable
fun HomeScreen(viewModel: HomeViewModel) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    when (val s = state) {
        HomeUiState.Loading -> LoadingIndicator()
        is HomeUiState.Success -> ItemList(s.itemNames)
        is HomeUiState.Error -> ErrorMessage(s.message, onRetry = viewModel::onRetryClicked)
    }
}
```

```kotlin
// SALAH: repository melempar exception mentah ke atas,
// DTO jaringan digunakan langsung sebagai model domain
class ItemRepository(private val api: ItemApi) {
    suspend fun getItems(): List<ItemDto> = api.fetchItems() // dapat melempar apa pun
}

// BENAR: antarmuka di domain, implementasi di data,
// exception diterjemahkan menjadi Result, DTO dipetakan ke domain
// domain
interface ItemRepository {
    suspend fun getItems(): Result<List<Item>>
}

// data
class ItemRepositoryImpl(
    private val api: ItemApi,
    private val ioDispatcher: CoroutineDispatcher = Dispatchers.IO,
) : ItemRepository {
    override suspend fun getItems(): Result<List<Item>> =
        withContext(ioDispatcher) {
            try {
                Result.success(api.fetchItems().map { it.toDomain() })
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                Result.failure(DataException("Failed to fetch items", e))
            }
        }
}
```

```kotlin
// SALAH: state dimutasi dari banyak tempat tanpa pola,
// baca-lalu-tulis terpisah rawan race
_state.value = _state.value.copy(count = _state.value.count + 1)

// BENAR: pembaruan atomik searah dari ViewModel
_state.update { it.copy(count = it.count + 1) }
```

## Checklist

- [ ] Arsitektur adalah pilihan pengguna: pola proyek yang sudah ada, konfigurasi tercatat (`architecture`), atau ditanyakan dan dicatat di `.nyawit-skill/config.md`.
- [ ] Layer presentation/domain/data terpisah; domain bebas framework.
- [ ] UI tidak memanggil API/basis data dan tidak mengandung logika bisnis.
- [ ] Data mengalir satu arah: event → ViewModel → state → UI.
- [ ] State UI adalah satu objek immutable yang diekspos sebagai `StateFlow` read-only.
- [ ] Effects sekali jalan terpisah dari state.
- [ ] Repository menyembunyikan sumber data di balik antarmuka domain.
- [ ] DTO/entitas tidak bocor ke UI; keduanya dipetakan ke model domain.
- [ ] Error yang diperkirakan dimodelkan sebagai nilai (`Result`/sealed), bukan exception yang melintasi layer.
- [ ] Tidak ada `catch` kosong; `CancellationException` dilempar ulang.
- [ ] Logika murni terpisah dan dapat di-unit-test tanpa framework.
- [ ] Tidak ada yang ditambahkan pada tahap ini — tidak ada layer, use case, atau komponen arsitektur baru — tanpa bertanya kepada pengguna terlebih dahulu.
