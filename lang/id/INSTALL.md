# Instalasi

Cara tercepat adalah dengan **Bun** atau **Node**. Instalasi manual (global / per project) juga didukung di bawah.

## Opsi 0 — Bun / Node (direkomendasikan)

```bash
bunx github:nyawit-dev/nyawit-skill            # instal ke project saat ini (./.nyawit-skill)
npx github:nyawit-dev/nyawit-skill             # sama, melalui Node
bunx github:nyawit-dev/nyawit-skill --global   # instal secara global (~/.nyawit-skill)
npx github:nyawit-dev/nyawit-skill --global
```

Tidak perlu akun npm — paketnya didistribusikan langsung dari GitHub. Tarball yang dapat diunduh juga dilampirkan pada setiap [GitHub Release](https://github.com/nyawit-dev/nyawit-skill/releases).

Installer menyalin file skill dan, untuk instalasi per project, secara otomatis menambahkan baris penghubung ke `AGENTS.md` (membuatnya jika belum ada, tidak pernah menduplikasi barisnya).

Memperbarui instalasi:

```bash
bunx github:nyawit-dev/nyawit-skill update            # project
bunx github:nyawit-dev/nyawit-skill update --global   # global
```

### Interaktif, preset, agen, doctor

```bash
bunx github:nyawit-dev/nyawit-skill --interactive        # pilih setiap tahap langkah demi langkah
bunx github:nyawit-dev/nyawit-skill --preset android-app # android-app | ktor-api | kmp-library | compose-multiplatform
bunx github:nyawit-dev/nyawit-skill --preset ktor-api --di manual   # preset + timpaan Anda
bunx github:nyawit-dev/nyawit-skill --agent all          # juga hasilkan file instruksi Cursor/Copilot/Gemini/Claude
bunx github:nyawit-dev/nyawit-skill doctor               # verifikasi instalasi + konfigurasi
bunx github:nyawit-dev/nyawit-skill check                # periksa rilis yang lebih baru
```

Preset hanyalah titik awal: setiap nilai dapat ditimpa, dan apa pun yang tidak tercatat tetap akan ditanyakan.

### Pilihan Anda di setiap tahap

Setiap tahap keputusan adalah pilihan Anda, bukan pilihan AI: gaya kode, struktur project, arsitektur, dependency injection, logging, toolkit UI, networking, database, serialisasi, testing, kebijakan versi, dan mode perbaikan. Catat pilihan Anda saat instalasi:

```bash
bunx github:nyawit-dev/nyawit-skill --di koin --arch mvvm --style ktlint --logging kermit --ui compose
npx github:nyawit-dev/nyawit-skill --di hilt --database room --testing junit
bunx github:nyawit-dev/nyawit-skill --set version-policy=conservative --set fix-mode=ask
```

Jalankan `bunx github:nyawit-dev/nyawit-skill --help` untuk daftar lengkap flag dan pilihan.

Pilihan dicatat di `.nyawit-skill/config.md` (atau `~/.nyawit-skill/config.md` untuk global) dan AI wajib mengikutinya. Untuk mengubah pilihan, jalankan installer lagi dengan nilai baru; pilihan lain tetap tidak tersentuh. Untuk tahap apa pun yang belum Anda pilih dan project tidak memiliki pola yang sudah ada, AI wajib menawarkan opsi beserta trade-off-nya dan menunggu keputusan Anda, lalu mencatatnya agar tidak pernah bertanya dua kali.

### Tanya sebelum menambahkan, dan menjadikannya milik Anda

AI wajib bertanya sebelum menambahkan apa pun yang tidak Anda minta — dependency, library, modul, file, fitur, permission, layanan — dengan menjelaskan apa, mengapa, alternatifnya, dan biayanya. Kendalikan seberapa ketat aturan itu:

```bash
bunx github:nyawit-dev/nyawit-skill --set strictness=strict    # tanya sebelum setiap penambahan
bunx github:nyawit-dev/nyawit-skill --set strictness=balanced  # default
bunx github:nyawit-dev/nyawit-skill --set strictness=flexible  # penambahan kecil diperbolehkan jika dilaporkan
```

Skill ini dinamis, bukan standar yang kaku. Installer membuat `.nyawit-skill/custom/` — letakkan aturan atau modul Anda sendiri di sana sebagai file Markdown dan aturan itu lebih diutamakan daripada default modul bawaan. Pembaruan tidak pernah menimpa folder custom Anda.

## Instalasi manual

Nyawit Skill dapat diinstal dengan dua cara: **secara global** (instal sekali, gunakan di setiap project) atau **per project** (di dalam repo project, sehingga seluruh tim dan AI mana pun yang membuka project langsung menggunakannya). Keduanya didukung secara resmi.

## Opsi 1 — Global

Instal sekali di direktori home Anda:

```bash
git clone https://github.com/nyawit-dev/nyawit-skill.git ~/.nyawit-skill
```

Lalu arahkan agen AI Anda ke file router, `~/.nyawit-skill/SKILL.md`. Cara mengarahkannya bergantung pada agennya:

- Agen yang membaca file instruksi global (misalnya `~/.config/.../AGENTS.md` atau sejenisnya): tambahkan satu baris instruksi:

  ```markdown
  Untuk tugas pengembangan Kotlin, baca dan ikuti ~/.nyawit-skill/SKILL.md
  ```

- Agen dengan folder skill global: buat symlink skill agar terdaftar sebagai skill global:

  ```bash
  ln -s ~/.nyawit-skill <folder-skill-global-agen>/nyawit-kotlin-skill
  ```

Perbarui ke versi terbaru dengan:

```bash
git -C ~/.nyawit-skill pull
```

## Opsi 2 — Per project

### A: git submodule (direkomendasikan untuk tim)

Skill diberi versi bersama project dan pembaruannya terkendali:

```bash
git submodule add https://github.com/nyawit-dev/nyawit-skill.git .nyawit-skill
git commit -m "Add Nyawit Skill"
```

Rekan tim yang meng-clone project cukup menjalankan `git submodule update --init`.

### B: salin langsung

Untuk project pribadi atau ketika Anda tidak menginginkan submodule:

```bash
git clone --depth 1 https://github.com/nyawit-dev/nyawit-skill.git .nyawit-skill
rm -rf .nyawit-skill/.git
```

Lalu commit folder `.nyawit-skill/` bersama project, atau tambahkan ke `.gitignore` jika hanya untuk penggunaan pribadi.

### Hubungkan ke agen

Tambahkan baris ini ke file instruksi project Anda (`AGENTS.md`, `CLAUDE.md`, atau sejenisnya di root project):

```markdown
Untuk tugas pengembangan Kotlin, baca dan ikuti .nyawit-skill/SKILL.md
```

Tanpa baris itu agen tidak tahu skill ini ada. Dengan baris itu, agen membaca router `SKILL.md` dan memuat modul yang relevan dengan tugasnya.

## Memverifikasi instalasi

Pastikan router dan modulnya ada:

```bash
ls .nyawit-skill/SKILL.md .nyawit-skill/modules/ .nyawit-skill/platforms/
```

(ganti `.nyawit-skill` dengan `~/.nyawit-skill` untuk instalasi global).

Lalu uji dengan memberi agen tugas Kotlin kecil, misalnya "tambahkan unit test untuk function ini". Agen yang terhubung dengan benar akan menyebutkan modul yang dimuatnya (untuk tugas itu: `modules/07-unit-test.md`) dan mengakhiri dengan checklist verifikasi.
