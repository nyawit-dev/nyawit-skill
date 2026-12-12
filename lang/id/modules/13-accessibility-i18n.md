# 13 — Aksesibilitas dan Internasionalisasi

Aplikasi yang hanya bisa digunakan sebagian orang adalah produk yang belum selesai. Modul ini mengatur dukungan pembaca layar (screen reader), target sentuh, kontras, penskalaan font, sumber daya string, dan pemformatan yang sadar locale di semua platform Kotlin.

## Aturan

### Pilihan pengguna

Locale yang didukung dan target aksesibilitas adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah memiliki locale, sumber daya string, atau konvensi aksesibilitas, ikuti hal tersebut. Jangan pernah menghapus locale atau melemahkan aksesibilitas tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `locales: ...` (daftar yang tercatat, misalnya `locales: en, id`) atau target aksesibilitas, ikuti tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Konsekuensi |
|---|---|---|
| **Satu locale, aksesibilitas dasar** | Produk tahap awal, alat internal | Paling cepat dirilis; mengecualikan sebagian pengguna sampai ditinjau kembali |
| **Multi-locale sejak awal** | Produk publik, audiens internasional yang sudah diketahui | Disiplin string sejak hari pertama; biaya penerjemahan di setiap rilis |
| **Target aksesibilitas penuh** (berorientasi WCAG AA) | Produk publik/pemerintah/pendidikan, audiens besar | Kontras, penskalaan, dan pengujian pembaca layar masuk dalam definisi selesai |

Bawaan jika pengguna menyerahkan keputusan: eksternalisasi semua string sejak awal (murah sekarang, menyakitkan nanti), rilis locale utama pengguna, dan penuhi aksesibilitas dasar di setiap layar.

### Tanya sebelum menambahkan

- Sebelum menambahkan layanan penerjemahan, locale baru, atau pustaka i18n/aksesibilitas, berhenti dan tanya pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan ditambahkan, mengapa dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun atau memakai ulang yang sudah ada — dan biayanya (dependensi baru, pemeliharaan, dampak runtime atau migrasi, ketergantungan pada vendor, dan biaya uang bila relevan).
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan itu atau laporkan keterbatasan yang dihasilkan dengan jelas.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, bawaan `balanced`): `strict` berarti tanya untuk setiap penambahan satu per satu, `balanced` berarti tanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang terdaftar dengan jelas — apa pun di luar paket yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: bawaannya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa bawaan tersebut.

### Dasar-dasar aksesibilitas

- Setiap elemen interaktif memiliki label yang bermakna: `contentDescription` pada tombol ikon dan gambar yang menyampaikan informasi; gambar dekoratif diberi `contentDescription = null` agar dilewati pembaca layar.
- Target sentuh minimal 48dp (panduan Material) meskipun ikon yang terlihat lebih kecil; di TV, setiap elemen yang dapat difokuskan memiliki status fokus yang terlihat jelas dan urutan D-pad yang logis.
- Kontras teks memenuhi WCAG AA (4,5:1 untuk teks isi, 3:1 untuk teks besar) di tema terang maupun gelap. Jangan pernah menyampaikan informasi hanya melalui warna — pasangkan dengan teks, ikon, atau bentuk.
- Tata letak tetap utuh pada penskalaan font setidaknya 1,3x (dan maksimum sistem bila memungkinkan): tidak ada wadah teks berketinggian tetap yang memotong teks, tidak ada teks yang tertanam di dalam gambar.
- Semantik dibuat eksplisit di Compose: gabungkan elemen yang berkaitan (`semantics(mergeDescendants = true)`) agar satu baris dibaca sebagai satu item, tetapkan peran/judul bila sesuai, dan sediakan deskripsi status untuk sakelar, progres, dan kesalahan.
- Kesalahan diumumkan dan dikaitkan dengan kolomnya, bukan hanya ditampilkan sebagai garis tepi merah.

### Sumber daya string

- **Tidak ada teks yang menghadap pengguna yang ditulis langsung (hardcoded)** di kode UI. Semua string berada di sumber daya (`strings.xml`, sumber daya Compose Multiplatform, atau padanan platformnya) sejak layar pertama, bahkan untuk satu locale.
- String berupa kalimat utuh dengan placeholder (`"Hello, %1$s"`), tidak pernah berupa fragmen yang digabungkan — urutan kata berbeda di setiap bahasa.
- Gunakan sumber daya kuantitas/jamak untuk hitungan ("1 item" / "5 item"); jangan pernah memakai trik string `if (count == 1)` di kode.
- Jaga agar penentu format aman secara tipe dan identik di semua locale; placeholder yang hilang atau tidak cocok akan menyebabkan crash di locale tersebut.
- Teks yang menghadap pengembang (log, exception) tetap dalam satu bahasa dan berada di luar sumber daya string (lihat modul 06).

### Pemformatan sadar locale dan RTL

- Tanggal, waktu, angka, persentase, dan mata uang diformat dengan pemformat yang sadar locale (`DateTimeFormatter` dengan locale, `NumberFormat.getCurrencyInstance(locale)`), tidak pernah dengan pola buatan tangan atau simbol yang ditulis langsung.
- Jangan pernah mengasumsikan urutan tanggal, pemisah desimal, atau penempatan mata uang; pemformatlah yang mengetahuinya.
- Tata letak menggunakan start/end, bukan left/right, agar locale RTL tercermin dengan benar. Ikon yang menyiratkan arah (kembali, maju, kirim) tercermin di RTL; kontrol media dan jam tidak.
- Pengurutan dan konversi huruf besar/kecil menggunakan aturan locale bila terlihat oleh pengguna (`Collator`, `uppercase(locale)` yang sadar locale), bukan jalan pintas locale bawaan.
- Zona waktu dibuat eksplisit: simpan instans dalam UTC, tampilkan dalam zona pengguna, dan sebutkan zona waktu yang digunakan waktu yang ditampilkan bila hal itu penting.

### Menguji aksesibilitas dan locale

- Telusuri setiap layar utama dengan TalkBack (atau pembaca layar platform) setidaknya sekali sebelum rilis; elemen tanpa label atau yang membingungkan adalah bug.
- Periksa skala font terbesar dan pseudo-locale string panjang (atau bahasa Jerman) untuk pemotongan dan luapan teks.
- Pemeriksaan otomatis bila tersedia (asersi semantik Compose dalam pengujian, pemeriksaan aksesibilitas lint) berjalan di CI, bukan sebagai pemikiran belakangan yang manual.

## Contoh

```kotlin
// SALAH: tombol hanya ikon tanpa label; pembaca layar mengumumkan "button"
IconButton(onClick = onDelete) {
    Icon(Icons.Default.Delete, contentDescription = null)
}

// BENAR: deskripsi konten yang bermakna dan menjelaskan aksinya
IconButton(onClick = onDelete) {
    Icon(Icons.Default.Delete, contentDescription = stringResource(R.string.delete_item))
}
```

```kotlin
// SALAH: teks yang ditulis langsung, fragmen yang digabungkan, trik jamak
Text("Halo, " + userName + "! Kamu punya " + count + if (count == 1) " pesan" else " pesan")

// BENAR: sumber daya kalimat utuh dengan placeholder dan bentuk jamak
Text(stringResource(R.string.greeting, userName))
Text(pluralStringResource(R.plurals.unread_messages, count, count))
```

```kotlin
// SALAH: tanggal dan mata uang buatan tangan, salah di sebagian besar locale
Text("${date.dayOfMonth}/${date.monthValue}/${date.year} — Rp${amount}")

// BENAR: pemformatan yang sadar locale
val dateText = date.format(DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM).withLocale(locale))
val priceText = NumberFormat.getCurrencyInstance(locale).format(amount)
Text("$dateText — $priceText")
```

```kotlin
// SALAH: target sentuh kecil, status hanya lewat warna, ketinggian tetap yang memotong teks terskala
Box(Modifier.size(24.dp).clickable { toggle() }.background(if (on) Green else Red))
Text(status, Modifier.height(20.dp))

// BENAR: target 48dp, status ikon + teks, ketinggian fleksibel
Row(
    Modifier
        .defaultMinSize(minHeight = 48.dp)
        .clickable { toggle() }
        .semantics { stateDescription = if (on) "Aktif" else "Nonaktif" },
    verticalAlignment = Alignment.CenterVertically,
) {
    Icon(if (on) Icons.Default.CheckCircle else Icons.Default.Cancel, contentDescription = null)
    Text(status)
}
```

```kotlin
// SALAH: padding left/right merusak pencerminan RTL
Row(Modifier.padding(left = 16.dp)) { /* ... */ }

// BENAR: padding start/end tercermin otomatis di RTL
Row(Modifier.padding(start = 16.dp, end = 16.dp)) { /* ... */ }
```

## Checklist

- [ ] Locale dan target aksesibilitas adalah pilihan pengguna (pola proyek, `locales:` yang tercatat di konfigurasi, atau ditanyakan dan dicatat).
- [ ] Tidak ada yang ditambahkan pada tahap ini (layanan penerjemahan, locale baru, pustaka i18n) tanpa bertanya terlebih dahulu dan menerima persetujuan.
- [ ] Setiap elemen interaktif memiliki label yang bermakna; gambar dekoratif memiliki deskripsi konten null.
- [ ] Target sentuh minimal 48dp; status fokus TV terlihat dengan urutan D-pad yang logis.
- [ ] Kontras teks memenuhi WCAG AA di tema terang dan gelap; informasi tidak pernah disampaikan hanya melalui warna.
- [ ] Tata letak tetap utuh pada penskalaan font besar tanpa pemotongan; tidak ada teks yang tertanam di dalam gambar.
- [ ] Tidak ada string yang menghadap pengguna yang ditulis langsung; sumber daya kalimat utuh dengan placeholder dan sumber daya jamak.
- [ ] Tanggal, angka, dan mata uang menggunakan pemformat yang sadar locale; instans disimpan dalam UTC, ditampilkan dalam zona pengguna.
- [ ] Tata letak menggunakan start/end dan tercermin dengan benar di RTL.
- [ ] Layar utama telah ditelusuri dengan pembaca layar dan diperiksa pada skala font besar / locale string panjang.
