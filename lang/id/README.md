# Nyawit Skill

**Skill open-source yang membantu model AI murah menghasilkan produk Kotlin profesional.**

Model AI kecil dan murah biasanya gagal bukan karena tidak bisa menulis kode, melainkan karena konteksnya cepat penuh, pengetahuannya tentang versi library sudah usang, dan mereka berhenti sebelum memverifikasi pekerjaannya. Nyawit Skill menambal tiga kelemahan tersebut:

1. **Modular** — pengetahuan dibagi menjadi modul-modul kecil. AI hanya memuat modul yang relevan dengan tugasnya, sehingga konteks tetap ringan.
2. **Mutakhir** — modul khusus membahas dokumentasi dan versi terbaru, dengan aturan kapan AI wajib memeriksa dokumentasi resmi sebelum menulis kode.
3. **Terverifikasi** — setiap modul diakhiri checklist, dan loop debug/verify memaksa AI membuktikan kodenya ter-compile dan test-nya lulus sebelum mengklaim selesai.

Skill ini tidak terbatas pada mobile. Skill ini mencakup **setiap framework berbasis Kotlin**: Android, Kotlin Multiplatform, server Ktor, Compose Multiplatform, Spring Boot dengan Kotlin, CLI Kotlin, dan library.

## Instalasi

Cara tercepat adalah dengan **Bun** atau **Node**, tanpa cloning manual:

```bash
bunx github:nyawit-dev/nyawit-skill            # instal ke project saat ini
npx github:nyawit-dev/nyawit-skill             # sama, melalui Node
bunx github:nyawit-dev/nyawit-skill --global   # instal secara global ke ~/.nyawit-skill
npx github:nyawit-dev/nyawit-skill --global
```

Tidak perlu akun npm — paketnya didistribusikan langsung dari GitHub.

Installer menyalin skill ke `.nyawit-skill/` di project Anda dan secara otomatis menghubungkannya dari `AGENTS.md`. Untuk memperbarui: `bunx github:nyawit-dev/nyawit-skill update` (tambahkan `--global` untuk instalasi global).

Lebih suka ditanya? `--interactive` memandu Anda melalui setiap pilihan langkah demi langkah. Terburu-buru? `--preset android-app` (juga `ktor-api`, `kmp-library`, `compose-multiplatform`) memulai dari nilai yang masuk akal yang dapat Anda timpa per flag. Menggunakan agen tertentu? `--agent cursor|copilot|gemini|claude|all` juga menghasilkan file instruksi agen tersebut. Verifikasi instalasi dengan `doctor`, dan periksa rilis yang lebih baru dengan `check`.

**Setiap tahap keputusan adalah pilihan Anda** — gaya kode, struktur project, arsitektur, dependency injection, logging, toolkit UI, networking, database, serialisasi, testing, kebijakan versi. Catat pilihan Anda saat instalasi dan AI wajib mengikutinya:

```bash
bunx github:nyawit-dev/nyawit-skill --di koin --arch mvvm --style ktlint --logging kermit --ui compose
```

Pilihan dicatat di `.nyawit-skill/config.md`. Apa pun yang tidak Anda pilih, AI wajib menanyakannya — menawarkan opsi beserta trade-off-nya — alih-alih memutuskan sendiri. Setiap modul mencantumkan pilihan untuk tahapnya.

**AI bertanya sebelum menambahkan apa pun** — dependency, library, modul, file, fitur, permission, atau layanan yang tidak Anda minta memerlukan persetujuan Anda terlebih dahulu, beserta alasan, alternatif (termasuk tidak menambahkan apa pun), dan biayanya. Seberapa ketat aturan itu juga pilihan Anda: `--set strictness=strict|balanced|flexible`.

**Dinamis, bukan terstandardisasi.** Skill ini menyesuaikan diri dengan Anda dan project Anda alih-alih memaksakan satu standar kepada semua orang. Setiap default adalah rekomendasi yang dapat Anda timpa, dan aturan Anda sendiri di `.nyawit-skill/custom/` lebih diutamakan daripada modul bawaan.

Instalasi manual juga didukung, **global** (instal sekali untuk semua project) atau **per project** (di dalam repo, cocok untuk tim):

```bash
# Global
git clone https://github.com/nyawit-dev/nyawit-skill.git ~/.nyawit-skill

# Per project (submodule)
git submodule add https://github.com/nyawit-dev/nyawit-skill.git .nyawit-skill
```

Lalu tambahkan satu baris ke file instruksi agen Anda (`AGENTS.md` / `CLAUDE.md`):

```markdown
Untuk tugas pengembangan Kotlin, baca dan ikuti .nyawit-skill/SKILL.md
```

Instruksi lengkap untuk kedua metode, termasuk pembaruan dan verifikasi instalasi, ada di [INSTALL.md](INSTALL.md).

## Penggunaan

Skill ini portabel ke agen AI mana pun yang dapat membaca file Markdown:

1. Arahkan agen ke [`SKILL.md`](SKILL.md). File itu adalah titik masuk dan router.
2. Agen memilih modul dari [`modules/`](modules/) dan [`platforms/`](platforms/) yang sesuai dengan tugas.
3. Agen bekerja mengikuti alur kerja dan checklist dalam modul yang dipilih.

## Struktur

```
nyawit-skill/
├── SKILL.md                  # titik masuk + router modul
├── INSTALL.md                # instalasi global & per project
├── modules/                  # lapisan inti, berlaku untuk setiap platform
│   ├── 01-code-writing.md
│   ├── 02-latest-docs.md
│   ├── 03-project-structure.md
│   ├── 04-logic-architecture.md
│   ├── 05-dependency-injection.md
│   ├── 06-logging.md
│   ├── 07-unit-test.md
│   ├── 08-build-ci-signing.md
│   ├── 09-debug-verify-loop.md
│   ├── 10-security.md
│   ├── 11-offline-first-sync.md
│   ├── 12-performance.md
│   ├── 13-accessibility-i18n.md
│   ├── 14-data-layer.md
│   └── 15-networking.md
├── platforms/                # lapisan platform, muat per jenis project
│   ├── android.md
│   ├── kotlin-multiplatform.md
│   ├── ktor-server.md
│   ├── compose-multiplatform.md
│   ├── spring-kotlin.md
│   ├── kotlin-cli-library.md
│   ├── android-tv.md
│   ├── wear-os.md
│   └── kotlin-wasm.md
├── benchmark/                # harness test dengan/tanpa skill dan rubrik
└── LICENSE
```

Setiap modul menggunakan format yang sama: **aturan singkat → contoh benar vs salah → checklist**. Format itu paling mudah diikuti model kecil.

## Standar kualitas

Skill ini menargetkan produk profesional, bukan sekadar kode yang bisa berjalan:

- Compile bersih tanpa warning yang diabaikan, test lulus.
- Struktur project rapi sejak awal, bukan ditambal belakangan.
- Dependency injection dan logging dikerjakan dengan benar, bukan ditempel belakangan.
- Tidak ada placeholder, TODO menggantung, atau kode mati.
- Versi library mutakhir yang terverifikasi terhadap dokumentasi resmi.
- Rilis ditandatangani dengan keystore yang stabil, bukan kunci acak per build.

## Benchmark

5 tugas yang sama, dengan dan tanpa skill, dinilai dengan rubrik yang diterbitkan: **33/60 tanpa vs 51/60 dengan** (subagen Muse Spark, 2026-12-12). Peningkatannya terkonsentrasi pada sasaran skill ini: pilihan pengguna dicatat alih-alih diputuskan diam-diam, tidak ada yang ditambahkan tanpa persetujuan, versi mutakhir, pengungkapan verifikasi yang jujur. Metode, keterbatasan, dan skor per tugas: [benchmark/results.md](benchmark/results.md).

## Berkontribusi

Lihat [CONTRIBUTING.md](CONTRIBUTING.md). Perbaikan modul, platform baru, dan contoh nyata sangat diterima.

## Lisensi

[MIT](LICENSE) © Nyawit Dev
