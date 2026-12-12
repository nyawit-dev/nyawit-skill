# 12 — Performa

Cepat adalah fitur, tetapi menebak bukanlah optimasi. Modul ini mengatur pengukuran sebelum optimasi, performa Compose, startup, memori, dan ukuran — dengan bukti, bukan mitos.

## Aturan

### Pilihan pengguna

Anggaran performa adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah memiliki anggaran, benchmark, atau baseline profile, ikuti semuanya. Jangan pernah menghapusnya tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `performance-budget: standard|strict`, ikuti pilihan itu tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat keputusan itu di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Cocok untuk | Konsekuensi |
|---|---|---|
| **Standard** | Kebanyakan aplikasi: tidak ada jank di alur utama, startup wajar, perbaikan terukur untuk kelambatan yang dilaporkan | Overhead rendah; kasus ekstrem mungkin butuh pengerjaan lanjutan nanti |
| **Strict** | Perangkat kelas bawah, daftar/media besar, performa sebagai nilai jual | Baseline profile, macrobenchmark di CI, anggaran ukuran; biaya berkelanjutan yang nyata |

Default jika pengguna menyerahkan keputusan: standard, dan ajukan strict jika perangkat target kelas bawah (mis. Android TV box, ponsel entry-level).

### Tanya sebelum menambahkan

- Sebelum menambahkan library performa, lapisan caching, atau pekerjaan optimasi di luar tugas, berhenti dan tanya pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan ditambahkan, mengapa dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun atau memakai ulang yang sudah ada — dan biayanya (dependensi baru, pemeliharaan, dampak runtime atau migrasi, lock-in, dan uang bila relevan).
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukan persetujuan atas penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan itu atau laporkan dengan jelas keterbatasan yang timbul.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` berarti tanyakan setiap penambahan satu per satu, `balanced` berarti tanyakan sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan boleh mencakup bundel yang terdaftar jelas — apa pun di luar bundel yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: default-nya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa default tersebut.

### Ukur sebelum mengoptimasi

- **Tidak ada pengukuran, tidak ada optimasi.** Reproduksi kelambatannya, ukur (Android Studio Profiler, Macrobenchmark, `measureTimeMillis` di sekitar tersangka, timing server), perbaiki bottleneck yang terukur, ukur lagi. Laporkan angka sebelum/sesudah.
- Optimasi jalur panas yang dirasakan pengguna: startup, scrolling, tindakan utama setiap layar. Mikro-optimasi yang tidak dirasakan siapa pun adalah churn kode, bukan pekerjaan performa.
- Waspadai optimasi prematur yang mengorbankan keterbacaan: kode jelas terlebih dahulu (modul 01), optimasi di tempat yang ditunjuk bukti.
- Uji di hardware seperti milik pengguna: emulator flagship menyembunyikan jank yang ditampakkan TV box kelas bawah atau ponsel entry-level.

### Performa Compose

- Lewatkan parameter yang stabil: utamakan data immutable (`val`, data class dengan tipe stabil, `@Immutable`/`@Stable` bila benar) agar Compose bisa melewatkan rekomposisi. Koleksi tidak stabil (`MutableList`, `List` biasa dari sumber tidak stabil) menggagalkan skipping — gunakan wrapper immutable atau anotasi dengan jujur.
- Hoist state dan baca serendah mungkin: membaca state yang sering berubah di posisi tinggi pohon merekomposisi semua di bawahnya. Tunda pembacaan dengan lambda (`Modifier.offset { }`, `graphicsLayer { }`) untuk animasi dan scroll.
- Daftar menggunakan `LazyColumn`/`LazyRow` dengan `key` stabil; jangan pernah menampilkan daftar panjang dengan `Column` + `forEach`. Isi item harus murah: tidak ada komputasi berat, pemformatan, atau decoding gambar di dalam komposisi item.
- `remember` perhitungan mahal; `derivedStateOf` untuk state yang dihitung dari state lain. Jangan mengalokasikan objek (formatter, painter, lambda yang menangkap nilai berubah) di setiap rekomposisi pada jalur panas.
- Gambar dimuat melalui library gambar (Coil) berukuran sesuai ukuran tampilnya, dengan placeholder; jangan pernah men-decode bitmap resolusi penuh menjadi thumbnail.

### Startup dan ukuran

- Jaga `Application.onCreate` dan pekerjaan layar pertama seminimal mungkin: tunda inisialisasi non-esensial (analytics, prefetch, graf DI berat) hingga setelah frame pertama atau ke latar belakang.
- Kirim Baseline Profile untuk build rilis Android agar jalur kritis di-AOT-compile; itu kemenangan startup besar termurah yang tersedia.
- Shrinking R8 dan resource shrinking aktif di rilis; periksa ukuran APK/AAB setelah menambahkan dependensi dan laporkan pertumbuhannya. Pisah berdasarkan ABI/densitas melalui app bundle alih-alih mengirim setiap native library ke setiap perangkat.
- Hindari library yang berat di reflection atau annotation processing pada jalur startup bila ada alternatif lebih ringan — tetapi hanya beralih dengan pengukuran dan persetujuan pengguna (tanya sebelum menambahkan, di atas).

### Memori dan kebocoran

- Jangan pernah menyimpan Activity/Context, View, atau state Compose di singleton atau field statis (lihat aturan scope modul 05). Gunakan `applicationContext` bila context berumur panjang tidak terhindarkan.
- Kumpulkan flow secara sadar lifecycle (`collectAsStateWithLifecycle`, `repeatOnLifecycle`); collector yang hidup lebih lama dari layarnya bocor dan membuang pekerjaan.
- Batalkan pekerjaan bersama scope-nya: coroutine milik lifecycle (`viewModelScope`, scope request), tidak pernah `GlobalScope`. Loop panjang memeriksa pembatalan.
- Data besar di-stream, tidak dimuat utuh: paginasi daftar dan query database, stream file alih-alih membacanya utuh ke memori.

### Coroutine dan threading

- Main thread hanya untuk UI. Disk, jaringan, parsing, dan komputasi berat berjalan di `Dispatchers.IO`/`Default` sebagaimana mestinya; menginjeksi dispatcher (modul 05) menjaga ini tetap bisa diuji (modul 07).
- Jangan memblokir thread: tidak ada `Thread.sleep`, tidak ada `runBlocking` di jalur request aplikasi/server, tidak ada I/O sinkron di main thread.
- Structured concurrency: fan-out dengan `async`/`awaitAll` bila independen, dan batasi paralelisme untuk pekerjaan massal alih-alih meluncurkan coroutine tak terbatas.

## Contoh

```kotlin
// SALAH: parameter tidak stabil + pekerjaan berat di dalam komposisi, merekomposisi terus
@Composable
fun ProductList(products: MutableList<Product>) {
    Column {
        products.forEach { product ->
            val label = SimpleDateFormat("dd MMM yyyy").format(product.createdAt)
            Text("${product.name} — $label")
        }
    }
}

// BENAR: model stabil, daftar lazy dengan key, pemformatan dilakukan sekali di mapper
@Immutable
data class ProductUi(val id: String, val name: String, val createdLabel: String)

@Composable
fun ProductList(products: List<ProductUi>) {
    LazyColumn {
        items(products, key = { it.id }) { product ->
            Text("${product.name} — ${product.createdLabel}")
        }
    }
}
```

```kotlin
// SALAH: membaca state scroll di posisi tinggi pohon merekomposisi seluruh layar
@Composable
fun Screen(scrollState: ScrollState) {
    val offset = scrollState.value // dibaca di sini: semua di bawah merekomposisi
    Column(Modifier.offset(y = offset.dp)) { /* seluruh layar */ }
}

// BENAR: tunda pembacaan ke fase layout dengan lambda
@Composable
fun Screen(scrollState: ScrollState) {
    Column(Modifier.offset { IntOffset(0, scrollState.value) }) { /* seluruh layar */ }
}
```

```kotlin
// SALAH: inisialisasi berat memblokir frame pertama
class App : Application() {
    override fun onCreate() {
        super.onCreate()
        Analytics.init(this)          // jaringan + disk
        ImageCache.warmUp(this)       // men-decode bitmap
        SyncEngine.start(this)        // memulai worker
    }
}

// BENAR: onCreate minimal; tunda sisanya hingga setelah frame pertama / latar belakang
class App : Application() {
    override fun onCreate() {
        super.onCreate()
        startKoin { modules(appModule) } // hanya definisi graf, pembuatan lazy
    }
}
```

```kotlin
// SALAH: mengoptimasi berdasarkan perasaan, tanpa angka, keterbacaan dikorbankan
// "StringBuilder lebih cepat" ditaburkan di jalur kode dingin

// BENAR: ukur, perbaiki bottleneck, laporkan sebelum/sesudah
val elapsed = measureTimeMillis { repository.refresh() }
logger.info { "refresh memakan ${elapsed}ms" } // 1840ms sebelum, 210ms setelah batching
```

```kotlin
// SALAH: singleton menyimpan Activity — kebocoran plus referensi UI basi
object Tracker {
    lateinit var activity: Activity
}

// BENAR: applicationContext untuk kebutuhan berumur panjang, tidak ada yang berbentuk UI di singleton
class Tracker(context: Context) {
    private val appContext = context.applicationContext
}
```

## Checklist

- [ ] Anggaran performa adalah pilihan pengguna (pola proyek, `performance-budget:` tercatat di config, atau ditanyakan dan dicatat).
- [ ] Tidak ada yang ditambahkan pada tahap ini (library performa, lapisan caching, optimasi prematur) tanpa bertanya terlebih dahulu dan menerima persetujuan.
- [ ] Setiap optimasi didukung pengukuran sebelum/sesudah di hardware representatif, dilaporkan dengan angka.
- [ ] Parameter Compose stabil, daftar panjang lazy dengan key, dan komposisi item tidak melakukan pekerjaan berat.
- [ ] Pembacaan state ditunda bila sering berubah (scroll/animasi) alih-alih merekomposisi seluruh layar.
- [ ] Jalur startup minimal, init non-esensial ditunda, Baseline Profile dikirim untuk rilis Android.
- [ ] Build rilis memiliki shrinking R8/resource aktif; pertumbuhan ukuran dari dependensi baru diperiksa dan dilaporkan.
- [ ] Tidak ada Activity/View/state Compose yang disimpan singleton; flow dikumpulkan sadar lifecycle; tidak ada `GlobalScope`.
- [ ] Main thread hanya untuk UI; dispatcher diinjeksi dan pekerjaan berat berjalan di luar main.
- [ ] Data besar dipaginasi/di-stream, tidak dimuat utuh ke memori.
