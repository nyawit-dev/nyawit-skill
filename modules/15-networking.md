# 15 — Networking

Networking code fails in production in ways it never fails on a developer's desk: expired tokens, flaky connections, slow servers, and retries that duplicate payments. This module governs HTTP clients, authentication, retries, and error handling between the app and the network.

## Rules

### User choice

The networking approach is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already uses a networking library, follow it. Never migrate between libraries without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `networking: ktor|retrofit`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Ktor client** | Kotlin Multiplatform, shared code, server and client in one stack | Smaller Android-specific ecosystem; engine choice per platform |
| **Retrofit** | Android-only apps; mature ecosystem, OkHttp interceptors | Android/JVM only; annotation-driven API can hide behavior |

Default if the user delegates the decision: Ktor for multiplatform or shared code, Retrofit for Android-only.

### Ask before adding

- Before adding a new endpoint, external service, interceptor, or analytics on network traffic, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing or reusing what already exists — and the cost (new dependencies, data leaving the device, maintenance, lock-in, and money where relevant).
- Before enabling certificate pinning or changing TLS behavior, ask first: pinning done wrong locks every user out when the certificate rotates (see module 10).
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Client setup

- One shared HTTP client instance per app (provided through DI, see module 05), configured in one place: base URL, timeouts, serialization, logging. Creating a client per request wastes connections and skips shared configuration.
- Set explicit timeouts — connect, read/request, and total where supported. Platform defaults are effectively "hang forever" on bad networks; a request that never times out is a frozen screen.
- Base URLs come from build configuration per environment (dev/staging/production), never hardcoded strings scattered through the code, and never a developer's local IP committed to the repo.
- Serialization is strict where it matters: unknown fields ignored for forward compatibility, but missing required fields fail loudly in development rather than silently defaulting in production.

### Authentication

- Attach the access token in one place — an interceptor (Retrofit/OkHttp) or the Ktor `Auth` plugin — never manually per call site. One place means one place to fix.
- Token refresh is **single-flight**: when several requests fail with 401 at once, exactly one refresh runs and the others wait for its result. Parallel refreshes race, invalidate each other's tokens, and log the user out.
- On refresh failure, clear the session and route to login once. Do not retry the original request in a loop hoping the token fixes itself.
- Tokens live in secure storage, never in plain preferences or the regular database (see module 10), and never in logs or URLs.

### Retry and resilience

- Retry only **idempotent** requests (GET, PUT, DELETE with idempotency guarantees) or requests carrying an idempotency key. Blindly retrying a POST can create duplicate orders and double charges.
- Retry with exponential backoff and jitter, a small maximum attempt count, and only on transient failures: timeouts, connection errors, 429, and 5xx. A 400 or 404 will still be wrong on the third try.
- Respect `Retry-After` on 429/503 responses instead of hammering a struggling server.
- Cancellation is not an error: a cancelled coroutine must propagate `CancellationException`, never be caught and retried or converted into a failure state.
- Offline is a state, not an exception to hide: surface connectivity loss to the UI and queue writes where the sync strategy requires it (see module 11).

### Error mapping

- Map transport and HTTP errors to domain errors at the repository boundary: `NetworkUnavailable`, `Unauthorized`, `NotFound`, `ServerError`, `Unknown`. UI code never sees status codes or `IOException` types (see module 04).
- Parse the server's error body when it has one and carry its message/code into the domain error; "Something went wrong" for every failure makes support and debugging impossible.
- Never swallow errors into empty lists or null. An empty result and a failed request are different states and the UI must be able to tell them apart.

### Caching

- Use HTTP caching (`Cache-Control`, ETags) where the API supports it before inventing a custom cache; the platform cache handles revalidation correctly.
- A custom response cache needs a stated invalidation rule, like any cache (see module 14). Stale-forever is a bug, not a feature.
- Never cache authenticated responses in a shared cache that could serve one user's data to another after account switching.

### Logging and security

- Log requests in debug builds only, with headers and bodies redacted: no `Authorization`, no tokens, no passwords, no personal data (see modules 06 and 10). Release builds log nothing at body level.
- HTTPS everywhere; cleartext traffic disabled in production configuration.
- Certificate pinning only with a rotation plan and user approval: pin the public key, include a backup pin, and know how you will ship an update before the pin expires.

## Examples

```kotlin
// WRONG: new client per call, token attached by hand,
// every error swallowed into an empty list
suspend fun loadProducts(token: String): List<Product> {
    val client = HttpClient(CIO)
    return try {
        client.get("https://api.example.com/products") {
            header("Authorization", "Bearer $token")
        }.body()
    } catch (e: Exception) {
        emptyList() // offline looks exactly like "no products"
    }
}
```

```kotlin
// RIGHT: one configured client from DI, auth plugin attaches and
// refreshes the token single-flight, errors mapped to domain errors
val httpClient = HttpClient(CIO) {
    install(ContentNegotiation) { json() }
    install(HttpTimeout) {
        connectTimeoutMillis = 10_000
        requestTimeoutMillis = 30_000
    }
    install(Auth) {
        bearer {
            loadTokens { tokenStore.current() }
            refreshTokens { tokenStore.refresh() } // runs once, others wait
        }
    }
}

suspend fun loadProducts(): Result<List<Product>> = try {
    Result.success(httpClient.get("$baseUrl/products").body())
} catch (e: CancellationException) {
    throw e
} catch (e: IOException) {
    Result.failure(DomainError.NetworkUnavailable)
} catch (e: ResponseException) {
    Result.failure(e.toDomainError())
}
```

```kotlin
// WRONG: retrying a non-idempotent POST with no backoff —
// a timeout after the server processed it creates a duplicate order
repeat(5) {
    try {
        return client.post("$baseUrl/orders") { setBody(order) }.body()
    } catch (e: Exception) {
        // try again immediately
    }
}

// RIGHT: idempotency key makes the retry safe, backoff with jitter,
// only transient failures are retried
suspend fun submitOrder(order: Order): Result<OrderReceipt> =
    retryTransient(maxAttempts = 3) {
        client.post("$baseUrl/orders") {
            header("Idempotency-Key", order.clientId)
            setBody(order)
        }.body()
    }
```

```kotlin
// WRONG: full body logging in every build, token included
install(Logging) { level = LogLevel.ALL }

// RIGHT: debug-only, headers redacted
if (BuildConfig.DEBUG) {
    install(Logging) {
        level = LogLevel.HEADERS
        sanitizeHeader { it == HttpHeaders.Authorization }
    }
}
```

## Checklist

- [ ] The networking choice was the user's: project pattern, recorded `networking:` config, or asked and recorded.
- [ ] Nothing was added at this stage without asking first — no new endpoints, services, interceptors, pinning, or traffic analytics without approval.
- [ ] One shared, configured client from DI; explicit timeouts; base URL from build config.
- [ ] Token attach and refresh happen in one place; refresh is single-flight.
- [ ] Retries only for idempotent requests (or with idempotency keys), with backoff, jitter, and attempt limits.
- [ ] `CancellationException` propagates; offline is surfaced as a state.
- [ ] Errors are mapped to domain errors at the repository boundary; nothing is swallowed into empty results.
- [ ] HTTP caching used where supported; custom caches have an invalidation rule.
- [ ] Logging is debug-only with secrets redacted; HTTPS everywhere; pinning only with a rotation plan and approval.
