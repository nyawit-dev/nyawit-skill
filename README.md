# Nyawit Skill

**Skill open source agar AI murah menghasilkan produk Kotlin yang profesional.**

AI model kecil dan murah biasanya gagal bukan karena tidak bisa menulis kode, tapi karena konteksnya cepat penuh, ingatannya soal versi library sudah basi, dan ia berhenti sebelum memverifikasi hasil kerjanya. Nyawit Skill menambal tiga kelemahan itu:

1. **Modular** — pengetahuan dipecah jadi modul kecil. AI hanya memuat modul yang relevan dengan tugasnya, jadi konteks tetap ringan.
2. **Mutakhir** — ada modul khusus dokumentasi dan versi terbaru, lengkap dengan aturan kapan AI wajib memeriksa dokumentasi resmi sebelum menulis kode.
3. **Terverifikasi** — setiap modul diakhiri checklist, dan ada loop debugging/verifikasi yang memaksa AI membuktikan kodenya compile dan test-nya lulus sebelum bilang selesai.

Skill ini tidak terbatas di mobile. Cakupannya **semua framework berbasis Kotlin**: Android, Kotlin Multiplatform, Ktor server, Compose Multiplatform, Spring Boot dengan Kotlin, sampai Kotlin CLI dan library.

## Instalasi

Cara tercepat lewat **Bun** atau **Node**, tanpa clone manual:

```bash
bunx nyawit-skill            # pasang ke project saat ini
npx nyawit-skill             # sama, lewat Node
bunx nyawit-skill --global   # pasang global ke ~/.nyawit-skill
npx nyawit-skill --global
```

Installer-nya menyalin skill ke `.nyawit-skill/` di project kamu dan otomatis menghubungkannya ke `AGENTS.md`. Untuk memperbarui: `bunx nyawit-skill update` (tambah `--global` untuk pemasangan global).

Pendekatan dependency injection bisa dipilih sendiri saat memasang, dan AI wajib mengikutinya:

```bash
bunx nyawit-skill --di koin     # pilihan: koin | hilt | manual | kodein
```

Pilihan itu dicatat di `.nyawit-skill/config.md`. Kalau tidak dipilih saat instalasi, AI akan menanyakan pilihanmu sebelum menulis kode DI — bukan memutuskan sendiri.

Belum terbit di registry npm? Ambil langsung dari GitHub:

```bash
bunx github:nyawit-dev/nyawit-skill
npx github:nyawit-dev/nyawit-skill
```

Cara manual juga tetap didukung, **global** (sekali pasang untuk semua project) atau **per project** (ikut di dalam repo, cocok untuk tim):

```bash
# Global
git clone https://github.com/nyawit-dev/nyawit-skill.git ~/.nyawit-skill

# Per project (submodule)
git submodule add https://github.com/nyawit-dev/nyawit-skill.git .nyawit-skill
```

Lalu tambahkan satu baris ke file instruksi agen kamu (`AGENTS.md` / `CLAUDE.md`):

```markdown
Untuk tugas development Kotlin, baca dan ikuti .nyawit-skill/SKILL.md
```

Panduan lengkap kedua cara, termasuk cara update dan verifikasi instalasi, ada di [INSTALL.md](INSTALL.md).

## Cara pakai

Skill ini portabel untuk agen AI apa pun yang bisa membaca file Markdown:

1. Arahkan agen ke [`SKILL.md`](SKILL.md). File itu adalah pintu masuk dan router-nya.
2. Agen memilih modul di [`modules/`](modules/) dan [`platforms/`](platforms/) sesuai tugas.
3. Agen bekerja mengikuti workflow dan checklist di modul yang dipilih.

## Struktur

```
nyawit-skill/
├── SKILL.md                  # pintu masuk + router modul
├── INSTALL.md                # instalasi global & per project
├── modules/                  # lapis inti, berlaku di semua platform
│   ├── 01-code-writing.md
│   ├── 02-latest-docs.md
│   ├── 03-project-structure.md
│   ├── 04-logic-architecture.md
│   ├── 05-dependency-injection.md
│   ├── 06-logging.md
│   ├── 07-unit-test.md
│   ├── 08-build-ci-signing.md
│   └── 09-debug-verify-loop.md
├── platforms/                # lapis platform, muat sesuai jenis project
│   ├── android.md
│   ├── kotlin-multiplatform.md
│   ├── ktor-server.md
│   ├── compose-multiplatform.md
│   ├── spring-kotlin.md
│   └── kotlin-cli-library.md
└── LICENSE
```

Setiap modul memakai format yang sama: **aturan singkat → contoh benar vs salah → checklist**. Format ini yang paling mudah diikuti model kecil.

## Standar hasil

Skill ini menargetkan produk profesional, bukan sekadar kode yang jalan:

- Compile bersih tanpa warning yang diabaikan, test lulus.
- Struktur project rapi sejak awal, bukan ditambal belakangan.
- Dependency injection dan logging diterapkan dengan benar, bukan asal tempel.
- Tidak ada placeholder, TODO menggantung, atau kode mati.
- Versi library mutakhir dan terverifikasi dari dokumentasi resmi.
- Rilis ditandatangani dengan keystore stabil, bukan kunci acak tiap build.

## Kontribusi

Lihat [CONTRIBUTING.md](CONTRIBUTING.md). Perbaikan modul, tambahan platform, dan contoh nyata sangat diterima.

## Lisensi

[MIT](LICENSE) © Nyawit Dev

---

*English summary: Nyawit Skill is an open-source, modular skill that helps small/cheap AI models produce professional Kotlin products across all Kotlin-based frameworks — Android, Kotlin Multiplatform, Ktor, Compose Multiplatform, Spring Boot, CLI and libraries. It combines load-only-what-you-need knowledge modules, up-to-date documentation rules, and a verification loop. Install it globally or per project; see INSTALL.md.*
