# Platform — Android

Panduan khusus untuk aplikasi Android modern: Jetpack Compose dengan Material 3, arsitektur ViewModel, dan praktik yang membuat aplikasi terasa profesional di tangan pengguna.

## Aturan

### Pilihan pengguna

Toolkit UI dan pendekatan navigasi adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah menggunakan suatu pendekatan, ikuti pendekatan tersebut. Jangan pernah bermigrasi tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `ui: compose|views` dan/atau `navigation: ...`, ikuti tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Konsekuensi |
|---|---|---|
| **Compose** | UI Android baru dan sebagian besar pengembangan yang berjalan | UI deklaratif modern dan Material 3; tim harus mengetahui pola status Compose |
| **Views (XML)** | Memelihara aplikasi berbasis View yang sudah ada | Tidak ada biaya migrasi; lebih lambat membangun UI modern yang dinamis |
| **Navigation Compose** | Aplikasi Compose yang membutuhkan back stack standar | Rute aman-tipe dan dukungan resmi; dependensi lain dan model rute yang harus dipelajari |
| **Navigasi manual / Fragment** | Aplikasi kecil atau arsitektur Fragment yang sudah ada | Kendali penuh dan tidak ada dependensi baru; bug back-stack menjadi tanggung jawab Anda |

Bawaan jika pengguna menyerahkan keputusan: Compose dengan Navigation Compose yang aman-tipe untuk pekerjaan baru; ikuti toolkit/navigasi yang sudah ada di aplikasi yang sudah ada.

### Tanya sebelum menambahkan

- Sebelum menambahkan izin, layanan, broadcast receiver, atau pustaka AndroidX/pihak ketiga baru, berhenti dan tanya pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan ditambahkan, mengapa dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun atau memakai ulang yang sudah ada — dan biayanya (dependensi baru, pemeliharaan, dampak runtime atau migrasi, ketergantungan pada vendor, dan biaya uang bila relevan).
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan itu atau laporkan keterbatasan yang dihasilkan dengan jelas.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, bawaan `balanced`): `strict` berarti tanya untuk setiap penambahan satu per satu, `balanced` berarti tanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang terdaftar dengan jelas — apa pun di luar paket yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: bawaannya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa bawaan tersebut.

### UI dengan Compose dan Material 3

- Bangun UI baru dengan **Jetpack Compose + Material 3**. XML/View hanya untuk memelihara kode lama.
- Gunakan tema Material 3 (`MaterialTheme.colorScheme`, `typography`, `shapes`) secara konsisten; jangan menulis warna dan ukuran font secara langsung di composable.
- Dukung tema gelap dan warna dinamis bila sesuai dengan identitas aplikasi; uji keduanya.
- Composable harus kecil dan terfokus: satu composable untuk satu bagian layar, bukan satu fungsi raksasa untuk seluruh layar.
- Sediakan `@Preview` untuk composable penting dengan data contoh, termasuk status kosong dan kesalahan.

### State hoisting dan ViewModel

- Terapkan **state hoisting**: composable menerima status dan callback (`onClick`, `onValueChange`) dan tidak menyimpan status bisnis sendiri.
- Status layar dimiliki oleh **ViewModel** sebagai `StateFlow<UiState>`; UI hanya mengamati dan menggambar.
- UiState adalah data class/sealed class yang menjelaskan seluruh status layar: memuat, berhasil, kosong, kesalahan.
- Peristiwa sekali jalan (navigasi, snackbar, toast) dikirim melalui `Channel`/`SharedFlow` terpisah, tidak disimpan di dalam status.
- ViewModel tidak boleh menyimpan referensi `Context`, `Activity`, atau View. Kebutuhan platform masuk melalui repository/use case.
- Kumpulkan Flow di UI dengan `collectAsStateWithLifecycle()` agar pengumpulan berhenti saat layar tidak terlihat dan tidak membocorkan sumber daya.

### Navigasi dan siklus hidup

- Gunakan Navigation Compose dengan rute aman-tipe (rute yang dapat diserialisasi) untuk proyek baru.
- Jaga argumen navigasi tetap minimal: kirim ID, bukan objek utuh.
- Hormati siklus hidup: pekerjaan latar belakang menggunakan WorkManager, bukan coroutine yang menggantung pada Activity.
- Tangani perubahan konfigurasi (rotasi, mode gelap) tanpa kehilangan status; status penting disimpan di ViewModel/`SavedStateHandle`.
- Kematian proses harus ditangani: layar dapat dipulihkan dari status yang tersimpan.

### Izin, SDK, dan kompatibilitas

- Minta izin runtime hanya saat fitur digunakan, dengan penjelasan singkat mengapa izin tersebut dibutuhkan. Penolakan izin harus ditangani dengan anggun, bukan dengan crash.
- Targetkan `targetSdk` terbaru yang diwajibkan Play Store; pilih `minSdk` berdasarkan data pengguna, bukan serendah-rendahnya secara sembarangan.
- Uji pada perangkat/emulator API rendah dan tinggi, layar kecil dan besar, serta skala font besar.
- APK/AAB rilis harus menyertakan ABI yang dibutuhkan pengguna; untuk perangkat 32-bit, pastikan `armeabi-v7a` tidak terbuang oleh split yang keliru.

### Aksesibilitas dan kualitas UI

- Setiap elemen interaktif memiliki label yang dapat dibaca pembaca layar (`contentDescription` untuk ikon tanpa teks).
- Target sentuh minimal 48dp; kontras teks memenuhi WCAG AA.
- Jangan menyampaikan informasi hanya melalui warna; tambahkan ikon atau teks.
- Tampilkan status memuat, kosong, dan kesalahan secara eksplisit di setiap layar yang memuat data. Layar kosong tanpa penjelasan adalah bug UX.
- Animasi seperlunya dan mulus; hormati pengaturan pengurangan animasi sistem.

## Contoh

```kotlin
// SALAH: status bisnis di dalam composable, ViewModel dilewati
@Composable
fun ProfileScreen(repository: UserRepository) {
    var user by remember { mutableStateOf<User?>(null) }
    LaunchedEffect(Unit) { user = repository.getUser() } // hilang saat rotasi
    Text(user?.name ?: "")
}

// BENAR: state hoisting, ViewModel menyimpan status
@Composable
fun ProfileScreen(viewModel: ProfileViewModel = hiltViewModel()) {
    val state by viewModel.uiState.collectAsStateWithLifecycle()
    ProfileContent(state = state, onRetry = viewModel::load)
}

@Composable
private fun ProfileContent(state: ProfileUiState, onRetry: () -> Unit) {
    when (state) {
        ProfileUiState.Loading -> CircularProgressIndicator()
        is ProfileUiState.Success -> Text(state.user.name)
        is ProfileUiState.Error -> Column {
            Text(state.message)
            Button(onClick = onRetry) { Text("Coba lagi") }
        }
    }
}
```

```kotlin
// BENAR: ViewModel dengan StateFlow dan UiState yang lengkap
class ProfileViewModel(private val repository: UserRepository) : ViewModel() {
    private val _uiState = MutableStateFlow<ProfileUiState>(ProfileUiState.Loading)
    val uiState: StateFlow<ProfileUiState> = _uiState.asStateFlow()

    init { load() }

    fun load() {
        viewModelScope.launch {
            _uiState.value = ProfileUiState.Loading
            repository.getUser()
                .onSuccess { _uiState.value = ProfileUiState.Success(it) }
                .onFailure { _uiState.value = ProfileUiState.Error(it.message ?: "Gagal memuat") }
        }
    }
}
```

## Checklist

- [ ] UI Compose + Material 3 dengan tema yang konsisten; tema gelap diuji.
- [ ] State hoisting diterapkan; status layar di ViewModel sebagai `StateFlow<UiState>`.
- [ ] Peristiwa sekali jalan terpisah dari status; ViewModel bebas dari `Context`/View.
- [ ] Flow dikumpulkan dengan `collectAsStateWithLifecycle()`.
- [ ] Navigasi aman-tipe, argumen minimal (hanya ID).
- [ ] Izin diminta saat dibutuhkan dan penolakan ditangani tanpa crash.
- [ ] `targetSdk` mutakhir; diuji di berbagai API dan ukuran layar.
- [ ] Aksesibilitas: contentDescription, target sentuh 48dp, kontras yang memadai.
- [ ] Setiap layar data memiliki status memuat, kosong, dan kesalahan yang jelas.
- [ ] Pilihan adalah pilihan pengguna: pola proyek yang sudah ada, konfigurasi yang tercatat di `.nyawit-skill/config.md`, atau ditanyakan, diputuskan, dan dicatat — bukan diputuskan secara sepihak.
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu dan menerima persetujuan.
