# Platform — Game Kotlin

Game Kotlin berjalan di LibGDX (+KTX), KorGE, atau LWJGL mentah. Modul ini mengatur game loop, siklus hidup aset, input, data simpanan, dan disiplin performa yang dituntut anggaran frame. Pilihan pustaka dikatalogkan di `docs/frameworks.md`.

## Aturan

### Pilihan pengguna

Mesin game adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah menggunakan suatu mesin, ikuti mesin tersebut. Jangan pernah bermigrasi mesin tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `game-engine: libgdx|korge|lwjgl`, ikuti tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Konsekuensi |
|---|---|---|
| **LibGDX + KTX** (`game-engine: libgdx`) | Game 2D/3D yang menargetkan desktop, Android, iOS, web dari satu basis kode | Matang dan teruji di lapangan; API bergaya Java, KTX melembutkannya; pipeline aset bersifat manual |
| **KorGE** (`game-engine: korge`) | Game 2D Kotlin murni, kode yang ramah coroutine | Kotlin idiomatis; komunitas lebih kecil dan jaminan platform lebih sedikit |
| **LWJGL** (`game-engine: lwjgl`) | Mesin kustom, kendali maksimum atas rendering | Anda membangun semuanya sendiri: loop, batching, input, audio |

Bawaan jika pengguna menyerahkan keputusan: LibGDX + KTX.

### Tanya sebelum menambahkan

- Sebelum menambahkan mesin fisika (Box2D), pustaka ECS (Ashley, Fleks), pathfinding, analitik, SDK iklan/IAP, atau layanan eksternal, berhenti dan tanya pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan ditambahkan, mengapa dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun atau memakai ulang yang sudah ada — dan biayanya (dependensi baru, pemeliharaan, dampak runtime atau migrasi, ketergantungan pada vendor, dan biaya uang bila relevan).
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan itu atau laporkan keterbatasan yang dihasilkan dengan jelas.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, bawaan `balanced`): `strict` berarti tanya untuk setiap penambahan satu per satu, `balanced` berarti tanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang terdaftar dengan jelas — apa pun di luar paket yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: bawaannya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa bawaan tersebut.

### Game loop dan delta time

- Pisahkan update dari render. Perbarui status game dengan **fixed timestep** (pola akumulator) untuk fisika yang deterministik; render secepat yang diizinkan layar, dengan interpolasi bila perlu.
- Jangan pernah menggerakkan entitas dengan konstanta per frame. Skalakan pergerakan dengan delta time (atau jumlah fixed step) agar kecepatan gameplay identik di 30 Hz dan 144 Hz.
- Batasi delta time (mis. maks 0,25 dtk) agar kembali dari jeda atau tersendat tidak memindahkan entitas menembus dinding.
- Jeda update saat jendela kehilangan fokus atau aplikasi masuk latar belakang; lanjutkan tanpa lompatan waktu.

### Anggaran performa

- Anggaran frame adalah 16,6 ms pada 60 fps. Perlakukan alokasi di dalam loop sebagai bug: pakai ulang vektor, persegi panjang, dan iterator; pool objek yang sering muncul (partikel, proyektil).
- Batch draw call: satu atlas tekstur dan satu flush `SpriteBatch` per lapisan, bukan satu per sprite. Urutkan berdasarkan tekstur, bukan berdasarkan entitas.
- Tidak ada pembangunan string, logging, atau I/O file di dalam loop. Hitung string HUD terlebih dahulu saat nilai berubah.
- Profil sebelum mengoptimalkan: ukur waktu frame per sistem (update, fisika, render) dan perbaiki hambatan yang terukur, bukan yang ditebak.

### Aset dan disposal

- Muat aset melalui asset manager mesin dengan layar pemuatan; jangan pernah memblokir frame pertama dengan pembacaan disk yang sinkron.
- Setiap disposable (tekstur, suara, font, mesh) memiliki tepat satu pemilik yang membuangnya. Layar membuang apa yang dibuatnya; aset bersama tinggal di asset manager.
- Gunakan atlas tekstur; PNG lepas per sprite berarti satu bind tekstur per draw.
- Simpan path aset dalam konstanta atau manifest, bukan literal string yang tersebar di kode gameplay.

### Struktur, ECS, dan input

- Pisahkan logika game dari rendering: entitas/sistem memperbarui status; renderer hanya membacanya. Logika harus dapat diuji secara headless.
- Adopsi ECS (Ashley, Fleks) hanya bila variasi entitas membenarkannya; daftar entitas bertipe biasa sudah cukup untuk game kecil. Catat keputusannya bersama pengguna.
- Petakan input mentah (tombol, sentuhan, gamepad) ke aksi bernama (`Jump`, `Pause`) dalam satu lapisan input. Kode gameplay tidak pernah membaca kode tombol secara langsung, sehingga pengikatan ulang dan platform baru tetap murah.
- Tangani setiap platform yang ditargetkan build: target sentuh di mobile, fokus gamepad di TV/konsol, ubah ukuran jendela di mana-mana.

### Data simpanan

- Serialisasi simpanan dengan kotlinx-serialization ke format berversi (`"version": 3`); migrasikan versi lama secara eksplisit, jangan pernah crash pada simpanan lama.
- Tulis simpanan secara atomik (file sementara + rename) dan simpan slot cadangan; crash di tengah penulisan tidak boleh merusak progres.
- Simpan pengaturan terpisah dari progres. Simpanan cloud / akun adalah penambahan yang memerlukan bertanya terlebih dahulu.

### Audio

- Musik dan efek suara adalah saluran terpisah dengan pengaturan volume independen, yang disimpan bersama pengaturan.
- Pramuat efek pendek; stream musik panjang. Jangan pernah mendekode audio di thread render.
- Hormati fokus audio/interupsi platform (panggilan, aplikasi lain) dan lanjutkan dengan bersih.

## Contoh

```kotlin
// SALAH: pergerakan bergantung frame-rate, alokasi dan pergantian tekstur per frame
override fun render() {
    player.x += 5f                                  // lebih cepat di 144 Hz daripada 30 Hz
    val pos = Vector2(player.x, player.y)           // alokasi setiap frame
    batch.begin()
    batch.draw(Texture("player.png"), pos.x, pos.y) // memuat + membocorkan tekstur per frame
    batch.end()
}

// BENAR: update fixed-step, status dipakai ulang, region atlas dimiliki asset manager
private val accumulator = 0f
override fun render() {
    accumulator += minOf(Gdx.graphics.deltaTime, 0.25f)
    while (accumulator >= STEP) { update(STEP); accumulator -= STEP }
    batch.begin()
    batch.draw(playerRegion, player.x, player.y) // region dari atlas bersama, tanpa alokasi
    batch.end()
}
private fun update(dt: Float) { player.x += player.speed * dt }
```

```kotlin
// SALAH: gameplay membaca tombol mentah; pengikatan ulang berarti berburu di kode game
if (Gdx.input.isKeyPressed(Input.Keys.SPACE)) player.jump()

// BENAR: lapisan input memetakan perangkat ke aksi sekali saja
enum class Action { JUMP, PAUSE }
val bindings = mapOf(Input.Keys.SPACE to Action.JUMP, Input.Keys.ESCAPE to Action.PAUSE)
if (input.isPressed(Action.JUMP)) player.jump()
```

## Checklist

- [ ] Mesin mengikuti pilihan `game-engine` yang tercatat; tidak ada yang ditambahkan tanpa bertanya.
- [ ] Update menggunakan fixed timestep dengan delta terbatas; kecepatan gameplay tidak bergantung frame-rate.
- [ ] Tidak ada alokasi, logging, atau I/O di dalam game loop; draw call di-batch berdasarkan atlas.
- [ ] Setiap disposable memiliki satu pemilik dan dibuang; aset dimuat melalui asset manager.
- [ ] Logika game terpisah dari rendering dan dapat diuji secara headless.
- [ ] Input melalui aksi bernama, bukan kode tombol mentah di kode gameplay.
- [ ] Simpanan berversi, dimigrasikan, dan ditulis secara atomik dengan cadangan.
