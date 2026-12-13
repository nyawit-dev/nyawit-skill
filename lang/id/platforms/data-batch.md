# Platform — Data, Batch & Messaging

Pekerjaan batch, consumer pesan, pipeline ETL, dan analisis data gagal dengan cara yang berbeda dari aplikasi request/response: semuanya berjalan tanpa pengawasan, memproses data orang lain dalam skala besar, dan satu bug berulang jutaan kali sebelum ada yang menyadarinya. Modul ini mengatur pemrosesan yang idempoten, jaminan pengiriman yang jujur, backpressure, evolusi skema, dan penanganan dead-letter.

## Aturan

### Pilihan pengguna

Sistem messaging dan pendekatan batch adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah menggunakan broker atau framework batch, ikuti itu. Jangan pernah bermigrasi broker atau framework tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `messaging: kafka|rabbitmq|none` dan/atau `batch-framework: spring-batch|coroutines|quartz`, ikuti tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Konsekuensi |
|---|---|---|
| **Kafka** (`messaging: kafka`) | Aliran event dengan throughput tinggi, replay, banyak consumer | Berat secara operasional; urutan hanya per partisi; disiplin schema registry diperlukan |
| **RabbitMQ** (`messaging: rabbitmq`) | Antrean tugas, pola routing, request/reply | Bukan log yang dapat di-replay; batas throughput lebih rendah dari Kafka |
| **Tanpa broker** (`messaging: none`) | Pekerjaan terjadwal, ETL berbasis file/DB, skala kecil | Polling dan logika retry/claim buatan sendiri menjadi tanggung jawab Anda |
| **Spring Batch** (`batch-framework: spring-batch`) | Pekerjaan besar berorientasi chunk, kemampuan restart, metadata pekerjaan | Berat; komitmen pada ekosistem Spring |
| **Coroutines** (`batch-framework: coroutines`) | Pipeline yang mengutamakan Kotlin, transformasi streaming dengan Flow | Pencatatan restart/checkpoint harus Anda bangun sendiri |
| **Quartz** (`batch-framework: quartz`) | Penjadwalan mirip cron dengan persistensi dan clustering | Hanya scheduler — pemrosesan, retry, dan idempotensi tetap tanggung jawab Anda |

Bawaan jika pengguna menyerahkan keputusan: Kafka untuk aliran event, RabbitMQ untuk antrean tugas, coroutines untuk pipeline Kotlin baru, Spring Batch bila pemrosesan chunk yang dapat di-restart atas dataset sangat besar adalah kebutuhan utamanya. Untuk analisis ad-hoc, Kotlin DataFrame di notebook/script — bukan pipeline produksi.

### Tanya sebelum menambahkan

- Sebelum menambahkan broker, schema registry, framework penjadwalan, topic/queue baru, atau sumber maupun sink data eksternal baru, berhenti dan tanya pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan ditambahkan, mengapa dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun atau memakai ulang yang sudah ada — dan biayanya (infrastruktur baru yang harus dioperasikan, dampak retensi data dan privasi, ketergantungan pada vendor, dan biaya uang bila relevan).
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan itu atau laporkan keterbatasan yang dihasilkan dengan jelas.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, bawaan `balanced`): `strict` berarti tanya untuk setiap penambahan satu per satu, `balanced` berarti tanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang terdaftar dengan jelas — apa pun di luar paket yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: bawaannya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa bawaan tersebut.

### Idempotensi dan kejujuran pengiriman

- Asumsikan pengiriman **at-least-once** kecuali Anda dapat membuktikan sebaliknya dari ujung ke ujung. "Exactly once" di dalam satu sistem (mis. transaksi Kafka) tidak meluas ke database, panggilan HTTP, atau email Anda — jangan pernah menjanjikannya kepada pengguna tanpa menyebutkan batasnya.
- Setiap consumer dan langkah pekerjaan harus aman dijalankan dua kali: deduplikasi pada kunci bisnis yang stabil (ID event, ID order + versi), gunakan upsert alih-alih insert buta, dan buat efek samping bersyarat pada transisi status.
- Commit/ack offset **setelah** pemrosesan berhasil, tidak pernah sebelumnya. Crash di antara ack dan penulisan adalah kehilangan data secara diam-diam.
- Rancang untuk replay: memproses ulang input kemarin harus menghasilkan hasil yang sama, bukan penghitungan ganda. Parameterisasi pekerjaan berdasarkan tanggal/jendela alih-alih membaca "sekarang" jauh di dalam logika.

### Backpressure dan disiplin sumber daya

- Batasi semuanya: ukuran batch/chunk, pesan yang sedang diproses, percobaan retry, dan memori. Antrean tanpa batas adalah gangguan yang dijadwalkan untuk nanti.
- Gunakan Flow dengan pilihan buffering/conflation yang eksplisit, atau reader/writer berorientasi chunk; jangan pernah memuat seluruh dataset ke memori untuk "memprosesnya lebih cepat".
- Perlambat saat downstream melambat: jeda konsumsi, buang atau tunda pekerjaan berprioritas rendah, dan tampilkan lag/backlog sebagai metrik — jangan hanya menambah thread sampai database tumbang.
- Tetapkan timeout pada setiap panggilan eksternal di dalam pipeline; satu sink yang menggantung tidak boleh menghentikan seluruh pekerjaan selamanya.

### Evolusi skema

- Event dan file adalah kontrak: tambahkan field, jangan mengganti nama atau mengubah peruntukannya. Consumer mengabaikan field yang tidak dikenal; producer tidak pernah menghapus field yang masih dibaca.
- Beri versi skema secara eksplisit (pemeriksaan kompatibilitas registry untuk Kafka, field header/versi di tempat lain) dan uji bahwa consumer baru dapat membaca payload bulan lalu.
- Validasi saat ingestion dan karantina record yang buruk; satu poison record tidak boleh memblokir partisi atau menggagalkan seluruh run batch.

### Penanganan kegagalan dan dead letter

- Retry kegagalan sementara dengan backoff dan jitter, dalam jumlah terbatas. Kegagalan permanen (validasi, skema tidak dikenal) langsung masuk ke **dead-letter topic/queue/table** dengan payload asli, kesalahan, dan timestamp yang dipertahankan.
- Dead letter dipantau dan diberi alert, dengan prosedur replay yang terdokumentasi — DLQ yang tidak dipantau adalah tempat sampah, bukan jaring pengaman.
- Kegagalan batch parsial harus terlihat: laporkan record yang dibaca/ditulis/dilewati/gagal per run; pekerjaan yang "berhasil" sambil melewati 40% input sedang berbohong.
- Pekerjaan dapat di-restart dari checkpoint atau aman dijalankan ulang dari awal; nyatakan yang mana, secara tertulis.

### Penjadwalan dan analisis

- Satu scheduler memiliki satu pekerjaan. Run yang tumpang tindih dari pekerjaan yang sama dicegah (lock/unique constraint) kecuali tumpang tindih terbukti aman.
- Jadwalkan dalam UTC, simpan timestamp dalam UTC, dan nyatakan demikian; kejutan daylight-saving adalah sumber klasik run ganda/terlewat.
- Kotlin DataFrame dan notebook adalah untuk eksplorasi dan laporan. ETL produksi adalah kode berversi dan teruji dengan standar review yang sama seperti layanan apa pun.

## Contoh

```kotlin
// SALAH: ack sebelum pemrosesan, insert buta, retry tanpa batas — duplikat dan kehilangan
consumer.subscribe(listOf("orders"))
while (true) {
    val records = consumer.poll(Duration.ofSeconds(1))
    consumer.commitSync() // di-ack sebelum pekerjaan apa pun dilakukan
    for (record in records) {
        db.insert(record.value()) // pengiriman ulang menyisipkan duplikat
    }
}

// BENAR: proses terlebih dahulu, deduplikasi pada kunci bisnis, commit setelah berhasil
while (running) {
    val records = consumer.poll(Duration.ofSeconds(1))
    for (record in records) {
        val event = parseOrDeadLetter(record) ?: continue
        repository.upsertOrder(event.orderId, event) // idempoten pada orderId
    }
    consumer.commitSync() // hanya setelah penulisan berhasil
}
```

```kotlin
// BENAR: pipeline chunk terbatas dengan pencatatan per run yang jujur
suspend fun runEtl(window: DateWindow): RunReport {
    var read = 0; var written = 0; var skipped = 0
    source.stream(window)
        .chunked(500)                       // memori terbatas
        .collect { chunk ->
            read += chunk.size
            val valid = chunk.filter { validate(it).also { ok -> if (!ok) skipped++ } }
            sink.upsertAll(valid)           // sink idempoten
            written += valid.size
            checkpoint.save(window, chunk.last().id)
        }
    return RunReport(read, written, skipped) // kegagalan parsial terlihat
}
```

```kotlin
// SALAH: poison record retry selamanya dan memblokir partisi
catch (e: Exception) { retryForever(record) }

// BENAR: retry terbatas untuk kegagalan sementara, dead-letter untuk permanen
try {
    process(record)
} catch (e: ValidationException) {
    deadLetter.publish(record, e)           // payload + kesalahan dipertahankan
} catch (e: TransientException) {
    retryWithBackoff(maxAttempts = 5) { process(record) }
        .onFailure { deadLetter.publish(record, it) }
}
```

## Checklist

- [ ] Jaminan pengiriman dinyatakan dengan jujur (at-least-once diasumsikan); tidak ada klaim "exactly once" yang belum terbukti.
- [ ] Pemrosesan idempoten: deduplikasi/upsert pada kunci bisnis yang stabil; replay menghasilkan hasil yang sama.
- [ ] Offset/ack terjadi setelah pemrosesan berhasil, tidak pernah sebelumnya.
- [ ] Ukuran batch, pekerjaan yang sedang berjalan, retry, dan memori terbatas; kelambatan downstream menyebabkan backpressure, bukan keruntuhan.
- [ ] Skema berevolusi secara aditif; consumer baru diuji terhadap payload lama.
- [ ] Poison record dikarantina; kegagalan sementara retry dengan backoff terbatas.
- [ ] Dead letter mempertahankan payload + kesalahan, dipantau/diberi alert, dan memiliki prosedur replay.
- [ ] Setiap run melaporkan yang dibaca/ditulis/dilewati/gagal; kegagalan parsial tidak dapat bersembunyi di balik "berhasil".
- [ ] Pekerjaan dapat di-restart atau aman dijalankan ulang, terlindungi dari run yang tumpang tindih, dijadwalkan dalam UTC.
- [ ] Pilihan adalah pilihan pengguna: pola proyek yang sudah ada, konfigurasi yang tercatat di `.nyawit-skill/config.md`, atau ditanyakan, diputuskan, dan dicatat — bukan diputuskan secara sepihak.
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu dan menerima persetujuan.
