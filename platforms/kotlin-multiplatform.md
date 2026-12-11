# Platform — Kotlin Multiplatform (KMP)

KMP shares business logic across platforms without forcing a shared UI. This module governs the boundaries of shared code, expect/actual, and the choice of multiplatform libraries.

## Rules

### User choice

The shared-vs-native UI and database is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already uses an approach, follow it. Never migrate without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `shared-ui: yes|no` and/or `database: sqldelight|room`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Shared UI** (`shared-ui: yes`) | Small teams wanting one UI codebase (e.g. Compose Multiplatform) | Less duplicated UI; platform look-and-feel needs deliberate adaptation |
| **Native UI per platform** (`shared-ui: no`) | Apps where native feel is a priority | Best platform experience; UI is written more than once |
| **SQLDelight** | Shared database code across targets | Type-safe SQL generated for multiplatform; SQL-first workflow to learn |
| **Room (KMP)** | Teams already invested in Room/AndroidX | Familiar Room APIs; multiplatform support and setup must be verified per target |

Default if the user delegates the decision: share logic always; ask about shared UI rather than assuming, and use SQLDelight for a shared database.

### Ask before adding

- Before adding targets (iOS, desktop, or web), shared modules, or new expect/actual surface, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing or reusing what already exists — and the cost (new dependencies, maintenance, runtime or migration impact, lock-in, and money where relevant).
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Shared code boundaries

- Put in `commonMain`: business logic, domain models, repositories, use cases, validation, and state management. This is what is most valuable to share.
- Put in platform source sets (`androidMain`, `iosMain`, `desktopMain`, `wasmJsMain`): anything that touches platform APIs — file system, notifications, permissions, sensors, secure storage.
- **Share logic; do not force a shared UI.** The UI may differ per platform so it feels native; when using Compose Multiplatform, still adapt navigation and interaction patterns per platform.
- `commonMain` code must not import platform APIs (e.g. `android.*`, `java.io.File`). If needed, create an abstraction.
- The source set structure follows the target hierarchy; use intermediate source sets (`appleMain`, `jvmMain`) for code shared by a subset of platforms.

### expect/actual

- Use `expect`/`actual` only for platform capabilities whose implementations genuinely differ (e.g. `expect fun platformName(): String`, key-value storage, UUID).
- Prefer interfaces + dependency injection over expect/actual when behavior can be injected; interfaces are easier to test with fakes.
- Every `expect` must have an `actual` in all targets; a new target must not be left behind until the build has been red for a long time.
- Keep the expect surface as small as possible. The larger it is, the harder it is to maintain.

### Multiplatform libraries

- Networking: **Ktor client** with a per-platform engine (OkHttp on Android, Darwin on iOS, CIO/JVM on desktop).
- Serialization: **kotlinx.serialization** on all targets.
- Local database: **SQLDelight** or **Room KMP**; pick one and be consistent.
- DI: **Koin** for multiplatform. Logging: **Kermit**. Date/time: **kotlinx-datetime**. Simple settings: **multiplatform-settings**.
- Avoid JVM-only libraries in `commonMain` (e.g. Gson, Retrofit, `java.time`). Check target support before adding a dependency.
- All versions are managed in the version catalog, including the KMP and Compose Multiplatform plugins.

### Targets and testing

- Declare targets explicitly in `build.gradle.kts`: `androidTarget()`, `iosArm64()`, `iosSimulatorArm64()`, `jvm("desktop")`, `wasmJs()` according to real needs, not every target at once without a reason.
- Test shared logic in `commonTest` with `kotlin.test` so it runs on all targets.
- Build and test at least one non-Android target in CI so shared code does not silently depend on Android.
- For iOS, produce an XCFramework and integrate it via Swift Package Manager/CocoaPods in a documented way.
- Watch out for Kotlin/Native threading and memory differences: avoid mutable global state shared across threads without synchronization.

### Architecture

- The domain layer knows nothing about any platform; the data layer hides its sources (network/database) behind repository interfaces.
- A shared ViewModel/presenter may be used when a library supports it (e.g. lifecycle-viewmodel KMP), but the UI lifecycle remains a platform concern.
- Platform errors are translated into domain errors at the repository boundary, not leaked into the shared UI.

## Examples

```kotlin
// WRONG: Android API leaking into commonMain
// commonMain
import android.content.Context
class Settings(private val context: Context) {
    fun save(token: String) =
        context.getSharedPreferences("app", 0).edit().putString("token", token).apply()
}

// RIGHT: interface in commonMain, per-platform implementation via DI
// commonMain
interface TokenStorage {
    fun save(token: String)
    fun read(): String?
}

// androidMain
class AndroidTokenStorage(context: Context) : TokenStorage {
    private val prefs = context.getSharedPreferences("app", Context.MODE_PRIVATE)
    override fun save(token: String) = prefs.edit().putString("token", token).apply()
    override fun read(): String? = prefs.getString("token", null)
}
```

```kotlin
// RIGHT: small expect/actual for a platform capability
// commonMain
expect fun randomUuid(): String

// androidMain / desktopMain (JVM)
actual fun randomUuid(): String = java.util.UUID.randomUUID().toString()

// iosMain
actual fun randomUuid(): String = platform.Foundation.NSUUID().UUIDString
```

```kotlin
// RIGHT: targets declared explicitly according to need
kotlin {
    androidTarget()
    iosArm64()
    iosSimulatorArm64()
    jvm("desktop")

    sourceSets {
        commonMain.dependencies {
            implementation(libs.ktor.client.core)
            implementation(libs.kotlinx.serialization.json)
            implementation(libs.koin.core)
            implementation(libs.kermit)
        }
        androidMain.dependencies {
            implementation(libs.ktor.client.okhttp)
        }
        iosMain.dependencies {
            implementation(libs.ktor.client.darwin)
        }
    }
}
```

## Checklist

- [ ] `commonMain` contains only shared logic, free of platform API imports.
- [ ] The UI is not forced to be identical; platform differences are respected.
- [ ] expect/actual is small and complete on all targets; interface + DI is preferred.
- [ ] Multiplatform libraries: Ktor client, kotlinx.serialization, SQLDelight/Room KMP, Koin, Kermit.
- [ ] No JVM-only libraries in shared code.
- [ ] Targets are declared explicitly according to real needs.
- [ ] Logic is tested in `commonTest`; CI builds at least one non-Android target.
- [ ] Platform errors are translated into domain errors at the repository boundary.
- [ ] The choice was the user's: existing project pattern, recorded config in `.nyawit-skill/config.md`, or asked, decided, and recorded — not decided unilaterally.
- [ ] Nothing was added at this stage without asking first and receiving approval.
