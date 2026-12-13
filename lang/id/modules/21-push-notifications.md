# 21 — Notifikasi Push

Notifikasi push adalah interupsi yang tidak diminta pengguna pada saat itu. Jika dilakukan dengan baik, notifikasi membawa mereka kembali untuk sesuatu yang mereka pedulikan; jika dilakukan dengan buruk, aplikasi dibisukan atau dicopot. Modul ini mengatur izin, kanal, siklus hidup token, desain payload, dan kontrol pengguna.

## Aturan

### Pilihan pengguna

Apakah dan bagaimana aplikasi mengirim notifikasi push adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah memiliki penyiapan push, ikuti penyiapan tersebut. Jangan pernah menambahkan atau mengganti penyedia push tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `push-provider: fcm|none`, ikuti tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Konsekuensi |
|---|---|---|
| **FCM** | Aplikasi Android yang sungguh membutuhkan pesan yang dimulai server | Ketergantungan Google; pengelolaan token dan kuota; kewajiban kebijakan toko |
| **Tidak ada** | Aplikasi yang berfungsi baik saat dibuka; hanya pengingat lokal | Tidak ada jangkauan yang dimulai server — sering kali jawaban yang tepat |

Bawaan jika pengguna menyerahkan keputusan: tidak ada, sampai kebutuhan konkret yang dihadapi pengguna untuk pesan yang dimulai server benar-benar ada. Notifikasi lokal mencakup pengingat tanpa backend push.

### Tanya sebelum menambahkan

- Sebelum menambahkan notifikasi pemasaran atau promosi, layanan push pihak ketiga, analitik notifikasi, atau kategori notifikasi baru, berhenti dan tanya pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan ditambahkan, mengapa dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun — dan biayanya (gangguan pengguna, kelelahan prompt izin, data yang meninggalkan perangkat, pemeliharaan, dan biaya uang bila relevan).
- Sebelum meminta izin notifikasi pada momen baru dalam perjalanan pengguna, tanya terlebih dahulu: kapan Anda bertanya menentukan apakah pengguna mengatakan ya.
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan itu atau laporkan keterbatasan yang dihasilkan dengan jelas.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, bawaan `balanced`): `strict` berarti tanya untuk setiap penambahan satu per satu, `balanced` berarti tanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang terdaftar dengan jelas — apa pun di luar paket yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: bawaannya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa bawaan tersebut.

### Izin dan kanal

- Di Android 13+ notifikasi membutuhkan izin runtime (`POST_NOTIFICATIONS`). Tanya dalam konteks — setelah pengguna melakukan sesuatu yang akan terbantu oleh notifikasi — tidak pernah sebagai prompt dingin pada peluncuran pertama, dan jelaskan manfaatnya sebelum dialog sistem muncul.
- Jika pengguna menolak, aplikasi tetap berfungsi penuh. Turunkan fungsi dengan anggun, ingat jawabannya, dan jangan mengganggu pada setiap peluncuran; tawarkan jalur pengaturan bagi pengguna yang berubah pikiran.
- Buat kanal notifikasi per kategori yang akan dikenali pengguna (pesan, pengingat, promosi), masing-masing dengan tingkat kepentingan yang jujur. Kanal adalah kontrol pengguna: menyembunyikan promosi dalam kanal "peringatan" berkepentingan tinggi untuk menghindari pembisuan adalah pola gelap.
- Nama dan deskripsi kanal adalah teks yang dihadapi pengguna: tulis untuk orang yang membaca pengaturan sistem, dan lokalisasikan (lihat modul 13).

### Token dan pengiriman

- Token pendaftaran FCM mengidentifikasi instalasi aplikasi, bukan seseorang. Simpan di sisi server dengan kunci instalasi/akun sesuai kebutuhan desain Anda, perbarui saat rotasi (`onNewToken`), dan hapus saat keluar agar pengguna perangkat berikutnya tidak menerima notifikasi pengguna sebelumnya.
- Tangani invalidasi token dengan jujur: saat server mengetahui token mati (tidak terdaftar), hapus token itu alih-alih mengulang selamanya.
- Push adalah upaya terbaik, tidak pernah transport yang andal: pesan dapat tertunda, digabungkan, atau dibuang. Apa pun yang harus tiba membutuhkan jalur sinkronisasi dalam aplikasi yang merekonsiliasi status saat aplikasi dibuka (lihat modul 11).
- Hormati pembatasan platform: pesan prioritas tinggi hanya untuk peristiwa yang sensitif waktu dan terlihat pengguna. Menyalahgunakan prioritas untuk membangunkan aplikasi demi pekerjaan senyap membuat aplikasi diturunkan prioritasnya dan dapat melanggar kebijakan.

### Desain payload

- Pilih jenis payload dengan sengaja: payload notifikasi ditampilkan oleh sistem saat aplikasi di latar belakang; payload data memberi aplikasi kontrol tetapi mengharuskan aplikasi membangun notifikasi dan menghormati batas latar belakang. Jangan mencampurnya secara tidak sengaja.
- Pertahankan payload kecil dan tidak sensitif: ID dan petunjuk, bukan isi pesan, token, atau data pribadi. Aplikasi mengambil konten sebenarnya melalui kanal terautentikasinya setelah ketukan (lihat modul 10).
- Setiap notifikasi menautkan secara mendalam ke tempat yang spesifik dan aman: validasi targetnya, wajibkan autentikasi di tempat tujuan membutuhkannya, dan mendaratlah pada fallback yang masuk akal jika kontennya hilang. Notifikasi yang membuka layar beranda — atau konten orang asing — adalah bug.
- Deduplikasi dan gabungkan dengan masuk akal: sepuluh pesan dalam obrolan grup adalah satu notifikasi dengan hitungan, bukan sepuluh interupsi. Gunakan kunci penggabungan dan ID notifikasi per percakapan/entitas.

### Kontrol pengguna dan jam tenang

- Pengaturan notifikasi dalam aplikasi mencerminkan kanal: sakelar per kategori, disimpan juga di sisi server, agar berhenti berlangganan benar-benar menghentikan pengiriman — bukan hanya penampilan.
- Hormati jam tenang dan Jangan Ganggu: notifikasi tidak mendesak menunggu hingga pagi di zona waktu pengguna. Server membutuhkan zona waktu dan preferensi pengguna, yang dijaga tetap mutakhir.
- Frekuensi adalah keputusan produk milik pengguna: batasi pengiriman promosi, kedaluwarsakan notifikasi basi ("pengemudi Anda sudah tiba" dari kemarin tidak boleh muncul hari ini), dan ukur berhenti berlangganan sebagai biaya, bukan hanya klik sebagai manfaat.
- Jangan pernah menggunakan notifikasi untuk menyesatkan: tidak ada urgensi palsu, tidak ada iklan terselubung, tidak ada "seseorang melihat profil Anda" yang tidak terjadi. Kebijakan toko dan kepercayaan pengguna sama-sama melarangnya.

## Contoh

```kotlin
// SALAH: prompt izin dingin pada peluncuran pertama,
// sebelum pengguna tahu untuk apa notifikasi itu
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1)
    }
}
```

```kotlin
// BENAR: tanya dalam konteks, setelah pengguna mengaktifkan sesuatu
// yang sungguh terbantu oleh notifikasi
fun onRemindersEnabled() {
    if (Build.VERSION.SDK_INT >= 33 &&
        checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) !=
            PackageManager.PERMISSION_GRANTED
    ) {
        // Jelaskan manfaatnya terlebih dahulu, lalu tampilkan dialog sistem.
        showPermissionRationale(
            onAccept = { requestNotificationPermission() },
            onDecline = { /* pengingat tetap berfungsi dalam aplikasi */ },
        )
    }
}
```

```kotlin
// SALAH: konten sensitif dalam payload, token tidak pernah dibersihkan
class PushService : FirebaseMessagingService() {
    override fun onMessageReceived(message: RemoteMessage) {
        showNotification(message.notification?.body) // teks pribadi via FCM
    }
    // onNewToken tidak diterapkan: server terus mengirim ke token mati
}
```

```kotlin
// BENAR: payload hanya membawa ID; konten diambil
// melalui kanal terautentikasi; siklus hidup token ditangani
class PushService : FirebaseMessagingService() {
    override fun onNewToken(token: String) {
        tokenRepository.register(token) // mengganti token lama di sisi server
    }

    override fun onMessageReceived(message: RemoteMessage) {
        val conversationId = message.data["conversation_id"] ?: return
        // Bangun notifikasi dari data lokal yang terautentikasi.
        notificationBuilder.showMessageNotification(conversationId)
    }
}
```

```kotlin
// SALAH: satu kanal berkepentingan tinggi untuk semuanya,
// termasuk promosi, agar pengguna tidak dapat membisukan kebisingannya
NotificationChannel("alerts", "Alerts", IMPORTANCE_HIGH)

// BENAR: kanal jujur yang dapat dikontrol pengguna secara terpisah
NotificationChannel("messages", "Messages", IMPORTANCE_HIGH)
NotificationChannel("reminders", "Reminders", IMPORTANCE_DEFAULT)
NotificationChannel("promotions", "Promotions", IMPORTANCE_LOW)
```

## Checklist

- [ ] Pilihan pengguna diikuti: pola proyek, konfigurasi `push-provider:` yang tercatat, atau ditanyakan dan dicatat — tidak pernah diputuskan sepihak.
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu dan menerima persetujuan.
- [ ] Izin notifikasi diminta dalam konteks dengan alasan; penolakan menurunkan fungsi dengan anggun tanpa mengganggu.
- [ ] Kanal per kategori yang dapat dikenali dengan kepentingan yang jujur, nama yang dilokalisasi, dan sakelar dalam aplikasi yang cocok yang menghentikan pengiriman di sisi server.
- [ ] Siklus hidup token lengkap: terdaftar, dirotasi, dihapus saat keluar, token mati dipangkas di sisi server.
- [ ] Payload membawa ID, bukan konten sensitif; tautan mendalam divalidasi, diautentikasi, dan memiliki fallback yang aman.
- [ ] Jam tenang, kedaluwarsa, penggabungan, dan batas frekuensi dihormati; tidak ada konten notifikasi yang menyesatkan.
- [ ] Push diperlakukan sebagai upaya terbaik dengan rekonsiliasi dalam aplikasi, tidak pernah sebagai transport yang andal.
- [ ] Tidak ada placeholder, TODO, atau kode mati; kompilasi dan tes terverifikasi, atau ketiadaan verifikasi dinyatakan dengan jelas.
