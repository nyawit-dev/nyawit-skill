# 04 — Logic and Architecture

This module governs how business logic is organized so it is easy to test, change, and understand — on Android, KMP, Ktor, or CLI. The right architecture makes it hard even for a small AI model to create a mess.

## Rules

### User choice

The architecture is the user's choice, not the AI's:

1. **Check the project first.** If the project already follows an architecture, stay consistent with it. Never re-architect existing code without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` has an `architecture: ...` line, that is the user's recorded choice — follow it without asking again.
3. **Ask the user.** For a new project with no recorded choice, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so the next task does not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **mvvm** | Most apps; screens with observable state | Simple and familiar; complex interaction ordering can get tangled |
| **mvi** | Screens with many interrelated interactions whose ordering must be tracked | Predictable single-state flow; more boilerplate per screen |
| **clean** | Long-lived products with rich business rules and multiple data sources | Maximum testability and independence; heaviest structure to maintain |
| **simple** | Small apps, prototypes, CLI tools | Fastest to write; logic and UI blur together as it grows |

Default recommendation if the user delegates the decision: **mvvm** with the layer separation below, moving to **mvi** only for screens that need it.

### Ask before adding

- Before adding new layers, use cases, or architecture components (interactors, mappers, state holders, event buses) beyond what the task requires, ask the user first: state what you want to add, why the current architecture cannot express the change, the alternatives (including adding nothing and extending the existing components), and the cost in boilerplate and indirection — then wait for approval.
- Before introducing a new pattern (e.g. switching a screen from MVVM to MVI, or adding a repository where none existed), ask first; pattern changes spread by imitation across the codebase.
- Do not add abstraction for hypothetical future needs; propose it when a second real use case appears, and let the user decide then.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict` | `balanced` | `flexible`, default `balanced`): `strict` means ask before any addition at all, `balanced` means ask before anything beyond the task as scoped, and `flexible` means additions the user has pre-approved in `.nyawit-skill/custom/` may proceed but must still be reported.
- This module's defaults are recommendations, not standards imposed on the project: recorded user choices and rules in `.nyawit-skill/custom/` override them whenever they differ.

### Layer separation

- Separate three layers: **presentation** (UI and ViewModel), **domain** (business models, use cases, repository interfaces), **data** (repository implementations, API, database, mappers).
- Dependencies always point inward: presentation → domain ← data. The domain knows nothing about Android, Ktor, Compose, or any framework.
- The UI must not call APIs/databases directly. The UI talks to the ViewModel; the ViewModel talks to use cases/repositories.
- Business logic must not live in the UI (Composable, Activity, route handler). The UI only renders state and forwards events.
- Network DTOs and database entities must not leak into the UI. Map them to domain models in the data layer.

### MVVM and MVI

- Use **MVVM** as the default pattern: the ViewModel holds state, the UI observes and renders it.
- Use **MVI** (single state + intent/event + reducer) when a screen has many interrelated interactions whose ordering needs tracking.
- One screen, one ViewModel. A ViewModel holds no reference to a View/Activity/UI Context.
- ViewModels receive dependencies through the constructor (see module 05), never create them inside the class.

### Unidirectional Data Flow (UDF)

- Data flows one way: UI event → ViewModel processes it → new state → UI re-renders.
- UI state is modeled as a single immutable object, ideally a `sealed interface` or a data class with clear fields.
- One-shot events (navigation, snackbar, toast) are separated from state, e.g. via a dedicated effects `Channel`/`SharedFlow`.
- The UI must never mutate state directly. The UI only sends events.

### State management with StateFlow

- The ViewModel exposes a read-only `StateFlow<UiState>`; `MutableStateFlow` is always private.
- Update state with `update { it.copy(...) }` to stay safe from race conditions, not by reading and writing back separately.
- Derive secondary state with `map` + `stateIn` when needed; do not duplicate the source of truth.
- The initial state must be clearly defined (e.g. `Loading`), not an ambiguous null.

### Repository and use cases

- The repository is the single door to data for the layers above it; it hides the data sources (network, cache, database) behind a domain interface.
- The repository decides caching and synchronization strategy, not the ViewModel.
- Create a use case when logic is used in more than one place or is complex enough to test on its own. One use case, one action, with an `operator fun invoke`.
- Do not blindly create use cases that merely forward a call with no logic; for simple cases, the ViewModel may use the repository directly.
- Use case names are verb + object: `GetUserProfile`, `SubmitOrder`, `ObserveCartItems`.

### Error handling

- Expected failures (network down, data not found, validation failed) are modeled as values, not exceptions thrown across layers.
- Use Kotlin's built-in `Result<T>` or a domain-specific sealed result class when failure kinds need distinguishing.
- Exceptions from the data layer (IOException, HttpException, SQLException) are caught in the repository and translated into domain failures. The UI must not know data-layer exception types.
- User-facing error messages are written in human language; technical details go to the log (see the logging module).
- `CancellationException` is always rethrown, never converted into an ordinary error.
- Never swallow an exception with an empty `catch` block.

### General logic rules

- Pure business logic is written as side-effect-free functions so it is easy to unit test.
- Time, randomness, and IDs come from replaceable dependencies (clock, generator), not static calls in the middle of logic.
- Validate input at system boundaries and in the domain; trust neither UI nor network data.
- Avoid global singletons for application state. Shared state is held by an injected class with a clear scope.

## Examples

```kotlin
// WRONG: UI calls the API directly, business logic in the Composable,
// data exceptions leak into the UI, state as free variables
@Composable
fun HomeScreen() {
    var items by remember { mutableStateOf<List<String>>(emptyList()) }
    LaunchedEffect(Unit) {
        try {
            val response = ApiClient.get("/items") // networking in the UI
            items = response.filter { it.price > 0 }.map { it.name } // logic in the UI
        } catch (e: IOException) {
            // UI knows about network exceptions
        }
    }
    LazyColumn { items(items) { Text(it) } }
}
```

```kotlin
// RIGHT: full UDF — UI only renders state and sends events,
// logic in ViewModel + use case, errors become domain values
sealed interface HomeUiState {
    data object Loading : HomeUiState
    data class Success(val itemNames: List<String>) : HomeUiState
    data class Error(val message: String) : HomeUiState
}

class HomeViewModel(
    private val getItems: GetItems,
) : ViewModel() {
    private val _state = MutableStateFlow<HomeUiState>(HomeUiState.Loading)
    val state: StateFlow<HomeUiState> = _state.asStateFlow()

    init { load() }

    fun onRetryClicked() = load()

    private fun load() {
        viewModelScope.launch {
            _state.value = HomeUiState.Loading
            _state.value = getItems().fold(
                onSuccess = { items -> HomeUiState.Success(items.map { it.name }) },
                onFailure = { HomeUiState.Error("Failed to load data. Try again.") },
            )
        }
    }
}

@Composable
fun HomeScreen(viewModel: HomeViewModel) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    when (val s = state) {
        HomeUiState.Loading -> LoadingIndicator()
        is HomeUiState.Success -> ItemList(s.itemNames)
        is HomeUiState.Error -> ErrorMessage(s.message, onRetry = viewModel::onRetryClicked)
    }
}
```

```kotlin
// WRONG: repository throws raw exceptions upward,
// network DTO used directly as the domain model
class ItemRepository(private val api: ItemApi) {
    suspend fun getItems(): List<ItemDto> = api.fetchItems() // can throw anything
}

// RIGHT: interface in domain, implementation in data,
// exceptions translated into Result, DTO mapped to domain
// domain
interface ItemRepository {
    suspend fun getItems(): Result<List<Item>>
}

// data
class ItemRepositoryImpl(
    private val api: ItemApi,
    private val ioDispatcher: CoroutineDispatcher = Dispatchers.IO,
) : ItemRepository {
    override suspend fun getItems(): Result<List<Item>> =
        withContext(ioDispatcher) {
            try {
                Result.success(api.fetchItems().map { it.toDomain() })
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                Result.failure(DataException("Failed to fetch items", e))
            }
        }
}
```

```kotlin
// WRONG: state mutated from many places with no pattern,
// separate read-then-write is race-prone
_state.value = _state.value.copy(count = _state.value.count + 1)

// RIGHT: atomic one-way update from the ViewModel
_state.update { it.copy(count = it.count + 1) }
```

## Checklist

- [ ] The architecture was the user's choice: existing project pattern, recorded config (`architecture`), or asked and recorded in `.nyawit-skill/config.md`.
- [ ] Presentation/domain/data layers separated; domain is framework-free.
- [ ] UI does not call APIs/databases and contains no business logic.
- [ ] Data flows one way: event → ViewModel → state → UI.
- [ ] UI state is a single immutable object exposed as a read-only `StateFlow`.
- [ ] One-shot effects separated from state.
- [ ] Repository hides data sources behind a domain interface.
- [ ] DTOs/entities do not leak into the UI; they are mapped to domain models.
- [ ] Expected errors modeled as values (`Result`/sealed), not exceptions crossing layers.
- [ ] No empty `catch`; `CancellationException` rethrown.
- [ ] Pure logic separated and unit-testable without a framework.
- [ ] Nothing was added at this stage — no new layers, use cases, or architecture components — without asking the user first.
