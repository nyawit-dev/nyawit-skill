# 01 — Idiomatic Kotlin Code Writing

This module governs how to write clean, safe, maintainable Kotlin code across all Kotlin-based frameworks. Follow these rules for every file you write or change, without exception.

## Rules

### User choice

The code style is the user's choice, not the AI's:

1. **Check the project first.** If the project already has an established style (formatter/linter config, `.editorconfig`, consistent naming and formatting), follow it. Never reformat or restyle existing code without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` has a `code-style: ...` line, that is the user's recorded choice — follow it without asking again.
3. **Ask the user.** For a new project with no recorded choice, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so the next task does not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **official** | Most projects; the Kotlin official style guide and IDE formatting | Zero setup; enforcement is manual, drift creeps in on larger teams |
| **ktlint** | Teams that want formatting enforced automatically in CI | Opinionated formatting, auto-fixable; occasional fights with the formatter |
| **detekt** | Projects that also want static analysis (complexity, code smells) on top of formatting | Deepest checks; more configuration and slower runs |

Default recommendation if the user delegates the decision: **official** style with ktlint in CI once more than one person writes code.

### Ask before adding

- Before adding new files, classes, or abstractions beyond what the task requires, ask the user first: state what you want to add, why it is needed, the alternatives (including adding nothing and solving it inside the existing code), and the cost in complexity and maintenance — then wait for approval.
- Before adding new code-style tooling (ktlint/detekt configuration, formatter rules, `.editorconfig` changes), ask first with the same what/why/alternatives/cost summary; tooling changes affect every future commit, so never slip them in as a side effect.
- Never reformat, rename, or restyle untouched code as part of an unrelated task; propose it separately and wait for approval, since mass formatting buries the real diff.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict` | `balanced` | `flexible`, default `balanced`): `strict` means ask before any addition at all, `balanced` means ask before anything beyond the task as scoped, and `flexible` means additions the user has pre-approved in `.nyawit-skill/custom/` may proceed but must still be reported.
- This module's defaults are recommendations, not standards imposed on the project: recorded user choices and rules in `.nyawit-skill/custom/` override them whenever they differ.

### Naming

- Use `PascalCase` for classes, interfaces, objects, and type aliases.
- Use `camelCase` for functions, variables, and properties.
- Use `UPPER_SNAKE_CASE` only for `const val` constants and truly constant values in a `companion object`.
- Name things by intent, not by type: `userRepository`, not `repo` or `dataManager2`.
- Functions returning `Boolean` start with `is`, `has`, or `can`: `isValid()`, `hasAccess()`.
- Suspend functions that fetch data get clear verb names: `fetchUser()`, `saveOrder()`, not `getData2()`.
- Avoid uncommon abbreviations. `cfg`, `mgr`, `usr` are forbidden; write `config`, `manager`, `user`.
- One main public class per file, and the file name matches that class.

### Null-safety

- Never use `!!` in production code. That operator turns a logic error into a crash.
- Handle nullable values explicitly with `?.`, `?:`, `let`, or an early return.
- Declare a nullable type only if the value may genuinely be absent. Do not make everything nullable "just in case".
- Use `requireNotNull()` or `checkNotNull()` with a clear message only for invariants whose violation is a programmer bug.
- At system boundaries (user input, network responses, database), validate and convert to non-null types as early as possible.

### Immutability and data models

- Prefer `val` over `var`. Use `var` only for local state that genuinely changes.
- Use `data class` for pure data models without heavy logic.
- Use `sealed class` or `sealed interface` for closed sets of states, such as operation results and UI state.
- Use `enum class` for fixed choices with no extra data.
- Collections exposed outside a class must be read-only: `List`, `Set`, `Map`. Keep the mutable version as a private property.
- Never mutate an object received as a parameter. Make a copy with `copy()`.

### Functions and classes

- One function, one responsibility. If a function exceeds ~30 lines or branches deeply, split it.
- At most 4 parameters per function. Beyond that, group them into a parameter data class.
- Prefer pure functions for logic: same input, same output, no side effects.
- Use extension functions to add behavior to types you do not own, and put them in a clearly named file, e.g. `StringExt.kt`.
- Use scope functions according to their intent: `let` for nullable transformation, `apply` for object configuration, `also` for side effects, `run`/`with` for grouping member access.
- Avoid nesting deeper than 3 levels. Use early returns and guard clauses.

### Comments and documentation standard

Code documents itself; comments do not decorate it.

- **No inline comments by default.** Do not write `//` comments inside
  function bodies. If a line needs a comment to be understood, rename,
  extract a named function/constant, or restructure until it does not.
  A comment that repeats the code, narrates the next line, or marks a
  section (`// --- helpers ---`) is deleted, not kept.
- **The one exception** is a *why* that the code cannot express: a
  platform quirk, a workaround with its issue link, a non-obvious
  constraint (ordering, threading, protocol). One short line, stating
  the constraint and its source. `TODO` only with an owner and an issue
  reference; a bare `TODO` is unfinished work, not documentation.
- **Documentation is standardized KDoc, and only where it belongs:**
  public API of a library/module (public classes, interfaces, functions,
  properties that other modules consume). Private and internal code gets
  no KDoc — its names and tests are the documentation.
- **KDoc format is fixed**, same shape everywhere:

```kotlin
/**
 * One-sentence summary of what this is for, ending with a period.
 *
 * Optional short paragraph: behavior, constraints, threading.
 *
 * @param name What the caller passes, and any constraint on it.
 * @return What comes back, including empty/null meaning.
 * @throws IllegalStateException When the caller misuses it.
 */
```

  Summary first, blank line, details, then `@param`/`@return`/`@throws`
  in that order. No `@author`, no dates, no changelog inside KDoc, no
  restating the signature in prose.
- **File headers:** none, unless the project license requires one — then
  exactly the project's standard header, nothing personal.
- Recorded choice `documentation-style: kdoc|minimal|none` in
  `.nyawit-skill/config.md` may tighten this (minimal = summary line
  only; none = no KDoc even on public API, for apps that never publish
  an API). It never loosens the no-inline-comments rule unless the
  user's custom rules say so.

### Coroutines and Flow

- Never use `GlobalScope`. Always use a lifecycle-bound scope: `viewModelScope`, `lifecycleScope`, or an injected scope.
- Functions doing I/O must be `suspend` and run on the right dispatcher: `Dispatchers.IO` for disk/network on JVM, `Dispatchers.Default` for heavy computation.
- Do not block threads with `Thread.sleep()` or `runBlocking` in production code, except in a CLI app's `main()`.
- Expose state as a read-only `StateFlow`; `MutableStateFlow` is always private.
- Use `flowOn` to move the upstream context; do not switch dispatchers randomly mid-chain.
- Catch exceptions in coroutines with `try-catch` around the suspend call, or a `CoroutineExceptionHandler` at the root scope. Remember: `CancellationException` must always be rethrown, never swallowed.
- Use `SupervisorJob` when one child's failure must not cancel its siblings.

### General quality

- Remove unused imports and code. Leave no dead code or large commented-out blocks.
- No magic numbers/strings. Give constants names that explain their meaning.
- Format code per the official Kotlin conventions (ktlint/detekt if the project provides them). Run the formatter before finishing.
- Every behavior change must add or update the related unit tests.

## Examples

```kotlin
// WRONG: !!, public var, unclear name, tangled logic
class usrMgr {
    var data: MutableList<String>? = null
    fun get(): String {
        return data!![0].uppercase()
    }
}

// RIGHT: val, read-only collection, explicit nullable handling
class UserNameFormatter {
    private val names = mutableListOf<String>()

    val allNames: List<String> get() = names.toList()

    fun firstNameUppercase(): String? =
        names.firstOrNull()?.uppercase()
}
```

```kotlin
// WRONG: state as a free-form String, typo-prone, branches get missed
fun render(status: String) {
    when (status) {
        "loading" -> showLoading()
        "success" -> showContent()
        // the "error" branch was forgotten; nothing warns about it
    }
}

// RIGHT: sealed interface, when becomes exhaustive
sealed interface UiState {
    data object Loading : UiState
    data class Success(val items: List<String>) : UiState
    data class Error(val message: String) : UiState
}

fun render(state: UiState) {
    when (state) {
        UiState.Loading -> showLoading()
        is UiState.Success -> showContent(state.items)
        is UiState.Error -> showError(state.message)
    }
}
```

```kotlin
// WRONG: GlobalScope, blocked thread, swallowed exception
fun load() {
    GlobalScope.launch {
        Thread.sleep(1000)
        try {
            fetchFromNetwork()
        } catch (e: Exception) {
            // stay silent
        }
    }
}

// RIGHT: lifecycle-bound scope, right dispatcher, errors surfaced
class UserViewModel(
    private val repository: UserRepository,
) : ViewModel() {
    private val _state = MutableStateFlow<UiState>(UiState.Loading)
    val state: StateFlow<UiState> = _state.asStateFlow()

    fun load() {
        viewModelScope.launch {
            _state.value = UiState.Loading
            try {
                val user = withContext(Dispatchers.IO) { repository.fetchUser() }
                _state.value = UiState.Success(listOf(user.name))
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                _state.value = UiState.Error(e.message ?: "Something went wrong")
            }
        }
    }
}
```

```kotlin
// WRONG: stacked scope functions, hard to read
val result = user?.let { u -> u.profile?.let { p -> p.name?.uppercase() } }

// RIGHT: flat safe-call chain with a fallback value
val result: String = user?.profile?.name?.uppercase() ?: "GUEST"
```

```kotlin
// WRONG: mutating a parameter and a magic number
fun applyDiscount(order: Order) {
    order.total = order.total * 0.9
}

// RIGHT: immutable, named constant, return a new copy
private const val DISCOUNT_RATE = 0.10

fun applyDiscount(order: Order): Order =
    order.copy(total = order.total * (1 - DISCOUNT_RATE))
```

## Checklist

- [ ] The code style was the user's choice: existing project pattern, recorded config (`code-style`), or asked and recorded in `.nyawit-skill/config.md`.
- [ ] No `!!`, `GlobalScope`, or `Thread.sleep()` in the changed code.
- [ ] All names follow the conventions and express intent.
- [ ] `val` used except for genuinely changing state; public collections are read-only.
- [ ] Closed states modeled with `sealed class`/`sealed interface`, and `when` is exhaustive.
- [ ] Functions are short, single-responsibility, with at most 4 parameters.
- [ ] Coroutines use a lifecycle scope and the right dispatcher; `CancellationException` is rethrown.
- [ ] No magic numbers/strings, dead imports, or leftover commented code.
- [ ] No inline comments except a sourced *why*; KDoc only on public API, in the standard format.
- [ ] The project's formatter/linter has been run and is clean.
- [ ] Related unit tests added or updated.
- [ ] Nothing was added at this stage — no new files, classes, abstractions, or style tooling, and no reformatting of untouched code — without asking the user first.
