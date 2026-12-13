# Platform — Kotlin/Native & IoT

Kotlin/Native mengompilasi Kotlin menjadi biner native mandiri untuk Linux, macOS, Windows, dan papan ARM seperti Raspberry Pi — tanpa JVM. Modul ini mengatur target, model memori, interop C, GPIO, dan deployment headless. Pilihan pustaka dikatalogkan di `docs/frameworks.md`.

## Aturan

### Pilihan pengguna

Target native adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah mendeklarasikan target native, ikuti target tersebut. Jangan pernah menambah atau menghapus target tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `native-target: linux|macos|windows|raspberry-pi`, ikuti tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Konsekuensi |
|---|---|---|
| **Linux x64/ARM64** (`native-target: linux`) | Server, kontainer, alat CLI tanpa JVM | Startup cepat, jejak kecil; pustaka lebih sedikit daripada JVM |
| **macOS** (`native-target: macos`) | Alat CLI dan daemon Mac native | Membutuhkan Mac (atau runner CI macOS) untuk build |
| **Windows** (`native-target: windows`) | Executable Windows native | Keanehan toolchain MinGW; jebakan path/encoding |
| **Raspberry Pi** (`native-target: raspberry-pi`) | GPIO, sensor, otomasi rumah, kios | Cross-compile ARM atau build di perangkat yang lambat; keausan kartu SD dan kehilangan daya adalah nyata |

Bawaan jika pengguna menyerahkan keputusan: Linux, menambahkan Raspberry Pi hanya bila akses perangkat keras adalah tujuannya.

### Tanya sebelum menambahkan

- Sebelum menambahkan pustaka C melalui interop, framework GPIO (Pi4J, diozero), layanan MQTT/cloud IoT, atau telemetri, berhenti dan tanya pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan ditambahkan, mengapa dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun atau memakai ulang yang sudah ada — dan biayanya (dependensi baru, pemeliharaan, dampak runtime atau migrasi, ketergantungan pada vendor, dan biaya uang bila relevan).
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan itu atau laporkan keterbatasan yang dihasilkan dengan jelas.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, bawaan `balanced`): `strict` berarti tanya untuk setiap penambahan satu per satu, `balanced` berarti tanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang terdaftar dengan jelas — apa pun di luar paket yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: bawaannya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa bawaan tersebut.

### Target dan build

- Deklarasikan target secara eksplisit (`linuxX64`, `linuxArm64`, `macosArm64`, `mingwX64`); kode bersama tinggal di `commonMain`, kode platform di source set yang cocok di balik `expect`/`actual`.
- Hanya pustaka multiplatform yang berfungsi: kotlinx-coroutines, kotlinx-serialization, kotlinx-io, Okio, Ktor client. Pustaka khusus JVM (Jackson, JDBC, Spring) tidak ada di sini — periksa sebelum menjanjikan.
- Build debug lambat untuk di-link; gunakan `linkReleaseExecutable` untuk apa pun yang dideploy, dan ukur ukuran biner serta waktu startup.
- Cross-compilation: target Linux build di CI Linux; target macOS membutuhkan runner macOS; biner Raspberry Pi cross-compile sebagai `linuxArm64` — jangan pernah mewajibkan build di Pi itu sendiri.

### Model memori dan konkurensi

- Model memori saat ini mengizinkan berbagi status yang dapat diubah antar-thread, tetapi data race tetap bug Anda: jaga status bersama dengan atomics (`kotlin.concurrent.atomics`) atau batasi ke satu dispatcher.
- Utamakan konkurensi terstruktur dengan `Dispatchers.Default`; tidak ada jaminan `Dispatchers.Main` di luar target UI Apple.
- Kode native crash dengan keras: pengecualian yang tidak tertangkap atau pointer C yang buruk membunuh proses. Validasi di batas; jangan pernah membiarkan pengecualian lolos ke callback C.

### Interop C

- Bungkus setiap API C di balik fasad Kotlin kecil; pointer mentah (`CPointer`, `memScoped`, `alloc`) tidak pernah bocor ke logika bisnis.
- Kepemilikan eksplisit: dokumentasikan siapa yang membebaskan setiap alokasi, dan bebaskan dalam cakupan `finally`/`usePinned`. Kebocoran pada perangkat yang berjalan berbulan-bulan bersifat fatal.
- Hasilkan binding dengan `cinterop` dari file `.def` yang di-commit ke repo; pin versi pustaka C yang menjadi dasar pembuatannya.

### Raspberry Pi dan GPIO

- Akses GPIO melalui Pi4J atau diozero di balik antarmuka Anda sendiri, sehingga tes logika berjalan di laptop dengan fake. Jangan pernah menyebarkan nomor pin di seluruh kode; satu objek `Pins` memiliki peta pengkabelan.
- Debounce input dalam perangkat lunak; perlakukan pembacaan sensor sebagai tidak andal (coba lagi, periksa rentang, beri stempel waktu) dan gagal dengan aman: output bawaan ke status aman saat startup dan saat kesalahan.
- Kartu SD rapuh: log ke RAM atau rotasi secara agresif, tulis status secara atomik, dan rancang untuk kehilangan daya mendadak — perangkat harus pulih tanpa pengawasan.
- Jalankan sebagai layanan systemd dengan `Restart=on-failure`, pengguna non-root khusus, dan hanya izin perangkat yang dibutuhkannya (grup `gpio`), tidak pernah sebagai root secara bawaan.

### Deployment dan CI

- Kirim satu biner ditambah unit systemd (Linux/Pi) atau executable bertanda tangan (macOS/Windows); beri versi, dan simpan biner sebelumnya untuk rollback.
- CI membangun setiap target yang dideklarasikan di runner yang cocok dan menjalankan `commonTest` ditambah tes native; target yang tidak dibangun di CI akan membusuk secara diam-diam.
- Periksa kesehatan layanan headless (kode keluar, file heartbeat, atau endpoint HTTP lokal) agar watchdog dapat memulai ulang proses yang macet.

### Waktu dan operasi offline

- Perangkat boot tanpa jaringan dan sering tanpa jam yang benar: jangan pernah mengasumsikan waktu dinding benar saat startup; sinkronkan melalui NTP bila tersedia dan beri stempel waktu data dengan waktu monotonik ditambah flag tersinkron.
- Buffer telemetri secara lokal dengan antrean terbatas dan unggah saat konektivitas kembali; membuang data tertua di bawah tekanan adalah kebijakan yang dinyatakan, bukan kecelakaan.

## Contoh

```kotlin
// SALAH: pointer mentah dan pembebasan manual tersebar di logika bisnis; bocor saat kesalahan
fun readSensor(): Int {
    val buf = nativeHeap.allocArray<ByteVar>(64)
    val n = c_read_sensor(buf, 64)
    if (n < 0) error("read failed")        // buf bocor
    val value = buf[0].toInt()
    nativeHeap.free(buf)
    return value
}

// BENAR: interop dibatasi ke fasad, memori tercakup, kesalahan sebagai nilai
class SensorReader {
    fun read(): Result<Int> = memScoped {
        val buf = allocArray<ByteVar>(64)  // dibebaskan saat cakupan keluar
        val n = c_read_sensor(buf, 64)
        if (n < 0) Result.failure(IOException("sensor read failed"))
        else Result.success(buf[0].toInt())
    }
}
```

```kotlin
// SALAH: nomor pin dan tipe Pi4J tersebar di seluruh aplikasi; tidak dapat diuji
val pi4j = Pi4J.newAutoContext()
val led = pi4j.digitalOutput().create(17)
led.high()

// BENAR: perangkat keras di balik antarmuka; pengkabelan di satu tempat; fake di tes
interface Led { fun on(); fun off() }
object Pins { const val STATUS_LED = 17 }
class PiLed(context: Context) : Led { /* impl Pi4J menggunakan Pins.STATUS_LED */ }
class FakeLed : Led { var state = false; override fun on() { state = true }; override fun off() { state = false } }
```

## Checklist

- [ ] Target mengikuti pilihan `native-target` yang tercatat; tidak ada yang ditambahkan tanpa bertanya.
- [ ] Hanya pustaka multiplatform yang digunakan; tidak ada dependensi khusus JVM yang menyelinap masuk.
- [ ] Status bersama yang dapat diubah dijaga; pengecualian tidak pernah lolos ke callback C.
- [ ] Interop C dibatasi ke fasad dengan kepemilikan dan pembebasan eksplisit.
- [ ] GPIO di balik antarmuka dengan satu peta pengkabelan; logika diuji dengan fake.
- [ ] Perangkat bertahan dari kehilangan daya: penulisan atomik, bawaan output aman, restart systemd.
- [ ] CI membangun setiap target yang dideklarasikan; biner yang dideploy berversi dengan rollback.
