# 01 — Penulisan Kode Kotlin Idiomatik

Modul ini mengatur cara menulis kode Kotlin yang bersih, aman, dan mudah dirawat di semua framework berbasis Kotlin. Ikuti aturan ini untuk setiap file yang kamu tulis atau ubah, tanpa kecuali.

## Aturan

### Penamaan

- Gunakan `PascalCase` untuk class, interface, object, dan type alias.
- Gunakan `camelCase` untuk fungsi, variabel, dan properti.
- Gunakan `UPPER_SNAKE_CASE` hanya untuk konstanta `const val` dan nilai di `companion object` yang benar-benar konstan.
- Beri nama yang menjelaskan maksud, bukan tipe: `userRepository`, bukan `repo` atau `dataManager2`.
- Fungsi yang mengembalikan `Boolean` diawali `is`, `has`, atau `can`: `isValid()`, `hasAccess()`.
- Fungsi suspend yang mengambil data diberi nama kata kerja jelas: `fetchUser()`, `saveOrder()`, bukan `getData2()`.
- Hindari singkatan yang tidak umum. `cfg`, `mgr`, `usr` dilarang; tulis `config`, `manager`, `user`.
- Satu file satu class publik utama, dan nama file sama dengan nama class tersebut.

### Null-safety

- Dilarang memakai `!!` di kode produksi. Operator itu mengubah kesalahan logika menjadi crash.
- Tangani nilai nullable secara eksplisit dengan `?.`, `?:`, `let`, atau early return.
- Deklarasikan tipe nullable hanya jika nilai memang boleh kosong. Jangan membuat semuanya nullable "untuk jaga-jaga".
- Gunakan `requireNotNull()` atau `checkNotNull()` dengan pesan jelas hanya untuk invariant yang pelanggarannya adalah bug pemrogram.
- Di batas sistem (input pengguna, respons jaringan, database), validasi lalu ubah ke tipe non-null secepat mungkin.

### Immutability dan model data

- Utamakan `val` daripada `var`. `var` hanya untuk state lokal yang memang berubah.
- Gunakan `data class` untuk model data murni tanpa logika berat.
- Gunakan `sealed class` atau `sealed interface` untuk himpunan keadaan yang tertutup, misalnya hasil operasi dan state UI.
- Gunakan `enum class` untuk pilihan tetap tanpa data tambahan.
- Koleksi yang diekspos ke luar class harus read-only: `List`, `Set`, `Map`. Simpan versi mutable sebagai properti privat.
- Jangan mengubah objek yang diterima sebagai parameter. Buat salinan dengan `copy()`.

### Fungsi dan class

- Satu fungsi satu tanggung jawab. Jika fungsi lebih dari ±30 baris atau bercabang dalam, pecah.
- Maksimal 4 parameter per fungsi. Lebih dari itu, kelompokkan ke dalam data class parameter.
- Utamakan fungsi murni (pure function) untuk logika: input sama menghasilkan output sama, tanpa efek samping.
- Gunakan extension function untuk menambah perilaku pada tipe yang tidak kamu miliki, dan letakkan di file yang jelas, misalnya `StringExt.kt`.
- Gunakan scope function sesuai maksudnya: `let` untuk transformasi nullable, `apply` untuk konfigurasi objek, `also` untuk efek samping, `run`/`with` untuk mengelompokkan akses anggota.
- Hindari nesting lebih dari 3 tingkat. Gunakan early return dan guard clause.
- Jangan menulis komentar yang mengulang kode. Komentar hanya untuk menjelaskan *mengapa*, bukan *apa*.

### Coroutine dan Flow

- Jangan memakai `GlobalScope`. Selalu gunakan scope yang terikat lifecycle: `viewModelScope`, `lifecycleScope`, atau scope yang di-inject.
- Fungsi yang melakukan I/O harus `suspend` dan berjalan di dispatcher yang tepat: `Dispatchers.IO` untuk disk/jaringan di JVM, `Dispatchers.Default` untuk komputasi berat.
- Jangan memblokir thread dengan `Thread.sleep()` atau `runBlocking` di kode produksi, kecuali di `main()` aplikasi CLI.
- Ekspos state dengan `StateFlow` yang read-only; `MutableStateFlow` selalu privat.
- Gunakan `flowOn` untuk memindahkan konteks upstream, bukan mengubah dispatcher di tengah rantai secara acak.
- Tangkap exception di coroutine dengan `try-catch` di sekitar pemanggilan suspend, atau `CoroutineExceptionHandler` di root scope. Ingat: `CancellationException` wajib dilempar ulang, jangan ditelan.
- Gunakan `SupervisorJob` bila kegagalan satu child tidak boleh membatalkan child lain.

### Kualitas umum

- Hapus import dan kode yang tidak terpakai. Jangan meninggalkan kode mati atau blok komentar besar.
- Jangan memakai magic number/string. Beri nama konstanta yang menjelaskan artinya.
- Format kode mengikuti konvensi resmi Kotlin (ktlint/detekt bila project menyediakannya). Jalankan formatter sebelum selesai.
- Setiap perubahan perilaku wajib disertai atau memperbarui unit test terkait.

## Contoh

```kotlin
// SALAH: !!, var publik, nama tidak jelas, logika campur aduk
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
// SALAH: state sebagai String bebas, rawan typo dan cabang hilang
fun render(status: String) {
    when (status) {
        "loading" -> showLoading()
        "success" -> showContent()
        // cabang "error" lupa ditangani, tidak ada yang mengingatkan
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
// SALAH: GlobalScope, blokir thread, exception ditelan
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

// BENAR: scope terikat lifecycle, dispatcher tepat, error diteruskan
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
                _state.value = UiState.Error(e.message ?: "Terjadi kesalahan")
            }
        }
    }
}
```

```kotlin
// SALAH: scope function bertumpuk, sulit dibaca
val result = user?.let { u -> u.profile?.let { p -> p.name?.uppercase() } }

// BENAR: rantai safe-call yang datar dengan nilai cadangan
val result: String = user?.profile?.name?.uppercase() ?: "TAMU"
```

```kotlin
// SALAH: mengubah parameter dan magic number
fun applyDiscount(order: Order) {
    order.total = order.total * 0.9
}

// BENAR: immutable, konstanta bernama, kembalikan salinan baru
private const val DISCOUNT_RATE = 0.10

fun applyDiscount(order: Order): Order =
    order.copy(total = order.total * (1 - DISCOUNT_RATE))
```

## Checklist

- [ ] Tidak ada `!!`, `GlobalScope`, atau `Thread.sleep()` di kode yang diubah.
- [ ] Semua nama mengikuti konvensi dan menjelaskan maksud.
- [ ] `val` dipakai kecuali state yang memang berubah; koleksi publik read-only.
- [ ] Keadaan tertutup dimodelkan dengan `sealed class`/`sealed interface`, dan `when` exhaustive.
- [ ] Fungsi pendek, satu tanggung jawab, parameter maksimal 4.
- [ ] Coroutine memakai scope lifecycle dan dispatcher yang tepat; `CancellationException` dilempar ulang.
- [ ] Tidak ada magic number/string, import mati, atau kode komentar sisa.
- [ ] Formatter/linter project dijalankan dan bersih.
- [ ] Unit test terkait ditambah atau diperbarui.
