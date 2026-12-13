# 26 — Sistem Desain & Tema

Layar yang tidak konsisten membuat aplikasi terasa rusak meskipun setiap fiturnya berfungsi: lima corak "primary", tombol yang berubah ukuran di setiap layar, mode gelap yang sebenarnya mode terang dengan lampu dimatikan. Modul ini mengatur warna, tipografi, spasi, dan konsistensi komponen melalui sistem desain dengan token sebagai sumber kebenaran tunggal.

## Aturan

### Pilihan pengguna

Pendekatan tema adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah memiliki tema/sistem desain, ikuti sistem tersebut. Jangan pernah mengganti tema aplikasi tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `theme: material3|custom` dan `dynamic-color: yes|no`, ikuti keduanya tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Konsekuensi |
|---|---|---|
| **Material 3** | Aplikasi yang mengutamakan Android, UI yang konsisten dan cepat, keakraban platform | Terlihat seperti aplikasi Material lainnya; ekspresi merek terbatas |
| **Custom** | Identitas merek yang kuat, keseragaman lintas platform | Anda memiliki setiap status komponen, pasangan kontras, dan varian gelap |

| Pilihan | Terbaik untuk | Konsekuensi |
|---|---|---|
| **Dynamic color: yes** | Rasa personal dan native platform di Android 12+ | Warna merek bergeser mengikuti wallpaper setiap pengguna; uji setiap pasangan peran |
| **Dynamic color: no** | Produk yang dikendalikan merek, konsistensi tangkapan layar/pemasaran | Mengabaikan fitur platform yang mungkin diharapkan pengguna |

Bawaan jika pengguna menyerahkan keputusan: Material 3 dengan dynamic color di Android, warna seed merek sebagai cadangan.

### Tanya sebelum menambahkan

- Sebelum memperkenalkan bahasa desain, pustaka komponen, paket ikon, atau pustaka font baru, berhenti dan tanya pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan ditambahkan, mengapa dibutuhkan sekarang, alternatifnya — termasuk memperluas sistem yang sudah ada — dan biayanya (ukuran APK, lisensi, pemeliharaan, inkonsistensi visual selama transisi).
- Sebelum mengubah warna merek, tipografi, atau bentuk sudut di seluruh aplikasi, tanya terlebih dahulu: penggantian tema adalah keputusan produk, bukan refactor.
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan itu atau laporkan keterbatasan yang dihasilkan dengan jelas.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, bawaan `balanced`): `strict` berarti tanya untuk setiap penambahan satu per satu, `balanced` berarti tanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang terdaftar dengan jelas — apa pun di luar paket yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: bawaannya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa bawaan tersebut.

### Token sebagai sumber tunggal

- Warna, tipografi, spasi, bentuk, dan elevasi didefinisikan satu kali sebagai token desain (objek tema / berkas token) dan dirujuk di mana-mana. Nilai hex yang ditulis langsung atau angka padding ajaib di dalam layar adalah cacat.
- Gunakan peran warna semantik (`primary`, `onPrimary`, `surface`, `error`, `onError`…), tidak pernah warna mentah untuk makna. "Teks merah" rusak di mode gelap; peran `error` tidak.
- Spasi berasal dari skala kecil (mis. 4/8/12/16/24/32 dp). Jika tata letak membutuhkan 13 dp, tata letaknya yang salah, bukan skalanya.
- Tipografi adalah skala dengan gaya bernama (display/headline/title/body/label), bukan ukuran font per layar. Hormati pengaturan ukuran font sistem pengguna (lihat modul 13).

### Komponen

- UI yang berulang (tombol, kartu, baris daftar, status kosong, dialog) menjadi komponen bersama dengan status yang terdefinisi: enabled, disabled, pressed, loading, error. Varian hasil salin-tempel akan menyimpang satu sama lain dalam sebulan.
- Komponen menerima konten dan callback, bukan ViewModel atau pengontrol navigasi (lihat modul 04); komponen sistem desain harus dapat dirender dalam pratinjau dengan data palsu.
- Setiap komponen bersama dikirim dengan pratinjau untuk tema terang dan gelap serta skala font besar. Komponen yang hanya terlihat benar dalam satu konfigurasi belum selesai.
- Target sentuh setidaknya 48 dp, status fokus terlihat untuk keyboard/D-pad (lihat modul platform), dan status disabled dapat dibedakan tanpa bergantung pada warna saja.

### Tema gelap

- Tema gelap dirancang, bukan dibalik: permukaan menjadi lebih terang seiring elevasi, warna merek yang jenuh dikurangi kejenuhannya demi kontras, dan gambar/ilustrasi diperiksa terhadap latar belakang gelap.
- Setiap pasangan peran latar depan/latar belakang memenuhi persyaratan kontras di kedua tema (lihat modul 13). Periksa pasangan yang benar-benar digunakan desain, bukan hanya primary-on-surface.
- Ikuti pengaturan sistem sebagai bawaan, dengan penggantian di dalam aplikasi hanya jika pengguna memintanya. Simpan penggantian tersebut; jangan mengaturnya ulang saat pembaruan.
- Layar splash, warna bilah status/navigasi, dan widget mengikuti keputusan tema yang sama — kilatan putih sebelum aplikasi gelap adalah bug.

### Konsistensi

- Satu gaya ikon (filled atau outlined, satu bahasa sudut) di seluruh aplikasi. Mencampur keluarga ikon terasa belum selesai.
- Gerakan mengikuti satu rangkaian durasi dan easing; animasi menjelaskan perubahan, bukan menghias. Hormati pengaturan reduced-motion.
- Layar baru dibangun dari komponen dan token yang sudah ada terlebih dahulu. Pola yang benar-benar baru diusulkan sebagai penambahan sistem desain (dan ditanyakan), bukan diciptakan secara inline di satu layar.

## Contoh

```kotlin
// SALAH: warna dan ukuran yang ditulis langsung per layar, mode gelap rusak sejak awal
@Composable
fun ProductCard(product: Product) {
    Card(colors = CardDefaults.cardColors(containerColor = Color(0xFFFFFFFF))) {
        Text(product.name, color = Color(0xFF111111), fontSize = 17.sp)
        Text(product.price, color = Color(0xFFE53935), fontSize = 14.sp)
        Spacer(Modifier.height(13.dp))
    }
}

// BENAR: peran semantik dan token; benar di mode terang, gelap, dan dynamic color
@Composable
fun ProductCard(product: Product) {
    Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
        Text(product.name, style = MaterialTheme.typography.titleMedium)
        Text(
            product.price,
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.error,
        )
        Spacer(Modifier.height(Spacing.Medium))
    }
}
```

```kotlin
// SALAH: varian tombol baru yang diciptakan secara inline untuk satu layar
Button(
    onClick = onSave,
    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF2E7D32)),
    shape = RoundedCornerShape(4.dp),
) { Text("SAVE NOW") }

// BENAR: komponen bersama, diberi tema satu kali, konsisten di mana-mana
AppPrimaryButton(text = stringResource(R.string.save), onClick = onSave)
```

```kotlin
// SALAH: tema gelap sebagai boolean dadakan yang tersebar di seluruh layar
val bg = if (isDark) Color.Black else Color.White

// BENAR: satu keputusan tema di akar, peran terselesaikan di mana-mana
MaterialTheme(colorScheme = if (darkTheme) darkColorScheme() else lightColorScheme()) {
    AppContent()
}
```

## Checklist

- [ ] Pilihannya adalah pilihan pengguna (pola proyek, konfigurasi tercatat, atau ditanyakan dan dicatat).
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu dan menerima persetujuan.
- [ ] Warna, tipografi, spasi, dan bentuk berasal dari token; tidak ada hex/angka ajaib yang ditulis langsung di layar.
- [ ] Peran warna semantik digunakan untuk makna; warna mentah tidak mengodekan status.
- [ ] UI yang berulang adalah komponen bersama dengan status terdefinisi dan pratinjau terang/gelap/font besar.
- [ ] Tema gelap dirancang dan diperiksa kontrasnya, bukan dibalik; pengaturan sistem diikuti.
- [ ] Target sentuh ≥ 48 dp, fokus terlihat, status disabled tidak disampaikan hanya melalui warna.
- [ ] Satu gaya ikon dan satu bahasa gerakan di seluruh aplikasi.
