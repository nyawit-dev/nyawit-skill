# 01 — Penulisan Kode Kotlin yang Idiomatik

Modul ini mengatur cara menulis kode Kotlin yang bersih, aman, dan mudah dipelihara di semua framework berbasis Kotlin. Ikuti aturan ini untuk setiap file yang Anda tulis atau ubah, tanpa pengecualian.

## Aturan

### Pilihan pengguna

Gaya kode adalah pilihan pengguna, bukan pilihan AI:

1. **Periksa project terlebih dahulu.** Jika project sudah memiliki gaya yang mapan (konfigurasi formatter/linter, `.editorconfig`, penamaan dan pemformatan yang konsisten), ikuti gaya itu. Jangan pernah memformat ulang atau mengubah gaya kode yang sudah ada tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` memiliki baris `code-style: ...`, itulah pilihan pengguna yang tercatat — ikuti tanpa bertanya lagi.
3. **Tanya pengguna.** Untuk project baru tanpa pilihan tercatat, tawarkan opsi di bawah beserta trade-off-nya, tunggu keputusan pengguna, lalu catat di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Paling cocok untuk | Trade-off |
|---|---|---|
| **official** | Sebagian besar project; panduan gaya resmi Kotlin dan pemformatan IDE | Tanpa setup; penegakannya manual, penyimpangan merayap masuk pada tim yang lebih besar |
| **ktlint** | Tim yang ingin pemformatan ditegakkan otomatis di CI | Pemformatan yang opinionated, dapat diperbaiki otomatis; sesekali bertengkar dengan formatter |
| **detekt** | Project yang juga menginginkan analisis statis (kompleksitas, code smell) di atas pemformatan | Pemeriksaan terdalam; konfigurasi lebih banyak dan proses lebih lambat |

Rekomendasi default jika pengguna mendelegasikan keputusan: gaya **official** dengan ktlint di CI begitu lebih dari satu orang menulis kode.

### Tanya sebelum menambahkan

- Sebelum menambahkan file, class, atau abstraksi baru di luar kebutuhan tugas, tanya pengguna terlebih dahulu: nyatakan apa yang ingin Anda tambahkan, mengapa itu diperlukan, alternatifnya (termasuk tidak menambahkan apa pun dan menyelesaikannya di dalam kode yang sudah ada), dan biayanya dalam kompleksitas dan pemeliharaan — lalu tunggu persetujuan.
- Sebelum menambahkan tooling gaya kode baru (konfigurasi ktlint/detekt, aturan formatter, perubahan `.editorconfig`), tanya terlebih dahulu dengan ringkasan apa/mengapa/alternatif/biaya yang sama; perubahan tooling memengaruhi setiap commit di masa depan, jadi jangan pernah menyelipkannya sebagai efek samping.
- Jangan pernah memformat ulang, mengganti nama, atau mengubah gaya kode yang tidak tersentuh sebagai bagian dari tugas yang tidak terkait; usulkan secara terpisah dan tunggu persetujuan, karena pemformatan massal mengubur diff yang sebenarnya.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict` | `balanced` | `flexible`, default `balanced`): `strict` berarti tanya sebelum penambahan apa pun, `balanced` berarti tanya sebelum apa pun di luar cakupan tugas, dan `flexible` berarti penambahan yang telah disetujui pengguna sebelumnya di `.nyawit-skill/custom/` boleh dilanjutkan tetapi tetap harus dilaporkan.
- Default modul ini adalah rekomendasi, bukan standar yang dipaksakan kepada project: pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpanya kapan pun berbeda.

### Penamaan

- Gunakan `PascalCase` untuk class, interface, object, dan type alias.
- Gunakan `camelCase` untuk function, variabel, dan property.
- Gunakan `UPPER_SNAKE_CASE` hanya untuk konstanta `const val` dan nilai yang benar-benar konstan dalam `companion object`.
- Namai sesuatu berdasarkan maksudnya, bukan tipenya: `userRepository`, bukan `repo` atau `dataManager2`.
- Function yang mengembalikan `Boolean` diawali `is`, `has`, atau `can`: `isValid()`, `hasAccess()`.
- Suspend function yang mengambil data diberi nama kata kerja yang jelas: `fetchUser()`, `saveOrder()`, bukan `getData2()`.
- Hindari singkatan yang tidak umum. `cfg`, `mgr`, `usr` dilarang; tulis `config`, `manager`, `user`.
- Satu class publik utama per file, dan nama file cocok dengan class tersebut.

### Keamanan null (null-safety)

- Jangan pernah menggunakan `!!` dalam kode produksi. Operator itu mengubah kesalahan logika menjadi crash.
- Tangani nilai nullable secara eksplisit dengan `?.`, `?:`, `let`, atau return awal.
- Deklarasikan tipe nullable hanya jika nilainya benar-benar mungkin tidak ada. Jangan membuat semuanya nullable "untuk berjaga-jaga".
- Gunakan `requireNotNull()` atau `checkNotNull()` dengan pesan yang jelas hanya untuk invarian yang pelanggarannya adalah bug programmer.
- Pada batas sistem (input pengguna, respons jaringan, database), validasi dan konversi ke tipe non-null sedini mungkin.

### Imutabilitas dan model data

- Utamakan `val` daripada `var`. Gunakan `var` hanya untuk state lokal yang benar-benar berubah.
- Gunakan `data class` untuk model data murni tanpa logika berat.
- Gunakan `sealed class` atau `sealed interface` untuk himpunan state tertutup, seperti hasil operasi dan state UI.
- Gunakan `enum class` untuk pilihan tetap tanpa data tambahan.
- Koleksi yang diekspos ke luar class harus read-only: `List`, `Set`, `Map`. Simpan versi mutable-nya sebagai property private.
- Jangan pernah memutasi objek yang diterima sebagai parameter. Buat salinannya dengan `copy()`.

### Function dan class

- Satu function, satu tanggung jawab. Jika function melebihi ~30 baris atau bercabang dalam, bagi function tersebut.
- Maksimal 4 parameter per function. Melebihi itu, kelompokkan ke dalam parameter data class.
- Utamakan function murni (pure function) untuk logika: input sama, output sama, tanpa efek samping.
- Gunakan extension function untuk menambahkan perilaku pada tipe yang bukan milik Anda, dan letakkan di file bernama jelas, misalnya `StringExt.kt`.
- Gunakan scope function sesuai maksudnya: `let` untuk transformasi nullable, `apply` untuk konfigurasi objek, `also` untuk efek samping, `run`/`with` untuk mengelompokkan akses member.
- Hindari nesting lebih dalam dari 3 level. Gunakan return awal dan guard clause.
- Jangan menulis komentar yang mengulang kode. Komentar menjelaskan *mengapa*, bukan *apa*.

### Coroutine dan Flow

- Jangan pernah menggunakan `GlobalScope`. Selalu gunakan scope yang terikat lifecycle: `viewModelScope`, `lifecycleScope`, atau scope yang di-inject.
- Function yang melakukan I/O harus `suspend` dan berjalan pada dispatcher yang tepat: `Dispatchers.IO` untuk disk/jaringan di JVM, `Dispatchers.Default` untuk komputasi berat.
- Jangan memblokir thread dengan `Thread.sleep()` atau `runBlocking` dalam kode produksi, kecuali dalam `main()` aplikasi CLI.
- Ekspos state sebagai `StateFlow` read-only; `MutableStateFlow` selalu private.
- Gunakan `flowOn` untuk memindahkan konteks upstream; jangan berpindah dispatcher secara acak di tengah rantai.
- Tangkap exception dalam coroutine dengan `try-catch` di sekitar panggilan suspend, atau `CoroutineExceptionHandler` pada root scope. Ingat: `CancellationException` harus selalu dilempar ulang, tidak pernah ditelan.
- Gunakan `SupervisorJob` ketika kegagalan satu child tidak boleh membatalkan saudara-saudaranya.

### Kualitas umum

- Hapus import dan kode yang tidak terpakai. Jangan meninggalkan kode mati atau blok komentar besar.
- Tidak ada magic number/string. Beri konstanta nama yang menjelaskan maknanya.
- Format kode sesuai konvensi resmi Kotlin (ktlint/detekt jika project menyediakannya). Jalankan formatter sebelum selesai.
- Setiap perubahan perilaku harus menambah atau memperbarui unit test terkait.

## Contoh

```kotlin
// SALAH: !!, var publik, nama tidak jelas, logika kusut
class usrMgr {
    var data: MutableList<String>? = null
    fun get(): String {
        return data!![0].uppercase()
    }
}

// BENAR: val, koleksi read-only, penanganan nullable eksplisit
class UserNameFormatter {
    private val names = mutableListOf<String>()

    val allNames: List<String> get() = names.toList()

    fun firstNameUppercase(): String? =
        names.firstOrNull()?.uppercase()
}
```

```kotlin
// SALAH: state sebagai String bebas, rawan typo, cabang terlewat
fun render(status: String) {
    when (status) {
        "loading" -> showLoading()
        "success" -> showContent()
        // cabang "error" terlupa; tidak ada yang memperingatkannya
    }
}

// BENAR: sealed interface, when menjadi exhaustive
sealed interface UiState {
    data object Loading : UiState
    data class Success(val items: List<String>) : UiState
    data class Error(val message: String) : UiState
}

fun render(state: UiState) {
    when (state) {
        UiState.Loading -> showLoading()
        is UiState.Success -> showContent(state.items)
        is UiState.Error -> showError(state.message)
    }
}
```

```kotlin
// SALAH: GlobalScope, thread terblokir, exception ditelan
fun load() {
    GlobalScope.launch {
        Thread.sleep(1000)
        try {
            fetchFromNetwork()
        } catch (e: Exception) {
            // diam saja
        }
    }
}

// BENAR: scope terikat lifecycle, dispatcher tepat, error dimunculkan
class UserViewModel(
    private val repository: UserRepository,
) : ViewModel() {
    private val _state = MutableStateFlow<UiState>(UiState.Loading)
    val state: StateFlow<UiState> = _state.asStateFlow()

    fun load() {
        viewModelScope.launch {
            _state.value = UiState.Loading
            try {
                val user = withContext(Dispatchers.IO) { repository.fetchUser() }
                _state.value = UiState.Success(listOf(user.name))
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                _state.value = UiState.Error(e.message ?: "Something went wrong")
            }
        }
    }
}
```

```kotlin
// SALAH: scope function bertumpuk, sulit dibaca
val result = user?.let { u -> u.profile?.let { p -> p.name?.uppercase() } }

// BENAR: rantai safe-call datar dengan nilai fallback
val result: String = user?.profile?.name?.uppercase() ?: "GUEST"
```

```kotlin
// SALAH: memutasi parameter dan magic number
fun applyDiscount(order: Order) {
    order.total = order.total * 0.9
}

// BENAR: imutabel, konstanta bernama, kembalikan salinan baru
private const val DISCOUNT_RATE = 0.10

fun applyDiscount(order: Order): Order =
    order.copy(total = order.total * (1 - DISCOUNT_RATE))
```

## Checklist

- [ ] Gaya kode adalah pilihan pengguna: pola project yang sudah ada, konfigurasi tercatat (`code-style`), atau ditanyakan dan dicatat di `.nyawit-skill/config.md`.
- [ ] Tidak ada `!!`, `GlobalScope`, atau `Thread.sleep()` dalam kode yang diubah.
- [ ] Semua nama mengikuti konvensi dan menyatakan maksud.
- [ ] `val` digunakan kecuali untuk state yang benar-benar berubah; koleksi publik bersifat read-only.
- [ ] State tertutup dimodelkan dengan `sealed class`/`sealed interface`, dan `when` bersifat exhaustive.
- [ ] Function singkat, bertanggung jawab tunggal, dengan maksimal 4 parameter.
- [ ] Coroutine menggunakan scope lifecycle dan dispatcher yang tepat; `CancellationException` dilempar ulang.
- [ ] Tidak ada magic number/string, import mati, atau sisa kode yang dikomentari.
- [ ] Formatter/linter project telah dijalankan dan bersih.
- [ ] Unit test terkait ditambahkan atau diperbarui.
- [ ] Tidak ada yang ditambahkan pada tahap ini — tidak ada file, class, abstraksi, atau tooling gaya baru, dan tidak ada pemformatan ulang kode yang tidak tersentuh — tanpa bertanya kepada pengguna terlebih dahulu.
