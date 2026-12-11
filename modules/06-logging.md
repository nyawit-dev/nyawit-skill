# 06 — Logging

Good logging makes bugs in users' hands traceable without guesswork. This module governs the logging library per platform, log levels, and the data that must never be logged.

## Rules

### User choice

The logging library is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already uses an approach, follow it. Never migrate without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `logging: kermit|timber|slf4j|napier`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Kermit** | Kotlin Multiplatform and shared code | One API across targets; another dependency in pure Android/JVM projects |
| **Timber** | Pure Android apps | Simple and familiar on Android; Android-only |
| **SLF4J** (+ Logback) | JVM servers (Ktor, Spring) | Standard JVM ecosystem and configuration; JVM-only |
| **Napier** | Kotlin Multiplatform projects preferring its API | Lightweight multiplatform logging; smaller ecosystem than Kermit |

Default if the user delegates the decision: Kermit for multiplatform/shared code, SLF4J for JVM servers, Timber for pure Android.

### Ask before adding

- Before adding a logging library, log aggregation or crash-reporting service, or a new log destination, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing or reusing what already exists — and the cost (new dependencies, maintenance, runtime or migration impact, lock-in, and money where relevant).
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Choose the library by platform

- Use **Kermit** (`co.touchlab:kermit`) for Kotlin Multiplatform and shared code. One API for Android, iOS, desktop, and web.
- Use **SLF4J + Logback** for JVM servers (Ktor, Spring). Code depends only on the SLF4J API, not its implementation.
- Use **Timber** only for pure Android apps that share no code. In a KMP project, use Kermit for consistency.
- Never use `println` for logging in production code. `println` has no levels, cannot be turned off, and pollutes output.
- Do not build your own logging abstraction. The libraries above are sufficient and widely known.

### Log levels and when to use them

- **Verbose/Trace** — very fine detail for tracing flow step by step. Local debugging only, never enabled in a release.
- **Debug** — development information: variable values, entry/exit of important functions, query results. Off in a release.
- **Info** — important normal events: app start, successful login, job completion, server receiving configuration. On in a release, kept sparing.
- **Warn** — abnormal conditions where the app can still run: network retries, empty cache, configuration falling back to defaults, deprecated API use.
- **Error** — an operation failed and needs attention: unhandled exception, failed data save, failed payment. Always include the exception.
- If unsure between debug and info, choose debug. Noisy release logs are as bad as no logs.
- One important event deserves one log line. Do not log the same event at three layers.

### Absolute prohibition: sensitive data

- **Never log passwords**, in any form, including hashed ones.
- **Never log tokens**: access tokens, refresh tokens, API keys, session cookies, `Authorization` headers.
- **Do not log users' personal data**: email, phone number, address, NIK, card numbers, private message content.
- **Do not log entire request/response bodies** in a release. Bodies can contain the sensitive data above.
- If correlation is needed, log non-sensitive IDs (e.g. `userId`, `orderId`, `requestId`), not the data itself.
- Assume logs will be read by others and stored for a long time. Write only what is safe for anyone on the team to read.

### Useful log content

- Every error log must include the exception so the stack trace is recorded, not just `e.message`.
- Provide context: which operation, the related ID, and relevant key values. "Failed" alone is useless.
- Use a tag/logger name per class or per feature, not one global tag for everything.
- Write messages in one consistent language per project (Indonesian or English, pick one).
- For servers, use structured logging (key-value/JSON) where possible so logs are easy to search and filter.
- Include a `requestId`/correlation ID in server logs so one request can be traced from start to finish.
- Do not log inside hot loops without limits; logs can flood the disk and slow the app down.

### Release configuration

- Turn off verbose and debug levels in release builds. On Android, plant a Timber/Kermit tree that only forwards info and above when `BuildConfig.DEBUG` is false.
- On servers, set the level through configuration/environment, not hardcoding. Production default: `INFO`.
- Make sure error logs actually reach a monitored place (file, journald, or an aggregation service), not the void.
- Set up log file rotation and retention on servers so the disk does not fill up.

## Examples

```kotlin
// WRONG: println, no level, leaks the token
fun login(email: String, password: String) {
    println("login $email password=$password")
    val token = api.login(email, password)
    println("token=$token")
}

// RIGHT: Kermit, correct level, no sensitive data
import co.touchlab.kermit.Logger

class AuthRepository(private val api: AuthApi) {
    private val log = Logger.withTag("AuthRepository")

    suspend fun login(email: String, password: String): Result<User> {
        log.d { "Starting login" }
        return runCatching { api.login(email, password) }
            .onSuccess { user -> log.i { "Login succeeded userId=${user.id}" } }
            .onFailure { e -> log.e(e) { "Login failed" } }
    }
}
```

```kotlin
// WRONG: error without exception, without context
try {
    repository.save(order)
} catch (e: Exception) {
    Timber.e("save failed")
}

// RIGHT: exception and context are recorded
try {
    repository.save(order)
} catch (e: Exception) {
    Timber.e(e, "Failed to save order orderId=%s item=%d", order.id, order.items.size)
    throw e
}
```

```kotlin
// RIGHT: SLF4J on the server, placeholders instead of string concatenation
import org.slf4j.LoggerFactory

class OrderService {
    private val log = LoggerFactory.getLogger(OrderService::class.java)

    fun process(orderId: String) {
        log.info("Processing order orderId={}", orderId)
        log.debug("Order detail orderId={} status={}", orderId, "new")
    }
}
```

```kotlin
// RIGHT: turn off debug logs in an Android release (Timber)
class App : Application() {
    override fun onCreate() {
        super.onCreate()
        if (BuildConfig.DEBUG) {
            Timber.plant(Timber.DebugTree())
        } else {
            Timber.plant(CrashReportingTree()) // warn/error only
        }
    }
}
```

## Checklist

- [ ] No `println` for logging in production code.
- [ ] Library matches the platform: Kermit (KMP), SLF4J/Logback (JVM server), Timber (pure Android).
- [ ] Log levels are correct: debug for development, info kept sparing, warn for anomalies, error for failures.
- [ ] No passwords, tokens, API keys, or personal data in any log.
- [ ] Every error log includes the exception and context (operation + related ID).
- [ ] Tag/logger per class or feature, not one global tag.
- [ ] Verbose/debug logs are off in release builds; server level is set through configuration.
- [ ] Release error logs reach a monitored place, with rotation/retention on servers.
- [ ] The choice was the user's: existing project pattern, recorded config in `.nyawit-skill/config.md`, or asked, decided, and recorded — not decided unilaterally.
- [ ] Nothing was added at this stage without asking first and receiving approval.
