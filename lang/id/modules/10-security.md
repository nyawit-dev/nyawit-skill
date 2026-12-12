# 10 — Keamanan

Kegagalan keamanan menghancurkan kepercayaan pengguna lebih cepat daripada bug apa pun. Modul ini mengatur secret, penyimpanan aman, keamanan jaringan, validasi input, dan penanganan token di semua platform Kotlin. Bila ragu, pilih default yang lebih aman dan tanya pengguna.

## Aturan

### Pilihan pengguna

Level keamanan adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah memiliki konvensi keamanan (penyimpanan, pinning, alur auth), ikuti konvensi itu. Jangan pernah melemahkan atau memigrasikannya tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `security-level: standard|strict`, ikuti pilihan itu tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat keputusan itu di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Cocok untuk | Konsekuensi |
|---|---|---|
| **Standard** | Kebanyakan aplikasi: HTTPS, penyimpanan token aman, tidak ada secret hardcoded, validasi input | Perlindungan seimbang dengan gesekan rendah |
| **Strict** | Keuangan, kesehatan, identitas, atau data pribadi sensitif | Menambah certificate pinning, aturan sesi lebih ketat, dan gerbang peninjauan; pemeliharaan lebih banyak dan lebih banyak cara mengunci pengguna di luar jika salah konfigurasi |

Default jika pengguna menyerahkan keputusan: standard, dan ajukan strict secara eksplisit jika aplikasi menangani data uang, kesehatan, atau identitas.

### Tanya sebelum menambahkan

- Sebelum menambahkan penyedia auth, library kriptografi, certificate pinning, SDK analytics atau crash-reporting, atau layanan pihak ketiga apa pun yang menerima data pengguna, berhenti dan tanya pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan ditambahkan, mengapa dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun atau memakai ulang yang sudah ada — dan biayanya (dependensi baru, pemeliharaan, dampak runtime atau migrasi, lock-in, dan uang bila relevan).
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukan persetujuan atas penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan itu atau laporkan dengan jelas keterbatasan yang timbul.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` berarti tanyakan setiap penambahan satu per satu, `balanced` berarti tanyakan sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan boleh mencakup bundel yang terdaftar jelas — apa pun di luar bundel yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: default-nya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa default tersebut.

### Manajemen secret

- **Jangan pernah hardcode secret** — API key, password, token, private key — di source code. Apa pun yang di-commit ke repository harus dianggap publik, bahkan di repo privat.
- Secret berasal dari environment atau secret store: environment variable / secret CI di server, `local.properties` (di-git-ignore) atau injeksi saat build untuk pengembangan lokal, dan secrets manager di produksi.
- Jika secret pernah ter-commit, merotasinya adalah satu-satunya perbaikan. Menghapus barisnya tidak membatalkan kebocoran; secret itu hidup di riwayat git.
- Aplikasi klien tidak bisa menyembunyikan secret. API key yang dikirim di dalam APK/IPA bisa diekstrak; gunakan hanya untuk identifikasi dan rate limiting, jangan pernah sebagai satu-satunya otorisasi. Otorisasi sebenarnya terjadi di server.
- Signing key rilis mengikuti modul 08: satu keystore stabil, disimpan sebagai secret CI, jangan pernah di repo.

### Penyimpanan aman

- Token dan kredensial di Android masuk ke penyimpanan terenkripsi yang didukung Android Keystore (`EncryptedSharedPreferences` / `EncryptedFile` dari Jetpack Security, atau solusi berbasis Keystore). `SharedPreferences` biasa bukan penyimpanan aman.
- Di Kotlin Multiplatform, gunakan library penyimpanan aman per target (Keychain di iOS, Keystore di Android) di balik interface bersama; jangan pernah diam-diam jatuh kembali ke penyimpanan biasa.
- Di server, secret tetap di secret store atau environment, jangan pernah di file konfigurasi yang di-commit ke repo dan jangan pernah di database dalam teks biasa. Password di-hash dengan password hash khusus (bcrypt/Argon2), jangan pernah dienkripsi secara reversibel dan jangan pernah di-hash dengan SHA biasa.
- Simpan seminimal mungkin: jika nilai tidak perlu persisten, simpan hanya di memori.

### Keamanan jaringan

- **HTTPS di mana-mana.** HTTP cleartext dilarang di produksi; di Android biarkan `usesCleartextTraffic` mati dan kirim network security config yang tidak mengizinkan cleartext.
- Certificate pinning adalah pilihan level `strict`: pinning memblokir serangan man-in-the-middle dengan CA nakal, tetapi pin yang dirotasi atau kedaluwarsa mengunci semua pengguna di luar hingga update aplikasi dirilis. Pin dengan pin cadangan dan rencana rotasi, atau jangan pin sama sekali.
- Validasi TLS dengan benar: jangan pernah memasang `TrustManager` trust-all atau hostname verifier yang menerima semuanya, bahkan "sementara" untuk debugging di build rilis.
- Kirim token di header `Authorization`, jangan pernah di URL (URL dicatat oleh proxy dan server).

### Validasi input

- Validasi semua input eksternal — input pengguna, respons API, deep link, isi file — di batas sistem, sebelum mencapai logika bisnis atau penyimpanan.
- Di server, jangan pernah percaya klien: validasi ulang otorisasi dan input di setiap request, bahkan jika aplikasi sudah memeriksa.
- Gunakan parameterized query / binding ORM, jangan pernah SQL hasil konkatenasi string.
- Perlakukan deep link dan intent sebagai tidak terpercaya: komponen yang diekspor tidak boleh melakukan tindakan sensitif berdasarkan extras yang belum terverifikasi.

### Penanganan token auth

- Access token berumur pendek; refresh token dirotasi dan disimpan di penyimpanan aman (di atas). Saat logout, hapus token secara lokal dan cabut di sisi server bila didukung.
- Alur refresh harus single-flight: 401 yang bersamaan memicu satu refresh, bukan serbuan, dan refresh yang gagal mengeluarkan pengguna dengan bersih alih-alih berputar terus.
- Jangan pernah me-log token, password, atau data pribadi — lihat modul 06 untuk daftar larangan lengkap. Pesan error yang ditampilkan ke pengguna tidak boleh mengungkapkan apakah akun ada atau bagian kredensial mana yang salah.

### Dependensi dan build

- Kenali dependensi Anda: utamakan library yang terpelihara, periksa kerentanan yang diketahui sebelum menambahkan (lihat modul 02 untuk kebijakan versi), dan hapus dependensi yang tidak terpakai — setiap dependensi adalah permukaan serangan.
- Build rilis menggunakan shrinking dan obfuscation R8/ProGuard di Android; keep rules tidak boleh mengekspos nama class sensitif atau menonaktifkan obfuscation secara menyeluruh.
- Fitur debug (logging jaringan verbose, menu debug, endpoint uji) harus mustahil diaktifkan di build rilis, bukan sekadar mati secara default.

## Contoh

```kotlin
// SALAH: secret hardcoded di source, ter-commit ke repo selamanya
object ApiConfig {
    const val API_KEY = "sk-live-9f2c7ab41d"
}

// BENAR: secret diinjeksi dari environment / konfigurasi build
object ApiConfig {
    val apiKey: String = System.getenv("API_KEY")
        ?: error("Environment variable API_KEY belum diatur")
}
```

```kotlin
// SALAH: refresh token di SharedPreferences biasa, terbaca di perangkat root
prefs.edit().putString("refresh_token", token).apply()

// BENAR: penyimpanan terenkripsi yang didukung Android Keystore
val securePrefs = EncryptedSharedPreferences.create(
    context,
    "secure_prefs",
    MasterKey.Builder(context).setKeyScheme(MasterKey.KeyScheme.AES256_GCM).build(),
    EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
    EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM,
)
securePrefs.edit().putString("refresh_token", token).apply()
```

```kotlin
// SALAH: TLS trust-all "agar staging jalan" — menerima sertifikat apa pun
val trustAll = object : X509TrustManager {
    override fun checkServerTrusted(chain: Array<X509Certificate>, authType: String) {}
    override fun checkClientTrusted(chain: Array<X509Certificate>, authType: String) {}
    override fun getAcceptedIssuers(): Array<X509Certificate> = emptyArray()
}

// BENAR: validasi TLS default platform; perbaiki sertifikat staging-nya
val client = HttpClient(CIO) {
    install(ContentNegotiation) { json() }
    // Tidak ada trust manager kustom: sertifikat divalidasi platform.
}
```

```kotlin
// SALAH: SQL dibangun dengan konkatenasi string — injeksi tinggal menunggu
val query = "SELECT * FROM users WHERE email = '$email'"

// BENAR: parameterized query melalui binding ORM/driver
val user = database.userQueries.selectByEmail(email).executeAsOneOrNull()
```

```kotlin
// SALAH: token di URL, tempat proxy dan log akan menyimpannya
client.get("https://api.example.com/profile?access_token=$token")

// BENAR: token di header Authorization melalui HTTPS
client.get("https://api.example.com/profile") {
    header(HttpHeaders.Authorization, "Bearer $token")
}
```

## Checklist

- [ ] Level keamanan adalah pilihan pengguna (pola proyek, `security-level:` tercatat di config, atau ditanyakan dan dicatat).
- [ ] Tidak ada yang ditambahkan pada tahap ini (penyedia auth, library kripto, pinning, SDK analytics/crash) tanpa bertanya terlebih dahulu dan menerima persetujuan.
- [ ] Tidak ada secret hardcoded atau ter-commit; secret berasal dari environment/secret store, dan secret yang bocor sudah dirotasi.
- [ ] Token dan kredensial berada di penyimpanan aman berbasis Keystore/Keychain, tidak pernah di preferences atau file biasa.
- [ ] Semua trafik produksi HTTPS, cleartext dinonaktifkan, dan validasi TLS adalah default platform (tidak ada trust-all).
- [ ] Certificate pinning, bila ada, adalah pilihan level strict pengguna dan memiliki pin cadangan plus rencana rotasi.
- [ ] Input eksternal divalidasi di batas sistem; SQL terparameterisasi; komponen yang diekspor memperlakukan extras sebagai tidak terpercaya.
- [ ] Access token berumur pendek, refresh single-flight dengan rotasi, dan logout menghapus serta mencabut token.
- [ ] Tidak ada token, password, atau data pribadi di log (modul 06) atau di URL.
- [ ] Build rilis memiliki R8/obfuscation aktif dan fitur debug mustahil diaktifkan.
