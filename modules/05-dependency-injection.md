# 05 — Dependency Injection

This module governs how objects receive their dependencies across all Kotlin frameworks. Correct dependency injection keeps code loosely coupled, easy to test, and free of hidden singletons. The DI approach used is the **user's choice**, not a unilateral AI decision.

## Rules

### Core concepts

- Dependencies are provided from outside through the constructor. A class does not create its own heavy dependencies (repository, HTTP client, database) inside its body.
- Program against interfaces, not concrete implementations, for dependencies that have more than one implementation or need replacing in tests.
- There is one **composition root**: a single place at application startup where the whole object graph is assembled. Outside it, nothing assembles dependencies manually.
- Hidden service locators are forbidden: calling `ServiceLocator.get()`, `KoinJavaComponent.get()`, or a global singleton from the middle of business logic. Dependencies must be visible in the constructor.
- Do not inject something that is not used, and do not inject the whole container into a class.

### User choice

The DI approach is determined by the user. The AI's job is to offer the options with their trade-offs, not to decide alone:

1. **Check first.** If the project already uses a particular approach, follow it. Never migrate DI without an explicit user request.
2. **Check the configuration.** If `.nyawit-skill/config.md` exists with a `dependency-injection: ...` line, that is the user's recorded choice — use it without asking again.
3. **Ask the user.** If it is a new project with no recorded choice, offer the options below with a recommendation for the platform, then wait for the user's decision before writing DI code.
4. **Record the choice.** Once the user chooses, write it to `.nyawit-skill/config.md` so the next task does not ask again.

| Choice | Good for | Trade-off |
|---|---|---|
| **Koin** | KMP, Compose Multiplatform, Ktor, CLI, Android | Runs on all Kotlin targets, lightweight DSL; binding errors surface only at runtime |
| **Hilt** | Pure Android, deep Jetpack integration (WorkManager, Navigation, SavedState) | Compile-time safe, the Android standard; Android-only, annotation boilerplate |
| **Manual** | Small projects, libraries, examples, simple CLIs | Most transparent, no dependencies; manual assembly gets error-prone as the graph grows |
| **Kodein** | Multiplatform needing type-safe DSL-based DI | A Koin alternative; smaller community and fewer examples |

Default recommendation if the user leaves the decision to the AI: Koin for multiplatform/Ktor/CLI, Hilt for pure Android, manual for small projects/libraries.

Other rules:

- One project, one primary approach. Do not mix Koin and Hilt in one application without a strong written reason.
- A library you publish must not force a particular DI framework on its users; provide public constructors and let users assemble it themselves.

### Ask before adding

- Before adding a DI framework or library (Koin, Hilt, Kodein, or any other) to a project that does not have one, ask the user first: state what you want to add, why constructor injection alone is not enough, the alternatives (including adding nothing and wiring manually in the composition root), and the cost in dependencies, build setup, and learning curve — then wait for approval.
- Before adding new bindings, modules, or scopes beyond what the task requires, ask first; every binding is surface area the user must maintain, so do not pre-register objects "just in case".
- Never add a second DI approach alongside the existing one without explicit approval, even for a single feature.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict` | `balanced` | `flexible`, default `balanced`): `strict` means ask before any addition at all, `balanced` means ask before anything beyond the task as scoped, and `flexible` means additions the user has pre-approved in `.nyawit-skill/custom/` may proceed but must still be reported.
- This module's defaults are recommendations, not standards imposed on the project: recorded user choices and rules in `.nyawit-skill/custom/` override them whenever they differ.

### Koin

- Define bindings in `module { }` per feature/layer, e.g. `dataModule`, `domainModule`, `featureHomeModule`.
- Use `single { }` for application-lifetime objects (HTTP client, database, repository), `factory { }` for a new object per request, and `viewModel { }` for ViewModels.
- Use `bind` to bind an implementation to its interface: `single<ItemRepository> { ItemRepositoryImpl(get()) }`.
- Call `startKoin { modules(...) }` once at the application entry point (Android Application class, `main()` for Ktor/desktop/CLI).
- In Compose, obtain ViewModels with `koinViewModel()`; in non-Compose code, prefer constructor injection and let Koin fill it via `get()` inside module definitions only.
- Add a `named("...")` qualifier when two bindings share a type, e.g. two different `CoroutineDispatcher`s.

### Hilt (Android)

- Annotate the Application with `@HiltAndroidApp`, Activities/Fragments with `@AndroidEntryPoint`, ViewModels with `@HiltViewModel` and `@Inject constructor`.
- Bind interfaces to implementations with `@Binds` in an abstract module; provide third-party library objects with `@Provides`.
- Use qualifiers (`@IoDispatcher`, `@ApplicationContext`) to distinguish bindings of the same type.
- Scope follows Hilt components: `@Singleton` for application lifetime, `@ViewModelScoped` for ViewModel lifetime, `@ActivityRetainedScoped` when it must survive rotation.
- Do not use field injection (`@Inject lateinit var`) in ordinary classes; that is only for framework-created classes (Activity, Fragment, Service, Worker).

### Manual DI

- Assemble the object graph at the composition root, e.g. an `AppContainer` class created in `main()` or the Application, then pass dependencies through constructors.
- This approach must be understood before using a framework: a DI framework only automates the same assembly.
- Suitable for CLIs, libraries, and small applications; when the graph grows and manual assembly gets error-prone, migrate to Koin/Hilt.

### Scope and lifecycle

- A dependency's lifetime must not accidentally exceed its user's. Application-lifetime objects must not hold an Activity/UI Context — that is a memory leak.
- On Android, inject `applicationContext`, not an Activity context, into singletons.
- Per-request objects on a server (Ktor) are created per call (`factory`/request scope), not singletons holding user state.
- Close resources that open connections (HTTP client, database) when the application stops, especially on servers and CLIs.
- For tests, replace bindings with fakes via test modules (Koin `loadKoinModules`/override, Hilt `@TestInstallIn`, or manual construction). Production code must not be changed for tests.

## Examples

```kotlin
// WRONG: class creates its own dependencies and grabs a
// global singleton mid-logic — untestable
class HomeViewModel : ViewModel() {
    private val repository = ItemRepositoryImpl(ApiClient.create())
    fun load() {
        val logger = ServiceLocator.get<Logger>()
        logger.log("loading")
    }
}

// RIGHT: all dependencies come through the constructor
class HomeViewModel(
    private val getItems: GetItems,
    private val logger: Logger,
) : ViewModel() {
    fun load() {
        logger.log("loading")
    }
}
```

```kotlin
// RIGHT: Koin — module per layer, binding to interface,
// startKoin once at the entry point
val dataModule = module {
    single { HttpClient(CIO) { install(ContentNegotiation) { json() } } }
    single { ItemApi(get()) }
    single<ItemRepository> { ItemRepositoryImpl(get()) }
}

val domainModule = module {
    factory { GetItems(get()) }
}

val homeModule = module {
    viewModel { HomeViewModel(get(), get()) }
}

// In the Application (Android) or main() (Ktor/desktop/CLI)
fun initDi() {
    startKoin {
        modules(dataModule, domainModule, homeModule)
    }
}
```

```kotlin
// RIGHT: Hilt — @Inject constructor, @Binds for the interface,
// qualifier for the dispatcher
@HiltViewModel
class HomeViewModel @Inject constructor(
    private val getItems: GetItems,
) : ViewModel()

@Module
@InstallIn(SingletonComponent::class)
abstract class RepositoryModule {
    @Binds
    abstract fun bindItemRepository(impl: ItemRepositoryImpl): ItemRepository
}

class ItemRepositoryImpl @Inject constructor(
    private val api: ItemApi,
    @IoDispatcher private val ioDispatcher: CoroutineDispatcher,
) : ItemRepository
```

```kotlin
// WRONG: singleton holding an Activity — memory leak
class AnalyticsTracker(private val activity: Activity)

// RIGHT: singleton using applicationContext
class AnalyticsTracker(private val context: Context) // filled with applicationContext
```

```kotlin
// RIGHT: manual DI — composition root assembles the whole graph,
// no framework, transparent for small projects/CLIs
class AppContainer {
    private val httpClient = HttpClient(CIO) {
        install(ContentNegotiation) { json() }
    }
    private val itemApi = ItemApi(httpClient)
    private val itemRepository: ItemRepository = ItemRepositoryImpl(itemApi)
    val getItems = GetItems(itemRepository)
}

fun main() {
    val container = AppContainer()
    // pass container.getItems to consumers through constructors
}
```

```kotlin
// WRONG: pulling a dependency from the container mid-logic
class SubmitOrder {
    private val repository = KoinJavaComponent.get<ItemRepository>(ItemRepository::class.java)
}

// RIGHT: dependency clearly visible in the constructor
class SubmitOrder(
    private val repository: ItemRepository,
)
```

## Checklist

- [ ] All dependencies come through the constructor; no heavy dependency creation inside classes.
- [ ] No service locator or global singleton grabs in the middle of logic.
- [ ] One composition root; `startKoin`/`@HiltAndroidApp` only at the entry point.
- [ ] The DI approach is the user's choice: following the existing project/config, or asked and recorded in `.nyawit-skill/config.md` — never decided unilaterally.
- [ ] Interface-to-implementation bindings are explicit (`single<Interface>`, `@Binds`).
- [ ] Scopes are correct: singleton for application lifetime, factory/per-request for transient state.
- [ ] Singletons do not hold an Activity/UI Context.
- [ ] Qualifiers used for same-type bindings.
- [ ] Tests can replace dependencies with fakes without changing production code.
- [ ] Connection-holding resources are closed when the application stops.
- [ ] Nothing was added at this stage — no DI framework/library and no bindings beyond the task — without asking the user first.
