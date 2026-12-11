# Platform — Android

Panduan khusus aplikasi Android modern: Jetpack Compose dengan Material 3, arsitektur ViewModel, dan praktik yang membuat aplikasi terasa profesional di tangan pengguna.

## Aturan

### UI dengan Compose dan Material 3

- Bangun UI baru dengan **Jetpack Compose + Material 3**. XML/View hanya untuk memelihara kode lama.
- Gunakan tema Material 3 (`MaterialTheme.colorScheme`, `typography`, `shapes`) secara konsisten; jangan hardcode warna dan ukuran font di composable.
- Dukung dark theme dan dynamic color bila sesuai identitas aplikasi; uji keduanya.
- Composable harus kecil dan fokus: satu composable untuk satu bagian layar, bukan satu fungsi raksasa untuk seluruh layar.
- Sediakan `@Preview` untuk composable penting dengan data contoh, termasuk keadaan kosong dan error.

### State hoisting dan ViewModel

- Terapkan **state hoisting**: composable menerima state dan callback (`onClick`, `onValueChange`), tidak memegang state bisnis sendiri.
- State layar dimiliki **ViewModel** sebagai `StateFlow<UiState>`; UI hanya mengamati dan menggambar.
- UiState adalah data class/sealed class yang menggambarkan seluruh keadaan layar: loading, sukses, kosong, error.
- Event sekali jalan (navigasi, snackbar, toast) dikirim lewat `Channel`/`SharedFlow` terpisah, bukan disimpan di state.
- ViewModel tidak boleh memegang `Context`, `Activity`, atau referensi View. Kebutuhan platform masuk lewat repository/use case.
- Kumpulkan Flow di UI dengan `collectAsStateWithLifecycle()` agar berhenti saat layar tidak terlihat dan tidak membocorkan resource.

### Navigasi dan lifecycle

- Gunakan Navigation Compose dengan route yang type-safe (serializable route) untuk project baru.
- Argumen navigasi seminimal mungkin: kirim ID, bukan objek utuh.
- Hormati lifecycle: pekerjaan latar memakai WorkManager, bukan coroutine yang menggantung di Activity.
- Tangani perubahan konfigurasi (rotasi, dark mode) tanpa kehilangan state; state penting disimpan di ViewModel/`SavedStateHandle`.
- Proses kematian (process death) harus ditangani: layar bisa dipulihkan dari saved state.

### Izin, SDK, dan kompatibilitas

- Minta izin runtime hanya saat fitur dipakai, dengan penjelasan singkat kenapa izin dibutuhkan. Tolakan izin harus ditangani dengan anggun, bukan crash.
- Targetkan `targetSdk` terbaru yang diwajibkan Play Store; `minSdk` dipilih berdasarkan data pengguna, bukan asal rendah.
- Uji di perangkat/emulator API rendah dan tinggi, layar kecil dan besar, serta font scale besar.
- APK/AAB rilis wajib menyertakan ABI yang dibutuhkan pengguna; untuk perangkat 32-bit pastikan `armeabi-v7a` tidak terbuang oleh split yang salah.

### Aksesibilitas dan kualitas UI

- Setiap elemen interaktif punya label yang terbaca screen reader (`contentDescription` untuk ikon tanpa teks).
- Target sentuh minimal 48dp; kontras teks memenuhi WCAG AA.
- Jangan menyampaikan informasi hanya lewat warna; tambahkan ikon atau teks.
- Tampilkan keadaan loading, kosong, dan error secara eksplisit di setiap layar yang memuat data. Layar kosong tanpa penjelasan adalah bug UX.
- Animasi seperlunya dan halus; hormati pengaturan pengurangan animasi sistem.

## Contoh

```kotlin
// SALAH: state bisnis di dalam composable, ViewModel dilewati
@Composable
fun ProfileScreen(repository: UserRepository) {
    var user by remember { mutableStateOf<User?>(null) }
    LaunchedEffect(Unit) { user = repository.getUser() } // hilang saat rotasi
    Text(user?.name ?: "")
}

// BENAR: state hoisting, ViewModel memegang state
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
// BENAR: ViewModel dengan StateFlow dan UiState utuh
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

- [ ] UI Compose + Material 3 dengan tema konsisten, dark theme teruji.
- [ ] State hoisting diterapkan; state layar di ViewModel sebagai `StateFlow<UiState>`.
- [ ] Event sekali jalan terpisah dari state; ViewModel bebas `Context`/View.
- [ ] Flow dikumpulkan dengan `collectAsStateWithLifecycle()`.
- [ ] Navigasi type-safe, argumen minimal (ID saja).
- [ ] Izin diminta saat dibutuhkan dan penolakan ditangani tanpa crash.
- [ ] `targetSdk` mutakhir; teruji di API dan ukuran layar beragam.
- [ ] Aksesibilitas: contentDescription, target sentuh 48dp, kontras cukup.
- [ ] Setiap layar data punya keadaan loading, kosong, dan error yang jelas.
