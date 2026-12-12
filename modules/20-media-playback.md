# 20 — Media Playback

Media playback is where apps feel broken fastest: audio that keeps playing after the user leaves, video that freezes on a weak connection, a player that leaks and drains the battery. This module governs player lifecycle, audio focus, background playback, buffering and error states, and the platform rules around them.

## Rules

### User choice

The playback approach is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already has a player setup, follow it. Never swap player libraries without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `media-player: media3|custom`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Media3 (ExoPlayer)** | Almost every Android/TV app; adaptive streaming, DRM, media session built in | Android-only; large API surface to learn correctly |
| **Custom** | A platform player wrapped by hand, or a non-Android target with its own stack | You own buffering, focus, session, and every edge case yourself |

Default if the user delegates the decision: Media3 on Android and Android TV; the platform's native player elsewhere, behind a shared interface.

### Ask before adding

- Before adding DRM, an ads SDK, playback analytics, casting, or offline download of media, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing — and the cost (licensing, data leaving the device, maintenance, store-policy obligations, and money where relevant).
- Before enabling background playback or a foreground service for media, ask first: it changes the app's permission footprint, battery behavior, and store declarations.
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Player lifecycle

- One player instance per playback surface, created and released with the lifecycle that owns it. On Android, initialize in `onStart` (or the composable's lifecycle effect) and release in `onStop`/`onDispose` — a player that outlives its screen leaks codecs, surfaces, and battery.
- Release is not optional and not "the GC will handle it": call `release()` exactly once, and null the reference so use-after-release fails loudly in development instead of corrupting state silently.
- Save and restore playback position and play/pause intent across configuration changes and process death. Restarting a 40-minute video from zero on rotation is a defect, not a quirk.
- Pause when the UI is no longer visible unless background playback was explicitly chosen and approved. Never keep decoding video nobody can see.

### Audio focus and interruptions

- Request audio focus before playing audio, and react to losing it: duck or pause on transient loss (a call, a navigation prompt), pause on permanent loss (another app took over), resume only when focus returns and the user had not paused manually.
- Handle the noisy-audio event: when headphones are unplugged, pause. Blasting audio through the speaker because a cable came out is the classic playback bug users remember.
- Respect silent/vibrate mode and Do Not Disturb for non-media sounds; media the user explicitly pressed play on is the exception, not the rule.
- Ducking is not muting: lower volume for short interruptions, and restore it afterwards — do not leave the app permanently quiet.

### Background playback and media session

- Background audio runs in a foreground service with a media session and a visible notification with working controls (play/pause, next/previous, stop). Background playback without user-visible controls is both a policy violation and a battery complaint waiting to happen.
- Publish metadata (title, artist, artwork, duration, position) to the media session so lock screen, Bluetooth, and car displays show the truth — and update it when the track changes, not just at start.
- Handle media buttons and remote keys through the session: headset buttons, Bluetooth controls, and TV remote media keys (play/pause, fast-forward, rewind, stop) must all drive the same player state.
- On Android TV, D-pad focus is the interface: play/pause and seek must be reachable and visibly focused, seeking shows a clear preview position, and Back during playback follows the platform convention the user expects (see platform module android-tv).

### Buffering, errors, and quality

- Buffering is a first-class UI state, not a frozen frame: show a loading indicator when the player is buffering, keep the last frame visible, and never block the UI thread waiting for media.
- Map player errors to user-meaningful states: network unavailable, unsupported format, expired/unauthorized stream, and unknown. Offer retry for transient failures; a dead stream URL retried forever is a battery fire.
- Adaptive streaming (HLS/DASH) is the default for network video; let the player choose quality from measured bandwidth and cap it sensibly on metered connections when the user has data-saver expectations.
- Preload the next item only when it is likely to play and the connection allows it; aggressive preloading on mobile data spends the user's money.
- Subtitles/captions: expose track selection when tracks exist, remember the user's choice, and never burn in captions as the only option when selectable tracks are available.

### Picture-in-picture and DRM

- PiP is for video the user is actively watching: enter it on the user's action or on leaving the app mid-playback where the platform expects it, keep controls minimal and working, and restore full UI cleanly on return.
- DRM (Widevine/FairPlay) is a licensing and support commitment, not a flag: license acquisition failures, offline licenses, and output-protection levels all produce user-visible errors that must be handled and messaged honestly.
- Never implement your own content protection or obfuscate stream URLs as a substitute for DRM; it protects nothing and breaks legitimate playback.

## Examples

```kotlin
// WRONG: player created in composition, never released,
// keeps playing after the user leaves the screen
@Composable
fun VideoScreen(url: String) {
    val player = ExoPlayer.Builder(LocalContext.current).build()
    player.setMediaItem(MediaItem.fromUri(url))
    player.playWhenReady = true
    AndroidView(factory = { PlayerView(it).apply { this.player = player } })
}
```

```kotlin
// RIGHT: player bound to lifecycle, position saved,
// released exactly once when the screen goes away
@Composable
fun VideoScreen(url: String, viewModel: VideoViewModel) {
    val context = LocalContext.current
    val player = remember {
        ExoPlayer.Builder(context).build().apply {
            setMediaItem(MediaItem.fromUri(url))
            seekTo(viewModel.savedPositionMs)
            playWhenReady = viewModel.wasPlaying
            prepare()
        }
    }
    DisposableEffect(player) {
        onDispose {
            viewModel.savePosition(player.currentPosition, player.playWhenReady)
            player.release()
        }
    }
    AndroidView(factory = { PlayerView(it).apply { this.player = player } })
}
```

```kotlin
// WRONG: ignoring audio focus — talks over phone calls
// and keeps blasting after headphones are unplugged
player.play()
```

```kotlin
// RIGHT: Media3 handles focus and noisy-audio when told to
val player = ExoPlayer.Builder(context)
    .setAudioAttributes(
        AudioAttributes.Builder()
            .setUsage(C.USAGE_MEDIA)
            .setContentType(C.AUDIO_CONTENT_TYPE_MOVIE)
            .build(),
        /* handleAudioFocus = */ true,
    )
    .setHandleAudioBecomingNoisy(true)
    .build()
```

```kotlin
// WRONG: every failure is the same dead end
player.addListener(object : Player.Listener {
    override fun onPlayerError(error: PlaybackException) {
        showToast("Error")
    }
})

// RIGHT: errors mapped to states the user can act on
player.addListener(object : Player.Listener {
    override fun onPlayerError(error: PlaybackException) {
        val state = when (error.errorCode) {
            PlaybackException.ERROR_CODE_IO_NETWORK_CONNECTION_FAILED ->
                PlaybackUiState.Offline(retryable = true)
            PlaybackException.ERROR_CODE_DECODING_FORMAT_UNSUPPORTED ->
                PlaybackUiState.UnsupportedFormat
            else -> PlaybackUiState.Failed(retryable = true)
        }
        viewModel.onPlaybackState(state)
    }
})
```

## Checklist

- [ ] The user choice was followed: project pattern, recorded `media-player:` config, or asked and recorded — never decided unilaterally.
- [ ] Nothing was added at this stage without asking first and receiving approval.
- [ ] Player is created and released with its owning lifecycle; position and play intent survive rotation and process death.
- [ ] Audio focus is requested and honored (duck/pause/resume), and unplugging headphones pauses playback.
- [ ] Background playback, if present, runs in a foreground service with a media session, accurate metadata, and working notification/remote controls.
- [ ] Buffering and each error kind are distinct, user-meaningful UI states with retry only where retry can help.
- [ ] Adaptive quality respects metered connections; preloading is conservative.
- [ ] TV remote media keys and D-pad focus work where the app runs on TV.
- [ ] No placeholders, TODOs, or dead code; compile and tests verified, or the lack of verification stated plainly.
