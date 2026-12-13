# 19 — Pekerjaan Latar Belakang

Pekerjaan latar belakang adalah tempat aplikasi memperoleh reputasi menguras baterai dan dimatikan oleh sistem. Dilakukan dengan benar, ia tidak terlihat: sinkronisasi terjadi, unggahan selesai, pengingat berbunyi. Modul ini mengatur pekerjaan tertunda, layanan latar depan, alarm, dan disiplin baterai yang menjaga platform tetap di pihak Anda.

## Aturan

### Pilihan pengguna

Pendekatan pekerjaan latar belakang adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah menjadwalkan pekerjaan dengan cara tertentu, ikuti cara tersebut. Jangan pernah menambahkan mekanisme penjadwalan kedua di samping yang pertama tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `background-work: workmanager|foreground-service|none`, ikuti tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Konsekuensi |
|---|---|---|
| **WorkManager** | Pekerjaan yang dapat ditunda: sinkronisasi, unggahan, pembersihan, penyegaran berkala | Waktu tidak tepat menurut desain; interval berkala minimum berlaku |
| **Layanan latar depan** | Pekerjaan berkelanjutan yang terlihat pengguna: pemutaran, navigasi, transfer aktif | Notifikasi permanen, aturan platform ketat, biaya baterai |
| **Tidak ada** | Aplikasi yang hanya bekerja saat terbuka | Tidak ada sinkronisasi atau pengingat saat tertutup — kadang tepat persis |

Bawaan jika pengguna menyerahkan keputusan: WorkManager untuk apa pun yang dapat ditunda, layanan latar depan hanya untuk pekerjaan yang dimulai pengguna dan dapat dilihatnya, tidak ada jika tugas tidak pernah meminta perilaku latar belakang.

### Tanya sebelum menambahkan

- Sebelum menambahkan pekerjaan berkala, alarm tepat, wake lock, atau layanan latar depan, berhenti dan tanya pengguna terlebih dahulu. Sebutkan apa yang akan berjalan, seberapa sering, mengapa ia tidak dapat menunggu sampai aplikasi terbuka, alternatifnya — termasuk tidak melakukan apa pun di latar belakang — dan biayanya (baterai, pembatasan platform, prompt izin, risiko kebijakan toko).
- Pekerjaan latar belakang adalah janji yang dibayar baterai pengguna. "Akan menyenangkan jika data selalu segar" bukanlah pembenaran; manfaat pengguna yang disebutkan namanya adalah pembenaran.
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan itu atau laporkan keterbatasan yang dihasilkan dengan jelas.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, bawaan `balanced`): `strict` berarti tanya untuk setiap penambahan satu per satu, `balanced` berarti tanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang terdaftar dengan jelas — apa pun di luar paket yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: bawaannya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa bawaan tersebut.

### Disiplin WorkManager

- Pekerjaan bersifat **unik** di tempat duplikat akan berbahaya: antrekan sinkronisasi, unggahan, dan pembersihan sebagai pekerjaan unik dengan kebijakan eksplisit (keep, replace, atau append) agar percobaan ulang dan mulai ulang aplikasi tidak pernah menumpuk salinan pekerjaan yang sama.
- Nyatakan batasan dengan jujur: tipe jaringan, pengisian daya, baterai-tidak-rendah, penyimpanan-tidak-rendah. Batasan adalah cara sistem mengelompokkan pekerjaan secara efisien; menghilangkannya untuk "berjalan lebih cepat" biasanya berarti berjalan lebih lambat, atau tidak pernah.
- Worker bersifat **idempoten**: berjalan dua kali — setelah percobaan ulang, reboot, atau pembunuhan proses di tengah pekerjaan — menghasilkan hasil yang sama seperti berjalan sekali. Kemajuan parsial di-checkpoint, tidak dimulai ulang dari nol atau diterapkan dua kali (lihat modul 11).
- Kembalikan hasil yang benar: `success` ketika selesai, `retry` hanya untuk kegagalan sementara dengan backoff terkonfigurasi, `failure` untuk yang permanen. Mengulang kegagalan permanen selamanya adalah kebocoran baterai dengan langkah ekstra.
- Pekerjaan berkala menghormati minimum platform dan ketidaktepatan: jika fitur membutuhkan waktu hingga ke menit, WorkManager adalah alat yang salah dan ketidakcocokan itu harus ditampilkan, bukan diakali dengan polling.

### Layanan latar depan

- Layanan latar depan hanya ada selagi pengguna dapat melihat mengapa: media diputar, navigasi memandu, transfer yang mereka mulai. Ia dimulai dari tindakan pengguna, menampilkan notifikasi bermakna dengan tindakan berhenti, dan berhenti sendiri saat pekerjaan berakhir.
- Nyatakan tipe layanan latar depan yang benar dan minta hanya izin yang diperlukan tipe tersebut; tipe yang tidak cocok ditolak oleh platform dan oleh tinjauan toko.
- Jangan pernah menggunakan layanan latar depan untuk menghindari pembatasan latar belakang demi pekerjaan tak terlihat. Platform, toko, dan pengguna semuanya memperlakukan itu sebagai penyalahgunaan, karena memang demikian.

### Alarm dan wake lock

- Alarm tepat adalah untuk komitmen waktu yang menghadap pengguna — alarm, pengingat, acara kalender — dan memerlukan izin khusus pada Android modern. Semua hal lain menggunakan penjadwalan tidak tepat dan menerima pengelompokan platform.
- Jangan pernah menahan wake lock untuk menjaga CPU tetap terjaga "untuk berjaga-jaga". Jika pekerjaan harus selesai, gunakan mekanisme yang dirancang untuknya (WorkManager, layanan latar depan) dan biarkan perangkat tidur di sisa waktu.
- Polling dengan timer untuk mensimulasikan push dilarang: gunakan pesan push untuk acara yang dimulai server dan WorkManager untuk pemeriksaan yang dapat ditunda.

### Baterai dan kewarganegaraan platform

- Kelompokkan pekerjaan jaringan, utamakan batasan tanpa kuota/pengisian daya untuk transfer besar, dan lakukan backoff eksponensial ketika server atau jaringan kesulitan (lihat modul 15).
- Uji di bawah pembatasan nyata: mode Doze, bucket standby aplikasi, penghemat baterai, dan pembunuh tugas OEM. "Bekerja di meja saya selagi tercolok" tidak membuktikan apa pun tentang perilaku latar belakang.
- Hormati pengaturan baterai pengguna: jika mereka membatasi aktivitas latar belakang aplikasi, turunkan kualitas dengan anggun dan jelaskan, jangan pernah mengganggu atau mengelak.

### Menguji worker

- Worker diuji dengan harness tes platform: bangun worker, jalankan secara sinkron dalam tes, dan tegaskan hasil, perilaku percobaan ulang, dan idempotensi (jalankan dua kali, hasil sama).
- Logika batasan dan penjadwalan diuji terpisah dari logika pekerjaan: keputusan antre adalah kode biasa dan layak mendapat unit test biasa.
- Jalur kegagalan diuji, tidak diasumsikan: kehilangan jaringan di tengah unggahan, server 500, kematian proses antara checkpoint dan penyelesaian.

## Contoh

```kotlin
// SALAH: pekerjaan sinkronisasi duplikat menumpuk, tanpa batasan, mengulang selamanya
fun scheduleSync(context: Context) {
    val request = PeriodicWorkRequestBuilder<SyncWorker>(15, TimeUnit.MINUTES).build()
    WorkManager.getInstance(context).enqueue(request) // setiap panggilan menambah satu lagi
}

class SyncWorker(...) : CoroutineWorker(...) {
    override suspend fun doWork(): Result {
        return try {
            api.sync(); Result.success()
        } catch (e: Exception) {
            Result.retry() // kegagalan permanen mengulang sampai baterai mati
        }
    }
}
```

```kotlin
// BENAR: pekerjaan unik, batasan jujur, backoff, taksonomi kegagalan
fun scheduleSync(context: Context) {
    val constraints = Constraints.Builder()
        .setRequiredNetworkType(NetworkType.CONNECTED)
        .setRequiresBatteryNotLow(true)
        .build()
    val request = PeriodicWorkRequestBuilder<SyncWorker>(6, TimeUnit.HOURS)
        .setConstraints(constraints)
        .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS)
        .build()
    WorkManager.getInstance(context).enqueueUniquePeriodicWork(
        "catalog-sync", ExistingPeriodicWorkPolicy.KEEP, request,
    )
}

class SyncWorker(...) : CoroutineWorker(...) {
    override suspend fun doWork(): Result = try {
        repository.syncPending() // idempoten: aman dijalankan dua kali
        Result.success()
    } catch (e: IOException) {
        Result.retry() // sementara: masalah jaringan
    } catch (e: SyncRejectedException) {
        Result.failure() // permanen: server berkata tidak, berhenti bertanya
    }
}
```

```kotlin
// SALAH: wake lock + perulangan polling untuk menjaga data "selalu segar"
val wakeLock = powerManager.newWakeLock(PARTIAL_WAKE_LOCK, "app:sync")
wakeLock.acquire()
while (true) { api.refresh(); delay(60_000) }

// BENAR: pekerjaan yang dapat ditunda yang dapat dikelompokkan sistem, push untuk acara mendesak
// (sinkronisasi berkala WorkManager di atas; perubahan server tiba via push,
//  yang mengantrekan sinkronisasi dipercepat satu kali ketika penting.)
```

## Checklist

- [ ] Pilihan pekerjaan latar belakang adalah pilihan pengguna: pola proyek, konfigurasi `background-work:` yang tercatat, atau ditanyakan dan dicatat.
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu — tidak ada pekerjaan berkala, alarm tepat, wake lock, atau layanan latar depan tanpa persetujuan.
- [ ] Pekerjaan bersifat unik di tempat duplikat akan berbahaya, dengan kebijakan pekerjaan-yang-ada eksplisit.
- [ ] Batasan dinyatakan dengan jujur; ekspektasi waktu berkala cocok dengan kenyataan platform.
- [ ] Worker bersifat idempoten, me-checkpoint kemajuan, dan membedakan percobaan ulang dari kegagalan permanen.
- [ ] Layanan latar depan terlihat pengguna, bertipe benar, dan berhenti ketika pekerjaan berakhir.
- [ ] Alarm tepat hanya untuk komitmen waktu yang menghadap pengguna, dengan izin yang diperlukan.
- [ ] Tidak ada wake lock atau perulangan polling yang mensimulasikan push.
- [ ] Perilaku diuji di bawah pembatasan Doze/baterai; worker diuji termasuk jalur kegagalan dan jalan-ganda.
