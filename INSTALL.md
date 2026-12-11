# Instalasi

Nyawit Skill bisa dipasang dengan dua cara: **global** (sekali pasang, dipakai semua project) atau **per project** (ikut di dalam repo project, jadi seluruh tim dan AI yang membuka project itu langsung memakainya). Keduanya sama-sama resmi didukung.

## Cara 1 — Global

Pasang sekali di home directory:

```bash
git clone https://github.com/nyawit-dev/nyawit-skill.git ~/.nyawit-skill
```

Lalu arahkan agen AI kamu ke file router-nya, `~/.nyawit-skill/SKILL.md`. Cara mengarahkannya tergantung agen yang dipakai:

- Agen yang membaca file instruksi global (mis. `~/.config/.../AGENTS.md` atau sejenisnya): tambahkan satu baris instruksi:

  ```markdown
  Untuk tugas development Kotlin, baca dan ikuti ~/.nyawit-skill/SKILL.md
  ```

- Agen dengan folder skill global: buat symlink agar skill terdaftar sebagai skill global:

  ```bash
  ln -s ~/.nyawit-skill <folder-skill-global-agen>/nyawit-kotlin-skill
  ```

Update ke versi terbaru cukup dengan:

```bash
git -C ~/.nyawit-skill pull
```

## Cara 2 — Per project

### Opsi A: git submodule (disarankan untuk tim)

Skill ikut ter-versioning bersama project, dan update-nya terkontrol:

```bash
git submodule add https://github.com/nyawit-dev/nyawit-skill.git .nyawit-skill
git commit -m "Tambah Nyawit Skill"
```

Anggota tim yang clone project tinggal menjalankan `git submodule update --init`.

### Opsi B: salin langsung

Untuk project pribadi atau yang tidak mau submodule:

```bash
git clone --depth 1 https://github.com/nyawit-dev/nyawit-skill.git .nyawit-skill
rm -rf .nyawit-skill/.git
```

Lalu commit folder `.nyawit-skill/` bersama project, atau tambahkan ke `.gitignore` kalau hanya untuk pemakaian pribadi.

### Hubungkan ke agen

Tambahkan baris ini ke file instruksi project kamu (`AGENTS.md`, `CLAUDE.md`, atau sejenisnya di root project):

```markdown
Untuk tugas development Kotlin, baca dan ikuti .nyawit-skill/SKILL.md
```

Tanpa baris itu agen tidak tahu skill-nya ada. Dengan baris itu, agen akan membaca router `SKILL.md` dan memuat modul yang relevan dengan tugasnya.

## Verifikasi instalasi

Pastikan file router dan modulnya ada:

```bash
ls .nyawit-skill/SKILL.md .nyawit-skill/modules/ .nyawit-skill/platforms/
```

(ganti `.nyawit-skill` dengan `~/.nyawit-skill` untuk instalasi global).

Lalu uji dengan memberi agen tugas Kotlin kecil, misalnya "tambah unit test untuk fungsi ini". Agen yang terhubung dengan benar akan menyebut modul yang ia muat (untuk tugas itu: `modules/07-unit-test.md`) dan mengakhiri pekerjaannya dengan checklist verifikasi.
