# Platform — Kotlin/JS Web

Kotlin/JS mengompilasi Kotlin menjadi JavaScript untuk browser. Modul ini mengatur pilihan framework, ukuran bundle, interop JS, API browser, dan batasan yang jujur: Kotlin/JS adalah teknologi SPA sisi klien, bukan jawaban SEO atau server-rendering secara bawaan. Untuk target Wasm lihat `platforms/kotlin-wasm.md`.

## Aturan

### Pilihan pengguna

Framework web adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah menggunakan suatu framework, ikuti framework tersebut. Jangan pernah bermigrasi tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `web-framework: kobweb|kvision|fritz2|react|plain`, ikuti tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Konsekuensi |
|---|---|---|
| **Kobweb** (`web-framework: kobweb`) | Situs/aplikasi Compose-HTML dengan routing, ekspor statis | Model full-stack yang opinionated; komunitas lebih kecil daripada React |
| **KVision** (`web-framework: kvision`) | Aplikasi bisnis, widget kaya, full-stack dengan Ktor | Gaya yang berat di widget; kurang idiomatis untuk situs konten |
| **Fritz2** (`web-framework: fritz2`) | UI reaktif, status yang halus, footprint kecil | Kurva belajar fungsional/reaktif |
| **React wrappers** (`web-framework: react`) | Tim yang sudah di React, ekosistem komponen yang besar | Churn wrapper, gravitasi ekosistem JS, kurang idiomatis Kotlin |
| **Plain DOM + kotlinx-html** (`web-framework: plain`) | Widget kecil, embed, halaman tanpa framework | Anda membangun routing/status/rendering sendiri |

Bawaan jika pengguna menyerahkan keputusan: Kobweb untuk situs/aplikasi baru, plain DOM untuk embed kecil. Lihat `docs/frameworks.md` untuk katalognya.

### Tanya sebelum menambahkan

- Sebelum menambahkan dependensi npm, framework CSS, skrip analytics/tracking, service worker, atau backend-for-frontend, berhenti dan tanya pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan ditambahkan, mengapa dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun atau memakai ulang yang sudah ada — dan biayanya (ukuran bundle, pemeliharaan, dampak privasi/persetujuan, ketergantungan pada vendor, dan biaya uang bila relevan).
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan itu atau laporkan keterbatasan yang dihasilkan dengan jelas.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, bawaan `balanced`): `strict` berarti tanya untuk setiap penambahan satu per satu, `balanced` berarti tanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang terdaftar dengan jelas — apa pun di luar paket yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: bawaannya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa bawaan tersebut.

### Batasan jujur: SEO dan SSR

- SPA Kotlin/JS dirender di browser; mesin pencari dan pratinjau tautan melihat shell kosong kecuali framework mengekspor HTML statis (ekspor statis Kobweb) atau server melakukan pre-render.
- Sampaikan ini sebelum membangun, bukan sesudahnya: jika pengguna membutuhkan SEO, pratinjau sosial, atau first paint yang cepat di halaman konten, opsi yang jujur adalah ekspor statis, situs yang dirender server (Ktor + kotlinx-html), atau stack yang berbeda. Jangan menjanjikan SEO dari SPA yang hanya di klien.
- Ukur dan laporkan ukuran bundle produksi (ter-gzip) pada setiap rilis; bundle Kotlin/JS tidak kecil secara bawaan.

### Ukuran bundle dan performa

- Kirim build produksi (`browserProductionWebpack` atau padanan framework) dengan eliminasi dead-code; jangan pernah men-deploy bundle pengembangan.
- Impor pustaka npm dengan sengaja: satu dependensi berat dapat melampaui seluruh runtime Kotlin. Utamakan pustaka Kotlin (Ktor client, kotlinx-serialization) daripada padanan JS.
- Lakukan code-split per rute ketika framework mendukungnya; lazy-load layar dan editor yang berat.
- Tetapkan header cache panjang pada aset yang ter-hash dan no-cache pada `index.html`; shell basi yang menunjuk ke chunk yang sudah dihapus adalah pemadaman klasik.
- Gambar diberi ukuran dan dikompresi untuk web; tidak ada gambar hero multi-megabyte karena file desain memilikinya.

### Interop JS

- Deklarasikan API eksternal dengan deklarasi `external` yang bertipe dalam satu file interop per pustaka; jangan pernah menyebarkan panggilan `dynamic` atau `js("...")` ke seluruh logika bisnis.
- Bungkus `dynamic` di batas dan konversi ke tipe Kotlin segera; `dynamic` tidak boleh bocor ke kode domain.
- Pin versi dependensi npm di build Gradle; dependensi JS yang mengambang adalah risiko rantai pasok dan reproduksibilitas.
- Ingat angka Kotlin/JS: `Long` bukanlah angka JS, overflow `Int` berperilaku berbeda dari JVM — validasi di batas API.

### API browser, status, dan keamanan

- Routing menggunakan History API dengan URL nyata; deep link dan refresh di rute mana pun harus berfungsi (fallback server ke `index.html` dikonfigurasi dan diuji).
- Simpan hanya yang dibutuhkan di `localStorage`/`IndexedDB`; jangan pernah menyimpan token atau rahasia di `localStorage` — utamakan cookie HttpOnly dari backend.
- Semua data server tidak tepercaya: render teks sebagai teks, jangan pernah menyuntikkan HTML mentah dari respons API (XSS). Sanitasi adalah pengecualian, dengan pustaka yang disebutkan dan alasan.
- Tangani jaringan offline dan lambat secara eksplisit: status memuat, kesalahan, dan coba lagi untuk setiap fetch; tidak ada spinner tanpa akhir.
- Aksesibilitas tidak opsional: HTML semantik, label pada input, pengelolaan fokus saat rute berubah, dapat dioperasikan dengan keyboard, kontras.
- Uji di mesin browser nyata (Karma/Playwright melalui setup tes framework); tes logika berjalan di Node, perilaku DOM tidak.

## Contoh

```kotlin
// SALAH: dynamic bocor ke mana-mana, injeksi HTML mentah, token di localStorage
fun showUser(json: dynamic) {
    document.getElementById("app")!!.innerHTML = "<h1>${json.name}</h1>" // XSS
    window.localStorage.setItem("token", json.token as String)           // bisa dicuri
}

// BENAR: model bertipe di batas, teks dirender sebagai teks
@Serializable
data class User(val id: Long, val name: String)

fun showUser(user: User) {
    val heading = document.createElement("h1")
    heading.textContent = user.name // jangan pernah innerHTML dengan data server
    document.getElementById("app")?.replaceChildren(heading)
}
```

```kotlin
// BENAR: deklarasi external bertipe, dibungkus sekali, digunakan sebagai Kotlin
external interface ChartOptions { var type: String; var data: dynamic }

@JsModule("chart.js")
external class Chart(ctx: dynamic, options: ChartOptions)

fun renderSalesChart(canvasId: String, labels: List<String>, values: List<Int>) {
    val ctx = (document.getElementById(canvasId) as HTMLCanvasElement)
        .getContext("2d")
    val options = js("({})").unsafeCast<ChartOptions>().apply {
        type = "bar"
        data = js("({ labels: [], datasets: [{ data: [] }] })")
    }
    // dynamic tetap di dalam wrapper interop ini; pemanggil hanya melihat tipe Kotlin
    Chart(ctx, options)
}
```

## Checklist

- [ ] Framework adalah pilihan yang tercatat; batasan SEO/SSR dinyatakan dengan jujur sebelum membangun.
- [ ] Bundle produksi dibangun dengan DCE; ukuran ter-gzip diukur dan dilaporkan; header cache benar.
- [ ] Dependensi npm di-pin dan dibenarkan; pustaka berat disetujui, bukan diasumsikan.
- [ ] Interop bertipe dan terkandung; tidak ada `dynamic`/`js()` di kode domain; jebakan `Long`/angka ditangani.
- [ ] Deep link dan refresh berfungsi di setiap rute; status memuat/kesalahan/coba lagi ada untuk fetch.
- [ ] Tidak ada token di `localStorage`; data server dirender sebagai teks, jangan pernah HTML mentah.
- [ ] HTML semantik, label, pengelolaan fokus, pengoperasian keyboard diverifikasi di browser nyata.
- [ ] Pilihan adalah pilihan pengguna: pola proyek yang sudah ada, konfigurasi yang tercatat di `.nyawit-skill/config.md`, atau ditanyakan, diputuskan, dan dicatat — bukan diputuskan secara sepihak.
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu dan menerima persetujuan.
