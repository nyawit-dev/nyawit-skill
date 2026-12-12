# Platform — IntelliJ / Android Studio Plugins

An IDE plugin runs inside someone else's editor, on their code, under strict threading rules: freeze the UI or corrupt a PSI tree and users uninstall immediately. This module governs the platform SDK, actions and tool windows, PSI access, read/write action threading, Jewel UI, the plugin verifier, and marketplace publishing.

## Rules

### User choice

The plugin UI toolkit is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the plugin already uses a toolkit, follow it. Never rewrite the UI toolkit without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `plugin-ui: jewel|swing`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Jewel** (`plugin-ui: jewel`) | New plugins, Compose-style declarative UI matching the IDE theme | Newer API surface; some components still maturing; Compose runtime in the plugin |
| **Swing** (`plugin-ui: swing`) | Existing plugins, complex custom components, maximum platform maturity | Verbose imperative UI; manual theme/dark-mode care via platform components |

Default if the user delegates the decision: Jewel for new plugins, keep Swing where it already works.

### Ask before adding

- Before adding a platform dependency, a new extension point registration, a background indexing task, telemetry, or a marketplace listing, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing or reusing what already exists — and the cost (IDE startup/indexing tax on every user, compatibility surface across IDE versions, maintenance, and money where relevant).
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Platform SDK and structure

- Build with the **Gradle IntelliJ Platform Plugin**; declare `sinceBuild`/`untilBuild` honestly and target the IDEs you actually test (IntelliJ IDEA, Android Studio) — Android Studio lags IntelliJ platform versions.
- Register everything in `plugin.xml`: actions, tool windows, services, extension points. No registration by side effect or reflection hacks.
- Prefer project-level services over application-level singletons; dispose listeners and resources with the project's `Disposable`. Leaked listeners keep closed projects alive.
- Keep startup light: lazy services, no heavy work in `postStartupActivity`, no indexing contributions unless the feature truly needs them. Measure with the IDE's startup diagnostics.

### Threading: read/write actions

- PSI and VFS reads happen inside a **read action**; modifications inside a **write action** (usually via `WriteCommandAction` so undo works). Never touch PSI from a raw background thread.
- Never block the EDT: no IO, network, or long computation on the UI thread. Use background tasks (`Task.Backgroundable`) or coroutines with the platform's dispatchers, and show progress with cancellation.
- Read actions can be cancelled when a write is pending — write code that tolerates restart (`ReadAction.nonBlocking(...).inSmartMode(project)` for index-dependent work) instead of assuming one uninterrupted pass.
- Check `DumbService.isDumb(project)` before using indices; during indexing, degrade gracefully or wait for smart mode.

### PSI and code manipulation

- Work with PSI elements, not text offsets and regexes, whenever the language has PSI support. Text surgery breaks on comments, strings, and formatting.
- Generate code through PSI element factories so imports, formatting, and references stay correct; run the platform formatter on generated code.
- Intentions, inspections, and quick fixes follow platform conventions: local inspections are fast and side-effect free, quick fixes are undoable, and both have test data with before/after files.
- Never modify files the user did not ask about; a refactoring that touches extra files must say so in its preview/dialog.

### UI: actions and tool windows

- Actions declare their place, icon, and enablement honestly: `update()` is cheap, runs often, and never does IO or PSI walks.
- Tool windows are created lazily on first open, restore their state, and respect the IDE theme (Jewel theme or platform Swing components — no hardcoded colors that break in dark mode).
- Respect platform UX conventions: keyboard shortcuts don't clash with defaults, dialogs are modal only when they must be, notifications use the notification system instead of popups.
- All user-visible strings go through the message bundle for localization.

### Verification and publishing

- Run the **Plugin Verifier** against the IDE versions you claim to support before every release; fix compatibility problems instead of narrowing `untilBuild` silently.
- Test with the platform test framework (`BasePlatformTestCase`): PSI transforms with before/after test data, actions via `myFixture`, inspections with highlighting assertions.
- Publish to the JetBrains Marketplace with complete metadata: description, change notes, screenshots, and a support contact. Sign the plugin where the marketplace requires it.
- Version compatibility is a promise: widening `sinceBuild` support means testing there, not just editing `plugin.xml`.

## Examples

```kotlin
// WRONG: PSI touched on a background thread, EDT blocked, no undo
class BadAction : AnAction() {
    override fun actionPerformed(e: AnActionEvent) {
        val file = e.getData(CommonDataKeys.PSI_FILE) ?: return
        Thread {
            file.classes.forEach { it.name = "Renamed" } // PSI off-thread, no write action
        }.start()
        Thread.sleep(5_000) // EDT frozen
    }
}

// RIGHT: read under read action, modify under WriteCommandAction (undoable)
class RenameAction : AnAction() {
    override fun actionPerformed(e: AnActionEvent) {
        val project = e.project ?: return
        val file = e.getData(CommonDataKeys.PSI_FILE) ?: return
        val targets = ReadAction.compute<List<PsiClass>, RuntimeException> {
            file.classes.filter { it.name?.endsWith("Impl") == true }
        }
        WriteCommandAction.runWriteCommandAction(project, "Rename Impl classes", null, {
            targets.forEach { it.name = it.name!!.removeSuffix("Impl") }
        })
    }

    override fun update(e: AnActionEvent) {
        // cheap: no IO, no PSI walks
        e.presentation.isEnabledAndVisible = e.project != null
    }
}
```

```kotlin
// WRONG: heavy work and index access during dumb mode, on the EDT
fun refresh(project: Project) {
    val all = FilenameIndex.getAllFilesByExt(project, "kt") // indices may not exist yet
    all.forEach { analyze(it) }                              // long loop on EDT
}

// RIGHT: non-blocking read action, smart mode, cancellable, off the EDT
fun refresh(project: Project, scope: CoroutineScope) {
    scope.launch {
        val results = ReadAction.nonBlocking<List<Analysis>> {
            FilenameIndex.getAllFilesByExt(project, "kt").map { analyze(it) }
        }.inSmartMode(project)
            .expireWith(project)
            .executeSynchronously()
        withContext(Dispatchers.EDT) { toolWindow.show(results) }
    }
}
```

```kotlin
// RIGHT: lazy tool window with Jewel UI, themed by the IDE
class ReportToolWindowFactory : ToolWindowFactory {
    override fun createToolWindowContent(project: Project, toolWindow: ToolWindow) {
        val content = ContentFactory.getInstance().createContent(
            JewelComposePanel {
                ReportView(viewModel = project.service<ReportViewModel>())
            },
            null, false
        )
        toolWindow.contentManager.addContent(content)
    }
}
```

## Checklist

- [ ] Built with the Gradle IntelliJ Platform Plugin; `sinceBuild`/`untilBuild` match IDEs actually tested, including Android Studio lag.
- [ ] Everything is registered in `plugin.xml`; services are project-scoped and disposed correctly.
- [ ] Startup is light: lazy services, no heavy `postStartupActivity`, no unneeded indexing.
- [ ] PSI/VFS reads run in read actions, modifications in `WriteCommandAction`; nothing blocks the EDT.
- [ ] Index-dependent work respects dumb mode and tolerates read-action cancellation/restart.
- [ ] Code changes go through PSI (not text surgery), are formatted, undoable, and scoped to what the user asked.
- [ ] Action `update()` is cheap; tool windows are lazy, stateful, and theme-correct in light and dark mode.
- [ ] Platform tests cover PSI transforms and inspections with before/after test data.
- [ ] Plugin Verifier passes against every claimed IDE version before release; marketplace metadata is complete.
- [ ] The choice was the user's: existing project pattern, recorded config in `.nyawit-skill/config.md`, or asked, decided, and recorded — not decided unilaterally.
- [ ] Nothing was added at this stage without asking first and receiving approval.
