# Platform — Spring Boot with Kotlin

Spring Boot remains the top choice at many companies; Kotlin makes it more concise and safer. This module governs the controller/service/repository pattern and Kotlin-specific pitfalls in Spring.

## Rules

### User choice

The web stack and serialization is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already uses an approach, follow it. Never migrate without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `spring-web: mvc|webflux` and/or `serialization: jackson|kotlinx`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Spring MVC** (`spring-web: mvc`) | Most CRUD/business APIs and blocking JDBC/JPA stacks | Mature, simple threading model; one thread per request |
| **WebFlux** (`spring-web: webflux`) | High-concurrency, streaming, or fully reactive stacks | Efficient under load; reactive programming complexity, and blocking calls must never sneak in |
| **Jackson** | Default Spring Boot JSON handling | Best Spring integration; needs the Kotlin module configured correctly |
| **kotlinx.serialization** | Kotlin-first DTOs shared with other Kotlin targets | Compile-time and multiplatform; less seamless Spring integration |

Default if the user delegates the decision: Spring MVC with Jackson (Kotlin module), unless there is a concrete reactive requirement.

### Ask before adding

- Before adding starters or other dependencies, profiles, or infrastructure such as cache or queues, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing or reusing what already exists — and the cost (new dependencies, maintenance, runtime or migration impact, lock-in, and money where relevant).
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Layer structure

- Separate **controller** (HTTP), **service** (business logic and transactions), and **repository** (data, Spring Data JPA/JDBC). Controllers do not access repositories directly.
- Inject dependencies via **constructor injection**. Avoid `@Autowired` on fields; constructors make classes easy to test and dependencies clearly visible.
- Request/response DTOs are separate from JPA entities. Do not return entities directly from controllers.
- Use `data class` for DTOs; enable the Jackson Kotlin module (`jackson-module-kotlin`) so deserialization and default values work correctly.
- Validate input with Bean Validation (`@Valid`, `@NotBlank`, `@Email`) on DTOs; validation failures produce a clean `400`.

### Kotlin pitfalls in Spring

- Spring classes (controllers, services, configuration) must be proxyable: use the `kotlin-spring` plugin (all-open) so the classes and their methods are open for CGLIB.
- The `kotlin-jpa` plugin (no-arg) is required so JPA entities have a no-argument constructor.
- JPA entities must not be `data class`: generated `equals`/`hashCode`/`toString` cause problems with lazy loading and entity identity. Use a plain class with ID-based `equals` if needed.
- Be careful with `null` values from Java: declare nullability explicitly at API and DTO boundaries.
- `lateinit` properties for dependencies are a sign constructor injection was skipped; avoid them.

### Coroutines vs blocking

- Spring MVC is blocking: do not call `suspend` functions carelessly inside it. For a reactive stack, use WebFlux + coroutines (`suspend` controllers are supported).
- Choose one model per project: simple blocking MVC, or WebFlux when high concurrency is genuinely needed. Do not mix the two without a reason.
- Blocking calls (JDBC/JPA) must not run on an inappropriate coroutine dispatcher; use `Dispatchers.IO`/`withContext` when bridging is unavoidable.
- Transactions (`@Transactional`) belong on the service, not the controller, and only work through the proxy: method calls within the same class do not open a new transaction.

### Configuration and security

- Configure via `application.yml` + environment variables for secrets; use strongly typed `@ConfigurationProperties`, not scattered `@Value`.
- Profiles (`dev`, `prod`) separate environment configuration; production secrets never enter the repo.
- Security with Spring Security: endpoints are protected by default; public ones are declared explicitly.
- Errors are handled centrally with `@RestControllerAdvice` and a consistent response format; do not leak stack traces to clients.
- Enable the Actuator health endpoint for monitoring, but restrict sensitive endpoints in production.

### Testing

- Test services with plain unit tests and fake/mock repositories; no Spring context needed.
- Test controllers with `@WebMvcTest` + **MockMvc** for status, validation, and JSON format.
- Use `@SpringBootTest` sparingly for integration tests of important flows; these tests are slow, do not make them the default.
- Database tests use Testcontainers when real database behavior matters; H2 can hide SQL differences.

## Examples

```kotlin
// WRONG: field injection, entity returned directly, no validation
@RestController
class OrderController {
    @Autowired lateinit var repository: OrderRepository

    @PostMapping("/orders")
    fun create(@RequestBody order: OrderEntity) = repository.save(order)
}

// RIGHT: constructor injection, separate DTOs, validation, correct status
@RestController
@RequestMapping("/api/v1/orders")
class OrderController(private val service: OrderService) {

    @PostMapping
    fun create(@Valid @RequestBody request: CreateOrderRequest): ResponseEntity<OrderResponse> {
        val created = service.createOrder(request)
        return ResponseEntity.status(HttpStatus.CREATED).body(created)
    }

    @GetMapping("/{id}")
    fun get(@PathVariable id: Long): OrderResponse = service.getOrder(id)
}

data class CreateOrderRequest(
    @field:NotBlank val customerName: String,
    @field:Positive val total: Long
)

data class OrderResponse(val id: Long, val customerName: String, val total: Long)
```

```kotlin
// RIGHT: service holds transactions and logic, repository is data only
@Service
class OrderService(private val repository: OrderRepository) {

    @Transactional
    fun createOrder(request: CreateOrderRequest): OrderResponse {
        val saved = repository.save(
            OrderEntity(customerName = request.customerName, total = request.total)
        )
        return OrderResponse(saved.id, saved.customerName, saved.total)
    }

    @Transactional(readOnly = true)
    fun getOrder(id: Long): OrderResponse =
        repository.findById(id)
            .map { OrderResponse(it.id, it.customerName, it.total) }
            .orElseThrow { NotFoundException("Order $id not found") }
}
```

```kotlin
// RIGHT: centralized error handling, consistent format
@RestControllerAdvice
class ApiExceptionHandler {
    @ExceptionHandler(NotFoundException::class)
    fun handleNotFound(e: NotFoundException): ResponseEntity<ErrorResponse> =
        ResponseEntity.status(HttpStatus.NOT_FOUND)
            .body(ErrorResponse("NOT_FOUND", e.message ?: "Not found"))
}

data class ErrorResponse(val code: String, val message: String)
```

```kotlin
// RIGHT: controller test with MockMvc
@WebMvcTest(OrderController::class)
class OrderControllerTest(@Autowired val mockMvc: MockMvc) {

    @MockkBean
    lateinit var service: OrderService

    @Test
    fun `POST orders with valid data returns 201`() {
        every { service.createOrder(any()) } returns OrderResponse(1, "Budi", 50_000)
        mockMvc.post("/api/v1/orders") {
            contentType = MediaType.APPLICATION_JSON
            content = """{"customerName":"Budi","total":50000}"""
        }.andExpect {
            status { isCreated() }
            jsonPath("$.id") { value(1) }
        }
    }
}
```

## Checklist

- [ ] Controller/service/repository layers are separate; constructor injection everywhere.
- [ ] DTOs are separate from JPA entities; Bean Validation is active.
- [ ] The `kotlin-spring` and `kotlin-jpa` plugins are installed; entities are not data classes.
- [ ] The blocking (MVC) or reactive (WebFlux) model is chosen deliberately, not mixed carelessly.
- [ ] `@Transactional` is on the service and its proxy limits are understood.
- [ ] Configuration is strongly typed; secrets come from the environment and never enter the repo.
- [ ] Errors are centralized via `@RestControllerAdvice` with a consistent format.
- [ ] Layered tests: service unit tests, `@WebMvcTest`+MockMvc, `@SpringBootTest` sparingly.
- [ ] The choice was the user's: existing project pattern, recorded config in `.nyawit-skill/config.md`, or asked, decided, and recorded — not decided unilaterally.
- [ ] Nothing was added at this stage without asking first and receiving approval.
