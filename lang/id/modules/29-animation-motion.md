# 29 — Animasi & Gerakan (2D dan 3D)

Animasi adalah komunikasi, bukan dekorasi: ia menunjukkan dari mana
sesuatu berasal, apa yang berubah, dan apa yang sedang fokus. Modul ini
mengatur gerakan 2D (animasi Compose, Canvas, Lottie/Rive), efek
komponen (glow fokus, shimmer, parallax), dan 3D (Filament/SceneView,
OpenGL, penampil model) — dengan anggaran performa, karena animasi indah
yang menjatuhkan frame di TV box murah adalah bug, bukan fitur.

### Pilihan pengguna

Pendekatan gerakan adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah memiliki
   pendekatan animasi (mis. efek komponen per style, penyiapan Lottie,
   engine 3D), ikuti pendekatan tersebut. Jangan pernah mengganti bahasa
   gerakan tanpa diminta.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md`
   berisi `motion-style: subtle|expressive|playful` dan
   `animation-library: compose|lottie|rive|custom`, ikuti keduanya.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah
   ini beserta konsekuensinya, tunggu keputusannya, lalu catat.

| Pilihan | Kekuatan | Konsekuensi |
|---|---|---|
| **Animasi Compose** (`animate*AsState`, `AnimatedVisibility`, `updateTransition`, spring) | Tanpa dependensi, digerakkan state, dapat diinterupsi | Dibangun manual; gerakan ilustratif yang kompleks lambat dibuat |
| **Lottie** | Animasi vektor buatan desainer dari After Effects | Dependensi tambahan + pipeline aset; interaktivitas terbatas |
| **Rive** | Animasi interaktif yang digerakkan state machine | Dependensi tambahan; butuh alat desainer |
| **Gambar kustom Canvas** | Kontrol penuh, partikel, waveform, gauge | Performa dan kebenaran menjadi tanggung jawab Anda |
| **3D (SceneView/Filament)** | Model nyata, pencahayaan, orbit | Berat: ukuran APK, biaya GPU, pipeline aset; harus dibenarkan |
| **3D palsu** (parallax, tilt, bayangan berlapis, rotasi `graphicsLayer`) | Murah, berjalan di mana saja | Bukan 3D nyata; jaga agar tetap selera |

Khusus untuk 3D, catat juga `three-d: none|fake|filament|opengl`.

### Tanya sebelum menambahkan

Sebelum menambahkan pustaka animasi (Lottie, Rive), engine 3D
(SceneView/Filament, binding OpenGL), aset model (.glb/.gltf), atau
redesain yang sarat gerakan, berhenti dan tanya pengguna terlebih
dahulu. Sebutkan apa yang akan ditambahkan, mengapa, alternatifnya —
termasuk versi hanya Compose atau 3D palsu — dan biayanya (ukuran APK,
GPU/baterai, anggaran frame di perangkat target terlemah). Hormati
pilihan `strictness` yang tercatat, dan ingat aturan di
`.nyawit-skill/custom/` menimpa bawaan ini.

## Aturan

### Prinsip gerakan

- Setiap animasi menjawab sebuah pertanyaan: dari mana ini berasal, apa
  yang berubah, apa yang fokus sekarang? Gerakan tanpa tugas dihapus.
- Utamakan spring berbasis fisika untuk gerakan interaktif (fokus,
  seret, perluas) — dapat diinterupsi dan terasa hidup. Utamakan tween
  dengan easing untuk masuk/keluar yang terkoreografi. Jangan pernah
  menganimasikan dengan easing linear kecuali untuk rotasi/progres
  berkelanjutan.
- Durasi: interaksi mikro 100–200ms, transisi layar 250–400ms, momen
  perayaan hingga 800ms. Lebih lambat dari itu terasa rusak, bukan premium.
- Hormati pengaturan reduced-motion dan sediakan cara meredam gerakan;
  keamanan vestibular bukan pilihan.

### Efek komponen

- Efek fokus/hover/ditekan (skala, glow, border, elevasi, tilt) adalah
  bagian dari kontrak komponen: setiap komponen interaktif
  mendefinisikannya, digerakkan token desain, terasa identik di semua
  layar. Di TV, efek fokus *adalah* kursornya — harus tak salah dikenali
  dari jarak tiga meter dan beranimasi tanpa tertinggal dari remote.
- Shimmer/skeleton pemuatan mengikuti bentuk layout sebenarnya; spinner
  saja adalah pilihan terakhir.
- Ripple/indikasi mengikuti tema; indikasi kustom adalah keputusan
  desain, dicatat, bukan improvisasi per layar.
- Efek tidak boleh mengubah ukuran layout hingga menggeser tetangganya
  (animasikan skala/alpha/translasi, bukan lebar/tinggi, kecuali
  animasi layout memang tujuannya).

### Animasi 2D

- Digerakkan state terlebih dahulu: `animateFloatAsState`,
  `AnimatedVisibility`, `AnimatedContent`, `updateTransition` untuk
  state multi-properti. `Animatable` imperatif hanya bila Anda butuh
  kontrol (gestur, decay).
- Transformasi shared-element / container untuk kesinambungan
  daftar→detail di tempat platform mendukungnya; mundur dengan anggun
  di tempat yang tidak mendukung.
- Partikel/efek Canvas: batasi jumlah partikel, gunakan ulang objek,
  tanpa alokasi di loop gambar, jeda saat di luar layar atau di latar.
- Aset Lottie/Rive: berversi di repo, berukuran wajar, warna bertema
  bila didukung, dijeda saat tidak terlihat.

### Animasi 3D

- Benarkan 3D nyata: penampil produk, game, UI spasial. Untuk dekorasi,
  3D palsu (lapisan parallax, `graphicsLayer` rotationX/Y dengan jarak
  kamera, bayangan dinamis) menang dari segi biaya.
- Filament/SceneView: muat model secara async, batasi ukuran tekstur,
  satu permukaan render, lepaskan engine bersama lifecycle, uji di GPU
  target terlemah — termasuk TV box dan ponsel kelas bawah.
- Aset model adalah konten berlisensi: catat sumber dan lisensinya;
  jangan pernah merilis model yang asal-usulnya tidak diketahui.
- Gerakan kamera diberi easing dan dapat dikontrol pengguna; rotasi
  otomatis berhenti saat ada interaksi dan menghormati reduced motion.

### Fisika & realisme rekayasa

Gerakan profesional mematuhi fisika; gerakan amatir hanya bergerak.
Terapkan mekanika nyata, disetel, bukan dekorasi:

- **Spring, bukan durasi, untuk apa pun yang dapat disentuh.** Modelkan
  gerakan interaktif sebagai spring teredam: pilih stiffness (seberapa
  cepat merespons) dan damping ratio (seberapa jauh overshoot). Damping
  ratio di bawah 1.0 memberi overshoot hidup untuk fokus/seleksi; pada
  atau di atas 1.0 memberi penyelesaian tenang tanpa overshoot untuk
  panel dan dialog. Sebutkan nilainya dan alasannya.
- **Momentum dan gesekan.** Lemparan dan guliran meluruh dengan gesekan
  (peluruhan eksponensial), membawa kecepatan lepas gestur ke dalam
  animasi, dan berhenti di batas dengan kurva resistansi lembut — tidak
  pernah dinding keras, tidak pernah kecepatan tetap lalu berhenti tiba-tiba.
- **Gravitasi di tempat benda jatuh.** Elemen yang jatuh/terjatuh
  berakselerasi (ease-in), memantul dengan kehilangan energi (setiap
  pantulan lebih rendah, restitusi di bawah 1.0), lalu menetap. Elemen
  yang naik/melayang berdeselerasi.
- **Follow-through dan tumpang tindih.** Bagian sekunder (ikon, badge,
  bayangan, kartu pengikut) tertinggal sedikit dari gerakan utama dan
  menetap sesudahnya. Beri jeda bertahap pada kemunculan daftar sebesar
  konstanta kecil (30–50ms) agar mata membaca urutan, bukan kekacauan.
- **Squash dan stretch mengawetkan volume.** Jika elemen meregang di
  satu sumbu, ia memampat di sumbu lain; luas total tetap dapat
  dipercaya. Gunakan hemat di UI profesional — isyarat, bukan kartun.
- **Partikel mematuhi gaya.** Kecepatan, gravitasi, hambatan, masa
  hidup, dan tabrakan dengan batas; laju dan jumlah spawn dianggarkan,
  keacakan diberi seed/disetel, bukan noise. Confetti jatuh dan
  berkibar; percikan terbang dan memudar; cairan mengisi dengan
  gelombang permukaan yang meredam hingga hilang.
- **Efek cair/kaca disimulasikan, bukan dipalsukan hanya dengan
  opasitas:** radius blur, gerakan highlight, dan offset refraksi
  bergerak bersama permukaan; persegi panjang tembus cahaya statis
  bukanlah kaca cair.
- **Kemandirian delta-time.** Gerakan adalah fungsi waktu yang berlalu,
  bukan jumlah frame: animasi yang sama berlangsung selama waktu dinding
  yang sama pada 30Hz, 60Hz, dan 120Hz. Integrasi fixed-timestep untuk
  simulasi (partikel, fisika) dengan interpolasi untuk rendering.
- **Stabilitas numerik.** Spring dengan stiffness ekstrem meledak pada
  frame rate rendah; jepit delta time, lakukan sub-step integrasi bila
  perlu, dan uji kasus terburuk (frame 30fps yang jank di tengah animasi).
- **Kesinambungan kecepatan.** Ketika animasi diinterupsi atau diarahkan
  ulang, gerakan baru mulai dari posisi saat ini *dan* kecepatan saat
  ini. Lompatan kecepatan yang terlihat terbaca sebagai glitch.

### Performa

- Animasikan hanya properti murah: alpha, translasi, skala, rotasi.
  Menganimasikan layout, bayangan, atau blur setiap frame adalah cara
  perangkat murah jatuh ke 20fps.
- Tanpa alokasi, IO, atau pencatatan log di dalam loop animasi/gambar.
- Verifikasi di perangkat target terlemah, bukan emulator: waktu frame
  selama animasi terberat adalah bagian dari "selesai".
- Animasi tak berujung berhenti saat layar tidak terlihat.

## Contoh

```kotlin
// SALAH: tween linear, menganimasikan layout, nilai tertulis langsung, mengabaikan status fokus
val width by animateDpAsState(if (focused) 320.dp else 300.dp,
    tween(durationMillis = 600, easing = LinearEasing), label = "w")
Box(Modifier.width(width).background(Color(0xFF112233)))

// BENAR: skala + glow digerakkan spring dari token, layout tak tersentuh
val scale by animateFloatAsState(
    targetValue = if (focused) spec.focusScale else 1f,
    animationSpec = spring(dampingRatio = 0.75f, stiffness = 400f),
    label = "tileFocusScale",
)
Box(
    Modifier
        .graphicsLayer { scaleX = scale; scaleY = scale }
        .border(spec.focusBorder, roles.focus, shape)
)
```

```kotlin
// SALAH: engine 3D ditambahkan diam-diam untuk putaran logo dekoratif
implementation("io.github.sceneview:sceneview:2.x") // +40MB, tanpa persetujuan

// BENAR: 3D palsu dengan graphicsLayer — disetujui, murah, berjalan di TV box
val rotation by animateFloatAsState(if (focused) 8f else 0f, spring(), label = "tilt")
Box(Modifier.graphicsLayer {
    rotationY = rotation
    cameraDistance = 12f * density
})
```

## Checklist

- [ ] Gaya gerakan dan pustaka animasi adalah pilihan pengguna yang tercatat.
- [ ] Tidak ada yang ditambahkan (pustaka, engine, aset model) tanpa bertanya terlebih dahulu.
- [ ] Setiap animasi punya tugas; durasi dan easing mengikuti aturan.
- [ ] Efek komponen (fokus/ditekan/pemuatan) didefinisikan lewat token, konsisten di mana-mana.
- [ ] Hanya properti murah yang dianimasikan; tanpa alokasi di loop gambar/animasi.
- [ ] Rendering tak berujung/3D berhenti di luar layar; engine dilepaskan bersama lifecycle.
- [ ] Reduced-motion dihormati; terverifikasi mulus di perangkat target terlemah.
- [ ] Fisika nyata: spring dengan stiffness/damping yang disebutkan, peluruhan gesekan, gravitasi dengan kehilangan energi, kesinambungan kecepatan saat interupsi.
- [ ] Mandiri delta-time; stabil pada 30Hz dan 120Hz; partikel mematuhi gaya dalam anggaran.
