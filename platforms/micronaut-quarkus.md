# Platform — Micronaut & Quarkus

Micronaut and Quarkus are JVM frameworks built around compile-time dependency injection and optional GraalVM native images: fast startup, low memory, cloud-native deployment. This module governs choosing between them (and versus Spring/Ktor), DI discipline, native-image trade-offs, data, config, and testing.

## Rules

### User choice

The JVM framework is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already uses a framework, follow it. Never migrate without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `jvm-framework: micronaut|quarkus`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Micronaut** (`jvm-framework: micronaut`) | Compile-time DI/AOP, Micronaut Data, GraalVM native, polyglot (Kotlin/Java/Groovy) | Smaller ecosystem than Spring; annotation-processing build complexity |
| **Quarkus** (`jvm-framework: quarkus`) | Jakarta EE + MicroProfile standards, Panache ORM, dev-mode live reload, native image | Red Hat ecosystem gravity; extension model to learn |
| **Spring Boot instead** | Largest ecosystem, team already knows Spring, rich starters | Heavier startup/memory; see `platforms/spring-kotlin.md` |
| **Ktor instead** | Lightweight coroutine-native API, minimal magic, KMP-shared code | You assemble more pieces yourself; see `platforms/ktor-server.md` |

Default if the user delegates the decision: Micronaut for a new Kotlin microservice that wants native image; Quarkus when Jakarta EE standards or Panache matter. See `docs/frameworks.md` for the catalog.

### Ask before adding

- Before adding framework extensions/modules, a native-image build pipeline, messaging/database infrastructure, or cloud services, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing or reusing what already exists — and the cost (build time, native-image constraints, maintenance, lock-in, and money where relevant).
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Compile-time DI discipline

- Beans are discovered at compile time (`@Singleton`, `@Factory`, `@Inject` constructor injection). No runtime classpath scanning assumptions, no reflection-based wiring of your own.
- Constructor injection only; no field injection, no service-locator lookups scattered through business code.
- Kotlin classes are final by default: beans that need proxying (transactions, AOP) must be `open` or use the framework's all-open compiler plugin — configure it once, do not sprinkle `open` randomly.
- Keep the layering: controller/resource (HTTP) → service (logic, transactions) → repository (data). Controllers never touch the database.
- DTOs are separate from entities; validate input at the boundary (`@Valid`, Bean Validation) and map errors to consistent responses.

### Native image trade-offs

- Native image (GraalVM) buys millisecond startup and low memory; it costs long builds, no runtime reflection/dynamic proxies unless registered, and harder debugging.
- Decide explicitly and record it (`native-image: yes|no` in config). "We might native-compile later" still constrains library choices today — say so.
- Every library must be native-compatible or have reachability metadata; verify with a native build in CI, not on release day.
- Reflection, resources, and serialization for native builds are declared (`@Introspected`, `@RegisterForReflection`, resource config), never assumed.
- If startup time does not actually matter for the deployment (long-lived server), a plain JVM build is simpler and faster to build — do not pay native costs for fashion.

### Data, config, and operations

- Micronaut Data or Quarkus Panache/Hibernate ORM for persistence; schema migrations via Flyway/Liquibase, run in a controlled way — never auto-DDL quietly in production.
- Configuration via `application.yml` + environment overrides (`@ConfigurationProperties` / MicroProfile Config). Secrets come from the environment or a secret manager, never committed.
- Health and readiness endpoints enabled (Micronaut Management / SmallRye Health) and wired to the platform's probes; liveness must not depend on downstream services.
- Structured logging to stdout; metrics/tracing (Micrometer/OpenTelemetry) only when chosen, with sampling and cost stated.
- Connection pools, HTTP client timeouts, and retries are configured explicitly; defaults are not a production strategy.

### Testing

- `@MicronautTest` / `@QuarkusTest` for integration tests with the real DI container; plain unit tests with fakes for service logic.
- Testcontainers for database/messaging integration; never mock the database and call it an integration test.
- HTTP layer tested through the framework test client: status, body, and error paths.
- If native image is chosen, at least a smoke test runs against the native binary in CI.

## Examples

```kotlin
// WRONG: field injection, controller hits the database, entity leaked as JSON
@Controller("/orders")
class OrderController {
    @Inject lateinit var repository: OrderRepository

    @Get("/{id}")
    fun get(id: Long): OrderEntity = repository.findById(id).get() // 500 on missing
}

// RIGHT: constructor injection, thin controller, DTO out, errors mapped
@Controller("/api/v1/orders")
class OrderController(private val service: OrderService) {

    @Get("/{id}")
    fun get(id: Long): OrderDto = service.getOrder(id) // throws NotFound -> 404 handler

    @Post
    @Status(HttpStatus.CREATED)
    fun create(@Body @Valid request: CreateOrderRequest): OrderDto =
        service.createOrder(request)
}

@Singleton
class OrderService(private val repository: OrderRepository) {
    fun getOrder(id: Long): OrderDto =
        repository.findById(id).map { it.toDto() }
            .orElseThrow { NotFoundException("Order $id not found") }
}
```

```kotlin
// RIGHT: typed configuration from the environment, secrets not hardcoded
@ConfigurationProperties("app")
class AppConfig {
    var jwtSecret: String = "" // bound from APP_JWT_SECRET in the environment
    var pageSize: Int = 50
}
```

```kotlin
// RIGHT: integration test with the real container and test client
@MicronautTest
class OrderControllerTest(private val client: HttpClient) {

    @Test
    fun `missing order returns 404`() {
        val response = assertThrows<HttpClientResponseException> {
            client.toBlocking().exchange("/api/v1/orders/999", OrderDto::class.java)
        }
        assertEquals(HttpStatus.NOT_FOUND, response.status)
    }
}
```

## Checklist

- [ ] Framework choice (Micronaut/Quarkus vs Spring/Ktor) was the user's, with trade-offs stated.
- [ ] Constructor injection only; compile-time DI respected; all-open configured once where proxying is needed.
- [ ] Controller/service/repository layers separate; DTOs out, input validated, errors mapped consistently.
- [ ] Native image is an explicit recorded decision; if yes, CI builds and smoke-tests the native binary.
- [ ] Migrations controlled (Flyway/Liquibase); no auto-DDL in production; secrets from the environment.
- [ ] Health/readiness endpoints wired; pools, timeouts, retries configured explicitly.
- [ ] `@MicronautTest`/`@QuarkusTest` integration tests plus fake-based unit tests; Testcontainers where infra is involved.
- [ ] The choice was the user's: existing project pattern, recorded config in `.nyawit-skill/config.md`, or asked, decided, and recorded — not decided unilaterally.
- [ ] Nothing was added at this stage without asking first and receiving approval.
