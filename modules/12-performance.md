# 12 — Performance

Fast is a feature, but guessing is not optimization. This module governs measuring before optimizing, Compose performance, startup, memory, and size — with evidence, not folklore.

## Rules

### User choice

The performance budget is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already has budgets, benchmarks, or baseline profiles, follow them. Never remove them without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `performance-budget: standard|strict`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Standard** | Most apps: no jank in main flows, sane startup, measured fixes for reported slowness | Low overhead; extreme cases may need a later pass |
| **Strict** | Low-end devices, large lists/media, performance as a selling point | Baseline profiles, macrobenchmarks in CI, size budgets; real ongoing cost |

Default if the user delegates the decision: standard, and raise strict if target devices are low-end (e.g. Android TV boxes, entry-level phones).

### Ask before adding

- Before adding a performance library, caching layer, or optimization work beyond the task, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing or reusing what already exists — and the cost (new dependencies, maintenance, runtime or migration impact, lock-in, and money where relevant).
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Measure before optimizing

- **No measurement, no optimization.** Reproduce the slowness, measure it (Android Studio Profiler, Macrobenchmark, `measureTimeMillis` around the suspect, server timings), fix the measured bottleneck, measure again. Report before/after numbers.
- Optimize the hot path users feel: startup, scrolling, the main action of each screen. A micro-optimization nobody can feel is code churn, not performance work.
- Beware premature optimization that costs readability: clear code first (module 01), optimize where evidence points.
- Test on hardware like the user's: a flagship emulator hides jank that a low-end TV box or entry phone exposes.

### Compose performance

- Pass stable parameters: prefer immutable data (`val`, data classes with stable types, `@Immutable`/`@Stable` where truthful) so Compose can skip recomposition. Unstable collections (`MutableList`, plain `List` from unstable sources) defeat skipping — use immutable wrappers or annotate honestly.
- Hoist state and read it as low as possible: reading a frequently changing state high in the tree recomposes everything below it. Defer reads with lambdas (`Modifier.offset { }`, `graphicsLayer { }`) for animations and scroll.
- Lists use `LazyColumn`/`LazyRow` with stable `key`s; never render a long list with `Column` + `forEach`. Item content must be cheap: no heavy computation, formatting, or image decoding inside item composition.
- `remember` expensive calculations; `derivedStateOf` for state computed from other state. Do not allocate objects (formatters, painters, lambdas capturing changing values) on every recomposition in hot paths.
- Images load through an image library (Coil) sized to their display size, with placeholders; never decode full-resolution bitmaps into thumbnails.

### Startup and size

- Keep `Application.onCreate` and the first screen's work minimal: defer non-essential initialization (analytics, prefetch, heavy DI graphs) until after first frame or to background.
- Ship a Baseline Profile for Android release builds so critical paths are AOT-compiled; it is the cheapest large startup win available.
- R8 shrinking and resource shrinking on in release; check APK/AAB size after adding dependencies and report growth. Split by ABI/density via app bundles instead of shipping every native library to every device.
- Avoid reflection-heavy or annotation-processing-heavy libraries on the startup path when a lighter alternative exists — but only switch with measurement and user approval (ask before adding, above).

### Memory and leaks

- Never hold Activity/Context, View, or Compose state in singletons or static fields (see module 05 scope rules). Use `applicationContext` where a long-lived context is unavoidable.
- Collect flows lifecycle-aware (`collectAsStateWithLifecycle`, `repeatOnLifecycle`); a collector that outlives its screen leaks and wastes work.
- Cancel work with its scope: coroutines belong to a lifecycle (`viewModelScope`, request scope), never `GlobalScope`. Long loops check cancellation.
- Large data streams, it does not load whole: paginate lists and database queries, stream files instead of reading them fully into memory.

### Coroutines and threading

- Main thread does UI only. Disk, network, parsing, and heavy computation run on `Dispatchers.IO`/`Default` as appropriate; injecting dispatchers (module 05) keeps this testable (module 07).
- Do not block threads: no `Thread.sleep`, no `runBlocking` in app/server request paths, no synchronous I/O on the main thread.
- Structured concurrency: fan-out with `async`/`awaitAll` where independent, and bound parallelism for bulk work instead of launching unbounded coroutines.

## Examples

```kotlin
// WRONG: unstable parameter + heavy work inside composition, recomposes constantly
@Composable
fun ProductList(products: MutableList<Product>) {
    Column {
        products.forEach { product ->
            val label = SimpleDateFormat("dd MMM yyyy").format(product.createdAt)
            Text("${product.name} — $label")
        }
    }
}

// RIGHT: stable model, lazy list with keys, formatting done once in the mapper
@Immutable
data class ProductUi(val id: String, val name: String, val createdLabel: String)

@Composable
fun ProductList(products: List<ProductUi>) {
    LazyColumn {
        items(products, key = { it.id }) { product ->
            Text("${product.name} — ${product.createdLabel}")
        }
    }
}
```

```kotlin
// WRONG: reading scroll state high in the tree recomposes the whole screen
@Composable
fun Screen(scrollState: ScrollState) {
    val offset = scrollState.value // read here: everything below recomposes
    Column(Modifier.offset(y = offset.dp)) { /* entire screen */ }
}

// RIGHT: defer the read into the layout phase with a lambda
@Composable
fun Screen(scrollState: ScrollState) {
    Column(Modifier.offset { IntOffset(0, scrollState.value) }) { /* entire screen */ }
}
```

```kotlin
// WRONG: heavy initialization blocking the first frame
class App : Application() {
    override fun onCreate() {
        super.onCreate()
        Analytics.init(this)          // network + disk
        ImageCache.warmUp(this)       // decodes bitmaps
        SyncEngine.start(this)        // starts workers
    }
}

// RIGHT: minimal onCreate; defer the rest until after first frame / background
class App : Application() {
    override fun onCreate() {
        super.onCreate()
        startKoin { modules(appModule) } // graph definition only, lazy creation
    }
}
```

```kotlin
// WRONG: optimizing by feel, no numbers, readability sacrificed
// "StringBuilder is faster" sprinkled through cold code paths

// RIGHT: measure, fix the bottleneck, report before/after
val elapsed = measureTimeMillis { repository.refresh() }
logger.info { "refresh took ${elapsed}ms" } // 1840ms before, 210ms after batching
```

```kotlin
// WRONG: singleton holding an Activity — leak plus stale UI references
object Tracker {
    lateinit var activity: Activity
}

// RIGHT: applicationContext for long-lived needs, nothing UI-shaped in singletons
class Tracker(context: Context) {
    private val appContext = context.applicationContext
}
```

## Checklist

- [ ] Performance budget was the user's choice (project pattern, recorded `performance-budget:` in config, or asked and recorded).
- [ ] Nothing was added at this stage (performance library, caching layer, premature optimization) without asking first and receiving approval.
- [ ] Every optimization is backed by before/after measurement on representative hardware, reported with numbers.
- [ ] Compose parameters are stable, long lists are lazy with keys, and item composition does no heavy work.
- [ ] State reads are deferred where they change frequently (scroll/animation) instead of recomposing whole screens.
- [ ] Startup path is minimal, non-essential init deferred, Baseline Profile shipped for Android release.
- [ ] Release build has R8/resource shrinking on; size growth from new dependencies was checked and reported.
- [ ] No Activity/View/Compose state held by singletons; flows collected lifecycle-aware; no `GlobalScope`.
- [ ] Main thread does UI only; dispatchers are injected and heavy work runs off-main.
- [ ] Large data is paginated/streamed, not loaded whole into memory.
