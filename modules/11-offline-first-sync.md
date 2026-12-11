# 11 — Offline-First and Sync

An app that dies without a network connection fails its users exactly when conditions are worst. This module governs local-first data, repository mediation, and synchronization between device and server.

## Rules

### User choice

The sync strategy is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already has a data/sync approach, follow it. Never migrate without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `sync-strategy: pull|push|two-way|none`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Pull** | Read-mostly content: catalogs, articles, dashboards | Simple and robust; user edits need another path |
| **Push** | User-generated data sent up: forms, logs, uploads | Writes queue locally; reading fresh server state is limited |
| **Two-way** | Collaborative or editable data on multiple devices | Full offline editing; conflict resolution becomes real work |
| **None** | Always-online tools where stale data is worse than an error | Simplest; app is unusable offline, by explicit decision |

Default if the user delegates the decision: pull for read-mostly data, two-way only when offline editing is a stated requirement.

### Ask before adding

- Before adding a sync engine, background worker, or conflict-resolution complexity beyond the task, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing or reusing what already exists — and the cost (new dependencies, maintenance, runtime or migration impact, lock-in, and money where relevant).
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Local source of truth

- The local database is the single source of truth for the UI. Screens observe local data (e.g. `Flow` from Room/SQLDelight); the network writes into the database, never directly into UI state.
- The repository mediates: it decides when to read local, when to fetch remote, and how to merge. ViewModels and UI never call the network and database separately (see module 04).
- Every entity that syncs has a stable ID generated on the client (UUID) so offline-created records do not collide when they reach the server.
- Track sync metadata per record where needed: `updatedAt`, `isDirty`/`pendingSync`, and soft-delete flags. Hard-deleting a record that has not synced yet loses the deletion.

### Sync strategies

- **Pull**: fetch changes since last sync (delta by timestamp/cursor where the API allows), upsert into local DB in one transaction, then update the last-sync marker. Full re-downloads are a fallback, not the norm.
- **Push**: queue local changes in an outbox table; a worker drains the queue in order, marking records clean only after server acknowledgement. A failed push leaves the record dirty for retry — never mark clean optimistically.
- **Two-way**: pull and push with explicit conflict handling (below). Order matters: push local changes, then pull, or define and document the reverse — but pick one and be consistent.
- Sync is idempotent: replaying the same push or pull twice must not duplicate or corrupt data. Use client-generated IDs and server upserts to guarantee this.

### Conflict resolution

- Pick the policy with the user before building two-way sync; do not discover conflicts in production.
- **Last-write-wins** (by `updatedAt`): simple, acceptable for low-stakes fields; silently loses edits, so never for money or shared documents.
- **Server-wins**: local changes are discarded on conflict; predictable, but users can lose offline work — surface that in the UI.
- **Manual/merge**: keep both versions and let the user or a merge rule decide; most correct, most work.
- Clock skew is real: prefer server timestamps or version counters over trusting device clocks for ordering.

### Background sync and retries

- Use platform background work (WorkManager on Android, equivalent on other targets) with network constraints; do not keep the app awake polling.
- Retry with exponential backoff and jitter, with a maximum attempt count. Distinguish retryable failures (network, 5xx) from permanent ones (4xx validation) — permanent failures surface to the user, they do not retry forever.
- Sync must survive process death: state lives in the database (outbox, markers), not in memory.
- Batch where possible; respect battery and metered connections for large payloads, and let the user trigger a manual sync.

### Freshness in the UI

- Show data freshness honestly: "updated 5 minutes ago", offline indicator, or pending-changes badge. Never present stale data as if it were live.
- Offline is a state, not an error: cached content renders normally with an offline notice; empty states distinguish "no data yet" from "could not load".
- Optimistic UI updates are allowed only when rollback on sync failure is implemented and visible to the user.

## Examples

```kotlin
// WRONG: UI state fed straight from the network; offline means an error screen
class ProductViewModel(private val api: ProductApi) : ViewModel() {
    val products = MutableStateFlow<List<Product>>(emptyList())
    fun load() {
        viewModelScope.launch {
            products.value = api.getProducts() // throws offline, nothing cached
        }
    }
}

// RIGHT: UI observes the local database; network refresh writes into it
class ProductRepository(
    private val dao: ProductDao,
    private val api: ProductApi,
) {
    fun observeProducts(): Flow<List<Product>> = dao.observeAll()

    suspend fun refresh() {
        val remote = api.getProducts()
        dao.upsertAll(remote.map { it.toEntity() })
    }
}
```

```kotlin
// WRONG: marking a record synced before the server confirms; a crash loses it
suspend fun pushOrder(order: Order) {
    dao.markClean(order.id)
    api.uploadOrder(order)
}

// RIGHT: outbox pattern — clean only after server acknowledgement
suspend fun pushPending() {
    for (order in dao.pendingOrders()) {
        try {
            api.uploadOrder(order)
            dao.markClean(order.id)
        } catch (e: IOException) {
            // stays dirty; WorkManager retries with backoff
            throw e
        }
    }
}
```

```kotlin
// WRONG: hard delete before sync; the server never learns of the deletion
dao.deleteById(id)

// RIGHT: soft delete with sync metadata, purged after acknowledgement
dao.markDeleted(id, updatedAt = clock.now())
// sync pushes the deletion, then the row is physically removed
```

```kotlin
// WRONG: retrying every failure forever, including permanent 4xx errors
while (true) {
    try { api.upload(order); break }
    catch (e: Exception) { delay(1_000) }
}

// RIGHT: backoff for retryable failures, surface permanent ones
val request = OneTimeWorkRequestBuilder<SyncWorker>()
    .setConstraints(
        Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()
    )
    .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS)
    .build()
WorkManager.getInstance(context).enqueueUniqueWork("sync", ExistingWorkPolicy.KEEP, request)
// Inside the worker: IOException/5xx -> Result.retry(); 4xx -> Result.failure() + notify user
```

## Checklist

- [ ] Sync strategy was the user's choice (project pattern, recorded `sync-strategy:` in config, or asked and recorded).
- [ ] Nothing was added at this stage (sync engine, background worker, conflict-resolution complexity) without asking first and receiving approval.
- [ ] Local database is the UI's single source of truth; network writes go through the repository into the DB.
- [ ] Synced entities have client-generated stable IDs and needed sync metadata (updatedAt, dirty flag, soft delete).
- [ ] Push marks records clean only after server acknowledgement; sync is idempotent under replay.
- [ ] Conflict policy (last-write-wins / server-wins / manual) was chosen with the user for two-way sync.
- [ ] Background sync uses platform workers with network constraints, exponential backoff, and a retry cap.
- [ ] Permanent failures (4xx) surface to the user instead of retrying forever.
- [ ] UI shows freshness/offline/pending state honestly; offline renders cached data, not an error.
- [ ] Sync state survives process death (outbox and markers in the database, not memory).
