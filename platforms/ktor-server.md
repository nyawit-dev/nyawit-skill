# Platform — Ktor Server

Ktor is a lightweight, coroutine-native Kotlin server framework. This module governs routing structure, mandatory plugins, error handling, and secure deployment.

## Rules

### User choice

The database, serialization, and authentication approach is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already uses an approach, follow it. Never migrate without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `database: exposed|none`, `serialization: kotlinx|jackson`, and/or `auth: ...`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Exposed** | Servers that need a relational database | Kotlin-idiomatic SQL/DAO access; migrations and pooling still need care |
| **No database** (`database: none`) | Stateless APIs, proxies, or external-service front ends | Simplest operations; no persistence of your own |
| **kotlinx.serialization** | Kotlin-first APIs and multiplatform DTOs | Compile-time, Kotlin-native; stricter about model annotations |
| **Jackson** | Interop with existing JVM/Jackson ecosystems | Very flexible and familiar on JVM; reflection/module configuration pitfalls |
| **JWT auth** (`auth: jwt`) | Stateless APIs and mobile clients | Scales without server sessions; revocation needs extra design |
| **Session auth** (`auth: session`) | Browser-based apps | Easy revocation and cookie flow; server-side session storage required |
| **OAuth/OIDC** (`auth: oauth`) | Delegating identity to an external provider | No password handling of your own; provider integration complexity |

Default if the user delegates the decision: Exposed when persistence is needed, kotlinx.serialization, and JWT for APIs / sessions for browser apps.

### Ask before adding

- Before adding plugins, authentication mechanisms, database tables or migrations, or external services, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing or reusing what already exists — and the cost (new dependencies, maintenance, runtime or migration impact, lock-in, and money where relevant).
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Project structure and routing

- Separate the layers: `routes` (HTTP), `service` (business logic), `repository` (data), `model` (DTOs and domain). Routes do not access the database directly.
- Group routes per feature in extension functions (`fun Route.orderRoutes(service: OrderService)`) and register them in `Application.module()`.
- Use structured routing with `route("/api/v1/orders") { ... }`; the API version is in the path from the start.
- Validate input at the route boundary (path params, query, body) before it enters the service. Invalid input produces `400`, not a raw exception.
- Request/response DTOs are separate from domain models and database entities. Do not expose database entities directly as JSON.

### Mandatory plugins

- **ContentNegotiation** with kotlinx.serialization JSON for all bodies.
- **StatusPages** for centralized error handling: exceptions are translated into consistent error responses.
- **CallLogging** to record method, path, status, and duration; do not log bodies or sensitive headers.
- **Authentication** (JWT/session) for protected endpoints; public endpoints are declared explicitly, not by oversight.
- Add **CORS** only when there is a browser client, with restricted origins, not `anyHost()` in production.
- Install plugins in `Application.module()`, not scattered across routes.

### Consistent error responses

- All errors use the same format, for example `{ "error": { "code": "ORDER_NOT_FOUND", "message": "..." } }`.
- Map domain exceptions to the correct HTTP status: not found `404`, conflict `409`, unauthenticated `401`, unauthorized `403`, validation `400`.
- Unexpected errors produce `500` with a generic message to the client; details and stack traces stay in the server log only.
- Do not leak internal exception messages, SQL queries, or file structure in responses.

### Database and configuration

- Access the database with **Exposed** (or a library of the same class) in the repository layer; transactions are opened in the service/repository, not in routes.
- Schema migrations are managed by a migration tool (Flyway) and run in a controlled way, not via `SchemaUtils.create` quietly in production.
- Configuration (port, database URL, JWT secret) is read from **environment variables** or a configuration file outside the repo. Secrets are never hardcoded or committed.
- Provide a health check endpoint (`/health`) for monitoring and load balancers.
- Limit request body size and set timeouts on outgoing calls so the server is not hung by clients.

### Deployment and testing

- Package as a fat JAR or Docker image; run behind a reverse proxy (Nginx/Caddy) with HTTPS.
- The server runs as a non-root user; log to stdout so the platform manages the logs.
- Test routes with Ktor's `testApplication`: verify status, body, and error paths without opening a real port.
- Test services with fake repositories; do not require a real database for unit tests.

## Examples

```kotlin
// WRONG: route accesses the database, errors leak, no validation
fun Route.orderRoutes() {
    get("/orders/{id}") {
        val id = call.parameters["id"]!!
        val order = transaction { Orders.selectAll().where { Orders.id eq id.toInt() }.single() }
        call.respond(order.toString())
    }
}

// RIGHT: thin route, service holds the logic, errors handled by StatusPages
fun Route.orderRoutes(service: OrderService) {
    route("/api/v1/orders") {
        get("/{id}") {
            val id = call.parameters["id"]?.toLongOrNull()
                ?: throw BadRequestException("id must be a number")
            call.respond(service.getOrder(id))
        }
        post {
            val request = call.receive<CreateOrderRequest>()
            val created = service.createOrder(request)
            call.respond(HttpStatusCode.Created, created)
        }
    }
}
```

```kotlin
// RIGHT: centralized plugins and consistent error responses
fun Application.module(service: OrderService) {
    install(ContentNegotiation) { json() }
    install(CallLogging)
    install(StatusPages) {
        exception<NotFoundException> { call, cause ->
            call.respond(
                HttpStatusCode.NotFound,
                ErrorResponse("NOT_FOUND", cause.message ?: "Not found")
            )
        }
        exception<BadRequestException> { call, cause ->
            call.respond(
                HttpStatusCode.BadRequest,
                ErrorResponse("BAD_REQUEST", cause.message ?: "Invalid request")
            )
        }
        exception<Throwable> { call, cause ->
            call.application.log.error("Unexpected error", cause)
            call.respond(
                HttpStatusCode.InternalServerError,
                ErrorResponse("INTERNAL", "An error occurred on the server")
            )
        }
    }
    routing {
        get("/health") { call.respond(mapOf("status" to "ok")) }
        orderRoutes(service)
    }
}

@Serializable
data class ErrorResponse(val code: String, val message: String)
```

```kotlin
// RIGHT: configuration from the environment, secrets not hardcoded
fun main() {
    val port = System.getenv("PORT")?.toIntOrNull() ?: 8080
    val jwtSecret = System.getenv("JWT_SECRET")
        ?: error("JWT_SECRET must be set via the environment")
    embeddedServer(Netty, port = port) {
        module(orderService = buildOrderService(jwtSecret))
    }.start(wait = true)
}
```

## Checklist

- [ ] Routes/service/repository layers are separate; routes do not touch the database.
- [ ] Routing is structured per feature with the API version in the path.
- [ ] Plugins are installed centrally: ContentNegotiation, StatusPages, CallLogging, Authentication.
- [ ] Error responses use one format; HTTP statuses are correct; internal details do not leak.
- [ ] DTOs are separate from database entities; input is validated at the route boundary.
- [ ] The database is accessed via Exposed in the repository; migrations are controlled.
- [ ] Secrets and configuration come from the environment, not hardcoded/committed.
- [ ] There is a `/health` endpoint; deployment is HTTPS behind a reverse proxy, as a non-root user.
- [ ] Routes are tested with `testApplication`, including error paths.
- [ ] The choice was the user's: existing project pattern, recorded config in `.nyawit-skill/config.md`, or asked, decided, and recorded — not decided unilaterally.
- [ ] Nothing was added at this stage without asking first and receiving approval.
