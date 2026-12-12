# Platform — Android TV

Panduan khusus untuk aplikasi Android TV: navigasi yang mengutamakan remote, UI 10-foot, perangkat keras yang terbatas, serta detail launcher dan pemutaran yang menentukan apakah aplikasi terasa native di televisi.

## Aturan

### Pilihan pengguna

Toolkit UI dan pemutar media adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah menggunakan toolkit atau pemutar, ikuti pilihan tersebut. Jangan pernah bermigrasi tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `ui: compose|views` dan/atau `media-player: ...`, ikuti pilihan tersebut tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta trade-off-nya, tunggu keputusan pengguna, lalu catat keputusan tersebut di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Trade-off |
|---|---|---|
| **Compose for TV** (`androidx.tv:tv-material`, `tv-foundation`) | UI TV baru; penanganan fokus yang dibangun untuk remote | Komponen khusus TV berbeda dari Material 3 ponsel; komunitas lebih kecil dan contoh lebih sedikit |
| **Views / Leanback** | Memelihara aplikasi TV yang sudah ada | Pola fokus dan browse yang teruji; Leanback dalam mode pemeliharaan, pekerjaan XML lebih lambat |
| **Media3 (ExoPlayer)** | Pemutaran audio/video serius apa pun | Standar, terpelihara dengan baik; menambah ukuran dan permukaan codec yang harus diuji di box yang lemah |
| **MediaPlayer platform** | Hanya pemutaran satu file yang sepele | Tanpa dependensi; dukungan format dan penanganan error yang buruk |

Default jika pengguna menyerahkan keputusan: Compose for TV untuk UI baru, Media3 untuk pemutaran, dan ikuti toolkit/pemutar yang ada pada aplikasi yang sudah ada.

### Tanya sebelum menambahkan

- Sebelum menambahkan izin, layanan latar belakang, atau library berat yang mungkin tidak cocok untuk perangkat keras TV (pipeline gambar besar, ML kit, SDK yang berorientasi ponsel), berhenti dan tanya pengguna terlebih dahulu. Sebutkan apa yang akan ditambahkan, mengapa, alternatifnya — termasuk tidak menambahkan apa pun — dan biayanya dalam ukuran APK, memori, waktu startup, dan pemeliharaan.
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan atas penambahan yang tidak disebutkan.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` berarti tanyakan setiap penambahan secara individual, `balanced` berarti tanyakan sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup bundel yang tercantum dengan jelas.
- Modul ini dinamis, bukan standar tetap: default-nya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa default tersebut.

### Navigasi dan fokus yang mengutamakan remote

- Asumsikan **tidak ada layar sentuh**. Setiap tindakan harus dapat dijangkau dengan D-pad (atas/bawah/kiri/kanan), OK/tengah, Back, dan Play/Pause jika relevan.
- Fokus adalah kursor: elemen yang terfokus harus terlihat jelas dari seberang ruangan — perubahan skala, border, atau elevasi, bukan tint yang samar.
- Rancang **urutan fokus** yang disengaja. Baris bergerak kiri/kanan dalam satu baris dan atas/bawah antarbaris; fokus tidak boleh melompat diagonal atau terjebak di jalan buntu.
- Tetapkan fokus awal secara eksplisit di setiap layar (`FocusRequester` di Compose, `requestFocus()` di Views) agar pengguna tidak pernah mencari-cari kursor.
- Ingat dan pulihkan fokus saat kembali ke layar atau daftar; kehilangan posisi pengguna dalam katalog yang panjang adalah bug UX TV yang serius. Tangani Back secara dapat diprediksi: dialog terlebih dahulu, lalu naik, keluar hanya dari tingkat teratas.
- Uji dengan remote sungguhan atau tombol D-pad, bukan klik mouse — pengujian mouse menyembunyikan bug fokus.

### UI 10-foot

- Rancang untuk jarak pandang: teks besar (teks isi sekitar 18sp minimum), jarak yang lega, sedikit elemen per layar.
- Jaga konten di dalam **margin aman overscan** — kira-kira 5% layar di setiap tepi (sekitar 48dp horizontal, 27dp vertikal pada 1080p) — karena banyak TV memotong tepinya.
- Hanya landscape; deklarasikan orientasinya agar sistem tidak merotasi.
- Kontras tinggi, target fokus besar; tidak ada garis tipis, ikon kecil tanpa label, atau teks kecil yang padat.
- Input teks menyakitkan dengan remote: minimalkan pengetikan, tawarkan pencarian terakhir dan saran, dukung pencarian suara jika platform menyediakannya, dan jangan pernah mewajibkan kata sandi panjang jika kode pairing dapat melakukannya.

### Launcher dan integrasi sistem

- Deklarasikan intent launcher Leanback (`android.intent.category.LEANBACK_LAUNCHER`) dan `android.software.leanback` agar aplikasi muncul di layar beranda TV; layar sentuh harus dideklarasikan tidak wajib.
- Sediakan **banner TV** yang tepat (320×180) dan ikon, bukan ikon ponsel yang diregangkan.
- Integrasikan dengan layar beranda jika memang layak (Watch Next/rekomendasi, deep link) — tanyakan sebelum menambahkan channel yang tidak diminta pengguna — dan jeda pemutaran/lepaskan sumber daya berat dalam mode screensaver atau ambient.

### Perangkat keras terbatas

- Banyak box TV lemah: **hanya 32-bit (`armeabi-v7a`)**, RAM 1–2 GB, penyimpanan lambat. Kirim APK universal atau split yang mempertahankan `armeabi-v7a`; jangan pernah menerbitkan build hanya arm64 untuk audiens TV tanpa memeriksa.
- Jaga jejak memori tetap kecil: turunkan resolusi gambar ke ukuran tampilan, batasi cache gambar, hindari menahan katalog dan bitmap penuh di memori, dan uji di box target terlemah, bukan hanya emulator.
- Startup cepat di penyimpanan lambat: tunda inisialisasi yang tidak penting, tidak ada pekerjaan berat di `Application.onCreate`.
- Jaga animasi tetap mulus di GPU lemah: hanya transform/alpha, sedikit permukaan besar secara bersamaan, jalur reduced-motion.
- Pembaruan terinstal menimpa versi lama hanya dengan **kunci penandatanganan yang sama**; tanda tangan yang berubah memaksa uninstall dan instal ulang serta menghapus data aplikasi (lihat modul 08). Jaga version code tetap meningkat dan uji jalur pembaruan di box sungguhan.

### Pemutaran media

- Gunakan Media3/ExoPlayer; tampilkan status buffering, error, dan selesai secara eksplisit.
- Dukung tombol media remote (play/pause, seek, berikutnya/sebelumnya) dan media session; hormati audio focus dan jeda ketika aplikasi lain mengambilnya.
- Lepaskan pemutar saat meninggalkan pemutaran; pemutar yang bocor terus mendekode di latar belakang dan membuat box lemah kelaparan sumber daya.

## Contoh

```kotlin
// SALAH: UI ponsel disalin ke TV — target kecil, fokus tidak terlihat, sentuhan diasumsikan
@Composable
fun MovieRow(movies: List<Movie>, onClick: (Movie) -> Unit) {
    Row(Modifier.horizontalScroll(rememberScrollState())) {
        movies.forEach { movie ->
            Image(
                painter = rememberAsyncImagePainter(movie.posterUrl),
                contentDescription = movie.title,
                modifier = Modifier.size(80.dp).clickable { onClick(movie) },
            )
        }
    }
}

// BENAR: kartu Compose for TV dengan skala fokus eksplisit dan fokus awal
@Composable
fun MovieRow(movies: List<Movie>, onClick: (Movie) -> Unit) {
    val firstFocus = remember { FocusRequester() }
    LazyRow(
        contentPadding = PaddingValues(horizontal = 48.dp), // aman overscan
        horizontalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        itemsIndexed(movies) { index, movie ->
            Card(
                onClick = { onClick(movie) },
                modifier = Modifier
                    .width(200.dp)
                    .then(if (index == 0) Modifier.focusRequester(firstFocus) else Modifier),
                scale = CardDefaults.scale(focusedScale = 1.1f),
                border = CardDefaults.border(focusedBorder = Border(BorderStroke(3.dp, Color.White))),
            ) {
                AsyncImage(model = movie.posterUrl, contentDescription = movie.title)
                Text(movie.title, style = MaterialTheme.typography.titleMedium)
            }
        }
    }
    LaunchedEffect(Unit) { firstFocus.requestFocus() }
}
```

```xml
<!-- SALAH: manifest ponsel — aplikasi tidak terlihat di launcher TV -->
<activity android:name=".MainActivity" android:exported="true">
    <intent-filter>
        <action android:name="android.intent.action.MAIN" />
        <category android:name="android.intent.category.LAUNCHER" />
    </intent-filter>
</activity>

<!-- BENAR: launcher Leanback, banner, layar sentuh tidak wajib -->
<uses-feature android:name="android.software.leanback" android:required="false" />
<uses-feature android:name="android.hardware.touchscreen" android:required="false" />

<application android:banner="@drawable/tv_banner" ...>
    <activity
        android:name=".MainActivity"
        android:exported="true"
        android:screenOrientation="landscape">
        <intent-filter>
            <action android:name="android.intent.action.MAIN" />
            <category android:name="android.intent.category.LEANBACK_LAUNCHER" />
        </intent-filter>
    </activity>
</application>
```

```kotlin
// SALAH: pemutar bocor, terus mendekode setelah meninggalkan layar
@Composable
fun PlayerScreen(url: String) {
    val player = remember { ExoPlayer.Builder(LocalContext.current).build() }
    LaunchedEffect(url) { player.setMediaItem(MediaItem.fromUri(url)); player.play() }
    AndroidView(factory = { PlayerView(it).apply { this.player = player } })
}

// BENAR: pemutar dilepaskan bersama lifecycle composable
@Composable
fun PlayerScreen(url: String) {
    val context = LocalContext.current
    val player = remember {
        ExoPlayer.Builder(context).build().apply {
            setMediaItem(MediaItem.fromUri(url))
            prepare()
            playWhenReady = true
        }
    }
    DisposableEffect(player) { onDispose { player.release() } }
    AndroidView(factory = { PlayerView(it).apply { this.player = player } })
}
```

## Checklist

- [ ] Setiap tindakan dapat dijangkau dengan D-pad + OK + Back; diuji dengan remote, bukan mouse.
- [ ] Fokus selalu terlihat, fokus awal ditetapkan, fokus dipulihkan saat kembali ke layar.
- [ ] UI 10-foot: teks besar, margin aman overscan, landscape, input teks minimal.
- [ ] Intent launcher Leanback, banner TV, layar sentuh tidak wajib; APK mempertahankan `armeabi-v7a`, diuji di perangkat keras lemah.
- [ ] Pemutaran Media3 dengan status buffering/error, tombol media, pemutar dilepaskan saat keluar; pembaruan terinstal menimpa versi sebelumnya (kunci penandatanganan yang sama).
- [ ] Pilihan adalah milik pengguna: pola proyek yang ada, config yang tercatat di `.nyawit-skill/config.md`, atau ditanyakan, diputuskan, dan dicatat — bukan diputuskan sepihak.
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu dan menerima persetujuan.
