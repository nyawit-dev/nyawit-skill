# Platform — Compose Multiplatform

Compose Multiplatform berbagi UI antara Android, iOS, desktop, dan web dari satu basis kode Kotlin. Modul ini mengatur batas UI bersama dan penyesuaian per platform.

## Aturan

### UI bersama, pengalaman per platform

- Taruh composable, tema, dan state UI di `commonMain`. Logika tetap di lapisan domain/ViewModel bersama.
- **Jangan memaksakan pola interaksi satu platform ke platform lain.** Navigasi bawah cocok di ponsel; di desktop, sidebar dan menu bar lebih wajar. Sediakan varian layout berdasarkan ukuran jendela, bukan berdasarkan nama platform semata.
- Gunakan layout adaptif: satu kolom di layar sempit, dua kolom (daftar-detail) di layar lebar.
- Perbedaan platform yang tidak bisa dibagi (file picker, notifikasi, berbagi) diabstraksikan lewat interface dan diimplementasikan per target.
- Gunakan Material 3 dari Compose Multiplatform agar tampilan konsisten; sesuaikan tipografi dan kepadatan untuk desktop.

### State dan navigasi

- State hoisting tetap berlaku: composable menerima state dan callback; ViewModel bersama memegang `StateFlow`.
- Navigasi memakai library multiplatform (Navigation Compose KMP atau Decompose) dengan route type-safe.
- Back stack dan tombol/gesture kembali harus berperilaku benar di Android dan iOS; di desktop sediakan tombol kembali yang terlihat.
- Simpan state yang harus bertahan dari perubahan ukuran jendela/rotasi di ViewModel, bukan di `remember` biasa.

### Resources

- Gunakan **Compose Multiplatform resources** (`Res.drawable`, `Res.string`) untuk gambar, ikon, dan string bersama.
- String UI tidak hardcode di composable; masukkan ke resources agar bisa diterjemahkan.
- Font bersama didaftarkan lewat resources dan dipakai di tema.
- Periksa ukuran aset: gambar besar untuk desktop tidak perlu ikut ke aplikasi ponsel bila bisa dipisah per target.

### Desktop dan web

- Di desktop, atur `Window` dengan judul, ikon, ukuran awal, dan ukuran minimum yang masuk akal.
- Dukung keyboard: fokus terlihat, Tab berpindah logis, shortcut umum (mis. Ctrl/Cmd+S) untuk aksi utama.
- Di web (Wasm/JS), perhatikan waktu muat awal dan ukuran bundle; tampilkan indikator loading.
- Uji aplikasi di setiap target yang dirilis, bukan hanya Android. Perbedaan rendering dan input nyata adanya.

### Kualitas

- Sediakan preview untuk composable bersama dengan data contoh.
- Aksesibilitas tetap wajib di semua target: label semantik, kontras, target sentuh/klik cukup besar.
- Hindari API Compose Android-only di `commonMain` (mis. `LocalContext`); gunakan abstraksi.
- Versi Compose Multiplatform dan Kotlin harus pasangan yang kompatibel; kelola lewat version catalog.

## Contoh

```kotlin
// SALAH: LocalContext (Android-only) di commonMain
@Composable
fun ShareButton(text: String) {
    val context = LocalContext.current // tidak ada di iOS/desktop
    Button(onClick = { shareText(context, text) }) { Text("Bagikan") }
}

// BENAR: kemampuan platform diabstraksikan, disuntikkan dari luar
interface Sharer {
    fun share(text: String)
}

@Composable
fun ShareButton(text: String, sharer: Sharer) {
    Button(onClick = { sharer.share(text) }) { Text("Bagikan") }
}
```

```kotlin
// BENAR: layout adaptif berdasarkan lebar jendela
@Composable
fun OrdersScreen(state: OrdersUiState, onOrderClick: (Long) -> Unit) {
    BoxWithConstraints {
        if (maxWidth < 600.dp) {
            OrderList(state.orders, onOrderClick)
        } else {
            Row {
                OrderList(state.orders, onOrderClick, modifier = Modifier.weight(1f))
                OrderDetail(state.selected, modifier = Modifier.weight(2f))
            }
        }
    }
}
```

```kotlin
// BENAR: entry point desktop dengan window yang layak
fun main() = application {
    Window(
        onCloseRequest = ::exitApplication,
        title = "Nyawit Orders",
        state = rememberWindowState(width = 1100.dp, height = 750.dp)
    ) {
        App()
    }
}
```

```kotlin
// BENAR: string dan gambar dari resources bersama
@Composable
fun EmptyOrders() {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Image(
            painter = painterResource(Res.drawable.empty_orders),
            contentDescription = null
        )
        Text(stringResource(Res.string.orders_empty))
    }
}
```

## Checklist

- [ ] Composable, tema, dan state UI di `commonMain`; logika di ViewModel/domain bersama.
- [ ] Layout adaptif per ukuran jendela; pola interaksi disesuaikan per platform.
- [ ] Kemampuan platform diabstraksikan lewat interface, bukan API platform di kode bersama.
- [ ] Navigasi multiplatform type-safe; perilaku back benar di semua target.
- [ ] String/gambar/font lewat Compose resources, tidak hardcode.
- [ ] Desktop: window berjudul, ukuran minimum, dukungan keyboard.
- [ ] Web: indikator loading dan ukuran bundle diperhatikan.
- [ ] Setiap target rilis diuji langsung, bukan hanya Android.
- [ ] Versi Kotlin dan Compose Multiplatform kompatibel lewat version catalog.
