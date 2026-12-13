# Platform — Chat Bots

Bot chat adalah layanan yang menghadap publik dengan input orang asing di satu sisi dan rate limit platform di sisi lain: token bocor, pengguna spam, platform membatasi, dan setiap pesan tidak tepercaya. Modul ini mengatur webhook vs polling, keamanan token, rate limit, status percakapan, desain perintah, dan pagar pengaman penyalahgunaan.

## Aturan

### Pilihan pengguna

Platform bot adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah menargetkan suatu platform, ikuti itu. Jangan pernah menambah atau mengganti platform tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `bot-platform: telegram|discord|whatsapp`, ikuti tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Konsekuensi |
|---|---|---|
| **Telegram** (`bot-platform: telegram`) | Mulai tercepat, API bot kaya, inline keyboard, grup dan channel | Bot tidak dapat memulai kontak dengan pengguna yang belum pernah menulis terlebih dahulu; mode privasi grup membatasi apa yang dilihatnya |
| **Discord** (`bot-platform: discord`) | Komunitas, slash command, embed, fitur yang berdekatan dengan voice | Model gateway/intents dan cakupan izin rumit; verifikasi diperlukan pada skala besar |
| **WhatsApp** (`bot-platform: whatsapp`) | Menjangkau pengguna di tempat mereka sudah berada, messaging bisnis | Hanya Cloud API resmi (library tidak resmi berisiko ban); pesan template dan aturan jendela 24 jam; biaya per percakapan |

Bawaan jika pengguna menyerahkan keputusan: Telegram untuk bot serbaguna baru. WhatsApp hanya melalui Cloud API resmi — tidak pernah library otomasi tidak resmi pada nomor asli.

### Tanya sebelum menambahkan

- Sebelum menambahkan platform baru, alur pembayaran, fitur broadcast/pemasaran, pengumpulan data pengguna, atau layanan eksternal yang dipanggil bot, berhenti dan tanya pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan ditambahkan, mengapa dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun atau memakai ulang yang sudah ada — dan biayanya (risiko kebijakan platform, biaya uang per pesan, kewajiban privasi, pemeliharaan, dan ketergantungan pada vendor bila relevan).
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan itu atau laporkan keterbatasan yang dihasilkan dengan jelas.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, bawaan `balanced`): `strict` berarti tanya untuk setiap penambahan satu per satu, `balanced` berarti tanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang terdaftar dengan jelas — apa pun di luar paket yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: bawaannya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa bawaan tersebut.

### Webhook vs polling

- Bot produksi menggunakan **webhook** di balik HTTPS dengan token/path rahasia yang diverifikasi pada setiap request; polling adalah untuk pengembangan lokal dan deployment kecil.
- Akui pengiriman webhook dengan cepat (2xx segera) dan proses secara asinkron — handler yang lambat menyebabkan retry platform dan update duplikat.
- Update dikirim secara at-least-once: deduplikasi pada ID update/pesan platform agar retry dan pengiriman ulang tidak pernah menjalankan perintah dua kali.
- Validasi tanda tangan webhook bila platform menyediakannya (WhatsApp/Meta, interaksi Discord); endpoint webhook tanpa autentikasi adalah saluran perintah terbuka bagi siapa pun yang menemukan URL-nya.

### Keamanan token dan rahasia

- Token bot dan API key berasal dari environment variable atau secret manager — tidak pernah ditulis langsung, tidak pernah di-commit, tidak pernah di-log, tidak pernah ditampilkan dalam pesan kesalahan kepada pengguna.
- Token yang bocor berarti pengambilalihan bot secara penuh: rotasi segera bila dicurigai, dan cakupan izin/intents seminimum yang dibutuhkan bot.
- Data pengguna yang disimpan bot (ID chat, nama, isi percakapan) adalah data pribadi: simpan seminimum mungkin, nyatakan retensi, dan sediakan penghapusan (`/deletemydata` atau setara) bila platform mengizinkannya.

### Rate limit dan aturan platform

- Hormati rate limit platform secara proaktif: antrekan pesan keluar, hormati respons `retry_after`/429 dengan backoff, dan jangan pernah retry dalam loop ketat.
- Broadcast hanya opt-in, dibatasi, dan dapat dihentikan (`/stop` bekerja segera). Messaging massal tanpa diminta membuat bot di-ban dan adalah spam terlepas dari niatnya.
- Ikuti kebijakan konten dan otomasi platform (aturan template/jendela WhatsApp, persyaratan intents dan verifikasi Discord, mode privasi grup Telegram); pelanggaran kebijakan mengakhiri bot, bukan hanya fiturnya.

### Status percakapan dan desain perintah

- Perintah dapat ditemukan: `/help` mendaftarkannya, perintah yang tidak dikenal mendapat balasan yang membantu alih-alih diam, dan setiap alur memiliki jalur batal (`/cancel`) yang benar-benar mereset status.
- Status percakapan eksplisit (state machine atau sesi tersimpan dengan kedaluwarsa), dikunci per pengguna/chat, dan bertahan melewati restart bila alur membentang antar pesan. Status yang hanya di memori dan menguap saat deploy di tengah alur adalah bug.
- Validasi dan sanitasi semua input pengguna; teks pengguna tidak pernah diinterpolasi ke perintah shell, SQL, atau aksi admin. Perintah admin memeriksa ID pengirim terhadap allowlist pada setiap pemanggilan.
- Balasan mengonfirmasi apa yang terjadi ("Pengingat diatur untuk 09:00"), menangani kasus kosong/kesalahan dalam bahasa sederhana, dan tidak pernah membocorkan stack trace atau ID internal.
- Operasi lama diakui segera ("Sedang dikerjakan…") dan melaporkan penyelesaian; diam terbaca sebagai bot mati.

### Pagar pengaman penyalahgunaan dan spam

- Batasi rate per pengguna dan per chat: cooldown pada perintah mahal, batas pesan identik berulang, dan penurunan kualitas yang anggun di bawah banjir.
- Bot grup mengabaikan atau membatasi spam perintah, menghormati pengaturan admin, dan tidak pernah membalas bot lain dalam loop.
- Log peristiwa yang relevan dengan penyalahgunaan (terkena rate limit, percobaan perintah admin, kegagalan autentikasi webhook) tanpa me-log isi pesan secara bawaan.
- Uji handler dengan update palsu (unit test atas routing perintah dan transisi status); bot staging dengan tokennya sendiri digunakan untuk pemeriksaan end-to-end, tidak pernah token produksi dalam pengembangan.

## Contoh

```kotlin
// SALAH: token di kode, handler webhook lambat, tidak ada deduplikasi, input ke shell
val token = "123456:ABC-DEF..." // rahasia ter-commit, pengambilalihan bot penuh bila bocor
post("/webhook") {
    val update = call.receive<Update>()
    Runtime.getRuntime().exec("process ${update.message.text}") // injeksi
    slowReportGeneration() // retry platform -> eksekusi duplikat
    call.respondText("ok")
}

// BENAR: rahasia dari environment, ack cepat, deduplikasi, pemrosesan asinkron
val token = System.getenv("BOT_TOKEN") ?: error("BOT_TOKEN must be set")
val webhookSecret = System.getenv("WEBHOOK_SECRET") ?: error("WEBHOOK_SECRET must be set")

post("/webhook") {
    if (call.request.headers["X-Telegram-Bot-Api-Secret-Token"] != webhookSecret) {
        call.respond(HttpStatusCode.Unauthorized); return@post
    }
    val update = call.receive<Update>()
    call.respondText("ok")                       // ack terlebih dahulu
    if (processedUpdates.markIfNew(update.id)) { // deduplikasi pengiriman ulang
        scope.launch { router.handle(update) }   // proses secara asinkron
    }
}
```

```kotlin
// SALAH: broadcast tanpa batas, tidak ada opt-out, mengabaikan 429
users.forEach { bot.sendMessage(it, promo) }

// BENAR: hanya opt-in, terantre, menghormati retry_after, /stop dihormati
suspend fun broadcast(message: String) {
    subscribers.optedIn().forEach { chatId ->
        outboundQueue.send(Outbound(chatId, message)) // pengirim mengatur tempo + backoff pada 429
    }
}
// Di pengirim: pada TooManyRequests, delay(retryAfter) dan antrekan ulang — jangan pernah loop ketat.
```

```kotlin
// BENAR: status percakapan eksplisit dengan batal dan kedaluwarsa
sealed interface FlowState {
    data object Idle : FlowState
    data class AwaitingAmount(val startedAt: Instant) : FlowState
    data class AwaitingConfirm(val amount: Long) : FlowState
}

suspend fun handle(chatId: Long, text: String) {
    if (text == "/cancel") { sessions.clear(chatId); reply(chatId, "Dibatalkan."); return }
    when (val state = sessions.get(chatId) ?: FlowState.Idle) {
        FlowState.Idle -> if (text == "/pay") {
            sessions.set(chatId, FlowState.AwaitingAmount(clock.now()))
            reply(chatId, "Berapa jumlahnya? Kirim /cancel untuk berhenti.")
        } else reply(chatId, "Perintah tidak dikenal. Kirim /help.")
        is FlowState.AwaitingAmount -> {
            val amount = text.toLongOrNull()?.takeIf { it > 0 }
            if (amount == null) reply(chatId, "Kirim angka positif, atau /cancel.")
            else { sessions.set(chatId, FlowState.AwaitingConfirm(amount)); reply(chatId, "Bayar $amount? ya/tidak") }
        }
        is FlowState.AwaitingConfirm -> { /* konfirmasi atau reset */ }
    }
}
```

## Checklist

- [ ] Produksi menggunakan webhook HTTPS dengan verifikasi rahasia/tanda tangan; handler ack dengan cepat dan memproses secara asinkron.
- [ ] Update dideduplikasi pada ID platform; pengiriman ulang tidak pernah menjalankan dua kali.
- [ ] Token/rahasia berasal dari environment, tidak pernah di-log atau di-commit, dan izin/intents minimum.
- [ ] Pengiriman keluar terantre dan diatur temponya; 429/`retry_after` dihormati dengan backoff.
- [ ] Broadcast opt-in, dibatasi, dan dapat dihentikan segera; kebijakan platform (template, jendela, intents) diikuti.
- [ ] `/help` dan `/cancel` bekerja; perintah tidak dikenal mendapat balasan yang membantu; status eksplisit, per pengguna/chat, kedaluwarsa, aman dari restart.
- [ ] Input pengguna divalidasi/disanitasi; perintah admin memeriksa allowlist setiap kali; kesalahan tidak pernah membocorkan internal.
- [ ] Rate limit per pengguna/per chat dan pagar pengaman banjir terpasang; bot tidak pernah loop dengan bot lain.
- [ ] Data pengguna tersimpan minimum dengan retensi dinyatakan dan penghapusan didukung.
- [ ] Handler di-unit-test dengan update palsu; pengembangan menggunakan token bot staging terpisah.
- [ ] Pilihan adalah pilihan pengguna: pola proyek yang sudah ada, konfigurasi yang tercatat di `.nyawit-skill/config.md`, atau ditanyakan, diputuskan, dan dicatat — bukan diputuskan secara sepihak.
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu dan menerima persetujuan.
