# Platform — Serverless Functions

Serverless functions (AWS Lambda, Google Cloud Functions, Azure Functions, or self-hosted equivalents) run short-lived, stateless handlers billed per invocation. This module governs cold starts, stateless design, event sources, idempotency, local testing, infrastructure as code, and cost guardrails.

## Rules

### User choice

The serverless platform is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already deploys to a platform, follow it. Never migrate without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `serverless-platform: aws-lambda|gcp|azure|self-hosted`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **AWS Lambda** (`serverless-platform: aws-lambda`) | Largest ecosystem, SnapStart for JVM, deep event-source integration | AWS lock-in; IAM/VPC complexity |
| **Google Cloud Functions** (`serverless-platform: gcp`) | Firebase/GCP shops, simple HTTP functions | Smaller Kotlin/JVM mindshare |
| **Azure Functions** (`serverless-platform: azure`) | Microsoft/Azure shops, Durable Functions | Tooling and docs skew .NET |
| **Self-hosted** (`serverless-platform: self-hosted`) | Data residency, predictable cost, no cloud lock-in (Knative/OpenFaaS) | You operate the platform; cold starts are your problem |

Related choices to record the same way: runtime strategy (`runtime: jvm|native` — GraalVM native or Micronaut/Quarkus native images cut cold starts), infrastructure as code (`iac: terraform|sam|cdk|serverless-framework`), and API style (API Gateway vs function URLs). See `docs/frameworks.md` for the catalog.

Default if the user delegates the decision: AWS Lambda with the Java runtime and SnapStart, Terraform for infrastructure.

### Ask before adding

- Before adding event sources, queues/topics, databases, provisioned concurrency, VPC configuration, or third-party services, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing or reusing what already exists — and the cost (per-invocation and idle billing, maintenance, lock-in, and money where relevant).
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Stateless design and cold starts

- Handlers are stateless: no in-memory sessions, no local-disk state between invocations (`/tmp` is scratch, not storage). State lives in a database/object store.
- Initialize expensive clients (DB pools, HTTP clients, SDK clients) once outside the handler so warm invocations reuse them; never rebuild them per request.
- JVM cold starts are real: keep dependencies lean, avoid heavy frameworks unless chosen (Micronaut/Quarkus native or SnapStart are the standard mitigations), and measure cold vs warm latency — report both.
- Provisioned concurrency / minimum instances hide cold starts at idle cost; that is a spending decision for the user, never a silent default.
- Respect platform limits explicitly: execution timeout, memory (CPU scales with it), payload size, `/tmp` size. Set timeout and memory deliberately per function, not platform defaults.
- One function, one job: small handlers per route/event type beat one monolith function routing everything — unless the framework adapter (http4k/Spring Cloud Function) was chosen knowingly.

### Events, idempotency, and errors

- Event sources (HTTP, queue, schedule, storage trigger, stream) are declared in infrastructure code, with the exact trigger filters — never "trigger on everything, filter in code".
- Every handler is idempotent: queues and retries deliver at-least-once. Use idempotency keys / conditional writes so a redelivered event does not double-charge, double-send, or double-insert.
- Partial batch failures are reported per record (e.g. SQS `batchItemFailures`); one poison record must not retry the whole batch forever.
- Dead-letter queues are configured for async triggers, with an alarm on DLQ depth. Silently dropped events are data loss.
- Errors return correct HTTP statuses for HTTP triggers; stack traces go to logs, never to clients. Secrets come from the platform secret manager/environment, never code or IaC literals.
- Least-privilege IAM per function: each function gets only the permissions its job needs, never a shared admin role.

### Local testing and infrastructure as code

- Business logic lives in plain Kotlin classes tested with unit tests and fakes; the handler is a thin adapter parsing the event and calling the logic.
- Local emulation (SAM local, functions-framework, Testcontainers for dependencies) verifies wiring; it does not replace a deployed smoke test in a staging environment.
- All infrastructure is code (Terraform/SAM/CDK/Serverless Framework) in the repo; console-clicked resources do not exist as far as the team is concerned.
- Environments (dev/staging/prod) are separate stacks/accounts with separate data; no testing against production tables.
- Deploys are automated from CI with the artifact version recorded; rollbacks are redeploys of the previous artifact, rehearsed once.

### Cost guardrails

- Billing alarms and budgets are set before launch, with a named owner; a retry loop or runaway recursion must page a human, not a credit card.
- Reserved concurrency caps protect downstream systems and the bill from traffic spikes and recursive triggers.
- Log retention is set explicitly (platform defaults can be "forever" and billed); log volume is part of cost.
- Estimate cost at expected and 10x traffic before choosing serverless over a small always-on server — at steady high volume, serverless can be the expensive option. Say so.

## Examples

```kotlin
// WRONG: clients rebuilt per invocation, state in memory, not idempotent
class ChargeHandler : RequestHandler<Map<String, Any>, String> {
    private val processed = mutableSetOf<String>() // lost on cold start
    override fun handleRequest(event: Map<String, Any>, ctx: Context): String {
        val db = Database.connect(System.getenv("DB_URL")) // new pool every call
        val orderId = event["orderId"] as String
        if (orderId in processed) return "duplicate"
        chargeCard(orderId) // redelivery after cold start charges twice
        processed += orderId
        return "ok"
    }
}

// RIGHT: clients initialized once, idempotency in the database, thin handler
class ChargeHandler : RequestHandler<ChargeEvent, ChargeResult> {
    override fun handleRequest(event: ChargeEvent, ctx: Context): ChargeResult =
        service.charge(event.orderId, event.idempotencyKey)

    companion object {
        // Built once per execution environment, reused by warm invocations
        private val service = ChargeService(
            repository = DynamoChargeRepository(table = System.getenv("TABLE")),
            payments = PaymentClient(),
        )
    }
}

class ChargeService(
    private val repository: ChargeRepository,
    private val payments: PaymentClient,
) {
    fun charge(orderId: String, idempotencyKey: String): ChargeResult {
        // Conditional write: only the first delivery wins, retries are no-ops
        if (!repository.claim(idempotencyKey, orderId)) return ChargeResult.Duplicate
        payments.charge(orderId)
        return ChargeResult.Charged
    }
}
```

## Checklist

- [ ] Handlers are stateless; expensive clients initialized once outside the handler; cold vs warm latency measured.
- [ ] Timeout/memory set deliberately; platform limits respected; provisioned concurrency only if the user chose to pay for it.
- [ ] Every handler is idempotent under at-least-once delivery; partial batch failures and DLQs configured with alarms.
- [ ] Least-privilege IAM per function; secrets from the secret manager, never code or IaC literals.
- [ ] Logic in plain classes with unit tests; local emulation plus a deployed staging smoke test.
- [ ] All infrastructure is code in the repo; environments separated; CI deploys with rehearsed rollback.
- [ ] Billing alarms, concurrency caps, and log retention set; cost estimated at expected and 10x traffic.
- [ ] The choice was the user's: existing project pattern, recorded config in `.nyawit-skill/config.md`, or asked, decided, and recorded — not decided unilaterally.
- [ ] Nothing was added at this stage without asking first and receiving approval.
