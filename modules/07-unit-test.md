# 07 — Unit Test

Unit test membuktikan logika benar dan menjaga perubahan berikutnya tidak merusak yang sudah jalan. Modul ini mengatur pola, penamaan, dan batas cakupan test yang masuk akal untuk produk profesional.

## Aturan

### Pola dan penamaan

- Susun setiap test dalam tiga tahap jelas: **Arrange–Act–Assert** atau **Given–When–Then**. Pisahkan tahap dengan baris kosong atau komentar singkat.
- Satu test menguji satu perilaku. Jika nama test membutuhkan kata "dan", pecah menjadi dua test.
- Beri nama test deskriptif yang menjelaskan perilaku, bukan nama fungsi. Gunakan backtick: `` `login gagal menampilkan pesan error` ``.
- Nama test harus tetap terbaca sebagai kalimat spesifikasi saat test gagal di CI.
- Test harus deterministik: hasil sama setiap dijalankan, tanpa bergantung pada waktu nyata, jaringan, urutan test, atau data acak tanpa seed.

### Fake vs mock

- **Utamakan fake**: implementasi sederhana dari interface yang berperilaku seperti aslinya (mis. `FakeUserRepository` dengan `MutableStateFlow`). Fake lebih tahan terhadap refactor.
- Gunakan mock (MockK) hanya untuk memverifikasi interaksi yang memang penting, misalnya memastikan event analytics terkirim.
- Jangan memock kelas yang sedang ditest, dan jangan memock value object/data class.
- Jangan memock semua hal sampai test hanya menguji mock-nya sendiri. Jika setup mock lebih panjang dari test-nya, buat fake.
- Interface yang ditest harus mudah dibuatkan fake: kecil, satu tanggung jawab, tanpa dependensi platform.

### Coroutine dan Flow

- Test fungsi `suspend` dengan `runTest` dari `kotlinx-coroutines-test`, bukan `runBlocking`.
- Gunakan `StandardTestDispatcher` atau `UnconfinedTestDispatcher` secara sadar: `StandardTestDispatcher` untuk mengontrol waktu virtual, `UnconfinedTestDispatcher` untuk eksekusi langsung.
- Inject dispatcher ke kelas yang ditest (mis. `CoroutineDispatcher` sebagai parameter), jangan hardcode `Dispatchers.IO` di dalam logika.
- Test `StateFlow`/`Flow` dengan **Turbine** (`app.cash.turbine`): `flow.test { awaitItem() ... }`, dan selalu akhiri dengan `cancelAndIgnoreRemainingEvents()` bila perlu.
- Manfaatkan waktu virtual `runTest` untuk `delay`: test tidak boleh benar-benar tidur berdetik-detik.

### Test ViewModel

- Test transisi state: state awal → loading → sukses/error. Assert seluruh state, bukan hanya satu field.
- Test event sekali jalan (navigasi, snackbar) terpisah dari state.
- ViewModel ditest tanpa UI: panggil fungsi publiknya, amati `StateFlow`-nya dengan Turbine.
- Gunakan fake repository yang bisa diatur hasilnya (sukses, error, kosong) untuk setiap skenario.

### Apa yang wajib dan tidak wajib ditest

- **Wajib ditest**: logika bisnis, perhitungan, validasi, transisi state ViewModel, pemetaan data (mapper), dan **error path** (gagal jaringan, data kosong, input tidak valid).
- **Wajib ditest**: setiap bug yang diperbaiki harus punya test regresi yang gagal sebelum perbaikan dan lulus sesudahnya.
- **Tidak wajib ditest**: getter/setter sepele, data class murni, kode hasil generate, dan detail implementasi library pihak ketiga.
- UI Compose ditest seperlunya dengan Compose UI Test untuk alur kritis; jangan mengejar cakupan UI 100%.
- Target cakupan yang masuk akal: logika inti (domain/ViewModel) di atas 80%, project keseluruhan tidak perlu dipaksa 100%. Cakupan adalah alat bantu, bukan tujuan.
- Test yang flaky (kadang lulus kadang gagal) harus diperbaiki atau dihapus segera; test flaky menghancurkan kepercayaan pada seluruh suite.

### Kebersihan test

- Setiap test berdiri sendiri: tidak berbagi state mutable antar-test.
- Data test dibuat di dalam test atau factory kecil, bukan file raksasa yang dipakai semua test.
- Assert pesan kegagalan harus jelas. Gunakan assertion library yang terbaca (JUnit assert, Truth, atau Kotest assertions) secara konsisten.
- Jalankan test di CI pada setiap push/PR. Test yang tidak dijalankan otomatis akan membusuk.

## Contoh

```kotlin
// SALAH: nama tidak jelas, mock berlebihan, tanpa struktur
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
fun `login gagal menampilkan pesan error`() = runTest {
    // Arrange
    val repository = FakeAuthRepository().apply {
        loginResult = Result.failure(IOException("jaringan putus"))
    }
    val viewModel = LoginViewModel(repository)

    // Act & Assert
    viewModel.state.test {
        assertEquals(LoginState.Idle, awaitItem())
        viewModel.login("a@b.com", "rahasia")
        assertEquals(LoginState.Loading, awaitItem())
        val error = awaitItem() as LoginState.Error
        assertEquals("jaringan putus", error.message)
        cancelAndIgnoreRemainingEvents()
    }
}
```

```kotlin
// BENAR: fake sederhana yang berperilaku seperti aslinya
class FakeAuthRepository : AuthRepository {
    var loginResult: Result<User> = Result.success(User(id = "1", name = "Uji"))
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

// BENAR: runTest dengan waktu virtual, delay tidak menunggu nyata
@Test
fun `retry berhasil pada percobaan kedua`() = runTest {
    val result = fetchWithRetry() // di dalamnya ada delay(1_000)
    assertEquals("ok", result)
}
```

## Checklist

- [ ] Setiap test mengikuti Arrange–Act–Assert / Given–When–Then dan menguji satu perilaku.
- [ ] Nama test deskriptif sebagai kalimat spesifikasi.
- [ ] Fake diutamakan; mock hanya untuk verifikasi interaksi penting.
- [ ] Coroutine ditest dengan `runTest` dan test dispatcher; dispatcher di-inject, tidak di-hardcode.
- [ ] `StateFlow` ViewModel ditest dengan Turbine, termasuk transisi loading dan error.
- [ ] Logika, validasi, mapper, dan error path tertest; bug fix disertai test regresi.
- [ ] Tidak ada test flaky; test deterministik tanpa jaringan dan waktu nyata.
- [ ] Cakupan logika inti di atas 80% tanpa memaksa 100% di seluruh project.
- [ ] Test berjalan otomatis di CI pada setiap push/PR.
