# 11 — Offline-First dan Sinkronisasi

Aplikasi yang mati tanpa koneksi jaringan mengecewakan penggunanya tepat saat kondisi terburuk. Modul ini mengatur data local-first, mediasi repository, dan sinkronisasi antara perangkat dan server.

## Aturan

### Pilihan pengguna

Strategi sinkronisasi adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah memiliki pendekatan data/sinkronisasi, ikuti pendekatan itu. Jangan pernah migrasi tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `sync-strategy: pull|push|two-way|none`, ikuti pilihan itu tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat keputusan itu di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Cocok untuk | Konsekuensi |
|---|---|---|
| **Pull** | Konten yang kebanyakan dibaca: katalog, artikel, dashboard | Sederhana dan tangguh; editan pengguna butuh jalur lain |
| **Push** | Data buatan pengguna yang dikirim ke atas: formulir, log, unggahan | Penulisan antre secara lokal; membaca keadaan server terbaru terbatas |
| **Two-way** | Data kolaboratif atau yang bisa diedit di banyak perangkat | Edit offline penuh; resolusi konflik menjadi pekerjaan nyata |
| **None** | Alat yang selalu online di mana data basi lebih buruk daripada error | Paling sederhana; aplikasi tidak bisa dipakai offline, atas keputusan eksplisit |

Default jika pengguna menyerahkan keputusan: pull untuk data yang kebanyakan dibaca, two-way hanya bila edit offline adalah kebutuhan yang dinyatakan.

### Tanya sebelum menambahkan

- Sebelum menambahkan sync engine, background worker, atau kompleksitas resolusi konflik di luar tugas, berhenti dan tanya pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan ditambahkan, mengapa dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun atau memakai ulang yang sudah ada — dan biayanya (dependensi baru, pemeliharaan, dampak runtime atau migrasi, lock-in, dan uang bila relevan).
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukan persetujuan atas penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan itu atau laporkan dengan jelas keterbatasan yang timbul.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` berarti tanyakan setiap penambahan satu per satu, `balanced` berarti tanyakan sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan boleh mencakup bundel yang terdaftar jelas — apa pun di luar bundel yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: default-nya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa default tersebut.

### Sumber kebenaran lokal

- Database lokal adalah satu-satunya sumber kebenaran untuk UI. Layar mengamati data lokal (mis. `Flow` dari Room/SQLDelight); jaringan menulis ke database, tidak pernah langsung ke state UI.
- Repository memediasi: repository yang memutuskan kapan membaca lokal, kapan mengambil dari remote, dan cara menggabungkannya. ViewModel dan UI tidak pernah memanggil jaringan dan database secara terpisah (lihat modul 04).
- Setiap entitas yang tersinkronisasi memiliki ID stabil yang dibuat di klien (UUID) agar record yang dibuat offline tidak bertabrakan saat tiba di server.
- Lacak metadata sinkronisasi per record bila dibutuhkan: `updatedAt`, `isDirty`/`pendingSync`, dan flag soft-delete. Menghapus permanen record yang belum tersinkronisasi akan menghilangkan penghapusannya.

### Strategi sinkronisasi

- **Pull**: ambil perubahan sejak sinkronisasi terakhir (delta berdasarkan timestamp/cursor bila API mengizinkan), upsert ke DB lokal dalam satu transaksi, lalu perbarui penanda sinkronisasi terakhir. Unduh ulang penuh adalah jalan terakhir, bukan kebiasaan.
- **Push**: antrekan perubahan lokal di tabel outbox; worker mengosongkan antrean secara berurutan, menandai record bersih hanya setelah pengakuan server. Push yang gagal membiarkan record tetap dirty untuk dicoba lagi — jangan pernah menandai bersih secara optimistis.
- **Two-way**: pull dan push dengan penanganan konflik eksplisit (di bawah). Urutan penting: push perubahan lokal, lalu pull, atau tentukan dan dokumentasikan kebalikannya — tetapi pilih satu dan konsisten.
- Sinkronisasi bersifat idempoten: memutar ulang push atau pull yang sama dua kali tidak boleh menduplikasi atau merusak data. Gunakan ID buatan klien dan upsert server untuk menjaminnya.

### Resolusi konflik

- Pilih kebijakannya bersama pengguna sebelum membangun sinkronisasi two-way; jangan menemukan konflik di produksi.
- **Last-write-wins** (berdasarkan `updatedAt`): sederhana, dapat diterima untuk field berisiko rendah; diam-diam menghilangkan editan, jadi jangan pernah untuk uang atau dokumen bersama.
- **Server-wins**: perubahan lokal dibuang saat konflik; dapat diprediksi, tetapi pengguna bisa kehilangan pekerjaan offline — tampilkan itu di UI.
- **Manual/merge**: simpan kedua versi dan biarkan pengguna atau aturan merge memutuskan; paling benar, paling banyak pekerjaan.
- Perbedaan jam itu nyata: utamakan timestamp server atau penghitung versi daripada memercayai jam perangkat untuk pengurutan.

### Sinkronisasi latar belakang dan percobaan ulang

- Gunakan pekerjaan latar belakang platform (WorkManager di Android, setaranya di target lain) dengan batasan jaringan; jangan membuat aplikasi tetap terjaga untuk polling.
- Coba lagi dengan exponential backoff dan jitter, dengan jumlah percobaan maksimum. Bedakan kegagalan yang bisa dicoba lagi (jaringan, 5xx) dari yang permanen (validasi 4xx) — kegagalan permanen ditampilkan ke pengguna, tidak dicoba lagi selamanya.
- Sinkronisasi harus bertahan dari kematian proses: state tinggal di database (outbox, penanda), bukan di memori.
- Batch bila memungkinkan; hormati baterai dan koneksi bermeter untuk payload besar, dan biarkan pengguna memicu sinkronisasi manual.

### Kesegaran data di UI

- Tampilkan kesegaran data dengan jujur: "diperbarui 5 menit lalu", indikator offline, atau lencana perubahan tertunda. Jangan pernah menampilkan data basi seolah-olah live.
- Offline adalah keadaan, bukan error: konten cache tampil normal dengan pemberitahuan offline; empty state membedakan "belum ada data" dari "tidak bisa memuat".
- Pembaruan UI optimistis hanya diizinkan bila rollback saat sinkronisasi gagal sudah diterapkan dan terlihat oleh pengguna.

## Contoh

```kotlin
// SALAH: state UI diisi langsung dari jaringan; offline berarti layar error
class ProductViewModel(private val api: ProductApi) : ViewModel() {
    val products = MutableStateFlow<List<Product>>(emptyList())
    fun load() {
        viewModelScope.launch {
            products.value = api.getProducts() // melempar saat offline, tidak ada cache
        }
    }
}

// BENAR: UI mengamati database lokal; refresh jaringan menulis ke dalamnya
class ProductRepository(
    private val dao: ProductDao,
    private val api: ProductApi,
) {
    fun observeProducts(): Flow<List<Product>> = dao.observeAll()

    suspend fun refresh() {
        val remote = api.getProducts()
        dao.upsertAll(remote.map { it.toEntity() })
    }
}
```

```kotlin
// SALAH: menandai record tersinkronisasi sebelum server mengonfirmasi; crash menghilangkannya
suspend fun pushOrder(order: Order) {
    dao.markClean(order.id)
    api.uploadOrder(order)
}

// BENAR: pola outbox — bersih hanya setelah pengakuan server
suspend fun pushPending() {
    for (order in dao.pendingOrders()) {
        try {
            api.uploadOrder(order)
            dao.markClean(order.id)
        } catch (e: IOException) {
            // tetap dirty; WorkManager mencoba lagi dengan backoff
            throw e
        }
    }
}
```

```kotlin
// SALAH: hapus permanen sebelum sinkronisasi; server tidak pernah tahu penghapusannya
dao.deleteById(id)

// BENAR: soft delete dengan metadata sinkronisasi, dibersihkan setelah pengakuan
dao.markDeleted(id, updatedAt = clock.now())
// sinkronisasi mendorong penghapusan, lalu baris dihapus secara fisik
```

```kotlin
// SALAH: mencoba lagi setiap kegagalan selamanya, termasuk error 4xx permanen
while (true) {
    try { api.upload(order); break }
    catch (e: Exception) { delay(1_000) }
}

// BENAR: backoff untuk kegagalan yang bisa dicoba lagi, tampilkan yang permanen
val request = OneTimeWorkRequestBuilder<SyncWorker>()
    .setConstraints(
        Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()
    )
    .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS)
    .build()
WorkManager.getInstance(context).enqueueUniqueWork("sync", ExistingWorkPolicy.KEEP, request)
// Di dalam worker: IOException/5xx -> Result.retry(); 4xx -> Result.failure() + beri tahu pengguna
```

## Checklist

- [ ] Strategi sinkronisasi adalah pilihan pengguna (pola proyek, `sync-strategy:` tercatat di config, atau ditanyakan dan dicatat).
- [ ] Tidak ada yang ditambahkan pada tahap ini (sync engine, background worker, kompleksitas resolusi konflik) tanpa bertanya terlebih dahulu dan menerima persetujuan.
- [ ] Database lokal adalah satu-satunya sumber kebenaran UI; penulisan jaringan melewati repository ke DB.
- [ ] Entitas tersinkronisasi memiliki ID stabil buatan klien dan metadata sinkronisasi yang dibutuhkan (updatedAt, flag dirty, soft delete).
- [ ] Push menandai record bersih hanya setelah pengakuan server; sinkronisasi idempoten saat diputar ulang.
- [ ] Kebijakan konflik (last-write-wins / server-wins / manual) dipilih bersama pengguna untuk sinkronisasi two-way.
- [ ] Sinkronisasi latar belakang menggunakan worker platform dengan batasan jaringan, exponential backoff, dan batas percobaan ulang.
- [ ] Kegagalan permanen (4xx) ditampilkan ke pengguna alih-alih dicoba lagi selamanya.
- [ ] UI menampilkan keadaan kesegaran/offline/tertunda dengan jujur; offline menampilkan data cache, bukan error.
- [ ] State sinkronisasi bertahan dari kematian proses (outbox dan penanda di database, bukan memori).
