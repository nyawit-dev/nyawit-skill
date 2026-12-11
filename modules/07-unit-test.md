# 07 — Unit Test

Unit tests prove the logic is correct and guard later changes from breaking what already works. This module governs patterns, naming, and a sensible coverage scope for a professional product.

## Rules

### User choice

The test framework and test-double style is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already uses an approach, follow it. Never migrate without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `testing: junit|kotest` and/or `test-doubles: fake|mockk|mockito`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **JUnit** | Most Kotlin/Android/JVM projects | Ubiquitous tooling and examples; more boilerplate than Kotest |
| **Kotest** | Teams wanting expressive specs and property testing | Rich matchers/spec styles; extra learning curve and setup |
| **Fake** test doubles | Repositories, gateways, and stateful collaborators | Survives refactors and behaves like the real thing; more code to maintain |
| **MockK** | Verifying interactions in Kotlin code | Kotlin-idiomatic mocking; brittle if overused |
| **Mockito** | JVM projects already standardized on Mockito | Mature Java ecosystem; less natural with Kotlin final classes/coroutines |

Default if the user delegates the decision: JUnit with fakes, using MockK only to verify interactions that genuinely matter.

### Ask before adding

- Before adding test frameworks or libraries, or snapshot/golden testing tooling, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing or reusing what already exists — and the cost (new dependencies, maintenance, runtime or migration impact, lock-in, and money where relevant).
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Pattern and naming

- Structure every test in three clear stages: **Arrange–Act–Assert** or **Given–When–Then**. Separate stages with a blank line or a short comment.
- One test tests one behavior. If the test name needs the word "and", split it into two tests.
- Give tests descriptive names that explain the behavior, not the function name. Use backticks: `` `failed login shows an error message` ``.
- Test names must still read as specification sentences when a test fails in CI.
- Tests must be deterministic: the same result on every run, with no dependence on real time, network, test order, or unseeded random data.

### Fake vs mock

- **Prefer fakes**: a simple implementation of the interface that behaves like the real thing (e.g. `FakeUserRepository` with a `MutableStateFlow`). Fakes survive refactors better.
- Use mocks (MockK) only to verify interactions that genuinely matter, such as making sure an analytics event was sent.
- Do not mock the class under test, and do not mock value objects/data classes.
- Do not mock everything until the test only tests its own mocks. If mock setup is longer than the test, write a fake.
- Interfaces under test must be easy to fake: small, single responsibility, no platform dependencies.

### Coroutines and Flow

- Test `suspend` functions with `runTest` from `kotlinx-coroutines-test`, not `runBlocking`.
- Use `StandardTestDispatcher` or `UnconfinedTestDispatcher` deliberately: `StandardTestDispatcher` to control virtual time, `UnconfinedTestDispatcher` for immediate execution.
- Inject the dispatcher into the class under test (e.g. `CoroutineDispatcher` as a parameter); do not hardcode `Dispatchers.IO` inside logic.
- Test `StateFlow`/`Flow` with **Turbine** (`app.cash.turbine`): `flow.test { awaitItem() ... }`, and always finish with `cancelAndIgnoreRemainingEvents()` when needed.
- Use `runTest` virtual time for `delay`: tests must not actually sleep for seconds.

### Testing ViewModels

- Test state transitions: initial state → loading → success/error. Assert the whole state, not just one field.
- Test one-shot events (navigation, snackbar) separately from state.
- Test the ViewModel without UI: call its public functions, observe its `StateFlow` with Turbine.
- Use a fake repository whose result can be configured (success, error, empty) for each scenario.

### What must and need not be tested

- **Must be tested**: business logic, calculations, validation, ViewModel state transitions, data mapping (mappers), and **error paths** (network failure, empty data, invalid input).
- **Must be tested**: every fixed bug must have a regression test that fails before the fix and passes after it.
- **Need not be tested**: trivial getters/setters, pure data classes, generated code, and third-party library implementation details.
- Test Compose UI as needed with Compose UI Test for critical flows; do not chase 100% UI coverage.
- A sensible coverage target: core logic (domain/ViewModel) above 80%; the whole project need not be forced to 100%. Coverage is a tool, not a goal.
- Flaky tests (sometimes pass, sometimes fail) must be fixed or deleted immediately; flaky tests destroy trust in the whole suite.

### Test hygiene

- Every test stands alone: no shared mutable state between tests.
- Test data is created inside the test or a small factory, not a giant file shared by all tests.
- Failure messages must be clear. Use a readable assertion library (JUnit assert, Truth, or Kotest assertions) consistently.
- Run tests in CI on every push/PR. Tests that do not run automatically will rot.

## Examples

```kotlin
// WRONG: unclear name, excessive mocking, no structure
@Test
fun testLogin() {
    val repo = mockk<AuthRepository>()
    coEvery { repo.login(any(), any()) } returns Result.failure(Exception())
    val vm = LoginViewModel(repo)
    vm.login("a@b.com", "x")
    assertTrue(vm.state.value is LoginState.Error)
}

// RIGHT: descriptive name, fake, Arrange-Act-Assert, Turbine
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
// RIGHT: a simple fake that behaves like the real thing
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
// WRONG: runBlocking and real sleeping
@Test
fun testDelay() {
    runBlocking {
        val result = withTimeout(5_000) { fetchWithRetry() }
        assertNotNull(result)
    }
}

// RIGHT: runTest with virtual time, delay does not actually wait
@Test
fun `retry succeeds on the second attempt`() = runTest {
    val result = fetchWithRetry() // contains delay(1_000) inside
    assertEquals("ok", result)
}
```

## Checklist

- [ ] Every test follows Arrange–Act–Assert / Given–When–Then and tests one behavior.
- [ ] Test names are descriptive specification sentences.
- [ ] Fakes are preferred; mocks only for verifying important interactions.
- [ ] Coroutines are tested with `runTest` and a test dispatcher; the dispatcher is injected, not hardcoded.
- [ ] ViewModel `StateFlow` is tested with Turbine, including loading and error transitions.
- [ ] Logic, validation, mappers, and error paths are tested; bug fixes come with a regression test.
- [ ] No flaky tests; tests are deterministic with no network or real time.
- [ ] Core logic coverage above 80% without forcing 100% across the whole project.
- [ ] Tests run automatically in CI on every push/PR.
- [ ] The choice was the user's: existing project pattern, recorded config in `.nyawit-skill/config.md`, or asked, decided, and recorded — not decided unilaterally.
- [ ] Nothing was added at this stage without asking first and receiving approval.
