# Platform — Data, Batch & Messaging

Batch jobs, message consumers, ETL pipelines, and data analysis fail differently from request/response apps: they run unattended, process other people's data at scale, and a bug repeats millions of times before anyone notices. This module governs idempotent processing, honest delivery guarantees, backpressure, schema evolution, and dead-letter handling.

## Rules

### User choice

The messaging system and batch approach are the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already uses a broker or batch framework, follow it. Never migrate brokers or frameworks without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `messaging: kafka|rabbitmq|none` and/or `batch-framework: spring-batch|coroutines|quartz`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Kafka** (`messaging: kafka`) | High-throughput event streams, replay, many consumers | Operationally heavy; ordering only per partition; schema registry discipline required |
| **RabbitMQ** (`messaging: rabbitmq`) | Task queues, routing patterns, request/reply | Not a replayable log; throughput ceiling lower than Kafka |
| **No broker** (`messaging: none`) | Scheduled jobs, file/DB-driven ETL, small scale | Polling and hand-rolled retry/claim logic become your problem |
| **Spring Batch** (`batch-framework: spring-batch`) | Large chunk-oriented jobs, restartability, job metadata | Heavyweight; Spring ecosystem commitment |
| **Coroutines** (`batch-framework: coroutines`) | Kotlin-first pipelines, streaming transforms with Flow | Restart/checkpoint bookkeeping is yours to build |
| **Quartz** (`batch-framework: quartz`) | Cron-like scheduling with persistence and clustering | Scheduler only — processing, retry, and idempotency still yours |

Default if the user delegates the decision: Kafka for event streams, RabbitMQ for task queues, coroutines for new Kotlin pipelines, Spring Batch when restartable chunk processing over huge datasets is the core requirement. For ad-hoc analysis, Kotlin DataFrame in a notebook/script — not a production pipeline.

### Ask before adding

- Before adding a broker, a schema registry, a scheduling framework, a new topic/queue, or a new external data source or sink, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing or reusing what already exists — and the cost (new infrastructure to operate, data-retention and privacy impact, lock-in, and money where relevant).
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Idempotency and delivery honesty

- Assume **at-least-once** delivery unless you can prove otherwise end to end. "Exactly once" inside one system (e.g. Kafka transactions) does not extend to your database, HTTP calls, or emails — never promise it to the user without naming the boundary.
- Every consumer and job step must be safe to run twice: deduplicate on a stable business key (event ID, order ID + version), use upserts instead of blind inserts, and make side effects conditional on state transitions.
- Commit/ack offsets **after** processing succeeds, never before. A crash between ack and write is silent data loss.
- Design for replay: reprocessing yesterday's input must produce the same result, not double-count. Parameterize jobs by date/window instead of reading "now" deep inside the logic.

### Backpressure and resource discipline

- Bound everything: batch/chunk sizes, in-flight messages, retry attempts, and memory. An unbounded queue is an outage scheduled for later.
- Use Flow with explicit buffering/conflation choices, or chunk-oriented readers/writers; never load a whole dataset into memory to "process it faster".
- Slow down when downstream slows down: pause consumption, shed or defer low-priority work, and surface lag/backlog as a metric — do not just add threads until the database falls over.
- Set timeouts on every external call inside a pipeline; one hung sink must not stall the whole job forever.

### Schema evolution

- Events and files are contracts: add fields, don't rename or repurpose them. Consumers ignore unknown fields; producers never remove fields still being read.
- Version schemas explicitly (registry compatibility checks for Kafka, header/version field elsewhere) and test that the new consumer reads last month's payloads.
- Validate at ingestion and quarantine bad records; one poison record must not block a partition or fail a whole batch run.

### Failure handling and dead letters

- Retry transient failures with backoff and jitter, a bounded number of times. Permanent failures (validation, unknown schema) go straight to a **dead-letter topic/queue/table** with the original payload, error, and timestamp preserved.
- Dead letters are monitored and alerted on, with a documented replay procedure — an unmonitored DLQ is a trash can, not a safety net.
- Partial batch failure must be visible: report records read/written/skipped/failed per run; a job that "succeeded" while skipping 40% of input is lying.
- Jobs are restartable from a checkpoint or safely rerunnable from scratch; state which one, in writing.

### Scheduling and analysis

- One scheduler owns a job. Overlapping runs of the same job are prevented (lock/unique constraint) unless overlap is provably safe.
- Schedule in UTC, store timestamps in UTC, and say so; daylight-saving surprises are a classic source of double/missed runs.
- Kotlin DataFrame and notebooks are for exploration and reports. Production ETL is versioned, tested code with the same review bar as any service.

## Examples

```kotlin
// WRONG: ack before processing, blind insert, unbounded retry — duplicates and loss
consumer.subscribe(listOf("orders"))
while (true) {
    val records = consumer.poll(Duration.ofSeconds(1))
    consumer.commitSync() // acked before any work is done
    for (record in records) {
        db.insert(record.value()) // redelivery inserts a duplicate
    }
}

// RIGHT: process first, dedupe on business key, commit after success
while (running) {
    val records = consumer.poll(Duration.ofSeconds(1))
    for (record in records) {
        val event = parseOrDeadLetter(record) ?: continue
        repository.upsertOrder(event.orderId, event) // idempotent on orderId
    }
    consumer.commitSync() // only after the writes succeeded
}
```

```kotlin
// RIGHT: bounded chunk pipeline with honest per-run accounting
suspend fun runEtl(window: DateWindow): RunReport {
    var read = 0; var written = 0; var skipped = 0
    source.stream(window)
        .chunked(500)                       // bounded memory
        .collect { chunk ->
            read += chunk.size
            val valid = chunk.filter { validate(it).also { ok -> if (!ok) skipped++ } }
            sink.upsertAll(valid)           // idempotent sink
            written += valid.size
            checkpoint.save(window, chunk.last().id)
        }
    return RunReport(read, written, skipped) // partial failure is visible
}
```

```kotlin
// WRONG: poison record retries forever and blocks the partition
catch (e: Exception) { retryForever(record) }

// RIGHT: bounded retry for transient, dead-letter for permanent
try {
    process(record)
} catch (e: ValidationException) {
    deadLetter.publish(record, e)           // payload + error preserved
} catch (e: TransientException) {
    retryWithBackoff(maxAttempts = 5) { process(record) }
        .onFailure { deadLetter.publish(record, it) }
}
```

## Checklist

- [ ] Delivery guarantee is stated honestly (at-least-once assumed); no unproven "exactly once" claims.
- [ ] Processing is idempotent: dedupe/upsert on a stable business key; replay produces the same result.
- [ ] Offsets/acks happen after successful processing, never before.
- [ ] Batch sizes, in-flight work, retries, and memory are bounded; downstream slowness causes backpressure, not collapse.
- [ ] Schemas evolve additively; new consumers are tested against old payloads.
- [ ] Poison records are quarantined; transient failures retry with bounded backoff.
- [ ] Dead letters preserve payload + error, are monitored/alerted, and have a replay procedure.
- [ ] Each run reports read/written/skipped/failed; partial failure cannot hide behind "success".
- [ ] Jobs are restartable or safely rerunnable, protected against overlapping runs, scheduled in UTC.
- [ ] The choice was the user's: existing project pattern, recorded config in `.nyawit-skill/config.md`, or asked, decided, and recorded — not decided unilaterally.
- [ ] Nothing was added at this stage without asking first and receiving approval.
