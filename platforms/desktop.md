# Platform — Desktop (Compose Desktop & JavaFX)

Kotlin desktop apps run on Windows, macOS, and Linux from one codebase. This module governs window and state management, native packaging and distribution, OS integration, and the desktop-specific details cheap models usually forget: keyboard shortcuts, HiDPI, and auto-update.

## Rules

### User choice

The desktop UI toolkit is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already uses a toolkit, follow it. Never migrate without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `desktop-ui: compose|javafx`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Compose Desktop** (`desktop-ui: compose`) | New apps, shared UI with Android/KMP, declarative state | Younger ecosystem; some native widgets (rich text, web view) need interop; larger runtime |
| **JavaFX** (`desktop-ui: javafx`) | Mature widget set, FXML/CSS teams, data-heavy forms and tables | Imperative scene graph; separate UI code from mobile; TornadoFX is legacy — do not start new work on it |

Related choices to record the same way: distribution (`distribution: jpackage|conveyor|store`), auto-update (`auto-update: conveyor|manual|none`), and theme (Material 3, Jewel for an IntelliJ look, AtlantaFX for JavaFX). See `docs/frameworks.md` for the library catalog.

Default if the user delegates the decision: Compose Desktop with Material 3, jpackage installers, and manual update checks.

### Ask before adding

- Before adding OS-integration features (tray icon, global hotkeys, autostart, file associations), auto-update machinery, code signing/notarization pipelines, or native libraries, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing or reusing what already exists — and the cost (new dependencies, per-OS maintenance, signing certificates and money where relevant).
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Windows and state

- One `application { }` entry point owns the window lifecycle; closing the last window exits the app unless a tray mode was explicitly chosen.
- Window state (size, position, maximized) is hoisted and persisted, restored on next launch, and clamped to a visible screen — a window restored off-screen is a bug.
- UI state lives in ViewModels/state holders outside composables; composables render state and emit events. No business logic in click handlers.
- Long work runs on background dispatchers with progress and cancellation in the UI. Never block the UI thread with file or network IO.
- Multiple windows/documents share one app state; closing one document must not kill shared services other windows still use.
- Unsaved-changes prompts on close are mandatory for document-style apps; never silently discard user work.

### Native packaging and distribution

- Package with the Compose Gradle plugin's native distributions (jpackage): `.msi`/`.exe` on Windows, `.dmg`/`.pkg` on macOS, `.deb`/`.rpm` on Linux. A bare fat JAR is not a desktop release.
- Set a stable package name, version, icon set per OS, and `mainClass`. Test the packaged installer on each target OS, not just `gradle run`.
- macOS distribution outside the App Store needs signing and notarization; Windows needs Authenticode signing to avoid SmartScreen warnings. Both cost money and time — surface this before promising a release date.
- **Conveyor** is the popular alternative when auto-update and cross-platform distribution from one config matter; it is a paid/commercial tool for many uses — that is a user decision, not a default.
- Auto-update is a choice, not an assumption: `conveyor`, `manual` (check a version endpoint, link to download), or `none`. Never silently download and replace the running binary with hand-rolled code.
- Keep the JRE bundled (jpackage does this); never require users to install Java.

### OS integration

- File open/save dialogs use the native dialogs (AWT `FileDialog` or the toolkit equivalent), starting in the last-used directory.
- Tray icon, desktop notifications, and autostart are opt-in features with a settings toggle; a tray app must still be quittable from the tray menu.
- Respect OS conventions: menu bar placement (macOS app menu vs in-window), standard shortcuts (`Ctrl/Cmd+Q`, `Ctrl/Cmd+,` for settings), dark mode following the system theme.
- Store app data in OS-standard locations (`%APPDATA%`, `~/Library/Application Support`, `~/.config`), never next to the executable or in the working directory.
- Single-instance behavior: launching a second copy focuses the running window or opens the file in it, unless multi-instance was chosen.

### Keyboard, HiDPI, and accessibility

- Every primary action has a keyboard shortcut, shown in menus/tooltips; full keyboard navigation (Tab order, focus visible) works without a mouse.
- Design in density-independent units; test at 100%, 150%, and 200% scaling and on a second monitor with different scaling. Bitmap icons ship in multiple resolutions or as vector.
- Text scales with the OS font-size setting; layouts scroll or reflow instead of clipping at large fonts.
- Minimum window size is set so layouts never collapse into unusable states.

## Examples

```kotlin
// WRONG: logic in the click handler, UI thread blocked, window state lost
fun main() = application {
    Window(onCloseRequest = ::exitApplication) {
        Button(onClick = {
            val data = File("report.csv").readText() // blocks UI, wrong location
            sendToServer(data)                        // network on UI thread
        }) { Text("Send") }
    }
}

// RIGHT: state hoisted and persisted, work off the UI thread, native dialogs
fun main() = application {
    val windowState = rememberWindowState(width = 1100.dp, height = 720.dp)
    val viewModel = remember { ReportViewModel() }
    Window(
        onCloseRequest = { if (viewModel.confirmClose()) exitApplication() },
        state = windowState,
        title = "Report Sender",
    ) {
        MenuBar {
            Menu("File") {
                Item("Open…", shortcut = KeyShortcut(Key.O, ctrl = true)) {
                    viewModel.openFile(pickFileNative())
                }
                Item("Quit", shortcut = KeyShortcut(Key.Q, ctrl = true)) {
                    if (viewModel.confirmClose()) exitApplication()
                }
            }
        }
        ReportScreen(viewModel) // renders state, emits events; IO in viewModelScope
    }
}
```

```kotlin
// RIGHT: native distribution configured per OS, version from one place
compose.desktop {
    application {
        mainClass = "com.example.MainKt"
        nativeDistributions {
            targetFormats(TargetFormat.Dmg, TargetFormat.Msi, TargetFormat.Deb)
            packageName = "ReportSender"
            packageVersion = "1.4.0"
            macOS { bundleID = "com.example.reportsender" }
            windows { menuGroup = "Report Sender" }
        }
    }
}
```

## Checklist

- [ ] Window state is hoisted, persisted, restored on-screen; unsaved work is never silently discarded.
- [ ] No IO or heavy work on the UI thread; progress and cancellation are visible.
- [ ] Native installers are built and tested per target OS; JRE is bundled; signing/notarization status is stated honestly.
- [ ] Auto-update strategy is the recorded choice (`conveyor|manual|none`), not hand-rolled silent replacement.
- [ ] Native file dialogs, OS-standard data directories, single-instance behavior, tray/notifications only if chosen.
- [ ] Keyboard shortcuts for primary actions, full keyboard navigation, tested at 100/150/200% scaling.
- [ ] The choice was the user's: existing project pattern, recorded config in `.nyawit-skill/config.md`, or asked, decided, and recorded — not decided unilaterally.
- [ ] Nothing was added at this stage without asking first and receiving approval.
