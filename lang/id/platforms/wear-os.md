# Platform — Wear OS

Panduan khusus untuk aplikasi Wear OS: layar kecil bulat dan persegi, interaksi yang dapat dilihat sekilas, disiplin baterai yang ketat, serta tile, complication, dan fitur kesehatan yang membuat aplikasi jam layak dipakai.

## Aturan

### Pilihan pengguna

Apakah aplikasi jam berdiri sendiri atau bergantung pada ponsel adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah memiliki mode, ikuti mode tersebut. Jangan pernah mengubahnya tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `wear-mode: standalone|tethered`, ikuti pilihan tersebut tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta trade-off-nya, tunggu keputusan pengguna, lalu catat keputusan tersebut di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Trade-off |
|---|---|---|
| **Standalone** | Aplikasi yang harus bekerja tanpa ponsel di dekatnya (lari, musik, pembayaran) | Jaringan, autentikasi, dan penyimpanan penuh di jam; baterai dan kompleksitas lebih besar |
| **Tethered** | Fitur pendamping yang mencerminkan atau memperluas aplikasi ponsel | Sisi jam lebih sederhana, sinkronisasi data melalui Data Layer; tidak berguna ketika ponsel tidak ada atau aplikasi pendamping tidak terinstal |

Default jika pengguna menyerahkan keputusan: tethered untuk fitur pendamping, standalone hanya ketika tugas inti harus bekerja tanpa ponsel.

### Tanya sebelum menambahkan

- Sebelum menambahkan sensor, izin kesehatan, pekerjaan latar belakang, atau dependensi sisi ponsel, berhenti dan tanya pengguna terlebih dahulu. Sebutkan apa yang akan ditambahkan, mengapa, alternatifnya — termasuk tidak menambahkan apa pun — dan biayanya dalam baterai, izin, pengawasan tinjauan Play, dan pemeliharaan.
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan atas penambahan yang tidak disebutkan.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` berarti tanyakan setiap penambahan secara individual, `balanced` berarti tanyakan sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup bundel yang tercantum dengan jelas.
- Modul ini dinamis, bukan standar tetap: default-nya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa default tersebut.

### UI sekilas di layar kecil

- Rancang untuk **pandangan sekilas selama beberapa detik**: satu informasi atau tindakan utama per layar, dapat dibaca dari jarak lengan.
- Bangun UI dengan **Compose for Wear OS** (`androidx.wear.compose`) dan komponen Material-nya; layout Material 3 ponsel tidak muat di jam.
- Dukung layar **bulat dan persegi**: jaga konten kritis di dalam inset aman layar bulat, uji kedua bentuk, dan jangan pernah membiarkan teks terpotong di tepi melengkung.
- Gunakan `ScalingLazyColumn` (atau komponen daftar Wear saat ini) untuk konten yang dapat digulir agar item berskala dan memudar di tepi sebagaimana diharapkan pengguna.
- Target sentuh minimum tetap besar relatif terhadap layar; tindakan utama harus dapat dijangkau tanpa ketukan presisi. Dukung input rotary (pengguliran crown/bezel) jika perangkat memilikinya.
- Latar belakang gelap secara default: menghemat baterai di OLED dan cocok dengan estetika watch face. Hindari permukaan putih yang besar.
- Input teks adalah pilihan terakhir: utamakan input suara, balasan cepat, pemilih, dan entri sisi ponsel.

### Tile dan complication

- Tawarkan **Tile** untuk data atau tindakan aplikasi yang paling dapat dilihat sekilas; tile sering digunakan lebih banyak daripada aplikasinya sendiri.
- Konten tile harus dirender cepat dari data cache — tile yang menampilkan spinner telah gagal. Segarkan pada jadwal yang masuk akal, bukan terus-menerus.
- Sediakan **complication** ketika aplikasi memiliki data yang diinginkan pengguna di watch face mereka (acara berikutnya, metrik saat ini, pintasan). Dukung tipe complication yang cocok dengan data, dengan default yang masuk akal.
- Jaga pembaruan tile dan complication tetap hemat baterai: perbarui saat berubah, batch pekerjaan, dan hormati anggaran pembaruan platform.

### Disiplin baterai

- Baterai adalah sumber daya paling langka di jam. Setiap bangun latar belakang, sesi sensor, dan panggilan jaringan harus membenarkan dirinya.
- Utamakan data pasif, ter-batch, dan sesuai permintaan daripada polling terus-menerus. Gunakan pemantauan pasif Health Services alih-alih menahan sensor terbuka sendiri.
- Lakukan pekerjaan jaringan dalam batch, cache secara agresif, dan utamakan koneksi ponsel (Data Layer / Bluetooth) daripada Wi-Fi/LTE jam langsung ketika tethered.
- Hentikan pekerjaan ketika layar mati kecuali pengguna secara eksplisit memulai sesi (latihan, perekaman). Mode ambient menampilkan informasi minimal dengan biaya minimal.
- Ukur: uji dampak baterai selama berjam-jam, bukan menit, di perangkat keras sungguhan jika memungkinkan.

### Kesehatan dan sensor

- Gunakan **Health Services** (`androidx.health:health-services-client`) untuk latihan, detak jantung, dan data kesehatan pasif alih-alih API sensor mentah jika memungkinkan; layanan ini melakukan batch dan mengoptimalkan lintas aplikasi.
- Minta izin kesehatan dan sensor tubuh hanya ketika fitur digunakan, jelaskan alasannya dengan bahasa sederhana, dan turunkan fungsi secara anggun ketika ditolak.
- Data kesehatan bersifat sensitif: simpan minimum, enkripsi saat diam jika sesuai, jangan pernah mencatatnya, dan jangan pernah mengirimnya ke mana pun yang tidak disetujui pengguna.
- Tipe foreground service dan deklarasi kesehatan Play harus cocok dengan perilaku sebenarnya; ketidakcocokan menyebabkan aplikasi ditolak.

### Komunikasi ponsel

- Untuk aplikasi tethered, berkomunikasi melalui **Wearable Data Layer** (`DataClient` untuk status tersinkronisasi, `MessageClient` untuk pesan sekali, `CapabilityClient` untuk mendeteksi pendamping).
- Rancang untuk pemutusan koneksi: aplikasi jam harus menampilkan data terakhir yang diketahui dan mengantrekan tindakan ketika ponsel tidak dapat dijangkau, lalu menyinkronkan ketika ponsel kembali.
- Jaga payload tetap kecil; tautan Bluetooth lambat dan mahal baterai. Kirim ID dan delta, bukan seluruh basis data atau gambar ukuran penuh.
- Beri versi kontrak data Anda agar aplikasi ponsel lama + aplikasi jam baru (dan sebaliknya) menurun fungsinya alih-alih crash.

### Pengemasan dan distribusi

- Deklarasikan fitur jam (`android.hardware.type.watch`) dan metadata standalone secara jujur; aplikasi tethered yang ditandai standalone menyesatkan pengguna dan peninjau.
- Jaga APK tetap kecil: jam memiliki sedikit penyimpanan. Hindari membundel aset dan library seukuran ponsel.
- Uji di emulator bulat dan persegi dan, sebelum rilis, di setidaknya satu jam sungguhan.

## Contoh

```kotlin
// SALAH: layout ponsel diperas ke jam — terpotong, tidak terbaca, latar belakang putih
@Composable
fun HeartRateScreen(bpm: Int) {
    Column(
        Modifier.fillMaxSize().background(Color.White).padding(8.dp),
    ) {
        Text("Detak jantung Anda saat ini adalah", fontSize = 14.sp)
        Text("$bpm denyut per menit", fontSize = 16.sp)
        Button(onClick = { /* mulai latihan */ }) { Text("Mulai sesi latihan baru") }
    }
}

// BENAR: Wear Compose sekilas, satu fakta, satu tindakan, aman untuk bulat
@Composable
fun HeartRateScreen(bpm: Int, onStartWorkout: () -> Unit) {
    Scaffold(timeText = { TimeText() }) {
        ScalingLazyColumn(
            modifier = Modifier.fillMaxSize(),
            horizontalAlignment = Alignment.CenterHorizontally,
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 24.dp),
        ) {
            item { Text("Detak jantung", style = MaterialTheme.typography.caption2) }
            item {
                Text(
                    "$bpm bpm",
                    style = MaterialTheme.typography.display1,
                    textAlign = TextAlign.Center,
                )
            }
            item {
                Chip(
                    onClick = onStartWorkout,
                    label = { Text("Mulai latihan") },
                    colors = ChipDefaults.primaryChipColors(),
                )
            }
        }
    }
}
```

```kotlin
// SALAH: polling sensor dalam loop, menguras baterai
while (true) {
    val bpm = sensorManager.readHeartRateNow()
    updateUi(bpm)
    delay(100) // sepuluh kali bangun per detik, selamanya
}

// BENAR: pemantauan pasif Health Services, di-batch oleh platform
val passiveClient = healthServicesClient.passiveMonitoringClient
val config = PassiveListenerConfig.builder()
    .setDataTypes(setOf(DataType.HEART_RATE_BPM))
    .build()
passiveClient.setPassiveListenerCallback(config, passiveListenerCallback)
```

```kotlin
// SALAH: mengasumsikan ponsel selalu dapat dijangkau
fun sendCommand(messageClient: MessageClient, nodeId: String) {
    messageClient.sendMessage(nodeId, "/command", payload) // diam-diam hilang saat offline
}

// BENAR: antrekan melalui Data Layer agar tersinkronisasi ketika ponsel kembali
val request = PutDataMapRequest.create("/command").apply {
    dataMap.putString("action", "start")
    dataMap.putLong("timestamp", System.currentTimeMillis())
}.asPutDataRequest().setUrgent()
dataClient.putDataItem(request)
```

## Checklist

- [ ] UI sekilas: satu fakta/tindakan per layar, Compose for Wear OS, bulat dan persegi diuji.
- [ ] Latar belakang gelap, target besar, input rotary didukung jika tersedia.
- [ ] Tile dan/atau complication disediakan ketika aplikasi memiliki data sekilas, dirender dari cache.
- [ ] Disiplin baterai: tidak ada loop polling, pekerjaan ter-batch, berhenti ketika layar mati.
- [ ] Data kesehatan melalui Health Services, izin dijelaskan, data sensitif dilindungi.
- [ ] Komunikasi Data Layer menangani pemutusan koneksi dan memberi versi kontraknya.
- [ ] Fitur jam dan metadata standalone dideklarasikan secara jujur; APK dijaga tetap kecil.
- [ ] Pilihan adalah milik pengguna: pola proyek yang ada, config yang tercatat di `.nyawit-skill/config.md`, atau ditanyakan, diputuskan, dan dicatat — bukan diputuskan sepihak.
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu dan menerima persetujuan.
