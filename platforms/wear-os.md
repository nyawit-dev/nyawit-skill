# Platform — Wear OS

A guide specific to Wear OS apps: tiny round and square screens, glanceable interactions, strict battery discipline, and the tiles, complications, and health features that make a watch app worth wearing.

## Rules

### User choice

Whether the watch app stands alone or depends on a phone is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already has a mode, follow it. Never change it without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `wear-mode: standalone|tethered`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Standalone** | Apps that must work without a phone nearby (runs, music, payments) | Full networking, auth, and storage on the watch; more battery and complexity |
| **Tethered** | Companion features that mirror or extend a phone app | Simpler watch side, data sync via Data Layer; useless when the phone is absent or the companion is not installed |

Default if the user delegates the decision: tethered for companion features, standalone only when the core task must work phone-free.

### Ask before adding

- Before adding sensors, health permissions, background work, or phone-side dependencies, stop and ask the user first. State what would be added, why, the alternatives — including adding nothing — and the cost in battery, permissions, Play review scrutiny, and maintenance.
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Glanceable UI on tiny screens

- Design for **glances of a few seconds**: one primary piece of information or action per screen, readable at arm's length.
- Build UI with **Compose for Wear OS** (`androidx.wear.compose`) and its Material components; phone Material 3 layouts do not fit a watch.
- Support **round and square** screens: keep critical content inside the safe inset of a round display, test both shapes, and never let text clip at the curved edges.
- Use `ScalingLazyColumn` (or the current Wear list component) for scrollable content so items scale and fade at the edges as users expect.
- Minimum touch targets stay large relative to the screen; primary actions should be reachable without precision tapping. Support rotary input (crown/bezel scrolling) where the device has it.
- Dark backgrounds by default: they save battery on OLED and match watch-face aesthetics. Avoid large white surfaces.
- Text input is a last resort: prefer voice input, quick replies, pickers, and phone-side entry.

### Tiles and complications

- Offer a **Tile** for the app's most glanceable data or action; tiles are often used more than the app itself.
- Tile content must render fast from cached data — a tile that shows a spinner has failed. Refresh on a sensible schedule, not continuously.
- Provide **complications** when the app has data users want on their watch face (next event, current metric, shortcut). Support the complication types that fit the data, with a sensible default.
- Keep tile and complication updates battery-cheap: update on change, batch work, and respect the platform's update budgets.

### Battery discipline

- Battery is the scarcest resource on a watch. Every background wake-up, sensor session, and network call must justify itself.
- Prefer passive, batched, and on-demand data over continuous polling. Use Health Services passive monitoring instead of holding sensors open yourself.
- Do network work in batches, cache aggressively, and prefer the phone connection (Data Layer / Bluetooth) over direct watch Wi-Fi/LTE when tethered.
- Stop work when the screen turns off unless the user explicitly started a session (workout, recording). Ambient mode shows minimal information at minimal cost.
- Measure: test battery impact over hours, not minutes, on real hardware when possible.

### Health and sensors

- Use **Health Services** (`androidx.health:health-services-client`) for exercise, heart rate, and passive health data instead of raw sensor APIs where possible; it batches and optimizes across apps.
- Request health and body-sensor permissions only when the feature is used, explain why in plain language, and degrade gracefully when denied.
- Health data is sensitive: store the minimum, encrypt at rest where appropriate, never log it, and never send it anywhere the user did not agree to.
- Foreground service types and Play health declarations must match actual behavior; mismatches get apps rejected.

### Phone communication

- For tethered apps, communicate through the **Wearable Data Layer** (`DataClient` for synced state, `MessageClient` for one-off messages, `CapabilityClient` to detect the companion).
- Design for disconnection: the watch app must show last known data and queue actions when the phone is unreachable, then sync when it returns.
- Keep payloads small; the Bluetooth link is slow and battery-costly. Send IDs and deltas, not whole databases or images at full size.
- Version your data contract so old phone app + new watch app (and vice versa) degrade instead of crashing.

### Packaging and distribution

- Declare the watch feature (`android.hardware.type.watch`) and standalone metadata honestly; a tethered app marked standalone misleads users and review.
- Keep the APK small: watches have little storage. Avoid bundling phone-sized assets and libraries.
- Test on round and square emulators and, before release, on at least one real watch.

## Examples

```kotlin
// WRONG: phone layout squeezed onto a watch — clipped, unreadable, white background
@Composable
fun HeartRateScreen(bpm: Int) {
    Column(
        Modifier.fillMaxSize().background(Color.White).padding(8.dp),
    ) {
        Text("Your current heart rate is", fontSize = 14.sp)
        Text("$bpm beats per minute", fontSize = 16.sp)
        Button(onClick = { /* start workout */ }) { Text("Start a new workout session") }
    }
}

// RIGHT: glanceable Wear Compose, one fact, one action, round-safe
@Composable
fun HeartRateScreen(bpm: Int, onStartWorkout: () -> Unit) {
    Scaffold(timeText = { TimeText() }) {
        ScalingLazyColumn(
            modifier = Modifier.fillMaxSize(),
            horizontalAlignment = Alignment.CenterHorizontally,
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 24.dp),
        ) {
            item { Text("Heart rate", style = MaterialTheme.typography.caption2) }
            item {
                Text(
                    "$bpm bpm",
                    style = MaterialTheme.typography.display1,
                    textAlign = TextAlign.Center,
                )
            }
            item {
                Chip(
                    onClick = onStartWorkout,
                    label = { Text("Start workout") },
                    colors = ChipDefaults.primaryChipColors(),
                )
            }
        }
    }
}
```

```kotlin
// WRONG: polling the sensor in a loop, draining the battery
while (true) {
    val bpm = sensorManager.readHeartRateNow()
    updateUi(bpm)
    delay(100) // ten wake-ups per second, forever
}

// RIGHT: Health Services passive monitoring, batched by the platform
val passiveClient = healthServicesClient.passiveMonitoringClient
val config = PassiveListenerConfig.builder()
    .setDataTypes(setOf(DataType.HEART_RATE_BPM))
    .build()
passiveClient.setPassiveListenerCallback(config, passiveListenerCallback)
```

```kotlin
// WRONG: assuming the phone is always reachable
fun sendCommand(messageClient: MessageClient, nodeId: String) {
    messageClient.sendMessage(nodeId, "/command", payload) // silently lost offline
}

// RIGHT: queue through the Data Layer so it syncs when the phone returns
val request = PutDataMapRequest.create("/command").apply {
    dataMap.putString("action", "start")
    dataMap.putLong("timestamp", System.currentTimeMillis())
}.asPutDataRequest().setUrgent()
dataClient.putDataItem(request)
```

## Checklist

- [ ] Glanceable UI: one fact/action per screen, Compose for Wear OS, round and square tested.
- [ ] Dark background, large targets, rotary input supported where available.
- [ ] Tile and/or complications provided when the app has glanceable data, rendering from cache.
- [ ] Battery discipline: no polling loops, batched work, stops when screen is off.
- [ ] Health data via Health Services, permissions explained, sensitive data protected.
- [ ] Data Layer communication handles disconnection and versions its contract.
- [ ] Watch feature and standalone metadata declared honestly; APK kept small.
- [ ] The choice was the user's: existing project pattern, recorded config in `.nyawit-skill/config.md`, or asked, decided, and recorded — not decided unilaterally.
- [ ] Nothing was added at this stage without asking first and receiving approval.
