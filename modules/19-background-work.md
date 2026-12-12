# 19 — Background Work

Background work is where apps earn a reputation for draining batteries and getting killed by the system. Done right, it is invisible: sync happens, uploads finish, reminders fire. This module governs deferred work, foreground services, alarms, and the battery discipline that keeps the platform on your side.

## Rules

### User choice

The background-work approach is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already schedules work a certain way, follow it. Never add a second scheduling mechanism alongside the first without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `background-work: workmanager|foreground-service|none`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **WorkManager** | Deferrable work: sync, uploads, cleanup, periodic refresh | Timing is inexact by design; minimum periodic interval applies |
| **Foreground service** | User-visible ongoing work: playback, navigation, active transfer | Permanent notification, strict platform rules, battery cost |
| **None** | Apps that only work while open | No sync or reminders while closed — sometimes exactly right |

Default if the user delegates the decision: WorkManager for anything deferrable, foreground service only for work the user started and can see, none if the task never asked for background behavior.

### Ask before adding

- Before adding periodic work, an exact alarm, a wake lock, or a foreground service, stop and ask the user first. State what would run, how often, why it cannot wait until the app is open, the alternatives — including doing nothing in the background — and the cost (battery, platform restrictions, permission prompts, store-policy risk).
- Background work is a promise the user's battery pays for. "It would be nice if data were always fresh" is not a justification; a named user benefit is.
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### WorkManager discipline

- Work is **unique** where duplicates would be harmful: enqueue sync, upload, and cleanup as unique work with an explicit policy (keep, replace, or append) so retries and app restarts never stack copies of the same job.
- Declare constraints honestly: network type, charging, battery-not-low, storage-not-low. Constraints are how the system batches work efficiently; omitting them to "run sooner" usually means running later, or never.
- Workers are **idempotent**: running twice — after a retry, a reboot, or a process kill mid-work — produces the same result as running once. Partial progress is checkpointed, not restarted from zero or applied twice (see module 11).
- Return the right result: `success` when done, `retry` only for transient failures with backoff configured, `failure` for permanent ones. Retrying a permanent failure forever is a battery leak with extra steps.
- Periodic work respects platform minimums and inexactness: if the feature needs to-the-minute timing, WorkManager is the wrong tool and that mismatch must be surfaced, not worked around with polling.

### Foreground services

- A foreground service exists only while the user can see why: media playing, navigation guiding, a transfer they started. It starts from a user action, shows a meaningful notification with a stop action, and stops itself the moment the work ends.
- Declare the correct foreground service type and request only the permissions that type requires; mismatched types are rejected by the platform and by store review.
- Never use a foreground service to dodge background restrictions for invisible work. The platform, the store, and the user all treat that as abuse, because it is.

### Alarms and wake locks

- Exact alarms are for user-facing time commitments — alarms, reminders, calendar events — and require the dedicated permission on modern Android. Everything else uses inexact scheduling and accepts the platform's batching.
- Never hold a wake lock to keep the CPU awake "just in case". If work must finish, use the mechanisms designed for it (WorkManager, foreground service) and let the device sleep the rest of the time.
- Polling on a timer to simulate push is forbidden: use push messaging for server-initiated events and WorkManager for deferrable checks.

### Battery and platform citizenship

- Batch network work, prefer unmetered/charging constraints for large transfers, and back off exponentially when the server or network is struggling (see module 15).
- Test under real restrictions: Doze mode, app standby buckets, battery saver, and OEM task killers. "Works on my desk while plugged in" proves nothing about background behavior.
- Respect the user's battery settings: if they restricted the app's background activity, degrade gracefully and explain, never nag or circumvent.

### Testing workers

- Workers are tested with the platform test harness: build the worker, run it synchronously in tests, and assert result, retry behavior, and idempotency (run it twice, same outcome).
- Constraint and scheduling logic is tested separately from work logic: enqueue decisions are plain code and deserve plain unit tests.
- Failure paths are tested, not assumed: network loss mid-upload, server 500, process death between checkpoint and completion.

## Examples

```kotlin
// WRONG: duplicate sync jobs pile up, no constraints, retries forever
fun scheduleSync(context: Context) {
    val request = PeriodicWorkRequestBuilder<SyncWorker>(15, TimeUnit.MINUTES).build()
    WorkManager.getInstance(context).enqueue(request) // every call adds another
}

class SyncWorker(...) : CoroutineWorker(...) {
    override suspend fun doWork(): Result {
        return try {
            api.sync(); Result.success()
        } catch (e: Exception) {
            Result.retry() // permanent failures retry until the battery dies
        }
    }
}
```

```kotlin
// RIGHT: unique work, honest constraints, backoff, failure taxonomy
fun scheduleSync(context: Context) {
    val constraints = Constraints.Builder()
        .setRequiredNetworkType(NetworkType.CONNECTED)
        .setRequiresBatteryNotLow(true)
        .build()
    val request = PeriodicWorkRequestBuilder<SyncWorker>(6, TimeUnit.HOURS)
        .setConstraints(constraints)
        .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS)
        .build()
    WorkManager.getInstance(context).enqueueUniquePeriodicWork(
        "catalog-sync", ExistingPeriodicWorkPolicy.KEEP, request,
    )
}

class SyncWorker(...) : CoroutineWorker(...) {
    override suspend fun doWork(): Result = try {
        repository.syncPending() // idempotent: safe to run twice
        Result.success()
    } catch (e: IOException) {
        Result.retry() // transient: network trouble
    } catch (e: SyncRejectedException) {
        Result.failure() // permanent: server said no, stop asking
    }
}
```

```kotlin
// WRONG: wake lock + polling loop to keep data "always fresh"
val wakeLock = powerManager.newWakeLock(PARTIAL_WAKE_LOCK, "app:sync")
wakeLock.acquire()
while (true) { api.refresh(); delay(60_000) }

// RIGHT: deferrable work the system can batch, push for urgent events
// (WorkManager periodic sync above; server changes arrive via push,
//  which enqueues a one-time expedited sync when it matters.)
```

## Checklist

- [ ] The background-work choice was the user's: project pattern, recorded `background-work:` config, or asked and recorded.
- [ ] Nothing was added at this stage without asking first — no periodic work, exact alarms, wake locks, or foreground services without approval.
- [ ] Work is unique where duplicates would harm, with an explicit existing-work policy.
- [ ] Constraints are declared honestly; periodic timing expectations match platform reality.
- [ ] Workers are idempotent, checkpoint progress, and distinguish retry from permanent failure.
- [ ] Foreground services are user-visible, correctly typed, and stop when the work ends.
- [ ] Exact alarms only for user-facing time commitments, with the required permission.
- [ ] No wake locks or polling loops simulating push.
- [ ] Behavior tested under Doze/battery restrictions; workers tested including failure and double-run paths.
