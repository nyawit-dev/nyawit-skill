# Platform — Layanan gRPC

gRPC memberi layanan Kotlin lapisan RPC bertipe, contract-first di atas HTTP/2 dengan protobuf. Modul ini mengatur desain dan evolusi proto, stub hasil generate, auth, deadline, streaming, dan pengujian. Pilihan pustaka dikatalogkan di `docs/frameworks.md`.

## Aturan

### Pilihan pengguna

Runtime gRPC adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah menggunakan suatu runtime, ikuti runtime tersebut. Jangan pernah bermigrasi tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `grpc-runtime: grpc-kotlin|armeria`, ikuti tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Konsekuensi |
|---|---|---|
| **grpc-kotlin** (`grpc-runtime: grpc-kotlin`) | Layanan dan klien native coroutine, stack Google standar | Anda merakit server, health, reflection, dan metrik sendiri |
| **Armeria** (`grpc-runtime: armeria`) | gRPC + HTTP/REST dalam satu port, metrik/tracing/resiliensi bawaan | Framework lain untuk dipelajari; lebih berat daripada grpc-kotlin biasa |

Bawaan jika pengguna menyerahkan keputusan: grpc-kotlin.

### Tanya sebelum menambahkan

- Sebelum menambahkan fitur service-mesh, penyedia auth eksternal, registry skema, atau endpoint streaming baru, berhenti dan tanya pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan ditambahkan, mengapa dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun atau memakai ulang yang sudah ada — dan biayanya (dependensi baru, pemeliharaan, dampak runtime atau migrasi, ketergantungan pada vendor, dan biaya uang bila relevan).
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan itu atau laporkan keterbatasan yang dihasilkan dengan jelas.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, bawaan `balanced`): `strict` berarti tanya untuk setiap penambahan satu per satu, `balanced` berarti tanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang terdaftar dengan jelas — apa pun di luar paket yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: bawaannya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa bawaan tersebut.

### Desain dan evolusi kontrak proto

- File `.proto` adalah kontraknya: beri versi pada paket (`notes.v1`), tinjau perubahan seperti perubahan API publik, dan hasilkan stub dalam build — jangan pernah mengedit kode hasil generate secara manual, jangan pernah meng-commit-nya.
- Evolusi secara kompatibel: hanya tambahkan field dengan nomor baru, jangan pernah memakai ulang atau menomori ulang field, `reserved` nomor dan nama yang dihapus, jangan pernah mengubah tipe field atau tipe request/response metode.
- Modelkan ketiadaan secara eksplisit dengan `optional` atau tipe wrapper; bawaan skalar proto3 membuat "tidak diatur" dan "nol" tidak dapat dibedakan jika tidak demikian.
- Gunakan `google.protobuf.Timestamp`/`Duration` dan well-known types alih-alih field epoch buatan sendiri; enum selalu memiliki nilai `*_UNSPECIFIED = 0`.
- Jaga pesan tetap terfokus: pesan request/response terpisah per metode (meskipun kosong hari ini) agar field dapat ditambahkan nanti tanpa merusak pemanggil.

### Struktur server dan klien

- Implementasikan layanan sebagai kelas coroutine yang memperluas basis hasil generate (`NotesServiceGrpcKt.NotesServiceCoroutineImplBase`); logika bisnis tinggal di lapisan layanan di bawahnya, tipe transport (pesan proto) dipetakan di batas.
- Validasi request di batas dan gagal dengan kode status yang tepat: `INVALID_ARGUMENT`, `NOT_FOUND`, `ALREADY_EXISTS`, `PERMISSION_DENIED`, `UNAUTHENTICATED` — jangan pernah `UNKNOWN` polos dengan stack trace.
- Klien menggunakan satu `ManagedChannel` berumur panjang per target, dipakai ulang untuk semua stub; membuat channel per panggilan membocorkan koneksi.
- Konfigurasikan keepalive dan ukuran pesan maksimum secara sengaja di kedua sisi; bawaan mengejutkan di bawah beban dan dengan payload besar.

### Deadline, pembatalan, dan retry

- Setiap panggilan klien menetapkan deadline. Tanpa deadline berarti server yang macet menggantung pemanggil selamanya.
- Server menghormati pembatalan: pembatalan coroutine merambat dari deadline klien — periksa `isActive` dalam loop dan biarkan `CancellationException` merambat ke atas, jangan pernah menelannya.
- Retry hanya metode idempoten, dengan backoff dan anggaran retry; konfigurasikan dalam service config, bukan loop ad-hoc. Retry non-idempoten membuat duplikat.
- Rambatkan deadline ke hilir: handler yang memanggil layanan lain meneruskan sisa anggarannya, bukan timeout penuh yang baru.

### Auth dan interceptor

- Autentikasi dalam interceptor server (JWT/mTLS), otorisasi per metode dalam layanan; identitas berjalan dalam `Context`, bukan dalam field request yang dapat dipalsukan klien.
- Interceptor klien melampirkan kredensial dan metadata tracing; jangan pernah mencatat token atau isi request penuh.
- TLS di mana-mana di luar localhost; mTLS untuk layanan-ke-layanan di produksi. Channel plaintext adalah pengecualian dev lokal, dicatat sebagai demikian.

### Streaming

- Pilih streaming terlemah yang cocok: unary secara bawaan, server-streaming untuk feed, client-streaming untuk unggahan, bidirectional hanya bila kedua sisi benar-benar berbicara.
- Terapkan backpressure: kumpulkan flow pada kecepatan konsumen, batasi buffer, dan tangani konsumen lambat dengan membuang atau memutus sesuai kebijakan eksplisit.
- Stream membutuhkan heartbeat/keepalive dan cerita resume (offset terakhir terlihat) jika klien terhubung kembali; stream yang mati diam-diam adalah kegagalan yang umum.

### Kesehatan, observabilitas, dan pengujian

- Implementasikan protokol health checking standar (`grpc.health.v1`) dan reflection server di non-produksi; load balancer dan `grpcurl` bergantung padanya.
- Metrik dan tracing melalui interceptor (OpenTelemetry), dengan nama metode dan kode status sebagai label — jangan pernah ID pengguna.
- Uji dengan server in-process (`InProcessServerBuilder`) untuk tes layanan: stub nyata, serialisasi nyata, tanpa socket. Cakup status kesalahan dan perilaku deadline, bukan hanya jalur bahagia.
- Uji kontrak evolusi proto di CI (mis. `buf breaking`) agar perubahan yang tidak kompatibel menggagalkan build, bukan klien produksi.

## Contoh

```proto
// SALAH: menomori ulang/memakai ulang field merusak setiap klien terdeploy secara diam-diam
message Note {
  string id = 1;
  string body = 2;        // adalah "title" rilis lalu — klien lama kini salah membacanya
}

// BENAR: evolusi aditif, penghapusan di-reserved, paket berversi
syntax = "proto3";
package notes.v1;
message Note {
  string id = 1;
  string title = 2;
  string body = 3;
  reserved 4;
  reserved "legacy_flag";
}
```

```kotlin
// SALAH: tanpa deadline, channel per panggilan, pembatalan ditelan
suspend fun getNote(id: String): Note {
    val channel = ManagedChannelBuilder.forAddress(host, port).usePlaintext().build()
    return try { NotesGrpcKt.NotesCoroutineStub(channel).get(GetNoteRequest.newBuilder().setId(id).build()) }
    catch (e: Exception) { Note.getDefaultInstance() } // menyembunyikan timeout DAN pembatalan
}

// BENAR: channel bersama, deadline eksplisit, penanganan status yang tepat
class NotesClient(channel: ManagedChannel) {
    private val stub = NotesGrpcKt.NotesCoroutineStub(channel)
    suspend fun getNote(id: String): Note = try {
        stub.withDeadlineAfter(2, TimeUnit.SECONDS)
            .get(GetNoteRequest.newBuilder().setId(id).build())
    } catch (e: StatusException) {
        if (e.status.code == Status.Code.NOT_FOUND) throw NoteNotFound(id) else throw e
    }
}
```

## Checklist

- [ ] Runtime mengikuti pilihan `grpc-runtime` yang tercatat; tidak ada yang ditambahkan tanpa bertanya.
- [ ] Paket proto berversi; perubahan hanya aditif, penghapusan di-reserved, CI memeriksa perubahan yang merusak.
- [ ] Stub hasil generate dibangun, tidak pernah diedit atau di-commit; tipe proto dipetakan di batas.
- [ ] Setiap panggilan klien memiliki deadline; pembatalan merambat dan tidak pernah ditelan.
- [ ] Retry hanya pada metode idempoten dengan backoff dan anggaran.
- [ ] Auth dalam interceptor, identitas dalam Context, TLS di luar localhost.
- [ ] Protokol kesehatan diimplementasikan; tes berjalan in-process mencakup status kesalahan.
