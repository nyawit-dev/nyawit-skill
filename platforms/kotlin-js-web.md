# Platform — Kotlin/JS Web

Kotlin/JS compiles Kotlin to JavaScript for the browser. This module governs framework choice, bundle size, JS interop, browser APIs, and honest limits: Kotlin/JS is a client-side SPA technology, not an SEO or server-rendering answer by default. For Wasm targets see `platforms/kotlin-wasm.md`.

## Rules

### User choice

The web framework is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already uses a framework, follow it. Never migrate without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `web-framework: kobweb|kvision|fritz2|react|plain`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Kobweb** (`web-framework: kobweb`) | Compose-HTML sites/apps with routing, static export | Opinionated full-stack model; smaller community than React |
| **KVision** (`web-framework: kvision`) | Business apps, rich widgets, full-stack with Ktor | Widget-heavy style; less idiomatic for content sites |
| **Fritz2** (`web-framework: fritz2`) | Reactive UIs, fine-grained state, small footprint | Functional/reactive learning curve |
| **React wrappers** (`web-framework: react`) | Teams already in React, huge component ecosystem | Wrapper churn, JS-ecosystem gravity, less Kotlin-idiomatic |
| **Plain DOM + kotlinx-html** (`web-framework: plain`) | Tiny widgets, embeds, no-framework pages | You build routing/state/rendering yourself |

Default if the user delegates the decision: Kobweb for a new site/app, plain DOM for a small embed. See `docs/frameworks.md` for the catalog.

### Ask before adding

- Before adding npm dependencies, a CSS framework, analytics/tracking scripts, a service worker, or a backend-for-frontend, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing or reusing what already exists — and the cost (bundle size, maintenance, privacy/consent impact, lock-in, and money where relevant).
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Honest limits: SEO and SSR

- A Kotlin/JS SPA renders in the browser; search engines and link previews see an empty shell unless the framework exports static HTML (Kobweb static export) or a server pre-renders.
- Say this before building, not after: if the user needs SEO, social previews, or fast first paint on content pages, the honest options are static export, a server-rendered site (Ktor + kotlinx-html), or a different stack. Do not promise SEO from a client-only SPA.
- Measure and report the production bundle size (gzipped) with every release; Kotlin/JS bundles are not small by default.

### Bundle size and performance

- Ship the production build (`browserProductionWebpack` or framework equivalent) with dead-code elimination; never deploy the development bundle.
- Import npm libraries deliberately: one heavy dependency can exceed the whole Kotlin runtime. Prefer Kotlin libraries (Ktor client, kotlinx-serialization) over JS equivalents.
- Code-split by route when the framework supports it; lazy-load heavy screens and editors.
- Set long cache headers on hashed assets and no-cache on `index.html`; a stale shell pointing at deleted chunks is a classic outage.
- Images are sized and compressed for the web; no multi-megabyte hero images because the design file had them.

### JS interop

- Declare external APIs with typed `external` declarations in one interop file per library; never scatter `dynamic` or `js("...")` calls through business logic.
- Wrap `dynamic` at the boundary and convert to Kotlin types immediately; `dynamic` must not leak into domain code.
- Pin npm dependency versions in the Gradle build; a floating JS dependency is a supply-chain and reproducibility risk.
- Remember Kotlin/JS numbers: `Long` is not a JS number, `Int` overflow behaves differently from the JVM — validate at API boundaries.

### Browser APIs, state, and security

- Routing uses the History API with real URLs; deep links and refresh on any route must work (server fallback to `index.html` configured and tested).
- Persist only what is needed in `localStorage`/`IndexedDB`; never store tokens or secrets in `localStorage` — prefer HttpOnly cookies from the backend.
- All server data is untrusted: render text as text, never inject raw HTML from API responses (XSS). Sanitizing is the exception, with a named library and a reason.
- Handle offline and slow networks explicitly: loading, error, and retry states for every fetch; no infinite spinners.
- Accessibility is not optional: semantic HTML, labels on inputs, focus management on route change, keyboard operability, contrast.
- Test in a real browser engine (Karma/Playwright via the framework's test setup); logic tests run in Node, DOM behavior does not.

## Examples

```kotlin
// WRONG: dynamic leaking everywhere, raw HTML injection, token in localStorage
fun showUser(json: dynamic) {
    document.getElementById("app")!!.innerHTML = "<h1>${json.name}</h1>" // XSS
    window.localStorage.setItem("token", json.token as String)           // stealable
}

// RIGHT: typed model at the boundary, text rendered as text
@Serializable
data class User(val id: Long, val name: String)

fun showUser(user: User) {
    val heading = document.createElement("h1")
    heading.textContent = user.name // never innerHTML with server data
    document.getElementById("app")?.replaceChildren(heading)
}
```

```kotlin
// RIGHT: typed external declaration, wrapped once, used as Kotlin
external interface ChartOptions { var type: String; var data: dynamic }

@JsModule("chart.js")
external class Chart(ctx: dynamic, options: ChartOptions)

fun renderSalesChart(canvasId: String, labels: List<String>, values: List<Int>) {
    val ctx = (document.getElementById(canvasId) as HTMLCanvasElement)
        .getContext("2d")
    val options = js("({})").unsafeCast<ChartOptions>().apply {
        type = "bar"
        data = js("({ labels: [], datasets: [{ data: [] }] })")
    }
    // dynamic stays inside this interop wrapper; callers see Kotlin types only
    Chart(ctx, options)
}
```

## Checklist

- [ ] Framework is the recorded choice; SEO/SSR limits were stated honestly before building.
- [ ] Production bundle built with DCE; gzipped size measured and reported; cache headers correct.
- [ ] npm dependencies are pinned and justified; heavy libraries were approved, not assumed.
- [ ] Interop is typed and contained; no `dynamic`/`js()` in domain code; `Long`/number pitfalls handled.
- [ ] Deep links and refresh work on every route; loading/error/retry states exist for fetches.
- [ ] No tokens in `localStorage`; server data rendered as text, never raw HTML.
- [ ] Semantic HTML, labels, focus management, keyboard operability verified in a real browser.
- [ ] The choice was the user's: existing project pattern, recorded config in `.nyawit-skill/config.md`, or asked, decided, and recorded — not decided unilaterally.
- [ ] Nothing was added at this stage without asking first and receiving approval.
