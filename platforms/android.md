# Platform — Android

A guide specific to modern Android apps: Jetpack Compose with Material 3, ViewModel architecture, and the practices that make an app feel professional in users' hands.

## Rules

### User choice

The UI toolkit and navigation approach is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already uses an approach, follow it. Never migrate without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `ui: compose|views` and/or `navigation: ...`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Compose** | New Android UI and most ongoing development | Modern declarative UI and Material 3; team must know Compose state patterns |
| **Views (XML)** | Maintaining an existing View-based app | No migration cost; slower to build modern, dynamic UI |
| **Navigation Compose** | Compose apps needing a standard back stack | Type-safe routes and official support; another dependency and route model to learn |
| **Manual / Fragment navigation** | Small apps or existing Fragment architecture | Full control and no new dependency; back-stack bugs become your responsibility |

Default if the user delegates the decision: Compose with type-safe Navigation Compose for new work; follow the existing toolkit/navigation in an existing app.

### Ask before adding

- Before adding permissions, services, broadcast receivers, or new AndroidX/third-party libraries, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing or reusing what already exists — and the cost (new dependencies, maintenance, runtime or migration impact, lock-in, and money where relevant).
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### UI with Compose and Material 3

- Build new UI with **Jetpack Compose + Material 3**. XML/View is only for maintaining legacy code.
- Use the Material 3 theme (`MaterialTheme.colorScheme`, `typography`, `shapes`) consistently; do not hardcode colors and font sizes in composables.
- Support dark theme and dynamic color where they fit the app's identity; test both.
- Composables must be small and focused: one composable for one part of the screen, not one giant function for the whole screen.
- Provide `@Preview` for important composables with sample data, including empty and error states.

### State hoisting and ViewModel

- Apply **state hoisting**: composables receive state and callbacks (`onClick`, `onValueChange`) and do not hold business state themselves.
- Screen state is owned by the **ViewModel** as `StateFlow<UiState>`; the UI only observes and draws.
- UiState is a data class/sealed class describing the entire screen state: loading, success, empty, error.
- One-shot events (navigation, snackbar, toast) are sent through a separate `Channel`/`SharedFlow`, not stored in state.
- The ViewModel must not hold a `Context`, `Activity`, or View reference. Platform needs enter through repositories/use cases.
- Collect Flows in the UI with `collectAsStateWithLifecycle()` so collection stops when the screen is not visible and does not leak resources.

### Navigation and lifecycle

- Use Navigation Compose with type-safe routes (serializable routes) for new projects.
- Keep navigation arguments minimal: send an ID, not a whole object.
- Respect the lifecycle: background work uses WorkManager, not a coroutine hanging off an Activity.
- Handle configuration changes (rotation, dark mode) without losing state; important state is kept in the ViewModel/`SavedStateHandle`.
- Process death must be handled: the screen can be restored from saved state.

### Permissions, SDK, and compatibility

- Request runtime permissions only when the feature is used, with a brief explanation of why the permission is needed. Permission denial must be handled gracefully, not with a crash.
- Target the latest `targetSdk` required by the Play Store; choose `minSdk` based on user data, not arbitrarily low.
- Test on low and high API devices/emulators, small and large screens, and large font scales.
- Release APKs/AABs must include the ABIs users need; for 32-bit devices, make sure `armeabi-v7a` is not dropped by a wrong split.

### Accessibility and UI quality

- Every interactive element has a label readable by screen readers (`contentDescription` for icons without text).
- Minimum touch target of 48dp; text contrast meets WCAG AA.
- Do not convey information through color alone; add an icon or text.
- Show loading, empty, and error states explicitly on every screen that loads data. An unexplained empty screen is a UX bug.
- Animation as needed and smooth; respect the system's reduce-animation setting.

## Examples

```kotlin
// WRONG: business state inside the composable, ViewModel bypassed
@Composable
fun ProfileScreen(repository: UserRepository) {
    var user by remember { mutableStateOf<User?>(null) }
    LaunchedEffect(Unit) { user = repository.getUser() } // lost on rotation
    Text(user?.name ?: "")
}

// RIGHT: state hoisting, ViewModel holds the state
@Composable
fun ProfileScreen(viewModel: ProfileViewModel = hiltViewModel()) {
    val state by viewModel.uiState.collectAsStateWithLifecycle()
    ProfileContent(state = state, onRetry = viewModel::load)
}

@Composable
private fun ProfileContent(state: ProfileUiState, onRetry: () -> Unit) {
    when (state) {
        ProfileUiState.Loading -> CircularProgressIndicator()
        is ProfileUiState.Success -> Text(state.user.name)
        is ProfileUiState.Error -> Column {
            Text(state.message)
            Button(onClick = onRetry) { Text("Retry") }
        }
    }
}
```

```kotlin
// RIGHT: ViewModel with StateFlow and a complete UiState
class ProfileViewModel(private val repository: UserRepository) : ViewModel() {
    private val _uiState = MutableStateFlow<ProfileUiState>(ProfileUiState.Loading)
    val uiState: StateFlow<ProfileUiState> = _uiState.asStateFlow()

    init { load() }

    fun load() {
        viewModelScope.launch {
            _uiState.value = ProfileUiState.Loading
            repository.getUser()
                .onSuccess { _uiState.value = ProfileUiState.Success(it) }
                .onFailure { _uiState.value = ProfileUiState.Error(it.message ?: "Failed to load") }
        }
    }
}
```

## Checklist

- [ ] Compose + Material 3 UI with a consistent theme; dark theme tested.
- [ ] State hoisting applied; screen state in the ViewModel as `StateFlow<UiState>`.
- [ ] One-shot events separate from state; ViewModel free of `Context`/View.
- [ ] Flows collected with `collectAsStateWithLifecycle()`.
- [ ] Type-safe navigation, minimal arguments (IDs only).
- [ ] Permissions requested when needed and denial handled without crashing.
- [ ] `targetSdk` up to date; tested across varied APIs and screen sizes.
- [ ] Accessibility: contentDescription, 48dp touch targets, sufficient contrast.
- [ ] Every data screen has clear loading, empty, and error states.
- [ ] The choice was the user's: existing project pattern, recorded config in `.nyawit-skill/config.md`, or asked, decided, and recorded — not decided unilaterally.
- [ ] Nothing was added at this stage without asking first and receiving approval.
