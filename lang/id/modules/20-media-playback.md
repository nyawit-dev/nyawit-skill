# 20 — Pemutaran Media

Pemutaran media adalah tempat aplikasi paling cepat terasa rusak: audio yang terus diputar setelah pengguna pergi, video yang membeku pada koneksi yang lemah, pemutar yang bocor dan menguras baterai. Modul ini mengatur siklus hidup pemutar, fokus audio, pemutaran di latar belakang, status buffering dan kesalahan, serta aturan platform di sekitarnya.

## Aturan

### Pilihan pengguna

Pendekatan pemutaran adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah memiliki penyiapan pemutar, ikuti penyiapan tersebut. Jangan pernah mengganti pustaka pemutar tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `media-player: media3|custom`, ikuti tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Konsekuensi |
|---|---|---|
| **Media3 (ExoPlayer)** | Hampir setiap aplikasi Android/TV; streaming adaptif, DRM, sesi media sudah bawaan | Hanya Android; permukaan API besar yang harus dipelajari dengan benar |
| **Kustom** | Pemutar platform yang dibungkus dengan tangan, atau target non-Android dengan stack-nya sendiri | Anda sendiri yang memiliki buffering, fokus, sesi, dan setiap kasus tepi |

Bawaan jika pengguna menyerahkan keputusan: Media3 di Android dan Android TV; pemutar bawaan platform di tempat lain, di balik antarmuka bersama.

### Tanya sebelum menambahkan

- Sebelum menambahkan DRM, SDK iklan, analitik pemutaran, casting, atau unduhan media offline, berhenti dan tanya pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan ditambahkan, mengapa dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun — dan biayanya (lisensi, data yang meninggalkan perangkat, pemeliharaan, kewajiban kebijakan toko, dan biaya uang bila relevan).
- Sebelum mengaktifkan pemutaran di latar belakang atau layanan latar depan untuk media, tanya terlebih dahulu: hal itu mengubah jejak izin aplikasi, perilaku baterai, dan deklarasi toko.
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan itu atau laporkan keterbatasan yang dihasilkan dengan jelas.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, bawaan `balanced`): `strict` berarti tanya untuk setiap penambahan satu per satu, `balanced` berarti tanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang terdaftar dengan jelas — apa pun di luar paket yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: bawaannya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa bawaan tersebut.

### Siklus hidup pemutar

- Satu instans pemutar per permukaan pemutaran, dibuat dan dilepaskan bersama siklus hidup yang memilikinya. Di Android, inisialisasi di `onStart` (atau efek siklus hidup composable) dan lepaskan di `onStop`/`onDispose` — pemutar yang hidup lebih lama dari layarnya membocorkan codec, permukaan, dan baterai.
- Pelepasan tidak opsional dan bukan "GC akan mengurusnya": panggil `release()` tepat satu kali, dan kosongkan referensinya agar penggunaan setelah pelepasan gagal dengan keras saat pengembangan, bukan merusak status secara diam-diam.
- Simpan dan pulihkan posisi pemutaran serta niat putar/jeda melewati perubahan konfigurasi dan kematian proses. Memulai ulang video 40 menit dari nol saat rotasi adalah cacat, bukan keunikan.
- Jeda saat UI tidak lagi terlihat, kecuali pemutaran di latar belakang dipilih dan disetujui secara eksplisit. Jangan pernah terus mendekode video yang tidak dapat dilihat siapa pun.

### Fokus audio dan interupsi

- Minta fokus audio sebelum memutar audio, dan bereaksilah saat kehilangannya: redupkan atau jeda pada kehilangan sementara (panggilan, petunjuk navigasi), jeda pada kehilangan permanen (aplikasi lain mengambil alih), lanjutkan hanya saat fokus kembali dan pengguna tidak menjeda secara manual.
- Tangani peristiwa audio bising: saat headphone dicabut, jeda. Menggelegarkan audio melalui speaker karena kabel terlepas adalah bug pemutaran klasik yang diingat pengguna.
- Hormati mode senyap/getar dan Jangan Ganggu untuk suara non-media; media yang secara eksplisit ditekan tombol putarnya oleh pengguna adalah pengecualian, bukan aturan.
- Peredupan bukanlah pembisuan: turunkan volume untuk interupsi singkat, dan pulihkan setelahnya — jangan biarkan aplikasi senyap secara permanen.

### Pemutaran latar belakang dan sesi media

- Audio latar belakang berjalan dalam layanan latar depan dengan sesi media dan notifikasi yang terlihat dengan kontrol yang berfungsi (putar/jeda, berikutnya/sebelumnya, berhenti). Pemutaran di latar belakang tanpa kontrol yang terlihat pengguna adalah pelanggaran kebijakan sekaligus keluhan baterai yang menunggu terjadi.
- Terbitkan metadata (judul, artis, karya seni, durasi, posisi) ke sesi media agar layar kunci, Bluetooth, dan layar mobil menunjukkan kebenaran — dan perbarui saat trek berubah, bukan hanya di awal.
- Tangani tombol media dan tombol remote melalui sesi: tombol headset, kontrol Bluetooth, dan tombol media remote TV (putar/jeda, maju cepat, mundur, berhenti) semuanya harus menggerakkan status pemutar yang sama.
- Di Android TV, fokus D-pad adalah antarmukanya: putar/jeda dan pencarian harus dapat dijangkau dan terlihat terfokus, pencarian menunjukkan posisi pratinjau yang jelas, dan Back selama pemutaran mengikuti konvensi platform yang diharapkan pengguna (lihat modul platform android-tv).

### Buffering, kesalahan, dan kualitas

- Buffering adalah status UI kelas satu, bukan bingkai yang membeku: tampilkan indikator pemuatan saat pemutar sedang buffering, pertahankan bingkai terakhir tetap terlihat, dan jangan pernah memblokir thread UI menunggu media.
- Petakan kesalahan pemutar ke status yang bermakna bagi pengguna: jaringan tidak tersedia, format tidak didukung, stream kedaluwarsa/tidak berizin, dan tidak diketahui. Tawarkan percobaan ulang untuk kegagalan sementara; URL stream yang mati dan diulang selamanya adalah kebakaran baterai.
- Streaming adaptif (HLS/DASH) adalah bawaan untuk video jaringan; biarkan pemutar memilih kualitas dari bandwidth yang terukur dan batasi secara wajar pada koneksi bermeter saat pengguna mengharapkan penghematan data.
- Pramuat item berikutnya hanya saat item itu kemungkinan akan diputar dan koneksi mengizinkannya; pramuat yang agresif pada data seluler menghabiskan uang pengguna.
- Subtitle/teks: tampilkan pilihan trek saat trek tersedia, ingat pilihan pengguna, dan jangan pernah membakar teks ke dalam video sebagai satu-satunya opsi saat trek yang dapat dipilih tersedia.

### Picture-in-picture dan DRM

- PiP adalah untuk video yang sedang ditonton pengguna secara aktif: masuk ke dalamnya atas tindakan pengguna atau saat meninggalkan aplikasi di tengah pemutaran di tempat platform mengharapkannya, pertahankan kontrol minimal dan berfungsi, dan pulihkan UI penuh dengan bersih saat kembali.
- DRM (Widevine/FairPlay) adalah komitmen lisensi dan dukungan, bukan sebuah flag: kegagalan perolehan lisensi, lisensi offline, dan tingkat perlindungan keluaran semuanya menghasilkan kesalahan yang terlihat pengguna yang harus ditangani dan disampaikan dengan jujur.
- Jangan pernah menerapkan perlindungan konten Anda sendiri atau mengaburkan URL stream sebagai pengganti DRM; hal itu tidak melindungi apa pun dan merusak pemutaran yang sah.

## Contoh

```kotlin
// SALAH: pemutar dibuat dalam komposisi, tidak pernah dilepaskan,
// terus diputar setelah pengguna meninggalkan layar
@Composable
fun VideoScreen(url: String) {
    val player = ExoPlayer.Builder(LocalContext.current).build()
    player.setMediaItem(MediaItem.fromUri(url))
    player.playWhenReady = true
    AndroidView(factory = { PlayerView(it).apply { this.player = player } })
}
```

```kotlin
// BENAR: pemutar terikat pada siklus hidup, posisi disimpan,
// dilepaskan tepat satu kali saat layar hilang
@Composable
fun VideoScreen(url: String, viewModel: VideoViewModel) {
    val context = LocalContext.current
    val player = remember {
        ExoPlayer.Builder(context).build().apply {
            setMediaItem(MediaItem.fromUri(url))
            seekTo(viewModel.savedPositionMs)
            playWhenReady = viewModel.wasPlaying
            prepare()
        }
    }
    DisposableEffect(player) {
        onDispose {
            viewModel.savePosition(player.currentPosition, player.playWhenReady)
            player.release()
        }
    }
    AndroidView(factory = { PlayerView(it).apply { this.player = player } })
}
```

```kotlin
// SALAH: mengabaikan fokus audio — berbicara menimpa panggilan telepon
// dan terus menggelegar setelah headphone dicabut
player.play()
```

```kotlin
// BENAR: Media3 menangani fokus dan audio bising saat diperintahkan
val player = ExoPlayer.Builder(context)
    .setAudioAttributes(
        AudioAttributes.Builder()
            .setUsage(C.USAGE_MEDIA)
            .setContentType(C.AUDIO_CONTENT_TYPE_MOVIE)
            .build(),
        /* handleAudioFocus = */ true,
    )
    .setHandleAudioBecomingNoisy(true)
    .build()
```

```kotlin
// SALAH: setiap kegagalan adalah jalan buntu yang sama
player.addListener(object : Player.Listener {
    override fun onPlayerError(error: PlaybackException) {
        showToast("Error")
    }
})

// BENAR: kesalahan dipetakan ke status yang dapat ditindaklanjuti pengguna
player.addListener(object : Player.Listener {
    override fun onPlayerError(error: PlaybackException) {
        val state = when (error.errorCode) {
            PlaybackException.ERROR_CODE_IO_NETWORK_CONNECTION_FAILED ->
                PlaybackUiState.Offline(retryable = true)
            PlaybackException.ERROR_CODE_DECODING_FORMAT_UNSUPPORTED ->
                PlaybackUiState.UnsupportedFormat
            else -> PlaybackUiState.Failed(retryable = true)
        }
        viewModel.onPlaybackState(state)
    }
})
```

## Checklist

- [ ] Pilihan pengguna diikuti: pola proyek, konfigurasi `media-player:` yang tercatat, atau ditanyakan dan dicatat — tidak pernah diputuskan sepihak.
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu dan menerima persetujuan.
- [ ] Pemutar dibuat dan dilepaskan bersama siklus hidup pemiliknya; posisi dan niat putar bertahan melewati rotasi dan kematian proses.
- [ ] Fokus audio diminta dan dihormati (redup/jeda/lanjutkan), dan mencabut headphone menjeda pemutaran.
- [ ] Pemutaran latar belakang, bila ada, berjalan dalam layanan latar depan dengan sesi media, metadata yang akurat, dan kontrol notifikasi/remote yang berfungsi.
- [ ] Buffering dan setiap jenis kesalahan adalah status UI yang berbeda dan bermakna bagi pengguna, dengan percobaan ulang hanya di tempat percobaan ulang dapat membantu.
- [ ] Kualitas adaptif menghormati koneksi bermeter; pramuat bersifat konservatif.
- [ ] Tombol media remote TV dan fokus D-pad berfungsi di tempat aplikasi berjalan di TV.
- [ ] Tidak ada placeholder, TODO, atau kode mati; kompilasi dan tes terverifikasi, atau ketiadaan verifikasi dinyatakan dengan jelas.
