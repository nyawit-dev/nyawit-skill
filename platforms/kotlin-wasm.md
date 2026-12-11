# Platform — Kotlin/Wasm

A guide specific to Kotlin/Wasm browser apps: Compose for Web on Wasm, JS interop, bundle-size discipline, static deployment, and an honest account of where the target is still maturing.

## Rules

### User choice

Whether the web target is Wasm or JS is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already targets one of them, follow it. Never switch targets without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `web-target: wasm|js`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Kotlin/Wasm** (`wasmJs`) | Compose Multiplatform UI in the browser, shared Kotlin code, compute-heavy logic | Larger initial download, younger tooling, browser support is modern-only, smaller library ecosystem |
| **Kotlin/JS** (`js`) | DOM-heavy sites, deep npm ecosystem use, maximum browser compatibility | No Compose Multiplatform canvas UI path, JS performance characteristics, different interop model |

Default if the user delegates the decision: Wasm for Compose Multiplatform apps sharing UI with other targets; JS when the app is DOM-centric or must run in older browsers.

### Ask before adding

- Before adding JS dependencies, npm packages, or browser-only features that break portability of shared code, stop and ask the user first. State what would be added, why, the alternatives — including adding nothing — and the cost in bundle size, maintenance, and lock-in.
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Project setup

- Use the `wasmJs` target in a Kotlin Multiplatform project; keep shared logic in `commonMain` and browser-specific code in `wasmJsMain` behind interfaces, not scattered `expect`/`actual` for everything.
- Entry point is a `main()` that mounts the app into a DOM element; the host `index.html` provides the canvas/container and loads the generated script.
- Verify current Kotlin, Compose Multiplatform, and Gradle plugin versions against official documentation before scaffolding (module 02) — this target moves fast and stale templates break.
- Configure the dev server for local work and a production build (`wasmJsBrowserProductionWebpack` or the current equivalent task) for release; never ship a development bundle.

### Compose for Web (Wasm)

- Compose Multiplatform renders to a canvas: the UI is pixels, not DOM. That gives pixel-identical UI with other targets, but text selection, find-in-page, and screen-reader semantics are limited compared to real DOM.
- Provide semantics/accessibility information where the framework supports it, and do not use canvas UI for content-heavy pages that need SEO or deep accessibility — that is a Kotlin/JS or plain web job.
- Handle canvas resizing and device pixel ratio so the UI stays crisp and correctly sized on window resize and zoom.
- Fonts and images are bundled resources: subset fonts, compress images, and load heavy assets lazily; every kilobyte is downloaded before first paint.

### JS interop

- Interop goes through `@JsFun`, external declarations, and `JsAny` types. Keep the interop surface small and wrap it in typed Kotlin interfaces so the rest of the code never sees raw JS.
- Browser APIs (fetch, localStorage, history, notifications) are accessed via interop or kotlinx-browser where available; isolate them in `wasmJsMain` implementations of common interfaces.
- Data crossing the boundary must be converted explicitly; do not assume Kotlin and JS objects are interchangeable.
- npm dependencies are declared in Gradle (`npm(...)` in the wasmJs source set) and bundled by webpack — each one grows the download and the supply-chain surface. Prefer Kotlin libraries and stdlib first.

### Bundle size and performance

- The Wasm binary plus JS glue is the price of admission: measure the production bundle size, set a budget, and check it in CI.
- Enable production optimizations (dead-code elimination, minification) and serve with compression (gzip/brotli) and long-lived cache headers on hashed assets.
- Show a loading indicator in `index.html` itself, before the bundle arrives; a blank white page while megabytes download reads as broken.
- Split or lazy-load heavy features where the tooling supports it; do not make the first screen pay for rarely used code.
- Avoid blocking the main thread with heavy computation; chunk long work or move it to a Web Worker via interop when it matters.

### Deployment

- The output is a **static site**: HTML, JS, Wasm, and assets. Deploy to any static host (GitHub Pages, Netlify, Cloudflare Pages, nginx) — no server runtime is required.
- The host must serve `.wasm` with the `application/wasm` MIME type, or streaming compilation fails and startup slows or breaks.
- For client-side routing, configure the host to fall back to `index.html` for unknown paths, and test deep links after deploying.
- Set caching deliberately: immutable hashed assets cached long, `index.html` cached short or not at all, so updates actually reach users.

### Maturity limits — be honest

- Kotlin/Wasm is stable for production use in its lane, but the ecosystem is younger: fewer libraries publish Wasm artifacts, debugging in browser devtools is less mature than JS, and some APIs are still evolving.
- Browser support requires a modern engine with Wasm GC; older browsers will not run the app at all. State the requirement instead of failing silently.
- When a needed library has no Wasm artifact, the options are interop to a JS equivalent, a common-code replacement, or Kotlin/JS — present that choice to the user instead of quietly rewriting.
- Check the official Kotlin/Wasm documentation for current limitations before promising a feature (module 02).

## Examples

```kotlin
// WRONG: raw JS interop scattered through shared logic
// commonMain
fun saveToken(token: String) {
    js("localStorage.setItem('token', token)") // does not compile in common code,
}                                              // and couples logic to the browser

// RIGHT: common interface, browser implementation in wasmJsMain
// commonMain
interface TokenStorage {
    fun save(token: String)
    fun load(): String?
}

// wasmJsMain
@JsFun("(key, value) => localStorage.setItem(key, value)")
private external fun localStorageSet(key: String, value: String)

@JsFun("(key) => localStorage.getItem(key)")
private external fun localStorageGet(key: String): String?

class BrowserTokenStorage : TokenStorage {
    override fun save(token: String) = localStorageSet("token", token)
    override fun load(): String? = localStorageGet("token")
}
```

```kotlin
// WRONG: mounting Compose with no loading state and no size handling
fun main() {
    CanvasBasedWindow { App() } // blank page until the bundle loads,
}                               // fixed canvas breaks on resize

// RIGHT: mount into the host page element; index.html shows a loader
// that this code replaces once the first frame is ready
@OptIn(ExperimentalComposeUiApi::class)
fun main() {
    ComposeViewport(document.body!!) {
        App()
    }
}
```

```html
<!-- index.html: loader visible before the Wasm bundle arrives -->
<body>
  <div id="loading">Loading…</div>
  <script src="app.js"></script>
</body>
```

```kotlin
// WRONG: adding an npm package for something the stdlib already does
// build.gradle.kts
wasmJs {
    dependencies {
        implementation(npm("lodash", "4.17.21")) // megabytes for chunked()
    }
}

// RIGHT: stdlib first; npm only after asking, with size cost stated
val pages = items.chunked(20)
```

## Checklist

- [ ] `wasmJs` target with shared logic in `commonMain`, browser code isolated in `wasmJsMain`.
- [ ] Versions verified against current official documentation before scaffolding.
- [ ] Canvas UI limits understood: accessibility/SEO needs assessed, semantics provided.
- [ ] JS interop wrapped in typed Kotlin interfaces; no raw JS in shared code.
- [ ] Production bundle measured against a budget, compressed, loading indicator shown.
- [ ] Static deployment serves `application/wasm`, routing fallback and cache headers set.
- [ ] Browser support requirement (Wasm GC) stated; missing-library plan presented to the user.
- [ ] The choice was the user's: existing project pattern, recorded config in `.nyawit-skill/config.md`, or asked, decided, and recorded — not decided unilaterally.
- [ ] Nothing was added at this stage without asking first and receiving approval.
