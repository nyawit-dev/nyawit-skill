# 14 — Data Layer

The data layer is where user data lives or dies. A careless schema change or a destructive migration can erase everything a user has stored. This module governs local databases: design, migrations, transactions, and the boundary between stored entities and domain models.

## Rules

### User choice

The database approach is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already uses a database library, follow it. Never migrate between libraries without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `database: room|sqldelight|exposed|none`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Room** | Android-only apps; Jetpack integration, compile-time SQL checks | Android-only; annotation processing adds build time |
| **SQLDelight** | Kotlin Multiplatform; SQL-first, generated type-safe APIs | You write and maintain raw SQL; smaller ecosystem than Room |
| **Exposed** | JVM/server (Ktor, Spring); DSL or DAO style in Kotlin | Server-focused; not a mobile local database |
| **None** | Stateless tools, pure API clients with no local persistence | No offline data; every screen needs the network |

Default if the user delegates the decision: Room for Android-only, SQLDelight for multiplatform, Exposed for servers.

### Ask before adding

- Before adding a new table, column, index, or any schema change, stop and ask the user first. A schema change is a data decision, not an implementation detail: state what would change, why, what happens to existing user data, the migration path, and the alternatives — including adding nothing or storing the data elsewhere.
- Before changing the migration strategy, adding a caching layer, or adding a second database, ask first with the same what/why/alternatives/cost breakdown.
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned schema change; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Entity and DAO design

- Entities model storage, not the domain. Keep entity classes in the data layer; map them to domain models at the repository boundary so a schema change does not ripple through the whole app.
- Every table has a stable primary key. Prefer client-generated UUIDs for records that sync (see module 11); auto-increment IDs are fine for purely local data.
- Declare foreign keys and indices explicitly. An unindexed foreign key or a query filtering on an unindexed column is a performance bug waiting for real data volume (see module 12).
- DAOs expose intent, not tables: `observeActiveOrders()`, `markSynced(ids)`. A DAO that leaks raw SQL or entity types to the domain layer has failed its job.
- One DAO per aggregate/table group. A single `AppDao` with forty unrelated queries is a structure smell (see module 03).
- Store timestamps as epoch milliseconds or ISO-8601 text — one convention per project, recorded and consistent. Never store locale-formatted date strings.

### Schema migrations

- **Never use destructive migration in production.** `fallbackToDestructiveMigration()` (Room) or dropping tables on upgrade deletes user data. It is acceptable only before first release or with explicit user approval knowing data will be lost.
- Every schema version bump ships with a written migration from the previous version, and migrations chain: a user upgrading from v1 to v4 runs 1→2, 2→3, 3→4.
- Test migrations. Room: `MigrationTestHelper` with exported schemas committed to the repo. SQLDelight: verify with the migration verification task. An untested migration is a crash scheduled for your oldest users.
- Prefer additive changes: new tables and nullable/defaulted columns migrate safely. Renaming or dropping columns needs a table rebuild — plan it, test it, and ask the user first.
- Export and commit the schema files. They are the contract that makes migration tests possible.

### Transactions and consistency

- Multi-step writes that must succeed or fail together run in one transaction: upserting a sync batch, moving money between accounts, replacing a cache.
- Never do network calls inside a database transaction. Fetch first, then write in a short transaction.
- Use `INSERT ... ON CONFLICT` / upsert semantics deliberately. Blind `REPLACE` deletes and re-inserts the row, which can cascade-delete child rows through foreign keys.
- Long-running queries and writes run off the main thread — Room and SQLDelight enforce this; do not reach for `allowMainThreadQueries()` to silence it.

### Flow-based queries

- UI-facing reads return `Flow` so screens update when data changes (see module 11). One-shot reads (`suspend` returning a value) are for actions and background work, not for screens.
- Keep queries narrow: select only the columns and rows the screen needs, with `LIMIT` for lists. Loading the whole table to filter in memory is a bug, not a shortcut.
- Distinct-until-changed where the library does not already dedupe, so identical emissions do not recompose the UI for nothing.

### Mapping and caching

- Map entity ↔ domain in one place (mapper functions next to the repository), not scattered across ViewModels.
- A cache is a second source of truth — treat it as one. Define its invalidation rule when you create it: TTL, version key, or explicit invalidation on write. A cache without an invalidation rule is a stale-data bug with a delay.
- Cache in the database you already have before adding a separate cache layer or library. Ask the user before adding one (see Ask before adding).
- Never cache secrets in the regular database. Tokens and credentials belong in secure storage (see module 10).

### Size and maintenance

- Databases grow. Cap unbounded tables (logs, history, cached responses) with retention: delete rows older than a stated age or beyond a stated count, on a schedule.
- Large blobs (images, files) belong in files with a path stored in the database, not as BLOB columns — unless they are small and transactional consistency demands it.
- Watch for database files left behind by deleted features; dropping a table is a schema change and needs a migration and user approval like any other.

## Examples

```kotlin
// WRONG: destructive migration wipes user data on upgrade,
// and the entity leaks straight into the UI layer
val db = Room.databaseBuilder(context, AppDatabase::class.java, "app.db")
    .fallbackToDestructiveMigration()
    .allowMainThreadQueries()
    .build()

@Composable
fun OrdersScreen(dao: OrderDao) {
    val orders = dao.getAll() // List<OrderEntity>, blocks the main thread
}
```

```kotlin
// RIGHT: written migration, exported schema, Flow query,
// entity mapped to a domain model at the repository boundary
val MIGRATION_1_2 = object : Migration(1, 2) {
    override fun migrate(db: SupportSQLiteDatabase) {
        db.execSQL("ALTER TABLE orders ADD COLUMN note TEXT NOT NULL DEFAULT ''")
    }
}

val db = Room.databaseBuilder(context, AppDatabase::class.java, "app.db")
    .addMigrations(MIGRATION_1_2)
    .build()

@Dao
interface OrderDao {
    @Query("SELECT * FROM orders WHERE status = 'active' ORDER BY createdAt DESC")
    fun observeActive(): Flow<List<OrderEntity>>
}

class OrderRepository(private val dao: OrderDao) {
    fun observeActiveOrders(): Flow<List<Order>> =
        dao.observeActive().map { entities -> entities.map { it.toDomain() } }
}
```

```kotlin
// WRONG: multi-step write without a transaction —
// a crash between the two calls leaves inconsistent data
suspend fun transfer(fromId: String, toId: String, amount: Long) {
    dao.debit(fromId, amount)
    dao.credit(toId, amount)
}

// RIGHT: one transaction, all or nothing
suspend fun transfer(fromId: String, toId: String, amount: Long) {
    db.withTransaction {
        dao.debit(fromId, amount)
        dao.credit(toId, amount)
    }
}
```

```kotlin
// WRONG: REPLACE upsert silently deletes child rows via FK cascade
@Insert(onConflict = OnConflictStrategy.REPLACE)
suspend fun upsert(order: OrderEntity)

// RIGHT: explicit upsert that updates in place
@Upsert
suspend fun upsert(order: OrderEntity)
```

## Checklist

- [ ] The database choice was the user's: project pattern, recorded `database:` config, or asked and recorded.
- [ ] Nothing was added at this stage without asking first — no new tables, columns, indices, or cache layers without approval.
- [ ] No destructive migration in production; every version bump has a written, chained migration.
- [ ] Migrations are tested and schema files are exported and committed.
- [ ] Entities stay in the data layer; domain models are mapped at the repository boundary.
- [ ] Multi-step writes run in one transaction; no network calls inside transactions.
- [ ] UI reads are `Flow`-based, narrow, and off the main thread.
- [ ] Foreign keys and filtered columns are indexed.
- [ ] Caches have a stated invalidation rule; secrets are not in the regular database.
- [ ] Unbounded tables have retention; large blobs live in files, not BLOB columns.
