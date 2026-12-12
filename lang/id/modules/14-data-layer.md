# 14 — Lapisan Data

Lapisan data adalah tempat data pengguna hidup atau mati. Perubahan skema yang ceroboh atau migrasi yang destruktif dapat menghapus semua yang telah disimpan pengguna. Modul ini mengatur basis data lokal: perancangan, migrasi, transaksi, dan batas antara entitas yang tersimpan dan model domain.

## Aturan

### Pilihan pengguna

Pendekatan basis data adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah menggunakan pustaka basis data, ikuti pustaka tersebut. Jangan pernah bermigrasi antar-pustaka tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `database: room|sqldelight|exposed|none`, ikuti tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Konsekuensi |
|---|---|---|
| **Room** | Aplikasi khusus Android; integrasi Jetpack, pemeriksaan SQL saat kompilasi | Khusus Android; pemrosesan anotasi menambah waktu build |
| **SQLDelight** | Kotlin Multiplatform; mengutamakan SQL, API aman-tipe hasil generate | Anda menulis dan memelihara SQL mentah; ekosistem lebih kecil daripada Room |
| **Exposed** | JVM/server (Ktor, Spring); gaya DSL atau DAO dalam Kotlin | Berfokus pada server; bukan basis data lokal seluler |
| **None** | Alat tanpa status, klien API murni tanpa persistensi lokal | Tidak ada data offline; setiap layar membutuhkan jaringan |

Bawaan jika pengguna menyerahkan keputusan: Room untuk khusus Android, SQLDelight untuk multiplatform, Exposed untuk server.

### Tanya sebelum menambahkan

- Sebelum menambahkan tabel, kolom, indeks baru, atau perubahan skema apa pun, berhenti dan tanya pengguna terlebih dahulu. Perubahan skema adalah keputusan data, bukan detail implementasi: sebutkan apa yang akan berubah, mengapa, apa yang terjadi pada data pengguna yang sudah ada, jalur migrasinya, dan alternatifnya — termasuk tidak menambahkan apa pun atau menyimpan data di tempat lain.
- Sebelum mengubah strategi migrasi, menambahkan lapisan cache, atau menambahkan basis data kedua, tanya terlebih dahulu dengan rincian apa/mengapa/alternatif/biaya yang sama.
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk perubahan skema yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa perubahan itu atau laporkan keterbatasan yang dihasilkan dengan jelas.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, bawaan `balanced`): `strict` berarti tanya untuk setiap penambahan satu per satu, `balanced` berarti tanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang terdaftar dengan jelas — apa pun di luar paket yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: bawaannya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa bawaan tersebut.

### Perancangan entitas dan DAO

- Entitas memodelkan penyimpanan, bukan domain. Jaga kelas entitas tetap di lapisan data; petakan ke model domain pada batas repository agar perubahan skema tidak merambat ke seluruh aplikasi.
- Setiap tabel memiliki kunci primer yang stabil. Utamakan UUID yang dibuat di klien untuk catatan yang disinkronkan (lihat modul 11); ID auto-increment tidak masalah untuk data yang murni lokal.
- Deklarasikan kunci asing dan indeks secara eksplisit. Kunci asing tanpa indeks atau kueri yang menyaring pada kolom tanpa indeks adalah bug kinerja yang menunggu volume data nyata (lihat modul 12).
- DAO mengekspos maksud, bukan tabel: `observeActiveOrders()`, `markSynced(ids)`. DAO yang membocorkan SQL mentah atau tipe entitas ke lapisan domain telah gagal menjalankan tugasnya.
- Satu DAO per agregat/kelompok tabel. Satu `AppDao` tunggal dengan empat puluh kueri yang tidak berkaitan adalah tanda struktur yang buruk (lihat modul 03).
- Simpan stempel waktu sebagai milidetik epoch atau teks ISO-8601 — satu konvensi per proyek, tercatat dan konsisten. Jangan pernah menyimpan string tanggal yang diformat menurut locale.

### Migrasi skema

- **Jangan pernah menggunakan migrasi destruktif di produksi.** `fallbackToDestructiveMigration()` (Room) atau menghapus tabel saat peningkatan versi akan menghapus data pengguna. Hal itu hanya dapat diterima sebelum rilis pertama atau dengan persetujuan eksplisit pengguna yang mengetahui data akan hilang.
- Setiap kenaikan versi skema dirilis bersama migrasi tertulis dari versi sebelumnya, dan migrasi berantai: pengguna yang meningkatkan dari v1 ke v4 menjalankan 1→2, 2→3, 3→4.
- Uji migrasi. Room: `MigrationTestHelper` dengan skema yang diekspor dan di-commit ke repo. SQLDelight: verifikasi dengan tugas verifikasi migrasi. Migrasi yang tidak teruji adalah crash yang terjadwal untuk pengguna tertua Anda.
- Utamakan perubahan aditif: tabel baru dan kolom yang dapat null/memiliki nilai bawaan bermigrasi dengan aman. Mengganti nama atau menghapus kolom membutuhkan pembangunan ulang tabel — rencanakan, uji, dan tanya pengguna terlebih dahulu.
- Ekspor dan commit berkas skema. Berkas tersebut adalah kontrak yang membuat pengujian migrasi menjadi mungkin.

### Transaksi dan konsistensi

- Penulisan bertahap yang harus berhasil atau gagal bersama-sama berjalan dalam satu transaksi: melakukan upsert batch sinkronisasi, memindahkan uang antar-rekening, mengganti cache.
- Jangan pernah melakukan panggilan jaringan di dalam transaksi basis data. Ambil data terlebih dahulu, lalu tulis dalam transaksi singkat.
- Gunakan semantik `INSERT ... ON CONFLICT` / upsert dengan sengaja. `REPLACE` yang membabi buta menghapus lalu menyisipkan kembali baris tersebut, yang dapat menghapus baris anak secara berjenjang melalui kunci asing.
- Kueri dan penulisan yang berjalan lama berjalan di luar thread utama — Room dan SQLDelight memaksakan hal ini; jangan menggunakan `allowMainThreadQueries()` untuk membungkamnya.

### Kueri berbasis Flow

- Pembacaan yang menghadap UI mengembalikan `Flow` agar layar diperbarui saat data berubah (lihat modul 11). Pembacaan sekali jalan (`suspend` yang mengembalikan nilai) adalah untuk aksi dan pekerjaan latar belakang, bukan untuk layar.
- Jaga kueri tetap sempit: pilih hanya kolom dan baris yang dibutuhkan layar, dengan `LIMIT` untuk daftar. Memuat seluruh tabel untuk menyaring di memori adalah bug, bukan jalan pintas.
- Terapkan distinct-until-changed bila pustaka belum melakukan deduplikasi, agar emisi yang identik tidak menyebabkan UI recompose tanpa alasan.

### Pemetaan dan caching

- Petakan entitas ↔ domain di satu tempat (fungsi mapper di samping repository), bukan tersebar di berbagai ViewModel.
- Cache adalah sumber kebenaran kedua — perlakukan seperti itu. Tentukan aturan invalidasinya saat Anda membuatnya: TTL, kunci versi, atau invalidasi eksplisit saat penulisan. Cache tanpa aturan invalidasi adalah bug data basi dengan penundaan.
- Lakukan caching di basis data yang sudah Anda miliki sebelum menambahkan lapisan atau pustaka cache terpisah. Tanya pengguna sebelum menambahkannya (lihat Tanya sebelum menambahkan).
- Jangan pernah menyimpan rahasia dalam cache di basis data biasa. Token dan kredensial adalah milik penyimpanan aman (lihat modul 10).

### Ukuran dan pemeliharaan

- Basis data bertumbuh. Batasi tabel yang tidak terbatas (log, riwayat, respons yang di-cache) dengan retensi: hapus baris yang lebih lama dari usia yang dinyatakan atau melebihi jumlah yang dinyatakan, secara terjadwal.
- Blob besar (gambar, berkas) adalah milik berkas dengan jalur yang disimpan di basis data, bukan sebagai kolom BLOB — kecuali bila ukurannya kecil dan konsistensi transaksional menuntutnya.
- Waspadai berkas basis data yang tertinggal oleh fitur yang dihapus; menghapus tabel adalah perubahan skema dan membutuhkan migrasi serta persetujuan pengguna seperti perubahan lainnya.

## Contoh

```kotlin
// SALAH: migrasi destruktif menghapus data pengguna saat peningkatan versi,
// dan entitas bocor langsung ke lapisan UI
val db = Room.databaseBuilder(context, AppDatabase::class.java, "app.db")
    .fallbackToDestructiveMigration()
    .allowMainThreadQueries()
    .build()

@Composable
fun OrdersScreen(dao: OrderDao) {
    val orders = dao.getAll() // List<OrderEntity>, memblokir thread utama
}
```

```kotlin
// BENAR: migrasi tertulis, skema yang diekspor, kueri Flow,
// entitas dipetakan ke model domain pada batas repository
val MIGRATION_1_2 = object : Migration(1, 2) {
    override fun migrate(db: SupportSQLiteDatabase) {
        db.execSQL("ALTER TABLE orders ADD COLUMN note TEXT NOT NULL DEFAULT ''")
    }
}

val db = Room.databaseBuilder(context, AppDatabase::class.java, "app.db")
    .addMigrations(MIGRATION_1_2)
    .build()

@Dao
interface OrderDao {
    @Query("SELECT * FROM orders WHERE status = 'active' ORDER BY createdAt DESC")
    fun observeActive(): Flow<List<OrderEntity>>
}

class OrderRepository(private val dao: OrderDao) {
    fun observeActiveOrders(): Flow<List<Order>> =
        dao.observeActive().map { entities -> entities.map { it.toDomain() } }
}
```

```kotlin
// SALAH: penulisan bertahap tanpa transaksi —
// crash di antara kedua panggilan meninggalkan data yang tidak konsisten
suspend fun transfer(fromId: String, toId: String, amount: Long) {
    dao.debit(fromId, amount)
    dao.credit(toId, amount)
}

// BENAR: satu transaksi, semua atau tidak sama sekali
suspend fun transfer(fromId: String, toId: String, amount: Long) {
    db.withTransaction {
        dao.debit(fromId, amount)
        dao.credit(toId, amount)
    }
}
```

```kotlin
// SALAH: upsert REPLACE diam-diam menghapus baris anak melalui cascade FK
@Insert(onConflict = OnConflictStrategy.REPLACE)
suspend fun upsert(order: OrderEntity)

// BENAR: upsert eksplisit yang memperbarui di tempat
@Upsert
suspend fun upsert(order: OrderEntity)
```

## Checklist

- [ ] Pilihan basis data adalah pilihan pengguna: pola proyek, konfigurasi `database:` yang tercatat, atau ditanyakan dan dicatat.
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu — tidak ada tabel, kolom, indeks, atau lapisan cache baru tanpa persetujuan.
- [ ] Tidak ada migrasi destruktif di produksi; setiap kenaikan versi memiliki migrasi tertulis yang berantai.
- [ ] Migrasi diuji dan berkas skema diekspor serta di-commit.
- [ ] Entitas tetap berada di lapisan data; model domain dipetakan pada batas repository.
- [ ] Penulisan bertahap berjalan dalam satu transaksi; tidak ada panggilan jaringan di dalam transaksi.
- [ ] Pembacaan UI berbasis `Flow`, sempit, dan di luar thread utama.
- [ ] Kunci asing dan kolom yang disaring diberi indeks.
- [ ] Cache memiliki aturan invalidasi yang dinyatakan; rahasia tidak berada di basis data biasa.
- [ ] Tabel yang tidak terbatas memiliki retensi; blob besar berada di berkas, bukan kolom BLOB.
