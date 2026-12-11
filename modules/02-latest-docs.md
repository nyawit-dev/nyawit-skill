# 02 — Up-to-Date Documentation and Versions

This module ensures the code you produce uses APIs and library versions that are still current, not stale memory. Professional products are not built on deprecated APIs.

## Rules

### User choice

The version policy is the user's choice, not the AI's:

1. **Check the project first.** If the project already pins versions a certain way, follow that pattern. Never perform a major upgrade without explicit user approval.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` has a `version-policy: ...` line, that is the user's recorded choice — follow it without asking again.
3. **Ask the user.** For a new project with no recorded choice, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so the next task does not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **latest-stable** | New projects and actively maintained apps | Newest APIs and fixes; upgrades land often and can break builds |
| **conservative** | Production systems where stability beats novelty | Fewer surprises; security fixes and new APIs arrive later |
| **match-project** | Adding code to an existing project without touching its versions | Zero disruption; technical debt stays until a dedicated upgrade task |

Whichever policy is chosen, **major version upgrades always need explicit user approval** first, with the changelog and breaking changes summarized.

Default recommendation if the user delegates the decision: **latest-stable** for new projects, **match-project** when joining an existing codebase.

### Ask before adding

- Before adding any new library or dependency, ask the user first: state what it is, why it is needed, the alternatives (including adding nothing and using the standard library or an already-present dependency), and the cost — download/binary size, maintenance and update burden, and license — then wait for approval.
- Before upgrading any version beyond what the task requires, ask first with the changelog summary, breaking changes, and the alternative of staying on the current version; a version bump is an addition of risk, not a free improvement.
- Never add a dependency just because it is popular or familiar; if an existing dependency already covers the need, propose reusing it instead.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict` | `balanced` | `flexible`, default `balanced`): `strict` means ask before any addition at all, `balanced` means ask before anything beyond the task as scoped, and `flexible` means additions the user has pre-approved in `.nyawit-skill/custom/` may proceed but must still be reported.
- This module's defaults are recommendations, not standards imposed on the project: recorded user choices and rules in `.nyawit-skill/custom/` override them whenever they differ.

### Always check the official documentation

- Before using an API, annotation, or configuration you are not 100% sure of, check its official documentation first. Guessing is forbidden.
- If the documentation and your memory disagree, the official documentation wins.
- Watch for `Deprecated` and `Experimental` markers and migration notes. Deprecated APIs must not be used in new code.
- APIs annotated `@Experimental...` may be used only when no stable alternative exists, and the reason must be recorded in a comment and reported to the user.
- For every new library added, read its "getting started" page and latest release changelog before writing integration code.

### Recognized official sources

- Kotlin language and stdlib: <https://kotlinlang.org/docs/>
- Kotlin Multiplatform: <https://kotlinlang.org/docs/multiplatform.html>
- Android and Jetpack: <https://developer.android.com/>
- Jetpack Compose: <https://developer.android.com/jetpack/compose>
- Compose Multiplatform: <https://www.jetbrains.com/lp/compose-multiplatform/>
- Ktor: <https://ktor.io/docs/>
- Koin: <https://insert-koin.io/docs/>
- Gradle: <https://docs.gradle.org/current/userguide/userguide.html>
- Maven Central, to check JVM/Android library release versions: <https://central.sonatype.com/>
- Google Maven for AndroidX libraries: <https://maven.google.com/>

Blogs, forums, and other AI answers are not a source of truth for versions and APIs. Use them only as initial pointers, then verify against the official sources above.

### Known stable versions

The versions below are the baseline when this module was written. **Always re-verify before use**, because versions change every few months:

| Component | Stable baseline | How to verify |
|---|---|---|
| Kotlin | 2.2.x | kotlinlang.org, release page |
| Android Gradle Plugin (AGP) | 8.x | developer.android.com, AGP release notes |
| Jetpack Compose (BOM) | 2025.x | developer.android.com, Compose BOM |
| Compose Multiplatform | 1.8.x | jetbrains.com, GitHub releases |
| Ktor | 3.x | ktor.io, changelog |
| Koin | 4.x | insert-koin.io, GitHub releases |
| Coroutines | 1.10.x | GitHub kotlinx.coroutines |
| kotlinx-serialization | 1.9.x | GitHub kotlinx.serialization |
| Kermit | 2.x | GitHub touchlab/Kermit |
| SQLDelight | 2.1.x | GitHub sqldelight/sqldelight |
| Room | 2.7.x | developer.android.com, Room releases |
| Navigation Compose | 2.9.x | developer.android.com |

- Never copy version numbers from this table into a project without checking the official source at the time of the work.
- If the project being worked on already has locked versions, respect them. Do not bump versions silently in the middle of another task.

### Version policy for production

- Use stable releases only for production code. `alpha`, `beta`, `rc`, and `SNAPSHOT` versions are forbidden unless the user explicitly asks for them.
- Pin versions explicitly. Dynamic versions such as `+`, `latest.release`, or open version ranges are forbidden.
- One library, one version across the whole project. Manage versions through a version catalog (see module 03), not scattered across build files.
- Use a BOM (Bill of Materials) when available, e.g. the Compose BOM, so artifact versions stay consistent.
- Version pairings must be compatible: Kotlin, the Compose plugin, AGP, and JDK versions are interrelated. Check the official compatibility table before changing any one of them.

### Upgrade policy

- Upgrades are their own task, not slipped into another feature, so they are easy to review and roll back.
- Read the changelog and official migration guide before a major upgrade.
- Bump one major component at a time, then run the full test suite and build.
- After upgrading, review new deprecation warnings and resolve them; do not let them pile up.
- Record the before/after versions in the commit message, e.g. `chore(deps): Kotlin 2.1.20 -> 2.2.0`.

### How to verify the latest version

1. Open the component's official release page (links above) and note the latest stable version and its release date.
2. For libraries on Maven Central/Google Maven, check the artifact metadata and confirm the version is actually published, not merely announced.
3. Check its minimum requirements: JDK, Gradle, and Kotlin versions, plus `compileSdk`/`minSdk` for Android.
4. Compare against the versions already in the project's `libs.versions.toml`.
5. If you cannot access the internet, state honestly that the version is unverified and use the version already locked in the project. Never invent a version number.

## Examples

```toml
# WRONG: dynamic and alpha versions in production, non-reproducible build
[versions]
kotlin = "2.2.0-alpha01"
ktor = "+"

[libraries]
ktor-server-core = { module = "io.ktor:ktor-server-core", version.ref = "ktor" }
```

```toml
# RIGHT: stable versions pinned explicitly in the version catalog
# (example numbers — re-verify against official sources before use)
[versions]
kotlin = "2.2.0"
ktor = "3.1.2"
koin = "4.0.4"

[libraries]
ktor-server-core = { module = "io.ktor:ktor-server-core", version.ref = "ktor" }
koin-core = { module = "io.insert-koin:koin-core", version.ref = "koin" }
```

```kotlin
// WRONG: old deprecated API, guessed from memory
@Composable
fun Screen() {
    val state = remember { mutableStateOf(0) }
    // using an old navigation API that is no longer recommended
}

// RIGHT: current pattern per the official Compose documentation
@Composable
fun Screen() {
    var count by remember { mutableIntStateOf(0) }
    Button(onClick = { count++ }) {
        Text("Clicks: $count")
    }
}
```

```kotlin
// WRONG: inventing a library API name that was never checked
val client = KtorClient.create { enableMagicCache() }

// RIGHT: API per the official Ktor 3.x documentation
val client = HttpClient(CIO) {
    install(ContentNegotiation) {
        json()
    }
}
```

## Checklist

- [ ] The version policy was the user's choice: existing project pattern, recorded config (`version-policy`), or asked and recorded in `.nyawit-skill/config.md`; major upgrades were explicitly approved.
- [ ] Every uncertain API has been checked against the official documentation.
- [ ] No deprecated or experimental APIs without a written reason.
- [ ] All versions explicitly pinned, stable, and verified from official sources at the time of the work.
- [ ] No dynamic versions (`+`, `latest`) or SNAPSHOTs in the production build.
- [ ] Versions managed centrally in the version catalog; BOM used where available.
- [ ] Kotlin–Compose–AGP–JDK compatibility cross-checked.
- [ ] Upgrades done separately, with the changelog read and the full test suite run.
- [ ] If a version could not be verified, that is stated honestly, not invented.
- [ ] Nothing was added at this stage — no new library/dependency and no version upgrade — without asking the user first, with size, maintenance, and license costs stated.
