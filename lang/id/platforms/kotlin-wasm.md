# Platform — Kotlin/Wasm

Panduan khusus untuk aplikasi browser Kotlin/Wasm: Compose for Web di Wasm, interop JS, disiplin ukuran bundel, deployment statis, dan penjelasan jujur tentang di mana target ini masih berkembang.

## Aturan

### Pilihan pengguna

Apakah target web adalah Wasm atau JS adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah menargetkan salah satunya, ikuti target tersebut. Jangan pernah beralih target tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `web-target: wasm|js`, ikuti pilihan tersebut tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta trade-off-nya, tunggu keputusan pengguna, lalu catat keputusan tersebut di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Trade-off |
|---|---|---|
| **Kotlin/Wasm** (`wasmJs`) | UI Compose Multiplatform di browser, kode Kotlin bersama, logika yang berat komputasi | Unduhan awal lebih besar, tooling lebih muda, dukungan browser hanya modern, ekosistem library lebih kecil |
| **Kotlin/JS** (`js`) | Situs yang berat DOM, penggunaan ekosistem npm yang dalam, kompatibilitas browser maksimum | Tidak ada jalur UI canvas Compose Multiplatform, karakteristik performa JS, model interop berbeda |

Default jika pengguna menyerahkan keputusan: Wasm untuk aplikasi Compose Multiplatform yang berbagi UI dengan target lain; JS ketika aplikasi berpusat pada DOM atau harus berjalan di browser lama.

### Tanya sebelum menambahkan

- Sebelum menambahkan dependensi JS, paket npm, atau fitur khusus browser yang merusak portabilitas kode bersama, berhenti dan tanya pengguna terlebih dahulu. Sebutkan apa yang akan ditambahkan, mengapa, alternatifnya — termasuk tidak menambahkan apa pun — dan biayanya dalam ukuran bundel, pemeliharaan, dan lock-in.
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan atas penambahan yang tidak disebutkan.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` berarti tanyakan setiap penambahan secara individual, `balanced` berarti tanyakan sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup bundel yang tercantum dengan jelas.
- Modul ini dinamis, bukan standar tetap: default-nya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa default tersebut.

### Penyiapan proyek

- Gunakan target `wasmJs` dalam proyek Kotlin Multiplatform; jaga logika bersama di `commonMain` dan kode khusus browser di `wasmJsMain` di belakang interface, bukan `expect`/`actual` yang tersebar untuk segalanya.
- Titik masuk adalah `main()` yang memasang aplikasi ke elemen DOM; `index.html` host menyediakan canvas/container dan memuat script yang dihasilkan.
- Verifikasi versi Kotlin, Compose Multiplatform, dan plugin Gradle saat ini terhadap dokumentasi resmi sebelum scaffolding (modul 02) — target ini bergerak cepat dan template usang akan rusak.
- Konfigurasikan dev server untuk pekerjaan lokal dan build produksi (`wasmJsBrowserProductionWebpack` atau tugas setara saat ini) untuk rilis; jangan pernah mengirim bundel pengembangan.

### Compose for Web (Wasm)

- Compose Multiplatform merender ke canvas: UI adalah piksel, bukan DOM. Hal itu memberikan UI yang identik piksel dengan target lain, tetapi seleksi teks, find-in-page, dan semantik pembaca layar terbatas dibandingkan DOM sungguhan.
- Sediakan informasi semantik/aksesibilitas jika framework mendukungnya, dan jangan gunakan UI canvas untuk halaman berat konten yang memerlukan SEO atau aksesibilitas mendalam — itu pekerjaan Kotlin/JS atau web biasa.
- Tangani pengubahan ukuran canvas dan rasio piksel perangkat agar UI tetap tajam dan berukuran benar saat jendela diubah ukurannya dan di-zoom.
- Font dan gambar adalah sumber daya yang dibundel: subset font, kompres gambar, dan muat aset berat secara malas; setiap kilobyte diunduh sebelum paint pertama.

### Interop JS

- Interop berjalan melalui `@JsFun`, deklarasi external, dan tipe `JsAny`. Jaga permukaan interop tetap kecil dan bungkus dalam interface Kotlin bertipe agar sisa kode tidak pernah melihat JS mentah.
- API browser (fetch, localStorage, history, notifikasi) diakses melalui interop atau kotlinx-browser jika tersedia; isolasikan API tersebut dalam implementasi `wasmJsMain` dari interface bersama.
- Data yang melintasi batas harus dikonversi secara eksplisit; jangan berasumsi objek Kotlin dan JS dapat dipertukarkan.
- Dependensi npm dideklarasikan di Gradle (`npm(...)` dalam source set wasmJs) dan dibundel oleh webpack — masing-masing menumbuhkan unduhan dan permukaan rantai pasokan. Utamakan library Kotlin dan stdlib terlebih dahulu.

### Ukuran bundel dan performa

- Binary Wasm ditambah glue JS adalah harga masuknya: ukur ukuran bundel produksi, tetapkan anggaran, dan periksa di CI.
- Aktifkan optimisasi produksi (eliminasi kode mati, minifikasi) dan sajikan dengan kompresi (gzip/brotli) dan header cache berumur panjang pada aset ber-hash.
- Tampilkan indikator pemuatan di `index.html` itu sendiri, sebelum bundel tiba; halaman putih kosong sementara megabyte diunduh terasa rusak.
- Pisahkan atau muat malas fitur berat jika tooling mendukungnya; jangan membuat layar pertama membayar kode yang jarang digunakan.
- Hindari memblokir thread utama dengan komputasi berat; potong pekerjaan lama atau pindahkan ke Web Worker melalui interop jika penting.

### Deployment

- Output adalah **situs statis**: HTML, JS, Wasm, dan aset. Deploy ke host statis mana pun (GitHub Pages, Netlify, Cloudflare Pages, nginx) — tidak diperlukan runtime server.
- Host harus menyajikan `.wasm` dengan tipe MIME `application/wasm`, atau kompilasi streaming gagal dan startup melambat atau rusak.
- Untuk routing sisi klien, konfigurasikan host untuk fallback ke `index.html` untuk path yang tidak dikenal, dan uji deep link setelah deployment.
- Tetapkan caching dengan sengaja: aset ber-hash yang immutable di-cache lama, `index.html` di-cache singkat atau tidak sama sekali, agar pembaruan benar-benar mencapai pengguna.

### Batasan kematangan — jujurlah

- Kotlin/Wasm stabil untuk penggunaan produksi di jalurnya, tetapi ekosistemnya lebih muda: lebih sedikit library menerbitkan artefak Wasm, debugging di devtools browser kurang matang daripada JS, dan beberapa API masih berkembang.
- Dukungan browser memerlukan engine modern dengan Wasm GC; browser lama tidak akan menjalankan aplikasi sama sekali. Sebutkan persyaratan tersebut alih-alih gagal diam-diam.
- Ketika library yang dibutuhkan tidak memiliki artefak Wasm, opsinya adalah interop ke padanan JS, pengganti kode bersama, atau Kotlin/JS — sampaikan pilihan tersebut kepada pengguna alih-alih menulis ulang diam-diam.
- Periksa dokumentasi resmi Kotlin/Wasm untuk batasan saat ini sebelum menjanjikan fitur (modul 02).

## Contoh

```kotlin
// SALAH: interop JS mentah tersebar di logika bersama
// commonMain
fun saveToken(token: String) {
    js("localStorage.setItem('token', token)") // tidak terkompilasi di kode bersama,
}                                              // dan mengaitkan logika ke browser

// BENAR: interface bersama, implementasi browser di wasmJsMain
// commonMain
interface TokenStorage {
    fun save(token: String)
    fun load(): String?
}

// wasmJsMain
@JsFun("(key, value) => localStorage.setItem(key, value)")
private external fun localStorageSet(key: String, value: String)

@JsFun("(key) => localStorage.getItem(key)")
private external fun localStorageGet(key: String): String?

class BrowserTokenStorage : TokenStorage {
    override fun save(token: String) = localStorageSet("token", token)
    override fun load(): String? = localStorageGet("token")
}
```

```kotlin
// SALAH: memasang Compose tanpa status pemuatan dan tanpa penanganan ukuran
fun main() {
    CanvasBasedWindow { App() } // halaman kosong sampai bundel dimuat,
}                               // canvas tetap rusak saat diubah ukurannya

// BENAR: pasang ke elemen halaman host; index.html menampilkan loader
// yang digantikan kode ini setelah frame pertama siap
@OptIn(ExperimentalComposeUiApi::class)
fun main() {
    ComposeViewport(document.body!!) {
        App()
    }
}
```

```html
<!-- index.html: loader terlihat sebelum bundel Wasm tiba -->
<body>
  <div id="loading">Memuat…</div>
  <script src="app.js"></script>
</body>
```

```kotlin
// SALAH: menambahkan paket npm untuk sesuatu yang sudah dilakukan stdlib
// build.gradle.kts
wasmJs {
    dependencies {
        implementation(npm("lodash", "4.17.21")) // megabyte untuk chunked()
    }
}

// BENAR: stdlib terlebih dahulu; npm hanya setelah bertanya, dengan biaya ukuran disebutkan
val pages = items.chunked(20)
```

## Checklist

- [ ] Target `wasmJs` dengan logika bersama di `commonMain`, kode browser terisolasi di `wasmJsMain`.
- [ ] Versi diverifikasi terhadap dokumentasi resmi saat ini sebelum scaffolding.
- [ ] Batasan UI canvas dipahami: kebutuhan aksesibilitas/SEO dinilai, semantik disediakan.
- [ ] Interop JS dibungkus dalam interface Kotlin bertipe; tidak ada JS mentah di kode bersama.
- [ ] Bundel produksi diukur terhadap anggaran, dikompresi, indikator pemuatan ditampilkan.
- [ ] Deployment statis menyajikan `application/wasm`, fallback routing dan header cache ditetapkan.
- [ ] Persyaratan dukungan browser (Wasm GC) disebutkan; rencana library yang hilang disampaikan kepada pengguna.
- [ ] Pilihan adalah milik pengguna: pola proyek yang ada, config yang tercatat di `.nyawit-skill/config.md`, atau ditanyakan, diputuskan, dan dicatat — bukan diputuskan sepihak.
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu dan menerima persetujuan.
