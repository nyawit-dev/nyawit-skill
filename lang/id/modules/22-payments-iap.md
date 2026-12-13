# 22 — Pembayaran dan Pembelian dalam Aplikasi

Pembayaran adalah tempat bug menghabiskan uang dan kepercayaan sungguhan: pembelian diambil tetapi tidak diberikan, hak diberikan tetapi tidak pernah dibayar, langganan yang diperpanjang setelah pengguna mengira mereka membatalkannya. Modul ini mengatur siklus hidup Play Billing, verifikasi, hak, dan penjualan yang jujur.

## Aturan

### Pilihan pengguna

Apakah dan bagaimana aplikasi menerima pembayaran adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah memiliki penyiapan penagihan, ikuti penyiapan tersebut. Jangan pernah menambahkan atau mengganti penyedia pembayaran tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `payments: play-billing|none`, ikuti tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Konsekuensi |
|---|---|---|
| **Play Billing** | Barang digital/langganan dalam aplikasi Android yang didistribusikan via Google Play | Biaya dan kebijakan platform; verifikasi server tetap pekerjaan Anda |
| **Tidak ada** | Aplikasi gratis, atau barang/jasa fisik yang dibayar di luar aplikasi | Tidak ada pendapatan dalam aplikasi; tautan pembayaran eksternal dibatasi kebijakan untuk barang digital |

Bawaan jika pengguna menyerahkan keputusan: tidak ada, sampai ada produk konkret untuk dijual dan harga yang telah disetujui pengguna.

### Tanya sebelum menambahkan

- Sebelum menambahkan SDK pembayaran, produk/langganan baru, perubahan harga, paywall, atau penawaran uji coba/perkenalan, berhenti dan tanya pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan ditambahkan, mengapa dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun — dan biayanya (biaya platform, kewajiban pajak dan pengembalian dana, beban dukungan, risiko kebijakan, dan biaya uang bila relevan).
- Penetapan harga adalah keputusan bisnis pengguna, tidak pernah keputusan AI: usulkan, jangan tetapkan.
- Pola gelap dilarang, bukan pilihan desain: tidak ada harga terselubung, tidak ada upsell yang sudah dicentang, tidak ada labirin pembatalan, tidak ada hitung mundur palsu. Jika alur yang diminta bergantung pada penipuan pengguna, katakan dengan jelas dan tawarkan versi jujurnya.
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan itu atau laporkan keterbatasan yang dihasilkan dengan jelas.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, bawaan `balanced`): `strict` berarti tanya untuk setiap penambahan satu per satu, `balanced` berarti tanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang terdaftar dengan jelas — apa pun di luar paket yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: bawaannya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa bawaan tersebut.

### Siklus hidup penagihan

- Hubungkan ke Play Billing satu kali, tangani pemutusan koneksi dengan percobaan ulang, dan akhiri koneksi bersama siklus hidup pemiliknya. Kueri detail produk dari toko saat runtime — harga, mata uang, dan penawaran berasal dari Play, tidak pernah string yang ditulis langsung yang menjadi basi atau berbohong di wilayah lain.
- Luncurkan alur pembelian hanya dari tindakan pengguna pada layar yang menunjukkan harga dan ketentuan sebenarnya. Tangani setiap hasil: keberhasilan, pembatalan pengguna (bukan kesalahan — tidak ada dialog menakutkan), sudah dimiliki, dan kegagalan dengan jalur percobaan ulang.
- Proses pembelian secara asinkron dan idempoten: pembelian yang sama dapat dikirim lebih dari satu kali (listener ditambah kueri saat memulai). Memberikan dua kali atau crash saat pengiriman ulang sama-sama cacat.
- Pada setiap awal aplikasi (dan lanjutkan bila sesuai), kueri pembelian yang ada dan rekonsiliasi hak. Toko adalah sumber kebenaran untuk kepemilikan, bukan boolean lokal yang ditetapkan satu kali pada saat pembelian.

### Verifikasi dan hak

- **Jangan pernah mempercayai hak sisi klien saja.** Verifikasi pembelian di sisi server (Play Developer API / Real-time Developer Notifications) sebelum memberikan apa pun yang berharga; klien yang dimodifikasi dapat memalsukan "premium = true" lokal.
- Akui setiap pembelian dengan segera (dalam tiga hari, atau pembelian itu otomatis dikembalikan dananya); konsumsi barang habis pakai hanya setelah pemberian, agar crash di tengah pemberian tidak memakan uang pengguna.
- Status hak berada di sisi server dengan kunci akun pengguna di tempat akun ada, agar pembelian bertahan melewati instalasi ulang dan pergantian perangkat. Simpan di cache lokal untuk penggunaan offline dengan kedaluwarsa yang jujur.
- Tangani pengembalian dana, chargeback, dan pencabutan: saat server mengetahui pembelian dikembalikan dananya, hak berakhir — dengan anggun, dengan pesan, bukan penguncian senyap di tengah tugas.

### Langganan

- Modelkan siklus hidup langganan secara penuh: aktif, masa tenggang (pembayaran gagal tetapi akses berlanjut), penahanan akun, dijeda, dibatalkan-tetapi-belum-kedaluwarsa, kedaluwarsa. Setiap status memiliki UI berbeda dan akses berbeda; "subscribed: Boolean" tidak cukup.
- Tampilkan harga perpanjangan, periode, ketentuan uji coba, dan cara membatalkan sebelum pembelian, dalam bahasa dan mata uang pengguna (lihat modul 13). Uji coba yang diam-diam berkonversi tanpa pengungkapan jelas sebelumnya adalah pola gelap.
- Peningkatan, penurunan, dan prorasi mengikuti aturan toko dan dijelaskan kepada pengguna sebelum konfirmasi; jangan pernah menumpuk langganan kedua di atas yang sudah ada secara tidak sengaja.
- Pemulihan pembelian harus berfungsi: tindakan pemulihan yang terlihat ditambah rekonsiliasi otomatis saat masuk, agar pelanggan yang menginstal ulang tidak pernah diminta membayar lagi.

### Pengujian dan operasi

- Uji dengan penguji lisensi dan trek uji: pembelian berhasil, pembatalan, pembayaran tertunda (tunai/ditunda), masa tenggang, pengembalian dana, dan pemulihan. Pembelian tertunda tidak memberikan apa pun sampai selesai — tangani statusnya, jangan perlakukan sebagai keberhasilan atau kegagalan.
- Catat peristiwa pembelian tanpa detail pembayaran (lihat modul 06 dan 10): ID produk, transisi status, dan hasil verifikasi cukup untuk debugging; data kartu tidak pernah menyentuh kode atau log Anda.
- Rekonsiliasi uang secara teratur: laporan toko vs catatan hak server, agar kegagalan verifikasi senyap muncul sebagai laporan, bukan sebagai pengguna yang marah.
- Pertahankan sakelar penghenti untuk paywall/alur pembelian di sisi server, agar insiden penagihan dapat dihentikan tanpa pembaruan aplikasi.

## Contoh

```kotlin
// SALAH: hak sisi klien, tanpa verifikasi,
// tanpa pengakuan — dikembalikan dananya dalam 3 hari atau dipalsukan dalam 3 menit
fun onPurchase(purchase: Purchase) {
    prefs.edit().putBoolean("premium", true).apply()
    unlockEverything()
}
```

```kotlin
// BENAR: verifikasi di sisi server, berikan dari respons server,
// akui hanya setelah pemberian tercatat
suspend fun onPurchase(purchase: Purchase) {
    val result = billingApi.verifyPurchase(
        productId = purchase.products.first(),
        purchaseToken = purchase.purchaseToken,
    )
    if (result.verified) {
        entitlementRepository.applyServerEntitlement(result.entitlement)
        if (!purchase.isAcknowledged) {
            billingClient.acknowledgePurchase(
                AcknowledgePurchaseParams.newBuilder()
                    .setPurchaseToken(purchase.purchaseToken)
                    .build(),
            ) { /* catat hasil; coba lagi pada awal berikutnya jika gagal */ }
        }
    }
}
```

```kotlin
// SALAH: harga yang ditulis langsung yang berbohong di wilayah lain
Text("Premium — only $4.99/month!")

// BENAR: harga dan ketentuan berasal dari toko, dilokalisasi
val offer = productDetails.subscriptionOfferDetails?.firstOrNull()
val phase = offer?.pricingPhases?.pricingPhaseList?.lastOrNull()
Text("Premium — ${phase?.formattedPrice} / ${phase?.billingPeriod}")
```

```kotlin
// SALAH: pembatalan diperlakukan sebagai kesalahan,
// pembayaran tertunda diperlakukan sebagai keberhasilan
when (result.responseCode) {
    BillingClient.BillingResponseCode.OK -> unlockEverything()
    else -> showError("Payment failed!")
}

// BENAR: setiap status ditangani sebagaimana adanya
when {
    result.responseCode == BillingClient.BillingResponseCode.USER_CANCELED ->
        Unit // pengguna berubah pikiran; jangan katakan apa pun
    purchase.purchaseState == Purchase.PurchaseState.PENDING ->
        showPendingState() // belum memberikan apa pun
    purchase.purchaseState == Purchase.PurchaseState.PURCHASED ->
        verifyAndGrant(purchase)
    else -> showRetryableError()
}
```

## Checklist

- [ ] Pilihan pengguna diikuti: pola proyek, konfigurasi `payments:` yang tercatat, atau ditanyakan dan dicatat — tidak pernah diputuskan sepihak.
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu dan menerima persetujuan; tidak ada pola gelap di mana pun dalam alur.
- [ ] Harga, mata uang, dan ketentuan berasal dari toko saat runtime dan ditampilkan sebelum pembelian, termasuk konversi uji coba dan jalur pembatalan.
- [ ] Pembelian diverifikasi di sisi server; status sisi klien saja tidak pernah memberikan hak.
- [ ] Setiap pembelian diakui dengan segera; barang habis pakai dikonsumsi hanya setelah pemberian; pengiriman ulang bersifat idempoten.
- [ ] Status langganan (masa tenggang, penahanan, dijeda, dibatalkan-belum-kedaluwarsa, kedaluwarsa) dimodelkan dan disampaikan secara berbeda.
- [ ] Pemulihan berfungsi secara terlihat dan otomatis; pengembalian dana/pencabutan mengakhiri hak dengan anggun.
- [ ] Diuji dengan penguji lisensi: berhasil, batal, tertunda, masa tenggang, pengembalian dana, pemulihan.
- [ ] Tidak ada placeholder, TODO, atau kode mati; kompilasi dan tes terverifikasi, atau ketiadaan verifikasi dinyatakan dengan jelas.
