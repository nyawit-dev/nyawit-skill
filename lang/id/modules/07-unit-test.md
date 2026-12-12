# 07 — Unit Test

Unit test membuktikan logika sudah benar dan menjaga perubahan berikutnya agar tidak merusak yang sudah bekerja. Modul ini mengatur pola, penamaan, dan cakupan pengujian yang masuk akal untuk produk profesional.

## Aturan

### Pilihan pengguna

Framework pengujian dan gaya test double adalah **pilihan pengguna**, bukan keputusan sepihak AI:

1. **Periksa proyek terlebih dahulu.** Jika proyek sudah menggunakan suatu pendekatan, ikuti pendekatan tersebut. Jangan pernah bermigrasi tanpa permintaan eksplisit dari pengguna.
2. **Periksa pilihan yang tercatat.** Jika `.nyawit-skill/config.md` berisi `testing: junit|kotest` dan/atau `test-doubles: fake|mockk|mockito`, ikuti pilihan itu tanpa bertanya lagi.
3. **Tanya pengguna.** Jika keduanya tidak ada, tawarkan pilihan di bawah ini beserta komprominya, tunggu keputusan pengguna, lalu catat keputusan tersebut di `.nyawit-skill/config.md` agar tugas berikutnya tidak bertanya lagi.

| Pilihan | Paling cocok untuk | Kompromi |
|---|---|---|
| **JUnit** | Sebagian besar proyek Kotlin/Android/JVM | Tooling dan contoh di mana-mana; lebih banyak boilerplate daripada Kotest |
| **Kotest** | Tim yang menginginkan spec ekspresif dan property testing | Matcher/gaya spec yang kaya; kurva belajar dan penyiapan tambahan |
| **Fake** test double | Repository, gateway, dan kolaborator yang memiliki state | Tahan terhadap refactor dan berperilaku seperti aslinya; lebih banyak kode yang dipelihara |
| **MockK** | Memverifikasi interaksi dalam kode Kotlin | Mocking yang idiomatis untuk Kotlin; rapuh jika digunakan berlebihan |
| **Mockito** | Proyek JVM yang sudah terstandar pada Mockito | Ekosistem Java yang matang; kurang alami dengan final class/coroutine Kotlin |

Default jika pengguna menyerahkan keputusan: JUnit dengan fake, menggunakan MockK hanya untuk memverifikasi interaksi yang benar-benar penting.

### Tanya sebelum menambahkan

- Sebelum menambahkan framework atau pustaka pengujian, atau tooling snapshot/golden testing, berhenti dan tanya pengguna terlebih dahulu. Sebutkan secara persis apa yang akan ditambahkan, mengapa hal itu dibutuhkan sekarang, alternatifnya — termasuk tidak menambahkan apa pun atau menggunakan kembali yang sudah ada — dan biayanya (dependensi baru, pemeliharaan, dampak runtime atau migrasi, ketergantungan pada vendor, dan biaya uang bila relevan).
- Tunggu persetujuan eksplisit sebelum menambahkannya. Persetujuan atas tugas yang lebih besar bukanlah persetujuan untuk penambahan yang tidak disebutkan; jika pengguna menolak, lanjutkan tanpa penambahan tersebut atau laporkan keterbatasan yang timbul secara jelas.
- Hormati pilihan `strictness` di `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` berarti tanyakan setiap penambahan satu per satu, `balanced` berarti tanyakan sebelum setiap penambahan atau kelompok yang koheren, dan `flexible` berarti satu persetujuan dapat mencakup paket yang disebutkan dengan jelas — apa pun di luar paket yang disetujui itu tetap harus ditanyakan terlebih dahulu.
- Modul ini dinamis, bukan standar yang kaku: default-nya hanya rekomendasi. Pilihan pengguna yang tercatat dan aturan di `.nyawit-skill/custom/` mengesampingkan default tersebut.

### Pola dan penamaan

- Susun setiap test dalam tiga tahap yang jelas: **Arrange–Act–Assert** atau **Given–When–Then**. Pisahkan tahap dengan baris kosong atau komentar singkat.
- Satu test menguji satu perilaku. Jika nama test membutuhkan kata "dan", pisahkan menjadi dua test.
- Beri test nama deskriptif yang menjelaskan perilaku, bukan nama fungsi. Gunakan backtick: `` `failed login shows an error message` ``.
- Nama test harus tetap terbaca sebagai kalimat spesifikasi ketika test gagal di CI.
- Test harus deterministik: hasil yang sama pada setiap eksekusi, tanpa bergantung pada waktu nyata, jaringan, urutan test, atau data acak tanpa seed.

### Fake vs mock

- **Utamakan fake**: implementasi sederhana dari interface yang berperilaku seperti aslinya (mis. `FakeUserRepository` dengan `MutableStateFlow`). Fake lebih tahan terhadap refactor.
- Gunakan mock (MockK) hanya untuk memverifikasi interaksi yang benar-benar penting, seperti memastikan event analytics terkirim.
- Jangan me-mock kelas yang sedang diuji, dan jangan me-mock value object/data class.
- Jangan me-mock semuanya sampai test hanya menguji mock-nya sendiri. Jika penyiapan mock lebih panjang daripada test-nya, buatlah fake.
- Interface yang diuji harus mudah dibuatkan fake: kecil, satu tanggung jawab, tanpa dependensi platform.

### Coroutine dan Flow

- Uji fungsi `suspend` dengan `runTest` dari `kotlinx-coroutines-test`, bukan `runBlocking`.
- Gunakan `StandardTestDispatcher` atau `UnconfinedTestDispatcher` secara sadar: `StandardTestDispatcher` untuk mengontrol waktu virtual, `UnconfinedTestDispatcher` untuk eksekusi segera.
- Suntikkan dispatcher ke kelas yang diuji (mis. `CoroutineDispatcher` sebagai parameter); jangan meng-hardcode `Dispatchers.IO` di dalam logika.
- Uji `StateFlow`/`Flow` dengan **Turbine** (`app.cash.turbine`): `flow.test { awaitItem() ... }`, dan selalu akhiri dengan `cancelAndIgnoreRemainingEvents()` bila diperlukan.
- Gunakan waktu virtual `runTest` untuk `delay`: test tidak boleh benar-benar tidur selama beberapa detik.

### Menguji ViewModel

- Uji transisi state: state awal → loading → sukses/error. Periksa keseluruhan state, bukan hanya satu field.
- Uji event one-shot (navigasi, snackbar) secara terpisah dari state.
- Uji ViewModel tanpa UI: panggil fungsi publiknya, amati `StateFlow`-nya dengan Turbine.
- Gunakan fake repository yang hasilnya dapat dikonfigurasi (sukses, error, kosong) untuk setiap skenario.

### Yang harus dan tidak perlu diuji

- **Harus diuji**: logika bisnis, perhitungan, validasi, transisi state ViewModel, pemetaan data (mapper), dan **jalur error** (kegagalan jaringan, data kosong, input tidak valid).
- **Harus diuji**: setiap bug yang diperbaiki harus memiliki regression test yang gagal sebelum perbaikan dan lulus sesudahnya.
- **Tidak perlu diuji**: getter/setter trivial, data class murni, kode hasil generate, dan detail implementasi pustaka pihak ketiga.
- Uji UI Compose seperlunya dengan Compose UI Test untuk alur kritis; jangan mengejar cakupan UI 100%.
- Target cakupan yang masuk akal: logika inti (domain/ViewModel) di atas 80%; keseluruhan proyek tidak perlu dipaksa 100%. Cakupan adalah alat, bukan tujuan.
- Test yang flaky (kadang lulus, kadang gagal) harus segera diperbaiki atau dihapus; test flaky menghancurkan kepercayaan terhadap seluruh suite.

### Kebersihan test

- Setiap test berdiri sendiri: tidak ada state mutable yang dibagikan antar-test.
- Data test dibuat di dalam test atau factory kecil, bukan file raksasa yang dipakai semua test.
- Pesan kegagalan harus jelas. Gunakan pustaka assertion yang mudah dibaca (JUnit assert, Truth, atau assertion Kotest) secara konsisten.
- Jalankan test di CI pada setiap push/PR. Test yang tidak berjalan otomatis akan membusuk.

## Contoh

```kotlin
// SALAH: nama tidak jelas, mocking berlebihan, tanpa struktur
@Test
fun testLogin() {
    val repo = mockk<AuthRepository>()
    coEvery { repo.login(any(), any()) } returns Result.failure(Exception())
    val vm = LoginViewModel(repo)
    vm.login("a@b.com", "x")
    assertTrue(vm.state.value is LoginState.Error)
}

// BENAR: nama deskriptif, fake, Arrange-Act-Assert, Turbine
@Test
fun `failed login shows an error message`() = runTest {
    // Arrange
    val repository = FakeAuthRepository().apply {
        loginResult = Result.failure(IOException("network disconnected"))
    }
    val viewModel = LoginViewModel(repository)

    // Act & Assert
    viewModel.state.test {
        assertEquals(LoginState.Idle, awaitItem())
        viewModel.login("a@b.com", "secret")
        assertEquals(LoginState.Loading, awaitItem())
        val error = awaitItem() as LoginState.Error
        assertEquals("network disconnected", error.message)
        cancelAndIgnoreRemainingEvents()
    }
}
```

```kotlin
// BENAR: fake sederhana yang berperilaku seperti aslinya
class FakeAuthRepository : AuthRepository {
    var loginResult: Result<User> = Result.success(User(id = "1", name = "Test"))
    var loginCallCount = 0
        private set

    override suspend fun login(email: String, password: String): Result<User> {
        loginCallCount++
        return loginResult
    }
}
```

```kotlin
// SALAH: runBlocking dan tidur sungguhan
@Test
fun testDelay() {
    runBlocking {
        val result = withTimeout(5_000) { fetchWithRetry() }
        assertNotNull(result)
    }
}

// BENAR: runTest dengan waktu virtual, delay tidak benar-benar menunggu
@Test
fun `retry succeeds on the second attempt`() = runTest {
    val result = fetchWithRetry() // berisi delay(1_000) di dalamnya
    assertEquals("ok", result)
}
```

## Checklist

- [ ] Setiap test mengikuti Arrange–Act–Assert / Given–When–Then dan menguji satu perilaku.
- [ ] Nama test adalah kalimat spesifikasi yang deskriptif.
- [ ] Fake diutamakan; mock hanya untuk memverifikasi interaksi penting.
- [ ] Coroutine diuji dengan `runTest` dan test dispatcher; dispatcher disuntikkan, bukan di-hardcode.
- [ ] `StateFlow` ViewModel diuji dengan Turbine, termasuk transisi loading dan error.
- [ ] Logika, validasi, mapper, dan jalur error diuji; perbaikan bug disertai regression test.
- [ ] Tidak ada test flaky; test deterministik tanpa jaringan atau waktu nyata.
- [ ] Cakupan logika inti di atas 80% tanpa memaksa 100% di seluruh proyek.
- [ ] Test berjalan otomatis di CI pada setiap push/PR.
- [ ] Pilihan adalah milik pengguna: pola proyek yang ada, konfigurasi tercatat di `.nyawit-skill/config.md`, atau ditanyakan, diputuskan, dan dicatat — bukan diputuskan sepihak.
- [ ] Tidak ada yang ditambahkan pada tahap ini tanpa bertanya terlebih dahulu dan menerima persetujuan.
