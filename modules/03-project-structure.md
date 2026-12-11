# 03 — Folder and Project Structure

This module governs project layout so it stays easy for humans and AI to navigate, and remains tidy as the project grows. A consistent structure is half of a professional product.

## Rules

### User choice

The project structure is the user's choice, not the AI's:

1. **Check the project first.** If the project already has an established structure, follow it. Never restructure or re-modularize an existing project without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` has a `project-structure: ...` line, that is the user's recorded choice — follow it without asking again.
3. **Ask the user.** For a new project with no recorded choice, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so the next task does not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **feature-first** | Apps that will grow feature by feature | Everything for one feature sits together; shared code needs a clear `core` home |
| **layer-first** | Small apps and teams used to classic MVC/MVVM layouts | Familiar and simple at first; one feature ends up scattered across distant folders |
| **multi-module** | Large apps, long build times, strict feature boundaries | Fast incremental builds, enforced boundaries; more build configuration to maintain |
| **single-module** | Small apps, prototypes, CLI tools, libraries | Simplest setup; no compile-time boundaries as the code grows |

Default recommendation if the user delegates the decision: **feature-first** in a single module, splitting into **multi-module** only when build times or team size demand it.

### Ask before adding

- Before adding new modules, packages, or top-level folders beyond what the task requires, ask the user first: state what you want to add, why the existing structure cannot hold it, the alternatives (including adding nothing and placing the code in an existing module/package), and the cost in build complexity and navigation overhead — then wait for approval.
- Before restructuring or moving existing folders/packages, ask first and show the before/after layout; restructuring churns imports and history, so it is never a silent side effect of a feature task.
- Do not create empty folders, placeholder modules, or layers "for future use" without approval; structure is added when real content needs it.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict` | `balanced` | `flexible`, default `balanced`): `strict` means ask before any addition at all, `balanced` means ask before anything beyond the task as scoped, and `flexible` means additions the user has pre-approved in `.nyawit-skill/custom/` may proceed but must still be reported.
- This module's defaults are recommendations, not standards imposed on the project: recorded user choices and rules in `.nyawit-skill/custom/` override them whenever they differ.

### General principles

- Group code **by feature** (feature-based), not by technical layer, for application projects. All files for one feature live close together.
- Inside a feature, split layers when needed: `presentation`, `domain`, `data`. Create a layer only when it has real content, not as an empty folder for the pattern's sake.
- Package names are all lowercase, no underscores, following reverse domain: `dev.nyawit.app.feature.home`.
- Gradle module names are lowercase with hyphens: `:feature:home`, `:core:network`, `:shared`.
- One module, one responsibility that can be explained in one sentence. Modules must not depend on each other circularly.
- Shared code goes in a `core`/`shared` module; features must not import other features directly. Cross-feature communication goes through interfaces in a shared module or through navigation.
- Secret configuration files (keystore, `local.properties`, tokens) are never committed. Provide a `local.properties.example` without real values.

### Android / Compose app structure

```text
app/
  src/main/java/dev/nyawit/app/
    MainActivity.kt
    NyawitApplication.kt
    navigation/          # route definitions and NavHost
    di/                  # app dependency injection modules
    feature/
      home/
        HomeScreen.kt
        HomeViewModel.kt
        HomeUiState.kt
      profile/
        ProfileScreen.kt
        ProfileViewModel.kt
        ProfileUiState.kt
    core/
      designsystem/      # theme, colors, shared UI components
      network/           # HTTP client, interceptors
      database/          # Room, DAO, entities
      model/             # shared domain models
      util/              # extensions and pure helpers
  src/test/              # unit tests, package structure mirrors src/main
  src/androidTest/       # instrumented tests
```

- For large projects, split `feature/*` and `core/*` into separate Gradle modules; for small projects, packages are enough. Do not over-modularize from day one.

### Kotlin Multiplatform (KMP) structure

```text
shared/
  src/
    commonMain/kotlin/dev/nyawit/shared/
      domain/            # models, use cases, repository interfaces
      data/              # repository implementations, DTOs, mappers
      presentation/      # shared ViewModel/state (if used)
    commonTest/kotlin/   # tests for shared logic
    androidMain/kotlin/  # actuals for Android
    iosMain/kotlin/      # actuals for iOS
    jvmMain/kotlin/      # actuals for desktop/server if present
androidApp/              # Android entry point
iosApp/                  # iOS entry point (Xcode)
desktopApp/              # Compose Desktop entry point
```

- As much logic as possible lives in `commonMain`. Use `expect`/`actual` only for capabilities that genuinely differ per platform (file system, crypto, database drivers).
- Do not put Android-specific dependencies (Context, Intent) in `commonMain`.
- Source set names follow the convention: `commonMain`, `androidMain`, `iosMain`, `jvmMain`, `jsMain`, `wasmJsMain`, and their test counterparts.

### Ktor server structure

```text
src/main/kotlin/dev/nyawit/server/
  Application.kt         # entry point and plugin installation
  plugins/               # Routing, Serialization, Security, Monitoring
  routes/                # endpoint definitions per resource
  service/               # business logic
  repository/            # data access
  model/                 # request/response DTOs and domain models
  di/                    # Koin modules
src/main/resources/
  application.conf       # or application.yaml
  logback.xml
src/test/kotlin/         # tests with testApplication
```

- Routes handle HTTP only (parsing, status codes); business logic lives in `service`, data access in `repository`.
- Environment configuration is read from environment variables, not hard-coded in code.

### Version catalog and build

- All versions and dependencies are managed centrally in `gradle/libs.versions.toml`.
- Module `build.gradle.kts` files only reference the catalog: `implementation(libs.ktor.server.core)`.
- Plugins are declared in the catalog's `[plugins]` section and applied by alias.
- Use convention plugins in `build-logic/` when the same configuration repeats across many modules.
- `settings.gradle.kts` registers all modules explicitly; no hidden modules.
- Enable the Gradle wrapper and commit the `gradle/wrapper` folder. The build must run from a clean clone with `./gradlew`.

### File naming

- Class files: same name as the class, `HomeViewModel.kt`.
- Files with several related top-level functions: descriptive `PascalCase` name, e.g. `DateFormatters.kt`.
- Extension files: target type name + `Ext`, e.g. `StringExt.kt`, `FlowExt.kt`.
- Test files: tested class name + `Test`, e.g. `HomeViewModelTest.kt`, in the same package as the class.

## Examples

```text
# WRONG: by technical layer, one feature scattered everywhere;
# changing one feature means opening five distant folders
src/main/java/dev/nyawit/app/
  activities/   HomeActivity.kt, ProfileActivity.kt, SettingsActivity.kt
  fragments/    HomeFragment.kt, ProfileFragment.kt
  viewmodels/   HomeViewModel.kt, ProfileViewModel.kt
  adapters/     HomeAdapter.kt, ProfileAdapter.kt
  utils/        Utils.kt, Helper.kt, Misc.kt
```

```text
# RIGHT: by feature, everything one feature needs is close together,
# shared code has a clear home in core
src/main/java/dev/nyawit/app/
  feature/home/      HomeScreen.kt, HomeViewModel.kt, HomeUiState.kt
  feature/profile/   ProfileScreen.kt, ProfileViewModel.kt, ProfileUiState.kt
  core/designsystem/ Theme.kt, Color.kt, Type.kt
  core/network/      ApiClient.kt
  core/model/        User.kt, Order.kt
```

```kotlin
// WRONG: versions scattered and inconsistent across modules
dependencies {
    implementation("io.ktor:ktor-server-core:3.0.0")
    implementation("io.insert-koin:koin-core:4.0.0")
}

// RIGHT: reference the central version catalog
dependencies {
    implementation(libs.ktor.server.core)
    implementation(libs.koin.core)
}
```

```kotlin
// WRONG: platform logic leaking into KMP commonMain
// commonMain
expect class FileStorage(context: android.content.Context)

// RIGHT: clean interface in commonMain, platform details in actual
// commonMain
expect class FileStorage() {
    fun read(name: String): String?
    fun write(name: String, content: String)
}

// androidMain
actual class FileStorage {
    actual fun read(name: String): String? { /* Android implementation */ }
    actual fun write(name: String, content: String) { /* Android implementation */ }
}
```

## Checklist

- [ ] The project structure was the user's choice: existing project pattern, recorded config (`project-structure`), or asked and recorded in `.nyawit-skill/config.md`.
- [ ] Code grouped by feature; shared code lives in `core`/`shared`.
- [ ] No circular dependencies, and features do not import other features directly.
- [ ] Package names are lowercase reverse-domain; module names are lowercase and hyphenated.
- [ ] KMP structure keeps logic in `commonMain`; `expect`/`actual` only where needed.
- [ ] Ktor structure separates routes, service, and repository.
- [ ] All versions centralized in `gradle/libs.versions.toml`; no versions written in module build files.
- [ ] Gradle wrapper committed; build runs from a clean clone.
- [ ] No secret files committed; example configuration provided without real values.
- [ ] Test folder structure mirrors the main code structure.
- [ ] Nothing was added at this stage — no new modules, packages, or folder restructuring — without asking the user first.
