# Platform — Android TV

A guide specific to Android TV apps: remote-first navigation, 10-foot UI, lean hardware, and the launcher and playback details that decide whether an app feels native on a television.

## Rules

### User choice

The UI toolkit and media player are the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already uses a toolkit or player, follow it. Never migrate without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `ui: compose|views` and/or `media-player: ...`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Compose for TV** (`androidx.tv:tv-material`, `tv-foundation`) | New TV UI; focus handling built for remotes | TV-specific components differ from phone Material 3; smaller community and fewer examples |
| **Views / Leanback** | Maintaining an existing TV app | Battle-tested focus and browse patterns; Leanback is in maintenance mode, XML work is slower |
| **Media3 (ExoPlayer)** | Any serious audio/video playback | The standard, well maintained; adds size and codec surface to test on weak boxes |
| **Platform MediaPlayer** | Trivial single-file playback only | No dependency; poor format support and error handling |

Default if the user delegates the decision: Compose for TV for new UI, Media3 for playback, and follow the existing toolkit/player in an existing app.

### Ask before adding

- Before adding permissions, background services, or heavy libraries that may not suit TV hardware (large image pipelines, ML kits, phone-oriented SDKs), stop and ask the user first. State what would be added, why, the alternatives — including adding nothing — and the cost in APK size, memory, startup time, and maintenance.
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Remote-first navigation and focus

- Assume **no touchscreen**. Every action must be reachable with D-pad (up/down/left/right), OK/center, Back, and Play/Pause where relevant.
- Focus is the cursor: the focused element must be unmistakably visible from across the room — scale, border, or elevation change, not a subtle tint.
- Design a deliberate **focus order**. Rows move left/right within a row and up/down between rows; focus must never jump diagonally or get trapped in a dead end.
- Set initial focus explicitly on every screen (`FocusRequester` in Compose, `requestFocus()` in Views) so the user is never hunting for the cursor.
- Remember and restore focus when returning to a screen or list; losing the user's place in a long catalog is a serious TV UX bug. Handle Back predictably: dialogs first, then up, exit only from the top level.
- Test with a real remote or D-pad keys, not mouse clicks — mouse testing hides focus bugs.

### 10-foot UI

- Design for viewing distance: large text (body text around 18sp minimum), generous spacing, few elements per screen.
- Keep content inside **overscan-safe margins** — roughly 5% of the screen on each edge (about 48dp horizontal, 27dp vertical at 1080p) — because many TVs crop the edges.
- Landscape only; declare the orientation so the system does not rotate.
- High contrast, large focus targets; no thin lines, unlabeled small icons, or dense tiny text.
- Text input is painful with a remote: minimize typing, offer recent searches and suggestions, support voice search where the platform provides it, and never require long passwords when a pairing code can do.

### Launcher and system integration

- Declare the Leanback launcher intent (`android.intent.category.LEANBACK_LAUNCHER`) and `android.software.leanback` so the app appears on the TV home screen; touchscreen must be declared not required.
- Provide a proper **TV banner** (320×180) and icon, not a stretched phone icon.
- Integrate with the home screen where it earns its place (Watch Next/recommendations, deep links) — ask before adding channels the user did not request — and pause playback/release heavy resources in screensaver or ambient mode.

### Limited hardware

- Many TV boxes are weak: **32-bit only (`armeabi-v7a`)**, 1–2 GB RAM, slow storage. Ship universal APKs or splits that keep `armeabi-v7a`; never publish an arm64-only build for a TV audience without checking.
- Keep the memory footprint small: downsample images to display size, cap image caches, avoid holding full catalogs and bitmaps in memory, and test on the weakest target box, not just an emulator.
- Fast startup on slow storage: defer non-essential init, no heavy `Application.onCreate` work.
- Keep animations smooth on weak GPUs: transform/alpha only, few simultaneous large surfaces, reduced-motion path.
- Updates install over the old version only with the **same signing key**; a changed signature forces uninstall-and-reinstall and wipes app data (see module 08). Keep version codes increasing and test the update path on a real box.

### Media playback

- Use Media3/ExoPlayer; show buffering, error, and ended states explicitly.
- Support remote media keys (play/pause, seek, next/previous) and a media session; respect audio focus and pause when another app takes it.
- Release the player when leaving playback; a leaked player keeps decoding in the background and starves a weak box.

## Examples

```kotlin
// WRONG: phone UI copied to TV — tiny targets, no visible focus, touch assumed
@Composable
fun MovieRow(movies: List<Movie>, onClick: (Movie) -> Unit) {
    Row(Modifier.horizontalScroll(rememberScrollState())) {
        movies.forEach { movie ->
            Image(
                painter = rememberAsyncImagePainter(movie.posterUrl),
                contentDescription = movie.title,
                modifier = Modifier.size(80.dp).clickable { onClick(movie) },
            )
        }
    }
}

// RIGHT: Compose for TV card with explicit focus scale and initial focus
@Composable
fun MovieRow(movies: List<Movie>, onClick: (Movie) -> Unit) {
    val firstFocus = remember { FocusRequester() }
    LazyRow(
        contentPadding = PaddingValues(horizontal = 48.dp), // overscan-safe
        horizontalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        itemsIndexed(movies) { index, movie ->
            Card(
                onClick = { onClick(movie) },
                modifier = Modifier
                    .width(200.dp)
                    .then(if (index == 0) Modifier.focusRequester(firstFocus) else Modifier),
                scale = CardDefaults.scale(focusedScale = 1.1f),
                border = CardDefaults.border(focusedBorder = Border(BorderStroke(3.dp, Color.White))),
            ) {
                AsyncImage(model = movie.posterUrl, contentDescription = movie.title)
                Text(movie.title, style = MaterialTheme.typography.titleMedium)
            }
        }
    }
    LaunchedEffect(Unit) { firstFocus.requestFocus() }
}
```

```xml
<!-- WRONG: phone manifest — app invisible on the TV launcher -->
<activity android:name=".MainActivity" android:exported="true">
    <intent-filter>
        <action android:name="android.intent.action.MAIN" />
        <category android:name="android.intent.category.LAUNCHER" />
    </intent-filter>
</activity>

<!-- RIGHT: Leanback launcher, banner, touchscreen not required -->
<uses-feature android:name="android.software.leanback" android:required="false" />
<uses-feature android:name="android.hardware.touchscreen" android:required="false" />

<application android:banner="@drawable/tv_banner" ...>
    <activity
        android:name=".MainActivity"
        android:exported="true"
        android:screenOrientation="landscape">
        <intent-filter>
            <action android:name="android.intent.action.MAIN" />
            <category android:name="android.intent.category.LEANBACK_LAUNCHER" />
        </intent-filter>
    </activity>
</application>
```

```kotlin
// WRONG: player leaked, keeps decoding after leaving the screen
@Composable
fun PlayerScreen(url: String) {
    val player = remember { ExoPlayer.Builder(LocalContext.current).build() }
    LaunchedEffect(url) { player.setMediaItem(MediaItem.fromUri(url)); player.play() }
    AndroidView(factory = { PlayerView(it).apply { this.player = player } })
}

// RIGHT: player released with the composable lifecycle
@Composable
fun PlayerScreen(url: String) {
    val context = LocalContext.current
    val player = remember {
        ExoPlayer.Builder(context).build().apply {
            setMediaItem(MediaItem.fromUri(url))
            prepare()
            playWhenReady = true
        }
    }
    DisposableEffect(player) { onDispose { player.release() } }
    AndroidView(factory = { PlayerView(it).apply { this.player = player } })
}
```

## Checklist

- [ ] Every action reachable by D-pad + OK + Back; tested with a remote, not a mouse.
- [ ] Focus always visible, initial focus set, focus restored when returning to a screen.
- [ ] 10-foot UI: large text, overscan-safe margins, landscape, minimal text input.
- [ ] Leanback launcher intent, TV banner, touchscreen not required; APK keeps `armeabi-v7a`, tested on weak hardware.
- [ ] Media3 playback with buffering/error states, media keys, player released on exit; update installs over the previous version (same signing key).
- [ ] The choice was the user's: existing project pattern, recorded config in `.nyawit-skill/config.md`, or asked, decided, and recorded — not decided unilaterally.
- [ ] Nothing was added at this stage without asking first and receiving approval.
