# 04 — Logika dan Arsitektur

Modul ini mengatur bagaimana logika bisnis disusun agar mudah diuji, diubah, dan dipahami, di Android, KMP, Ktor, maupun CLI. Arsitektur yang benar membuat AI model kecil pun sulit membuat kekacauan.

## Aturan

### Pemisahan layer

- Pisahkan tiga layer: **presentation** (UI dan ViewModel), **domain** (model bisnis, use case, antarmuka repository), **data** (implementasi repository, API, database, mapper).
- Arah dependensi selalu ke dalam: presentation → domain ← data. Domain tidak mengenal Android, Ktor, Compose, atau framework apa pun.
- UI tidak boleh memanggil API/database langsung. UI berbicara ke ViewModel; ViewModel ke use case/repository.
- Logika bisnis tidak boleh tinggal di UI (Composable, Activity, route handler). UI hanya menampilkan state dan meneruskan event.
- Model DTO dari jaringan dan entity database tidak boleh bocor ke UI. Petakan ke model domain di layer data.

### MVVM dan MVI

- Gunakan **MVVM** sebagai pola bawaan: ViewModel memegang state, UI mengamati dan me-render.
- Gunakan **MVI** (state tunggal + intent/event + reducer) bila layar punya banyak interaksi yang saling terkait dan perlu dilacak urutannya.
- Satu layar satu ViewModel. ViewModel tidak memegang referensi ke View/Activity/Context UI.
- ViewModel menerima dependensi lewat constructor (lihat modul 05), bukan membuat sendiri di dalam class.

### Unidirectional Data Flow (UDF)

- Data mengalir satu arah: event dari UI → ViewModel memproses → state baru → UI me-render ulang.
- State UI dimodelkan sebagai satu objek immutable, idealnya `sealed interface` atau data class dengan field yang jelas.
- Event sekali jalan (navigasi, snackbar, toast) dipisahkan dari state, misalnya lewat `Channel`/`SharedFlow` khusus efek.
- Dilarang mengubah state dari UI secara langsung. UI hanya mengirim event.

### State management dengan StateFlow

- ViewModel mengekspos `StateFlow<UiState>` read-only; `MutableStateFlow` selalu privat.
- Perbarui state dengan `update { it.copy(...) }` agar aman dari race condition, bukan membaca lalu menulis ulang secara terpisah.
- Turunkan state turunan dengan `map` + `stateIn` bila perlu, jangan menduplikasi sumber kebenaran.
- State awal harus terdefinisi jelas (misalnya `Loading`), bukan null yang ambigu.

### Repository dan use case

- Repository adalah satu-satunya pintu ke data bagi layer di atasnya; ia menyembunyikan sumber data (jaringan, cache, database) di belakang antarmuka domain.
- Repository memutuskan strategi cache dan sinkronisasi, bukan ViewModel.
- Use case dibuat bila logika dipakai lebih dari satu tempat atau cukup kompleks untuk diuji sendiri. Satu use case satu aksi, dengan fungsi `operator fun invoke`.
- Jangan membuat use case yang hanya meneruskan panggilan tanpa logika apa pun secara membabi buta; untuk kasus sederhana, ViewModel boleh langsung memakai repository.
- Nama use case berbentuk kata kerja + objek: `GetUserProfile`, `SubmitOrder`, `ObserveCartItems`.

### Error handling

- Kegagalan yang diperkirakan (jaringan putus, data tidak ditemukan, validasi gagal) dimodelkan sebagai nilai, bukan exception yang dilempar menembus layer.
- Gunakan `Result<T>` bawaan Kotlin atau sealed class hasil khusus domain bila perlu membedakan jenis kegagalan.
- Exception dari layer data (IOException, HttpException, SQLException) ditangkap di repository dan diterjemahkan ke kegagalan domain. UI tidak boleh mengenal tipe exception data.
- Pesan error untuk pengguna ditulis dalam bahasa manusia; detail teknis masuk log (lihat modul logging).
- `CancellationException` selalu dilempar ulang, tidak pernah diubah menjadi error biasa.
- Dilarang menelan exception dengan blok `catch` kosong.

### Aturan logika umum

- Logika bisnis murni ditulis sebagai fungsi tanpa efek samping agar mudah di-unit-test.
- Waktu, acak, dan ID dihasilkan lewat dependensi yang bisa diganti saat test (clock, generator), bukan dipanggil statis di tengah logika.
- Validasi input dilakukan di batas sistem dan di domain; jangan percaya data dari UI maupun jaringan.
- Hindari singleton global untuk state aplikasi. State bersama dipegang class yang di-inject dengan scope jelas.

## Contoh

```kotlin
// SALAH: UI memanggil API langsung, logika bisnis di Composable,
// exception data bocor ke UI, state berupa variabel bebas
@Composable
fun HomeScreen() {
    var items by remember { mutableStateOf<List<String>>(emptyList()) }
    LaunchedEffect(Unit) {
        try {
            val response = ApiClient.get("/items") // jaringan di UI
            items = response.filter { it.price > 0 }.map { it.name } // logika di UI
        } catch (e: IOException) {
            // UI mengenal exception jaringan
        }
    }
    LazyColumn { items(items) { Text(it) } }
}
```

```kotlin
// BENAR: UDF penuh — UI hanya render state dan kirim event,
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
                onFailure = { HomeUiState.Error("Gagal memuat data. Coba lagi.") },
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
// DTO jaringan dipakai langsung sebagai model domain
class ItemRepository(private val api: ItemApi) {
    suspend fun getItems(): List<ItemDto> = api.fetchItems() // bisa throw apa saja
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
                Result.failure(DataException("Gagal mengambil item", e))
            }
        }
}
```

```kotlin
// SALAH: state diubah dari banyak tempat tanpa pola,
// membaca lalu menulis terpisah rawan race condition
_state.value = _state.value.copy(count = _state.value.count + 1)

// BENAR: update atomik satu arah dari ViewModel
_state.update { it.copy(count = it.count + 1) }
```

## Checklist

- [ ] Layer presentation/domain/data terpisah; domain bebas framework.
- [ ] UI tidak memanggil API/database dan tidak berisi logika bisnis.
- [ ] Aliran data satu arah: event → ViewModel → state → UI.
- [ ] State UI satu objek immutable yang diekspos sebagai `StateFlow` read-only.
- [ ] Efek sekali jalan dipisah dari state.
- [ ] Repository menyembunyikan sumber data di belakang antarmuka domain.
- [ ] DTO/entity tidak bocor ke UI; sudah dipetakan ke model domain.
- [ ] Error diperkirakan dimodelkan sebagai nilai (`Result`/sealed), bukan exception menembus layer.
- [ ] Tidak ada `catch` kosong; `CancellationException` dilempar ulang.
- [ ] Logika murni terpisah dan bisa di-unit-test tanpa framework.
