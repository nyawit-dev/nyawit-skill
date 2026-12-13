# 25 — Formulir & Validasi

Formulir adalah tempat pengguna memberikan data dan kesabarannya kepada aplikasi. Validasi yang buruk kehilangan keduanya: kesalahan yang ditampilkan terlalu dini terasa seperti omelan, kesalahan yang ditampilkan terlalu lambat membuang satu pengiriman, dan kehilangan isian yang sudah diketik saat rotasi atau kesalahan server tidak dapat dimaafkan. Modul ini mengatur status formulir, waktu validasi, dan penyajian kesalahan.

## Aturan

### Pilihan pengguna

Gaya validasi adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah memvalidasi formulir dengan cara tertentu, ikuti cara tersebut. Jangan pernah mengubah gaya validasi di seluruh aplikasi tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `validation-style: inline|on-submit`, ikuti tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Konsekuensi |
|---|---|---|
| **Inline** | Formulir panjang, kolom yang kaya format (email, telepon, nominal) | Status per kolom lebih banyak; dapat terasa mengomel jika waktunya keliru |
| **On-submit** | Formulir pendek, login, filter pencarian | Pengguna menemukan semua kesalahan sekaligus, setelah berusaha |

Bawaan jika pengguna menyerahkan keputusan: inline untuk formulir dengan lebih dari tiga kolom atau format yang ketat, on-submit untuk formulir pendek.

### Tanya sebelum menambahkan

- Sebelum menambahkan pustaka formulir/validasi, berhenti dan tanya pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan ditambahkan, mengapa dibutuhkan sekarang, alternatifnya — termasuk validasi buatan sendiri tanpa dependensi baru — dan biayanya (dependensi, kurva belajar, pemeliharaan, ketergantungan pada vendor).
- Sebelum menjadikan sebuah kolom wajib diisi, atau menambahkan kolom wajib baru ke formulir yang sudah ada, tanya terlebih dahulu: setiap kolom wajib mengurangi jumlah penyelesaian, dan sebagian kolom membawa bobot privasi atau hukum.
- Sebelum melacak analitik formulir (fokus kolom, pengabaian, ketikan), tanya terlebih dahulu dan perlakukan sebagai keputusan pengumpulan data sebagaimana adanya (lihat modul 27).
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan itu atau laporkan keterbatasan yang dihasilkan dengan jelas.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, bawaan `balanced`): `strict` berarti tanya untuk setiap penambahan satu per satu, `balanced` berarti tanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang terdaftar dengan jelas — apa pun di luar paket yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: bawaannya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa bawaan tersebut.

### Status kolom

- Setiap kolom memiliki status yang eksplisit: nilai, touched/dirty, kesalahan, dan apakah validasi sudah berjalan. Status berada di ViewModel/state holder (lihat modul 04), tidak tersebar di composable, sehingga bertahan melewati rotasi dan kematian proses sejauh yang diizinkan platform.
- Jangan pernah kehilangan isian pengguna: rotasi, navigasi pergi lalu kembali, pengiriman yang gagal, atau kesalahan server harus membiarkan setiap kolom persis seperti yang diketik. Mengosongkan formulir hanya untuk keberhasilan yang terkonfirmasi atau tindakan eksplisit pengguna.
- Bedakan "kosong" dari "tidak valid". Kolom opsional yang belum disentuh bukanlah kesalahan; kolom wajib yang dibiarkan kosong menjadi kesalahan saat pengiriman (atau saat kehilangan fokus), bukan saat pengguna masih mengetik karakter pertamanya.

### Waktu validasi

- Selalu validasi saat pengiriman; validasi ulang saat perubahan hanya setelah kolom menampilkan kesalahan, sehingga memperbaiki isian langsung menghapus pesannya tetapi mengetik di kolom yang masih baru tidak terganggu.
- Jangan memvalidasi pada setiap ketikan sejak awal. Kolom email yang berteriak "tidak valid" setelah huruf pertama mengajarkan pengguna untuk mengabaikan kesalahan.
- Saat pengiriman memiliki kesalahan, pindahkan fokus/gulir ke kolom tidak valid pertama dan ringkas bila jumlahnya beberapa. Membuat pengguna berburu kolom merah adalah cacat.
- Beri debounce pada validasi yang mahal (pemeriksaan keunikan ke server) dan batalkan pemeriksaan yang sudah basi; respons lambat untuk nilai lama tidak boleh menimpa status nilai saat ini.

### Pengalaman isian

- Tetapkan keyboard/tipe isian yang tepat per kolom: email, telepon, angka, kata sandi, multiline. Keyboard yang salah adalah pajak harian bagi setiap pengguna.
- Gunakan petunjuk autofill (email, kata sandi, nama, alamat, kode sekali pakai) agar pengelola kata sandi dan platform dapat membantu; jangan pernah memblokir tempel (paste) di kolom kata sandi atau kode.
- Format selagi pengguna mengetik hanya bila tidak dapat melawan mereka (pengelompokan telepon, mata uang). Jangan pernah memformat ulang dengan cara yang memindahkan kursor atau memakan karakter.
- Label tetap terlihat; teks placeholder bukanlah label. Wajib vs opsional ditandai secara konsisten, dan tandanya dijelaskan satu kali.

### Kesalahan dan aksesibilitas

- Pesan kesalahan menyebutkan apa yang salah dan cara memperbaikinya, dalam bahasa yang sederhana: "Masukkan email yang valid, misalnya nama@contoh.com" — bukan "Isian tidak valid" dan tidak pernah berupa kode server mentah.
- Kesalahan diumumkan ke pembaca layar dan dikaitkan dengan kolomnya secara semantik, tidak disampaikan hanya lewat warna. Fokus berpindah ke kesalahan pertama saat pengiriman gagal (lihat modul 13).
- Validasi klien adalah bentuk kesopanan; **validasi server bersifat otoritatif**. Selalu tangani kesalahan kolom dari server dengan memetakannya kembali ke kolom-kolomnya, dengan isian pengguna tetap utuh (lihat modul 15).
- Jangan pernah memvalidasi aturan yang sensitif terhadap keamanan hanya di klien (kebijakan kata sandi, keunikan, izin). Klien memberi petunjuk; server yang memutuskan (lihat modul 10).

## Contoh

```kotlin
// SALAH: memvalidasi sejak ketikan pertama, isian hilang saat kesalahan,
// pesan generik, status terjebak di composable
@Composable
fun EmailField() {
    var email by remember { mutableStateOf("") } // hilang saat rotasi
    OutlinedTextField(
        value = email,
        onValueChange = { email = it },
        isError = !email.contains("@"), // kesalahan sebelum pengguna selesai mengetik
        supportingText = { if (!email.contains("@")) Text("Isian tidak valid") },
    )
}

// BENAR: status di ViewModel, kesalahan hanya setelah disentuh/dikirim,
// validasi ulang selagi memperbaiki, pesan spesifik, keyboard + autofill yang tepat
data class EmailFieldState(
    val value: String = "",
    val touched: Boolean = false,
    val submitted: Boolean = false,
) {
    val error: String?
        get() = when {
            value.isBlank() && submitted -> "Email wajib diisi"
            (touched || submitted) && !EMAIL_REGEX.matches(value) ->
                "Masukkan email yang valid, misalnya nama@contoh.com"
            else -> null
        }
}
```

```kotlin
// SALAH: kesalahan server menghapus formulir
fun submit() = viewModelScope.launch {
    runCatching { api.register(form.value) }
        .onFailure { _form.value = FormState() } // semua yang diketik pengguna: hilang
}

// BENAR: isian dipertahankan, kesalahan kolom dari server dipetakan kembali ke kolom
fun submit() = viewModelScope.launch {
    when (val result = repository.register(form.value)) {
        is Result.Success -> navigateToHome()
        is Result.FieldErrors -> _form.update { it.withServerErrors(result.errors) }
        is Result.Failure -> _form.update { it.copy(formError = result.message) }
    }
}
```

```kotlin
// SALAH: tombol kirim diam saja tidak melakukan apa pun saat tidak valid
Button(onClick = { if (form.isValid) submit() }) { Text("Simpan") }

// BENAR: pengiriman memvalidasi, memfokuskan kesalahan pertama, menjelaskan dirinya
Button(onClick = {
    val firstError = form.validateAll()
    if (firstError == null) submit() else focusRequester(firstError).requestFocus()
}) { Text("Simpan") }
```

## Checklist

- [ ] Pilihan adalah pilihan pengguna (pola proyek, konfigurasi tercatat, atau ditanyakan dan dicatat).
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu dan menerima persetujuan.
- [ ] Status kolom (nilai, touched, kesalahan) berada di luar UI dan bertahan melewati rotasi.
- [ ] Isian pengguna tidak pernah hilang saat rotasi, navigasi, atau pengiriman yang gagal.
- [ ] Waktu validasi: selalu saat pengiriman, saat perubahan hanya setelah kesalahan ditampilkan.
- [ ] Pengiriman yang gagal memfokuskan/menggulir ke kolom tidak valid pertama.
- [ ] Keyboard/tipe isian yang benar dan petunjuk autofill ditetapkan; tempel tidak pernah diblokir.
- [ ] Pesan kesalahan spesifik, berbahasa sederhana, dan aksesibel (bukan hanya warna).
- [ ] Kesalahan validasi server dipetakan kembali ke kolom; aturan klien adalah petunjuk, server yang memutuskan.
