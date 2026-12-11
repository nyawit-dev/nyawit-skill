# Platform — Compose Multiplatform

Compose Multiplatform shares UI between Android, iOS, desktop, and web from a single Kotlin codebase. This module governs the boundaries of shared UI and per-platform adaptation.

## Rules

### User choice

The navigation approach and UI confirmation is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already uses an approach, follow it. Never migrate without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `navigation: ...` and/or `ui: compose-multiplatform`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

First confirm with the user that shared Compose Multiplatform UI is actually wanted (`ui: compose-multiplatform`); if they prefer native UI per platform, follow `platforms/kotlin-multiplatform.md` instead of forcing shared UI.

| Choice | Best for | Trade-off |
|---|---|---|
| **Navigation Compose (KMP)** | Standard screen/back-stack navigation | Official, type-safe routes; API maturity varies by target/version |
| **Decompose** | Component-based architecture with lifecycle-aware navigation | Powerful and truly multiplatform; steeper learning curve |
| **Manual navigation** | Very small apps with a handful of screens | No dependency; back stack and state restoration are hand-rolled |

Default if the user delegates the decision: shared Compose Multiplatform UI with type-safe Navigation Compose, adapted per platform.

### Ask before adding

- Before adding UI libraries, navigation frameworks, or new targets, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing or reusing what already exists — and the cost (new dependencies, maintenance, runtime or migration impact, lock-in, and money where relevant).
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Shared UI, per-platform experience

- Put composables, theme, and UI state in `commonMain`. Logic stays in the shared domain/ViewModel layer.
- **Do not force one platform's interaction patterns onto another.** Bottom navigation suits phones; on desktop, a sidebar and menu bar are more natural. Provide layout variants based on window size, not merely on platform name.
- Use adaptive layouts: one column on narrow screens, two columns (list-detail) on wide screens.
- Platform differences that cannot be shared (file picker, notifications, sharing) are abstracted behind interfaces and implemented per target.
- Use Material 3 from Compose Multiplatform for a consistent look; adjust typography and density for desktop.

### State and navigation

- State hoisting still applies: composables receive state and callbacks; the shared ViewModel holds the `StateFlow`.
- Navigation uses a multiplatform library (Navigation Compose KMP or Decompose) with type-safe routes.
- The back stack and back button/gesture must behave correctly on Android and iOS; on desktop, provide a visible back button.
- Keep state that must survive window size changes/rotation in the ViewModel, not in plain `remember`.

### Resources

- Use **Compose Multiplatform resources** (`Res.drawable`, `Res.string`) for shared images, icons, and strings.
- UI strings are not hardcoded in composables; put them in resources so they can be translated.
- Shared fonts are registered through resources and used in the theme.
- Check asset sizes: large images for desktop do not need to ship in the phone app if they can be split per target.

### Desktop and web

- On desktop, configure the `Window` with a title, icon, initial size, and a sensible minimum size.
- Support the keyboard: visible focus, logical Tab order, common shortcuts (e.g. Ctrl/Cmd+S) for primary actions.
- On web (Wasm/JS), watch initial load time and bundle size; show a loading indicator.
- Test the app on every released target, not only Android. Rendering and input differences are real.

### Quality

- Provide previews for shared composables with sample data.
- Accessibility remains mandatory on all targets: semantic labels, contrast, sufficiently large touch/click targets.
- Avoid Android-only Compose APIs in `commonMain` (e.g. `LocalContext`); use abstractions.
- The Compose Multiplatform and Kotlin versions must be a compatible pair; manage them through the version catalog.

## Examples

```kotlin
// WRONG: LocalContext (Android-only) in commonMain
@Composable
fun ShareButton(text: String) {
    val context = LocalContext.current // does not exist on iOS/desktop
    Button(onClick = { shareText(context, text) }) { Text("Share") }
}

// RIGHT: platform capability abstracted, injected from outside
interface Sharer {
    fun share(text: String)
}

@Composable
fun ShareButton(text: String, sharer: Sharer) {
    Button(onClick = { sharer.share(text) }) { Text("Share") }
}
```

```kotlin
// RIGHT: adaptive layout based on window width
@Composable
fun OrdersScreen(state: OrdersUiState, onOrderClick: (Long) -> Unit) {
    BoxWithConstraints {
        if (maxWidth < 600.dp) {
            OrderList(state.orders, onOrderClick)
        } else {
            Row {
                OrderList(state.orders, onOrderClick, modifier = Modifier.weight(1f))
                OrderDetail(state.selected, modifier = Modifier.weight(2f))
            }
        }
    }
}
```

```kotlin
// RIGHT: desktop entry point with a proper window
fun main() = application {
    Window(
        onCloseRequest = ::exitApplication,
        title = "Nyawit Orders",
        state = rememberWindowState(width = 1100.dp, height = 750.dp)
    ) {
        App()
    }
}
```

```kotlin
// RIGHT: strings and images from shared resources
@Composable
fun EmptyOrders() {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Image(
            painter = painterResource(Res.drawable.empty_orders),
            contentDescription = null
        )
        Text(stringResource(Res.string.orders_empty))
    }
}
```

## Checklist

- [ ] Composables, theme, and UI state are in `commonMain`; logic is in the shared ViewModel/domain.
- [ ] Layouts adapt to window size; interaction patterns are adjusted per platform.
- [ ] Platform capabilities are abstracted behind interfaces, not platform APIs in shared code.
- [ ] Navigation is multiplatform and type-safe; back behavior is correct on all targets.
- [ ] Strings/images/fonts go through Compose resources, not hardcoded.
- [ ] Desktop: titled window, minimum size, keyboard support.
- [ ] Web: loading indicator and bundle size are considered.
- [ ] Every released target is tested directly, not only Android.
- [ ] Kotlin and Compose Multiplatform versions are compatible via the version catalog.
- [ ] The choice was the user's: existing project pattern, recorded config in `.nyawit-skill/config.md`, or asked, decided, and recorded — not decided unilaterally.
- [ ] Nothing was added at this stage without asking first and receiving approval.
