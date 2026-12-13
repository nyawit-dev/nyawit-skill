# Platform — Serverless Functions

Fungsi serverless (AWS Lambda, Google Cloud Functions, Azure Functions, atau padanan self-hosted) menjalankan handler stateless yang berumur pendek dan ditagih per invocation. Modul ini mengatur cold start, desain stateless, sumber peristiwa, idempotensi, pengujian lokal, infrastructure as code, dan pagar biaya.

## Aturan

### Pilihan pengguna

Platform serverless adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah men-deploy ke suatu platform, ikuti platform tersebut. Jangan pernah bermigrasi tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `serverless-platform: aws-lambda|gcp|azure|self-hosted`, ikuti tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan opsi di bawah ini beserta konsekuensinya, tunggu keputusan pengguna, lalu catat di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Terbaik untuk | Konsekuensi |
|---|---|---|
| **AWS Lambda** (`serverless-platform: aws-lambda`) | Ekosistem terbesar, SnapStart untuk JVM, integrasi sumber peristiwa yang dalam | Ketergantungan pada AWS; kompleksitas IAM/VPC |
| **Google Cloud Functions** (`serverless-platform: gcp`) | Toko Firebase/GCP, fungsi HTTP sederhana | Mindshare Kotlin/JVM lebih kecil |
| **Azure Functions** (`serverless-platform: azure`) | Toko Microsoft/Azure, Durable Functions | Tooling dan dokumentasi condong ke .NET |
| **Self-hosted** (`serverless-platform: self-hosted`) | Residensi data, biaya yang dapat diprediksi, tidak ada ketergantungan cloud (Knative/OpenFaaS) | Anda mengoperasikan platform; cold start adalah masalah Anda |

Pilihan terkait yang dicatat dengan cara yang sama: strategi runtime (`runtime: jvm|native` — native GraalVM atau native image Micronaut/Quarkus memangkas cold start), infrastructure as code (`iac: terraform|sam|cdk|serverless-framework`), dan gaya API (API Gateway vs function URL). Lihat `docs/frameworks.md` untuk katalognya.

Bawaan jika pengguna menyerahkan keputusan: AWS Lambda dengan runtime Java dan SnapStart, Terraform untuk infrastruktur.

### Tanya sebelum menambahkan

- Sebelum menambahkan sumber peristiwa, antrean/topik, database, provisioned concurrency, konfigurasi VPC, atau layanan pihak ketiga, berhenti dan tanya pengguna terlebih dahulu. Sebutkan dengan tepat apa yang akan ditambahkan, mengapa dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun atau memakai ulang yang sudah ada — dan biayanya (penagihan per-invocation dan saat idle, pemeliharaan, ketergantungan pada vendor, dan biaya uang bila relevan).
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan itu atau laporkan keterbatasan yang dihasilkan dengan jelas.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, bawaan `balanced`): `strict` berarti tanya untuk setiap penambahan satu per satu, `balanced` berarti tanya sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang terdaftar dengan jelas — apa pun di luar paket yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar tetap: bawaannya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` menimpa bawaan tersebut.

### Desain stateless dan cold start

- Handler bersifat stateless: tidak ada sesi di memori, tidak ada status disk lokal di antara invocation (`/tmp` adalah scratch, bukan penyimpanan). Status berada di database/object store.
- Inisialisasi klien yang mahal (pool DB, klien HTTP, klien SDK) sekali di luar handler agar invocation hangat memakai ulangnya; jangan pernah membangunnya ulang per permintaan.
- Cold start JVM itu nyata: jaga dependensi tetap ramping, hindari framework berat kecuali dipilih (native Micronaut/Quarkus atau SnapStart adalah mitigasi standar), dan ukur latensi cold vs warm — laporkan keduanya.
- Provisioned concurrency / instance minimum menyembunyikan cold start dengan biaya idle; itu adalah keputusan pengeluaran bagi pengguna, jangan pernah menjadi bawaan diam-diam.
- Hormati batasan platform secara eksplisit: timeout eksekusi, memori (CPU berskala dengannya), ukuran payload, ukuran `/tmp`. Tetapkan timeout dan memori dengan sengaja per fungsi, bukan bawaan platform.
- Satu fungsi, satu pekerjaan: handler kecil per rute/tipe peristiwa mengalahkan satu fungsi monolit yang merutekan segalanya — kecuali adapter framework (http4k/Spring Cloud Function) dipilih dengan sadar.

### Peristiwa, idempotensi, dan kesalahan

- Sumber peristiwa (HTTP, antrean, jadwal, trigger penyimpanan, stream) dideklarasikan dalam kode infrastruktur, dengan filter trigger yang tepat — jangan pernah "trigger pada segalanya, filter di kode".
- Setiap handler bersifat idempoten: antrean dan retry mengirim setidaknya sekali. Gunakan kunci idempotensi / penulisan bersyarat agar peristiwa yang dikirim ulang tidak menagih dua kali, mengirim dua kali, atau menyisipkan dua kali.
- Kegagalan batch parsial dilaporkan per record (mis. SQS `batchItemFailures`); satu record beracun tidak boleh mengulang seluruh batch selamanya.
- Dead-letter queue dikonfigurasi untuk trigger async, dengan alarm pada kedalaman DLQ. Peristiwa yang dibuang diam-diam adalah kehilangan data.
- Kesalahan mengembalikan status HTTP yang benar untuk trigger HTTP; stack trace masuk ke log, jangan pernah ke klien. Rahasia berasal dari secret manager/environment platform, jangan pernah dari kode atau literal IaC.
- IAM dengan hak istimewa terkecil per fungsi: setiap fungsi hanya mendapatkan izin yang dibutuhkan pekerjaannya, jangan pernah role admin bersama.

### Pengujian lokal dan infrastructure as code

- Logika bisnis berada di class Kotlin polos yang diuji dengan tes unit dan fake; handler adalah adapter tipis yang mengurai peristiwa dan memanggil logika.
- Emulasi lokal (SAM local, functions-framework, Testcontainers untuk dependensi) memverifikasi wiring; itu tidak menggantikan smoke test yang di-deploy di environment staging.
- Semua infrastruktur adalah kode (Terraform/SAM/CDK/Serverless Framework) di repo; resource yang diklik di konsol tidak ada sejauh yang diketahui tim.
- Environment (dev/staging/prod) adalah stack/akun terpisah dengan data terpisah; tidak ada pengujian terhadap tabel produksi.
- Deploy diotomatiskan dari CI dengan versi artefak yang tercatat; rollback adalah deploy ulang artefak sebelumnya, dilatih sekali.

### Pagar biaya

- Alarm penagihan dan anggaran ditetapkan sebelum peluncuran, dengan pemilik yang disebutkan; loop retry atau rekursi yang lepas kendali harus memanggil manusia, bukan kartu kredit.
- Batas reserved concurrency melindungi sistem downstream dan tagihan dari lonjakan lalu lintas dan trigger rekursif.
- Retensi log ditetapkan secara eksplisit (bawaan platform bisa "selamanya" dan ditagih); volume log adalah bagian dari biaya.
- Perkirakan biaya pada lalu lintas yang diharapkan dan 10x sebelum memilih serverless daripada server kecil yang selalu menyala — pada volume tinggi yang stabil, serverless bisa menjadi opsi yang mahal. Sampaikan hal itu.

## Contoh

```kotlin
// SALAH: klien dibangun ulang per invocation, status di memori, tidak idempoten
class ChargeHandler : RequestHandler<Map<String, Any>, String> {
    private val processed = mutableSetOf<String>() // hilang saat cold start
    override fun handleRequest(event: Map<String, Any>, ctx: Context): String {
        val db = Database.connect(System.getenv("DB_URL")) // pool baru setiap panggilan
        val orderId = event["orderId"] as String
        if (orderId in processed) return "duplicate"
        chargeCard(orderId) // pengiriman ulang setelah cold start menagih dua kali
        processed += orderId
        return "ok"
    }
}

// BENAR: klien diinisialisasi sekali, idempotensi di database, handler tipis
class ChargeHandler : RequestHandler<ChargeEvent, ChargeResult> {
    override fun handleRequest(event: ChargeEvent, ctx: Context): ChargeResult =
        service.charge(event.orderId, event.idempotencyKey)

    companion object {
        // Dibangun sekali per environment eksekusi, dipakai ulang oleh invocation hangat
        private val service = ChargeService(
            repository = DynamoChargeRepository(table = System.getenv("TABLE")),
            payments = PaymentClient(),
        )
    }
}

class ChargeService(
    private val repository: ChargeRepository,
    private val payments: PaymentClient,
) {
    fun charge(orderId: String, idempotencyKey: String): ChargeResult {
        // Penulisan bersyarat: hanya pengiriman pertama yang menang, retry adalah no-op
        if (!repository.claim(idempotencyKey, orderId)) return ChargeResult.Duplicate
        payments.charge(orderId)
        return ChargeResult.Charged
    }
}
```

## Checklist

- [ ] Handler bersifat stateless; klien mahal diinisialisasi sekali di luar handler; latensi cold vs warm diukur.
- [ ] Timeout/memori ditetapkan dengan sengaja; batasan platform dihormati; provisioned concurrency hanya jika pengguna memilih membayarnya.
- [ ] Setiap handler idempoten di bawah pengiriman setidaknya sekali; kegagalan batch parsial dan DLQ dikonfigurasi dengan alarm.
- [ ] IAM dengan hak istimewa terkecil per fungsi; rahasia dari secret manager, jangan pernah dari kode atau literal IaC.
- [ ] Logika di class polos dengan tes unit; emulasi lokal ditambah smoke test staging yang di-deploy.
- [ ] Semua infrastruktur adalah kode di repo; environment terpisah; deploy CI dengan rollback yang dilatih.
- [ ] Alarm penagihan, batas concurrency, dan retensi log ditetapkan; biaya diperkirakan pada lalu lintas yang diharapkan dan 10x.
- [ ] Pilihan adalah pilihan pengguna: pola proyek yang sudah ada, konfigurasi yang tercatat di `.nyawit-skill/config.md`, atau ditanyakan, diputuskan, dan dicatat — bukan diputuskan secara sepihak.
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu dan menerima persetujuan.
