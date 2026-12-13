# 18 — Navigasi dan Deep Link

Bug navigasi menelantarkan pengguna di layar mati, dan deep link adalah pintu terbuka ke dalam aplikasi yang dapat diketuk siapa pun di internet. Modul ini mengatur navigasi dalam aplikasi, disiplin back stack, dan memperlakukan setiap URI yang masuk sebagai masukan yang tidak tepercaya.

## Aturan

### Pilihan pengguna

Pendekatan navigasi adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah menggunakan pustaka atau pola navigasi, ikuti pola tersebut. Jangan pernah bermigrasi navigasi tanpa permintaan eksplisit dari pengguna — hal itu menyentuh setiap layar.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `navigation: navigation-compose|voyager|decompose|manual`, ikuti tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Konsekuensi |
|---|---|---|
| **Navigation Compose** | Aplikasi Android/Compose yang menginginkan stack resmi | Android terlebih dahulu; dukungan multiplatform masih matang |
| **Voyager** | Compose Multiplatform dengan model layar sederhana | Ekosistem lebih kecil; contoh resmi lebih sedikit |
| **Decompose** | Multiplatform dengan kontrol komponen/siklus hidup yang ketat | Kurva belajar lebih curam; lebih banyak boilerplate |
| **Manual** | Aplikasi mungil, alat satu alur, launcher TV | Back stack, status, dan deep link semuanya tanggung jawab Anda |

Bawaan jika pengguna menyerahkan keputusan: Navigation Compose untuk khusus Android, Voyager untuk Compose Multiplatform, manual hanya ketika aplikasi benar-benar memiliki segelintir layar.

### Tanya sebelum menambahkan

- Sebelum menambahkan permukaan deep link baru (pola URI baru yang dapat dipanggil dunia luar), pustaka navigasi, atau tujuan tingkat atas baru, berhenti dan tanya pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan terekspos atau ditambahkan, mengapa dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun — dan biayanya (permukaan serangan, pemeliharaan, ketergantungan pada vendor).
- Deep link adalah API publik: sekali dibagikan dalam email, kode QR, dan aplikasi lain, formatnya tidak dapat berubah tanpa mematahkan orang asing. Keabadian itulah tepatnya mengapa ia membutuhkan persetujuan sebelum ada.
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan itu atau laporkan keterbatasan yang dihasilkan dengan jelas.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, bawaan `balanced`): `strict` berarti tanya untuk setiap penambahan satu per satu, `balanced` berarti tanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang terdaftar dengan jelas — apa pun di luar paket yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: bawaannya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa bawaan tersebut.

### Rute dan back stack

- Rute bersifat type-safe: tujuan adalah tipe yang dapat diserialisasi atau objek sealed dengan argumen bertipe, tidak pernah penggabungan string seperti `"detail/$id"` yang tersebar di seluruh kode. Kesalahan ketik pada rute string adalah crash saat runtime; kesalahan ketik pada tipe adalah kesalahan kompilasi.
- Teruskan ID, bukan objek, antar-tujuan. Tujuan memuat datanya sendiri dari repository (lihat modul 14); meneruskan objek utuh mengaitkan layar, merusak pemulihan kematian proses, dan menjadi basi.
- Satu sumber kebenaran untuk back stack: pengontrol pustaka navigasi, atau satu pemegang stack eksplisit dalam navigasi manual. Layar tidak pernah menyimpan status "dari mana saya berasal" sendiri secara paralel.
- Perilaku Back dirancang, bukan kebetulan: putuskan untuk setiap alur ke mana Back pergi, apa yang terjadi di akar (keluar, beranda, atau tidak ada), dan ujilah. Di TV, Back adalah tombol navigasi utama (lihat modul platform android-tv).
- Hindari tujuan duplikat yang menumpuk: perilaku single-top untuk tab dan navigasi berulang ke tujuan yang sama, dan semantik pop-up-to ketika kembali ke layar hub setelah menyelesaikan alur (login, checkout).

### Deep link adalah masukan yang tidak tepercaya

- Jangan pernah memercayai URI yang masuk: validasi scheme, host, path, dan setiap parameter sebelum bertindak. ID diperiksa format dan keberadaannya; jumlah, peran, dan flag dari tautan tidak pernah diterima apa adanya.
- Deep link tidak boleh pernah melakukan tindakan destruktif atau istimewa dengan sendirinya — tidak menghapus, membayar, mengonfirmasi, atau mengubah pengaturan karena tautan diketuk. Mendaratlah di layar yang menunjukkan apa yang akan terjadi dan memerlukan konfirmasi eksplisit dalam aplikasi.
- Tujuan yang terbatasi autentikasi memeriksa sesi terlebih dahulu: jika pengguna belum masuk, arahkan ke login dan lanjutkan ke tujuan setelahnya — jangan pernah menampilkan konten terproteksi, dan jangan pernah diam-diam membuang tautan juga.
- Catat kedatangan deep link tanpa parameter sensitifnya (lihat modul 06 dan 10); token dalam URL adalah kredensial dan diperlakukan demikian.

### App Links dan verifikasi

- Android App Links memerlukan file `assetlinks.json` yang di-host di domain dengan sidik jari sertifikat penandatanganan aplikasi, intent filter `autoVerify`, dan pengujian pada perangkat nyata — tautan yang tidak terverifikasi jatuh kembali ke browser atau pemilih, yang dialami pengguna sebagai "tautannya rusak".
- Sidik jari dalam `assetlinks.json` harus cocok dengan kunci penandatanganan **rilis** (lihat modul 08). Sidik jari kunci debug terverifikasi secara lokal dan gagal untuk setiap pengguna nyata.
- Scheme kustom (`myapp://`) tidak terverifikasi dan aplikasi mana pun dapat mengklaimnya; gunakan hanya di tempat App Links tidak mungkin, dan tidak pernah untuk apa pun yang sensitif terhadap keamanan.
- Uji deep link dalam keadaan dingin (aplikasi dimatikan), hangat (aplikasi di latar belakang), dan keluar. Ketiga jalur gagal dengan cara yang berbeda.

### Pemulihan status

- Status navigasi bertahan dari kematian proses: argumen dan status tersimpan dapat dipulihkan, dan tujuan yang dipulihkan memuat ulang datanya alih-alih menampilkan layar kosong atau basi.
- Posisi gulir, masukan formulir, dan tab terpilih dipulihkan di tempat pengguna mengharapkannya — kehilangan formulir setengah terketik karena rotasi atau pembunuhan latar belakang adalah bug kehilangan data, bukan keanehan.
- Setelah pemulihan, back stack koheren: Back dari tujuan dalam yang dipulihkan pergi ke tempat yang masuk akal (biasanya hub induk), bukan keluar dari aplikasi atau masuk ke perulangan.

## Contoh

```kotlin
// SALAH: rute string, objek utuh diteruskan, deep link dipercaya membabi buta
navController.navigate("detail/${product.id}")
// dan dalam handler manifest:
val amount = intent.data?.getQueryParameter("amount")?.toInt()
pay(amount!!) // siapa pun dapat membuat tautan ini dan menetapkan jumlahnya
```

```kotlin
// BENAR: rute type-safe yang hanya membawa ID; layar memuat data
@Serializable
data class ProductDetail(val productId: String)

navController.navigate(ProductDetail(product.id))

composable<ProductDetail> { entry ->
    val args = entry.toRoute<ProductDetail>()
    ProductDetailScreen(productId = args.productId) // memuat via repository
}
```

```kotlin
// SALAH: deep link mendarat di layar terproteksi tanpa pemeriksaan sesi,
// dan melakukan tindakan segera
composable(
    route = "transfer/{to}/{amount}",
    deepLinks = listOf(navDeepLink { uriPattern = "https://example.com/transfer/{to}/{amount}" }),
) { entry ->
    TransferScreen(entry.arguments) // mengeksekusi saat tiba
}

// BENAR: validasi masukan, batasi dengan autentikasi, memerlukan konfirmasi dalam aplikasi
composable<TransferLink>(
    deepLinks = listOf(navDeepLink<TransferLink>(basePath = "https://example.com/transfer")),
) { entry ->
    val link = entry.toRoute<TransferLink>()
    RequireAuth(pendingDestination = link) {
        TransferConfirmScreen(to = link.to, amount = link.amount)
        // tidak ada yang bergerak sampai pengguna mengetuk Konfirmasi di dalam aplikasi
    }
}
```

```kotlin
// SALAH: tab menumpuk salinan satu sama lain di back stack
bottomBarItem.onClick = { navController.navigate(it.route) }

// BENAR: tab single-top dengan status tersimpan, Back kembali ke tab awal
bottomBarItem.onClick = {
    navController.navigate(it.route) {
        popUpTo(navController.graph.findStartDestination().id) { saveState = true }
        launchSingleTop = true
        restoreState = true
    }
}
```

## Checklist

- [ ] Pilihan navigasi adalah pilihan pengguna: pola proyek, konfigurasi `navigation:` yang tercatat, atau ditanyakan dan dicatat.
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu — tidak ada permukaan deep link atau pustaka navigasi baru tanpa persetujuan.
- [ ] Rute bersifat type-safe dan membawa ID, bukan objek utuh.
- [ ] Satu sumber kebenaran memiliki back stack; perilaku Back dirancang dan diuji untuk setiap alur.
- [ ] Tab dan tujuan berulang menggunakan semantik single-top; alur yang selesai kembali ke hub-nya.
- [ ] Setiap URI yang masuk divalidasi; deep link tidak pernah melakukan tindakan destruktif atau istimewa dengan sendirinya.
- [ ] Tujuan yang terbatasi autentikasi memeriksa sesi dan melanjutkan setelah login.
- [ ] App Links terverifikasi dengan sidik jari penandatanganan rilis dan diuji dingin, hangat, dan keluar.
- [ ] Status navigasi dan layar bertahan dari kematian proses secara koheren.
