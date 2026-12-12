# 18 — Navigation and Deep Links

Navigation bugs strand users on dead screens, and deep links are an open door into the app that anyone on the internet can knock on. This module governs in-app navigation, back-stack discipline, and treating every incoming URI as untrusted input.

## Rules

### User choice

The navigation approach is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already uses a navigation library or pattern, follow it. Never migrate navigation without an explicit user request — it touches every screen.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `navigation: navigation-compose|voyager|decompose|manual`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Navigation Compose** | Android/Compose apps wanting the official stack | Android-first; multiplatform support still maturing |
| **Voyager** | Compose Multiplatform with simple screen models | Smaller ecosystem; fewer official samples |
| **Decompose** | Multiplatform with strict component/lifecycle control | Steeper learning curve; more boilerplate |
| **Manual** | Tiny apps, single-flow tools, TV launchers | Back stack, state, and deep links are all on you |

Default if the user delegates the decision: Navigation Compose for Android-only, Voyager for Compose Multiplatform, manual only when the app genuinely has a handful of screens.

### Ask before adding

- Before adding a new deep link surface (a new URI pattern the outside world can invoke), a navigation library, or a new top-level destination, stop and ask the user first. State exactly what would be exposed or added, why it is needed now, the alternatives — including adding nothing — and the cost (attack surface, maintenance, lock-in).
- A deep link is a public API: once shared in emails, QR codes, and other apps, its format cannot change without breaking strangers. That permanence is exactly why it needs approval before it exists.
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Routes and the back stack

- Routes are type-safe: destinations are serializable types or sealed objects with typed arguments, never string concatenation like `"detail/$id"` scattered through the code. A typo in a string route is a runtime crash; a typo in a type is a compile error.
- Pass IDs, not objects, between destinations. The destination loads its own data from the repository (see module 14); passing whole objects couples screens, breaks process-death restoration, and goes stale.
- One source of truth for the back stack: the navigation library's controller, or one explicit stack holder in manual navigation. Screens never keep their own "where did I come from" state in parallel.
- Back behavior is designed, not accidental: decide for every flow where Back goes, what happens at the root (exit, home, or nothing), and test it. On TV, Back is the primary navigation key (see the android-tv platform module).
- Avoid duplicate destinations piling up: single-top behavior for tabs and repeated navigation to the same destination, and pop-up-to semantics when returning to a hub screen after completing a flow (login, checkout).

### Deep links are untrusted input

- Never trust an incoming URI: validate scheme, host, path, and every parameter before acting. IDs are checked for format and existence; amounts, roles, and flags from a link are never taken at face value.
- A deep link must never perform a destructive or privileged action by itself — no deleting, paying, confirming, or changing settings because a link was tapped. Land on a screen that shows what will happen and requires an explicit in-app confirmation.
- Auth-gated destinations check the session first: if the user is not signed in, route to login and continue to the destination afterward — never show protected content, and never silently drop the link either.
- Log deep link arrivals without their sensitive parameters (see modules 06 and 10); tokens in URLs are credentials and are treated as such.

### App Links and verification

- Android App Links require the `assetlinks.json` file hosted on the domain with the app's signing-certificate fingerprint, `autoVerify` intent filters, and testing on a real device — an unverified link falls back to the browser or a chooser, which users experience as "the link is broken".
- The fingerprint in `assetlinks.json` must match the **release** signing key (see module 08). A debug-key fingerprint verifies locally and fails for every real user.
- Custom schemes (`myapp://`) are not verified and any app can claim them; use them only where App Links are impossible, and never for anything security-sensitive.
- Test deep links cold (app killed), warm (app backgrounded), and logged-out. The three paths fail in different ways.

### State restoration

- Navigation state survives process death: arguments and saved state are restorable, and a restored destination reloads its data instead of showing a blank or stale screen.
- Scroll position, form input, and selected tab are restored where users expect it — losing a half-typed form to a rotation or a background kill is a data-loss bug, not a quirk.
- After restoration, the back stack is coherent: Back from a restored deep destination goes somewhere sensible (usually the parent hub), not out of the app or into a loop.

## Examples

```kotlin
// WRONG: string routes, whole object passed, deep link trusted blindly
navController.navigate("detail/${product.id}")
// and in the manifest handler:
val amount = intent.data?.getQueryParameter("amount")?.toInt()
pay(amount!!) // anyone can craft this link and set the amount
```

```kotlin
// RIGHT: type-safe route carrying only an ID; the screen loads data
@Serializable
data class ProductDetail(val productId: String)

navController.navigate(ProductDetail(product.id))

composable<ProductDetail> { entry ->
    val args = entry.toRoute<ProductDetail>()
    ProductDetailScreen(productId = args.productId) // loads via repository
}
```

```kotlin
// WRONG: deep link lands on a protected screen with no session check,
// and performs the action immediately
composable(
    route = "transfer/{to}/{amount}",
    deepLinks = listOf(navDeepLink { uriPattern = "https://example.com/transfer/{to}/{amount}" }),
) { entry ->
    TransferScreen(entry.arguments) // executes on arrival
}

// RIGHT: validate input, gate on auth, require in-app confirmation
composable<TransferLink>(
    deepLinks = listOf(navDeepLink<TransferLink>(basePath = "https://example.com/transfer")),
) { entry ->
    val link = entry.toRoute<TransferLink>()
    RequireAuth(pendingDestination = link) {
        TransferConfirmScreen(to = link.to, amount = link.amount)
        // nothing moves until the user taps Confirm inside the app
    }
}
```

```kotlin
// WRONG: tabs pile up copies of each other on the back stack
bottomBarItem.onClick = { navController.navigate(it.route) }

// RIGHT: single-top tabs with saved state, Back returns to start tab
bottomBarItem.onClick = {
    navController.navigate(it.route) {
        popUpTo(navController.graph.findStartDestination().id) { saveState = true }
        launchSingleTop = true
        restoreState = true
    }
}
```

## Checklist

- [ ] The navigation choice was the user's: project pattern, recorded `navigation:` config, or asked and recorded.
- [ ] Nothing was added at this stage without asking first — no new deep link surfaces or navigation libraries without approval.
- [ ] Routes are type-safe and carry IDs, not whole objects.
- [ ] One source of truth owns the back stack; Back behavior is designed and tested for every flow.
- [ ] Tabs and repeated destinations use single-top semantics; completed flows pop back to their hub.
- [ ] Every incoming URI is validated; deep links never perform destructive or privileged actions by themselves.
- [ ] Auth-gated destinations check the session and resume after login.
- [ ] App Links are verified with the release signing fingerprint and tested cold, warm, and logged-out.
- [ ] Navigation and screen state survive process death coherently.
