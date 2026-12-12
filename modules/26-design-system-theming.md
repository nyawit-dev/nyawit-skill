# 26 — Design System & Theming

Inconsistent screens make an app feel broken even when every feature works: five shades of "primary", buttons that change size per screen, dark mode that is really light mode with the lights off. This module governs color, typography, spacing, and component consistency through a design system with tokens as the single source of truth.

## Rules

### User choice

The theming approach is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already has a theme/design system, follow it. Never re-theme the app without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `theme: material3|custom` and `dynamic-color: yes|no`, follow them without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record them in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Material 3** | Android-first apps, fast consistent UI, platform familiarity | Looks like other Material apps; brand expression is bounded |
| **Custom** | Strong brand identity, cross-platform sameness | You own every component state, contrast pair, and dark variant |

| Choice | Best for | Trade-off |
|---|---|---|
| **Dynamic color: yes** | Personal, platform-native feel on Android 12+ | Brand colors shift per user wallpaper; test every role pairing |
| **Dynamic color: no** | Brand-controlled products, screenshots/marketing consistency | Ignores a platform feature users may expect |

Default if the user delegates the decision: Material 3 with dynamic color on Android, brand seed color as fallback.

### Ask before adding

- Before introducing a new design language, component library, icon pack, or font library, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including extending the existing system — and the cost (APK size, licensing, maintenance, visual inconsistency during transition).
- Before changing brand colors, typography, or corner shapes app-wide, ask first: a re-theme is a product decision, not a refactor.
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Tokens as the single source

- Colors, typography, spacing, shapes, and elevation are defined once as design tokens (theme objects / token files) and referenced everywhere. A hardcoded hex value or magic padding number inside a screen is a defect.
- Use semantic color roles (`primary`, `onPrimary`, `surface`, `error`, `onError`…), never raw colors for meaning. "Red text" breaks in dark mode; the `error` role does not.
- Spacing comes from a small scale (e.g. 4/8/12/16/24/32 dp). If a layout needs 13 dp, the layout is wrong, not the scale.
- Typography is a scale with named styles (display/headline/title/body/label), not per-screen font sizes. Respect the user's system font-size setting (see module 13).

### Components

- Repeated UI (buttons, cards, list rows, empty states, dialogs) becomes a shared component with defined states: enabled, disabled, pressed, loading, error. Copy-pasted variants drift apart within a month.
- Components take content and callbacks, not ViewModels or navigation controllers (see module 04); a design-system component must render in a preview with fake data.
- Every shared component ships with previews for light and dark theme and large font scale. A component that only looks right in one configuration is unfinished.
- Touch targets are at least 48 dp, focus states are visible for keyboard/D-pad (see platform modules), and disabled states are distinguishable without relying on color alone.

### Dark theme

- Dark theme is designed, not inverted: surfaces get lighter with elevation, saturated brand colors are desaturated for contrast, and images/illustrations are checked against dark backgrounds.
- Every foreground/background role pairing meets contrast requirements in both themes (see module 13). Check the pairings the design actually uses, not just primary-on-surface.
- Follow the system setting by default, with an in-app override only if the user asked for one. Persist the override; do not reset it on update.
- Splash screens, status/navigation bar colors, and widgets follow the same theme decision — a white flash before a dark app is a bug.

### Consistency

- One icon style (filled or outlined, one corner language) across the app. Mixing icon families reads as unfinished.
- Motion follows one set of durations and easings; animation explains change, it does not decorate. Respect reduced-motion settings.
- New screens are built from existing components and tokens first. A genuinely new pattern is proposed as a design-system addition (and asked about), not invented inline in one screen.

## Examples

```kotlin
// WRONG: hardcoded colors and sizes per screen, dark mode broken by construction
@Composable
fun ProductCard(product: Product) {
    Card(colors = CardDefaults.cardColors(containerColor = Color(0xFFFFFFFF))) {
        Text(product.name, color = Color(0xFF111111), fontSize = 17.sp)
        Text(product.price, color = Color(0xFFE53935), fontSize = 14.sp)
        Spacer(Modifier.height(13.dp))
    }
}

// RIGHT: semantic roles and tokens; correct in light, dark, and dynamic color
@Composable
fun ProductCard(product: Product) {
    Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
        Text(product.name, style = MaterialTheme.typography.titleMedium)
        Text(
            product.price,
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.error,
        )
        Spacer(Modifier.height(Spacing.Medium))
    }
}
```

```kotlin
// WRONG: a new button variant invented inline for one screen
Button(
    onClick = onSave,
    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF2E7D32)),
    shape = RoundedCornerShape(4.dp),
) { Text("SAVE NOW") }

// RIGHT: the shared component, themed once, consistent everywhere
AppPrimaryButton(text = stringResource(R.string.save), onClick = onSave)
```

```kotlin
// WRONG: dark theme as an afterthought boolean sprinkled through screens
val bg = if (isDark) Color.Black else Color.White

// RIGHT: one theme decision at the root, roles resolve everywhere
MaterialTheme(colorScheme = if (darkTheme) darkColorScheme() else lightColorScheme()) {
    AppContent()
}
```

## Checklist

- [ ] The choice was the user's (project pattern, recorded config, or asked and recorded).
- [ ] Nothing was added at this stage without asking first and receiving approval.
- [ ] Colors, typography, spacing, and shapes come from tokens; no hardcoded hex/magic numbers in screens.
- [ ] Semantic color roles are used for meaning; raw colors do not encode state.
- [ ] Repeated UI is a shared component with defined states and light/dark/large-font previews.
- [ ] Dark theme is designed and contrast-checked, not inverted; system setting is followed.
- [ ] Touch targets ≥ 48 dp, visible focus, disabled states not conveyed by color alone.
- [ ] One icon style and one motion language across the app.
