# Platform — Gradle Plugins & Build Logic

A Gradle plugin is code that runs inside every consumer's build: a slow or eager plugin taxes every build, and a breaking change breaks builds you will never see. This module governs convention plugins, lazy configuration, task avoidance, TestKit functional tests, publishing, and cross-version compatibility.

## Rules

### User choice

Where the plugin is published is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already publishes somewhere or is internal-only build logic, follow that. Never change the publishing target without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `plugin-publishing: gradle-portal|maven|internal`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Gradle Plugin Portal** (`plugin-publishing: gradle-portal`) | Public plugins anyone can apply by ID | Portal review and metadata requirements; public API becomes a compatibility commitment |
| **Maven repository** (`plugin-publishing: maven`) | Libraries that also ship a plugin, private/enterprise repos | Consumers need repository + classpath wiring; no portal discoverability |
| **Internal only** (`plugin-publishing: internal`) | Convention plugins in `buildSrc`/`build-logic` for one build | Zero publishing overhead; not reusable outside the build without extraction |

Default if the user delegates the decision: internal convention plugins for a single project's build logic; Plugin Portal only when the plugin is genuinely meant for other people's builds.

### Ask before adding

- Before adding a plugin dependency, a new task that runs in consumers' builds, a publishing target, or a minimum Gradle version bump, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing or reusing what already exists — and the cost (build-time tax on every consumer, compatibility surface, maintenance, and money where relevant).
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Convention plugins and structure

- Extract repeated build logic into **convention plugins** (precompiled script plugins in `build-logic` or a binary plugin), one per concern (`android-app`, `kotlin-library`, `publishing`), instead of copy-pasted `build.gradle.kts` blocks.
- A convention plugin applies and configures other plugins; it does not hide surprising behavior. If a consumer cannot predict what applying it does from its name and docs, it does too much.
- Keep the plugin's public API small: one extension with well-named properties beats a dozen loosely related tasks and properties.
- Versions live in the version catalog, not hardcoded inside the plugin, so consumers can override them.

### Lazy configuration and task avoidance

- Configure lazily: use `tasks.register`, `configureEach`, and providers (`Property`, `Provider`, `layout`) — never `tasks.create`, `all {}`, or eager realization of configurations and source sets.
- Never resolve dependencies, read files, or run processes during the configuration phase. Work belongs in task actions; configuration only wires inputs and outputs.
- Declare task inputs and outputs precisely (`@Input`, `@InputFile`, `@OutputDirectory`, `@CacheableTask` where honest) so up-to-date checks and the build cache actually work.
- Avoid `afterEvaluate` and cross-project configuration (`allprojects {}`, `subprojects {}`); react to plugins with `plugins.withId` and wire with providers instead.
- Support the configuration cache: no references to `Project` at execution time, no system properties read inside tasks without declaring them as inputs. Test with `--configuration-cache` enabled.

### Compatibility

- State a minimum supported Gradle version and test against it plus the current release; do not use APIs newer than the stated minimum.
- Treat the plugin ID, extension properties, and task names as public API: renaming or removing them is a breaking change requiring a major version bump and migration notes.
- Compile against the Gradle API (`gradleApi()`), not a specific distribution's internals; avoid incubating APIs unless the feature truly needs them, and say so in the docs.
- The plugin must not fail or slow down builds that do not use its features: no eager work for consumers who only apply it transitively.

### Testing

- Unit-test pure logic (version parsing, file transforms) as plain Kotlin.
- Functional-test the plugin with **Gradle TestKit**: generate a temp project, apply the plugin, run the build, assert on output files and task outcomes — including failure cases and incremental second runs.
- Test the matrix that matters: minimum and current Gradle, configuration cache on, and a consumer that overrides your defaults.
- A plugin change without a TestKit test that would have caught the old behavior is not done.

### Publishing

- Publish with the `com.gradle.plugin-publish` plugin (Portal) or `maven-publish` (Maven), with complete metadata: description, tags, website, VCS URL, and a README with apply/usage examples.
- Sign releases where the target supports it; never publish from a dirty working tree or a local-only build.
- Changelog entries call out breaking changes and minimum-version bumps explicitly; consumers pin plugin versions and read them before upgrading.

## Examples

```kotlin
// WRONG: eager task creation, work at configuration time, Project captured
class BadPlugin : Plugin<Project> {
    override fun apply(project: Project) {
        val version = File(project.rootDir, "version.txt").readText() // config-time IO
        project.tasks.create("generateVersion") {                     // eager
            doLast { File(project.buildDir, "version.txt").writeText(version) }
        }
        project.allprojects { /* cross-project configuration */ }
    }
}

// RIGHT: lazy registration, declared inputs/outputs, providers only
abstract class GenerateVersionTask : DefaultTask() {
    @get:Input abstract val version: Property<String>
    @get:OutputFile abstract val outputFile: RegularFileProperty

    @TaskAction fun generate() = outputFile.get().asFile.writeText(version.get())
}

class VersionPlugin : Plugin<Project> {
    override fun apply(project: Project) {
        val extension = project.extensions.create<VersionExtension>("versionInfo")
        project.tasks.register<GenerateVersionTask>("generateVersion") {
            version.convention(extension.version) // provider wiring, no eager read
            outputFile.convention(project.layout.buildDirectory.file("version.txt"))
        }
    }
}
```

```kotlin
// WRONG: reacting with afterEvaluate and realizing everything
project.afterEvaluate {
    project.tasks.withType<Test>().all { useJUnitPlatform() }
}

// RIGHT: lazy configuration that only touches tasks when realized
project.tasks.withType<Test>().configureEach {
    useJUnitPlatform()
    testLogging { events("failed") }
}
project.plugins.withId("org.jetbrains.kotlin.jvm") {
    // wire Kotlin-specific defaults only when the Kotlin plugin is present
}
```

```kotlin
// RIGHT: TestKit functional test, including the incremental second run
@Test fun `generates version file and is up-to-date on rerun`() {
    val projectDir = createTempProject(
        """
        plugins { id("com.example.version") }
        versionInfo { version.set("1.2.3") }
        """.trimIndent()
    )
    val first = GradleRunner.create()
        .withProjectDir(projectDir)
        .withPluginClasspath()
        .withArguments("generateVersion", "--configuration-cache")
        .build()
    assertEquals(TaskOutcome.SUCCESS, first.task(":generateVersion")?.outcome)
    assertEquals("1.2.3", projectDir.resolve("build/version.txt").readText())

    val second = GradleRunner.create()
        .withProjectDir(projectDir)
        .withPluginClasspath()
        .withArguments("generateVersion", "--configuration-cache")
        .build()
    assertEquals(TaskOutcome.UP_TO_DATE, second.task(":generateVersion")?.outcome)
}
```

## Checklist

- [ ] Repeated build logic lives in convention plugins, one concern each, with predictable behavior.
- [ ] Configuration is lazy: `register`/`configureEach`/providers; no `create`, `all {}`, `afterEvaluate`, or cross-project configuration.
- [ ] No IO, dependency resolution, or process execution during the configuration phase.
- [ ] Task inputs/outputs are declared; up-to-date checks, build cache, and configuration cache work and are tested.
- [ ] Minimum Gradle version is stated and tested alongside the current release.
- [ ] Plugin ID, extension, and task names are treated as public API; breaking changes bump the major version with migration notes.
- [ ] TestKit functional tests cover success, failure, override, and incremental rerun cases.
- [ ] Publishing metadata is complete (description, tags, website, VCS, README examples) for the chosen target.
- [ ] The choice was the user's: existing project pattern, recorded config in `.nyawit-skill/config.md`, or asked, decided, and recorded — not decided unilaterally.
- [ ] Nothing was added at this stage without asking first and receiving approval.
