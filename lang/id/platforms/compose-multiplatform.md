# Platform — Compose Multiplatform

Compose Multiplatform berbagi UI antara Android, iOS, desktop, dan web dari satu codebase Kotlin. Modul ini mengatur batas UI bersama dan adaptasi per platform.

## Aturan

### Pilihan pengguna

Pendekatan navigasi dan konfirmasi UI adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah menggunakan suatu pendekatan, ikuti pendekatan tersebut. Jangan pernah bermigrasi tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `navigation: ...` dan/atau `ui: compose-multiplatform`, ikuti pilihan tersebut tanpa bertanya lagi.
3. **Tanyakan kepada pengguna.** Jika keduanya tidak ada, tawarkan opsi-opsi di bawah ini beserta trade-off-nya, tunggu keputusan pengguna, lalu catat keputusan tersebut di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

Pertama, konfirmasikan kepada pengguna bahwa UI Compose Multiplatform bersama memang diinginkan (`ui: compose-multiplatform`); jika mereka lebih memilih UI native per platform, ikuti `platforms/kotlin-multiplatform.md` alih-alih memaksakan UI bersama.

| Pilihan | Paling cocok untuk | Trade-off |
|---|---|---|
| **Navigation Compose (KMP)** | Navigasi layar/back-stack standar | Resmi, route type-safe; kematangan API bervariasi menurut target/versi |
| **Decompose** | Arsitektur berbasis komponen dengan navigasi yang sadar lifecycle | Kuat dan benar-benar multiplatform; kurva belajar lebih curam |
| **Navigasi manual** | Aplikasi sangat kecil dengan segelintir layar | Tanpa dependensi; back stack dan pemulihan state dibuat sendiri |

Default jika pengguna menyerahkan keputusan: UI Compose Multiplatform bersama dengan Navigation Compose type-safe, disesuaikan per platform.

### Tanya sebelum menambahkan

- Sebelum menambahkan library UI, framework navigasi, atau target baru, berhenti dan tanyakan kepada pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan ditambahkan, mengapa hal itu dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun atau menggunakan kembali yang sudah ada — dan biayanya (dependensi baru, pemeliharaan, dampak runtime atau migrasi, lock-in, dan biaya uang bila relevan).
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan tersebut atau laporkan dengan jelas keterbatasan yang timbul.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` berarti bertanya tentang setiap penambahan satu per satu, `balanced` berarti bertanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang disebutkan dengan jelas — apa pun di luar paket yang disetujui tersebut tetap memerlukan pertanyaan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: default-nya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa default tersebut.

### UI bersama, pengalaman per platform

- Letakkan composable, tema, dan state UI di `commonMain`. Logika tetap di layer domain/ViewModel bersama.
- **Jangan paksakan pola interaksi satu platform ke platform lain.** Navigasi bawah cocok untuk ponsel; di desktop, sidebar dan menu bar lebih natural. Sediakan varian layout berdasarkan ukuran jendela, bukan sekadar nama platform.
- Gunakan layout adaptif: satu kolom di layar sempit, dua kolom (list-detail) di layar lebar.
- Perbedaan platform yang tidak dapat dibagikan (file picker, notifikasi, berbagi) diabstraksikan di balik interface dan diimplementasikan per target.
- Gunakan Material 3 dari Compose Multiplatform untuk tampilan yang konsisten; sesuaikan tipografi dan kepadatan untuk desktop.

### State dan navigasi

- State hoisting tetap berlaku: composable menerima state dan callback; ViewModel bersama memegang `StateFlow`.
- Navigasi menggunakan library multiplatform (Navigation Compose KMP atau Decompose) dengan route type-safe.
- Back stack dan tombol/gesture kembali harus berperilaku benar di Android dan iOS; di desktop, sediakan tombol kembali yang terlihat.
- Simpan state yang harus bertahan terhadap perubahan ukuran jendela/rotasi di ViewModel, bukan di `remember` biasa.

### Sumber daya

- Gunakan **sumber daya Compose Multiplatform** (`Res.drawable`, `Res.string`) untuk gambar, ikon, dan string bersama.
- String UI tidak di-hardcode di composable; letakkan di sumber daya agar dapat diterjemahkan.
- Font bersama didaftarkan melalui sumber daya dan digunakan di tema.
- Periksa ukuran aset: gambar besar untuk desktop tidak perlu dikirim dalam aplikasi ponsel jika dapat dipisah per target.

### Desktop dan web

- Di desktop, konfigurasikan `Window` dengan judul, ikon, ukuran awal, dan ukuran minimum yang masuk akal.
- Dukung keyboard: fokus yang terlihat, urutan Tab yang logis, pintasan umum (misalnya Ctrl/Cmd+S) untuk tindakan utama.
- Di web (Wasm/JS), perhatikan waktu muat awal dan ukuran bundle; tampilkan indikator pemuatan.
- Uji aplikasi di setiap target yang dirilis, bukan hanya Android. Perbedaan rendering dan input itu nyata.

### Kualitas

- Sediakan preview untuk composable bersama dengan data contoh.
- Aksesibilitas tetap wajib di semua target: label semantik, kontras, target sentuh/klik yang cukup besar.
- Hindari API Compose khusus Android di `commonMain` (misalnya `LocalContext`); gunakan abstraksi.
- Versi Compose Multiplatform dan Kotlin harus merupakan pasangan yang kompatibel; kelola keduanya melalui version catalog.

## Contoh

```kotlin
// SALAH: LocalContext (khusus Android) di commonMain
@Composable
fun ShareButton(text: String) {
    val context = LocalContext.current // tidak ada di iOS/desktop
    Button(onClick = { shareText(context, text) }) { Text("Bagikan") }
}

// BENAR: kapabilitas platform diabstraksikan, di-inject dari luar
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
// BENAR: titik masuk desktop dengan jendela yang layak
fun main() = application {
    Window(
        onCloseRequest = ::exitApplication,
        title = "Pesanan Nyawit",
        state = rememberWindowState(width = 1100.dp, height = 750.dp)
    ) {
        App()
    }
}
```

```kotlin
// BENAR: string dan gambar dari sumber daya bersama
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

- [ ] Composable, tema, dan state UI ada di `commonMain`; logika ada di ViewModel/domain bersama.
- [ ] Layout menyesuaikan ukuran jendela; pola interaksi disesuaikan per platform.
- [ ] Kapabilitas platform diabstraksikan di balik interface, bukan API platform di kode bersama.
- [ ] Navigasi multiplatform dan type-safe; perilaku kembali benar di semua target.
- [ ] String/gambar/font melalui sumber daya Compose, tidak di-hardcode.
- [ ] Desktop: jendela berjudul, ukuran minimum, dukungan keyboard.
- [ ] Web: indikator pemuatan dan ukuran bundle dipertimbangkan.
- [ ] Setiap target yang dirilis diuji langsung, bukan hanya Android.
- [ ] Versi Kotlin dan Compose Multiplatform kompatibel melalui version catalog.
- [ ] Pilihan adalah milik pengguna: pola proyek yang sudah ada, config yang tercatat di `.nyawit-skill/config.md`, atau ditanyakan, diputuskan, dan dicatat — bukan diputuskan sepihak.
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu dan menerima persetujuan.
