# 23 — Maps and Location

Location is among the most sensitive data an app can hold: it reveals where a person lives, works, and goes. This module governs permission minimization, battery discipline, map provider choice, and honest privacy behavior.

## Rules

### User choice

Whether and how the app uses maps and location is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already has a maps/location setup, follow it. Never add or swap map providers without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `maps-provider: google|osm|none`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Google Maps** | Android apps needing polished maps, places, directions | API key, billing beyond free tier, Google dependency, Play services required |
| **OSM (OpenStreetMap)** | Open-data apps, offline tiles, no per-request billing | Tile-hosting policy to respect; polish and places data vary |
| **None** | Apps that only need a city/region the user types or picks | No live map — often enough, and zero location risk |

Default if the user delegates the decision: none until a concrete feature needs a map; then the provider matching the platform and budget the user approved.

### Ask before adding

- Before requesting background location, collecting location history, adding a third-party map SDK, or sending location to any server, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing or using coarse/manual location — and the cost (privacy risk, permission-prompt friction, store-policy declarations, battery, API billing, and money where relevant).
- Background location is a separate, higher bar: platform review, prominent disclosure, and a feature that genuinely cannot work without it. "Might be useful later" is not a justification.
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Permission minimization

- Ask for the least location that does the job: coarse (approximate) before fine (precise), foreground before background, one-time before ongoing. If the feature works with a city name, it does not need GPS coordinates.
- Request permission in context, at the moment the user invokes the location feature, with a plain-language explanation first. Never request location on first launch "just in case".
- The app must remain useful when permission is denied or granted approximately: manual place search, a default region, or reduced functionality — never a dead end or repeated nagging.
- Re-check permission state at use time, not just at request time: users revoke permissions in settings, and approximate-location grants change what your fixes mean.

### Battery and update discipline

- Location updates are a battery budget: set the longest interval and largest displacement the feature tolerates, prefer balanced-power accuracy unless navigation truly needs high accuracy, and stop updates the moment the feature stops needing them.
- Prefer platform geofencing and significant-change APIs over continuous polling for "tell me when I arrive" features — and respect their limits (geofence count, radius minimums, latency) instead of promising precision they cannot deliver.
- Batch and defer uploads: location points are queued and sent with other sync traffic (see module 11), not streamed one request per fix.
- Cache the last known location with its timestamp and accuracy, and show staleness honestly instead of pretending an old fix is current.

### Maps in the UI

- A map is a heavy surface: initialize it lazily, release it with the lifecycle, and keep markers/clustering sane at scale — ten thousand unclustered markers will freeze low-end devices (see module 12).
- Respect the provider's terms: attribution stays visible, tiles are not scraped or bulk-downloaded outside the provider's policy, and API keys are restricted (app signature + API scope) and never committed unrestricted (see module 10).
- Offline maps are a storage and licensing commitment: region size, update cadence, and tile-source policy are decided with the user before implementation, and downloads happen on unmetered connections by default.
- Every map feature has a non-map equivalent where feasible: list view, text directions, address display. Maps alone exclude users with screen readers or low vision (see module 13).

### Privacy and data handling

- Location data is personal data: collect the minimum, keep it the shortest time, encrypt it in transit and at rest, and never log precise coordinates (see modules 06 and 10).
- Disclose plainly, in the app and the store listing, what location is collected, why, how long it is kept, and who receives it. The privacy policy, data-safety declarations, and actual behavior must agree.
- Location history, if the user explicitly approved it, is visible to the user, exportable, and deletable — including server-side deletion, not just hiding it in the UI.
- Never sell or share location data with third parties beyond what the user approved and the disclosure states. SDKs that quietly collect location are removed, not configured around.

## Examples

```kotlin
// WRONG: fine + background location requested at launch,
// continuous high-accuracy updates forever
requestPermissions(
    arrayOf(
        Manifest.permission.ACCESS_FINE_LOCATION,
        Manifest.permission.ACCESS_BACKGROUND_LOCATION,
    ), 1,
)
locationManager.requestLocationUpdates(GPS_PROVIDER, 0L, 0f, listener)
```

```kotlin
// RIGHT: coarse, foreground, in context, balanced power,
// updates stop with the feature
fun onShowNearbyTapped() {
    if (!hasCoarseLocationPermission()) {
        showLocationRationale(
            onAccept = { requestCoarseLocation() },
            onDecline = { showManualCityPicker() },
        )
        return
    }
    val request = LocationRequest.Builder(Priority.PRIORITY_BALANCED_POWER_ACCURACY, 60_000)
        .setMinUpdateDistanceMeters(100f)
        .build()
    fusedClient.requestLocationUpdates(request, callback, Looper.getMainLooper())
}

fun onNearbyClosed() {
    fusedClient.removeLocationUpdates(callback)
}
```

```kotlin
// WRONG: precise coordinates in logs and analytics
Log.d("loc", "user at ${location.latitude}, ${location.longitude}")
analytics.track("location", mapOf("lat" to location.latitude, "lng" to location.longitude))

// RIGHT: no coordinates in logs; analytics gets a coarse region at most
Log.d("loc", "location fix received, accuracy=${location.accuracy}m")
```

```kotlin
// WRONG: stale fix presented as current truth
Text("You are at ${lastKnown.latitude}, ${lastKnown.longitude}")

// RIGHT: staleness and accuracy are part of the UI
val ageMinutes = (now - lastKnown.time) / 60_000
Text("Last known area (±${lastKnown.accuracy.toInt()} m, $ageMinutes min ago)")
```

## Checklist

- [ ] The user choice was followed: project pattern, recorded `maps-provider:` config, or asked and recorded — never decided unilaterally.
- [ ] Nothing was added at this stage without asking first and receiving approval, especially background location and location history.
- [ ] Least location requested: coarse before fine, foreground before background, in context with rationale, graceful denial path.
- [ ] Update interval/displacement/accuracy are budgeted; updates stop when the feature stops; uploads are batched.
- [ ] Map lifecycle is managed, markers cluster at scale, attribution visible, API keys restricted and uncommitted.
- [ ] No precise coordinates in logs or analytics; retention is minimal; disclosure matches actual behavior.
- [ ] Location history, if approved, is visible, exportable, and deletable server-side.
- [ ] Non-map equivalent exists where feasible; staleness and accuracy are shown honestly.
- [ ] No placeholders, TODOs, or dead code; compile and tests verified, or the lack of verification stated plainly.
