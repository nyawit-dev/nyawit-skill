# Platform — gRPC Services

gRPC gives Kotlin services a typed, contract-first RPC layer over HTTP/2 with protobuf. This module governs proto design and evolution, generated stubs, auth, deadlines, streaming, and testing. Library options are catalogued in `docs/frameworks.md`.

## Rules

### User choice

The gRPC runtime is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already uses a runtime, follow it. Never migrate without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `grpc-runtime: grpc-kotlin|armeria`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **grpc-kotlin** (`grpc-runtime: grpc-kotlin`) | Coroutine-native services and clients, standard Google stack | You assemble server, health, reflection, and metrics yourself |
| **Armeria** (`grpc-runtime: armeria`) | gRPC + HTTP/REST on one port, built-in metrics/tracing/resilience | Another framework to learn; heavier than plain grpc-kotlin |

Default if the user delegates the decision: grpc-kotlin.

### Ask before adding

- Before adding service-mesh features, external auth providers, schema registries, or new streaming endpoints, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing or reusing what already exists — and the cost (new dependencies, maintenance, runtime or migration impact, lock-in, and money where relevant).
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Proto contract design and evolution

- The `.proto` file is the contract: version the package (`notes.v1`), review changes like public API changes, and generate stubs in the build — never hand-edit generated code, never commit it.
- Evolve compatibly: only add fields with new numbers, never reuse or renumber a field, `reserved` removed numbers and names, never change a field's type or a method's request/response type.
- Model absence explicitly with `optional` or wrapper types; proto3 scalar defaults make "unset" and "zero" indistinguishable otherwise.
- Use `google.protobuf.Timestamp`/`Duration` and well-known types instead of hand-rolled epoch fields; enums always have an `*_UNSPECIFIED = 0` value.
- Keep messages focused: separate request/response messages per method (even if empty today) so fields can be added later without breaking callers.

### Server and client structure

- Implement services as coroutine classes extending the generated base (`NotesServiceGrpcKt.NotesServiceCoroutineImplBase`); business logic lives in a service layer below, transport types (proto messages) are mapped at the boundary.
- Validate requests at the boundary and fail with precise status codes: `INVALID_ARGUMENT`, `NOT_FOUND`, `ALREADY_EXISTS`, `PERMISSION_DENIED`, `UNAUTHENTICATED` — never a bare `UNKNOWN` with a stack trace.
- Clients use one long-lived `ManagedChannel` per target, reused for all stubs; creating a channel per call leaks connections.
- Configure keepalive and max message size deliberately on both sides; defaults surprise under load and with large payloads.

### Deadlines, cancellation, and retries

- Every client call sets a deadline. No deadline means a hung server hangs the caller forever.
- Servers respect cancellation: coroutine cancellation propagates from the client deadline — check `isActive` in loops and let `CancellationException` bubble up, never swallow it.
- Retry only idempotent methods, with backoff and a retry budget; configure it in the service config, not ad-hoc loops. Non-idempotent retries create duplicates.
- Propagate deadlines downstream: a handler calling another service passes its remaining budget, not a fresh full timeout.

### Auth and interceptors

- Authenticate in a server interceptor (JWT/mTLS), authorize per method in the service; identity travels in `Context`, not in request fields a client can forge.
- Client interceptors attach credentials and tracing metadata; never log tokens or full request bodies.
- TLS everywhere outside localhost; mTLS for service-to-service in production. Plaintext channels are a local-dev exception, recorded as such.

### Streaming

- Choose the weakest streaming that fits: unary by default, server-streaming for feeds, client-streaming for uploads, bidirectional only when both sides truly talk.
- Apply backpressure: collect flows at the consumer's pace, bound buffers, and handle slow consumers by dropping or disconnecting per an explicit policy.
- Streams need heartbeats/keepalive and a resume story (last-seen offset) if clients reconnect; a silently dead stream is the common failure.

### Health, observability, and testing

- Implement the standard health checking protocol (`grpc.health.v1`) and server reflection in non-production; load balancers and `grpcurl` depend on them.
- Metrics and tracing via interceptors (OpenTelemetry), with method name and status code as labels — never user IDs.
- Test with an in-process server (`InProcessServerBuilder`) for service tests: real stubs, real serialization, no sockets. Cover error statuses and deadline behavior, not only happy paths.
- Contract-test proto evolution in CI (e.g. `buf breaking`) so an incompatible change fails the build, not production clients.

## Examples

```proto
// WRONG: renumbering/reusing fields breaks every deployed client silently
message Note {
  string id = 1;
  string body = 2;        // was "title" last release — old clients now misread it
}

// RIGHT: additive evolution, reserved removals, versioned package
syntax = "proto3";
package notes.v1;
message Note {
  string id = 1;
  string title = 2;
  string body = 3;
  reserved 4;
  reserved "legacy_flag";
}
```

```kotlin
// WRONG: no deadline, channel per call, swallowed cancellation
suspend fun getNote(id: String): Note {
    val channel = ManagedChannelBuilder.forAddress(host, port).usePlaintext().build()
    return try { NotesGrpcKt.NotesCoroutineStub(channel).get(GetNoteRequest.newBuilder().setId(id).build()) }
    catch (e: Exception) { Note.getDefaultInstance() } // hides timeouts AND cancellation
}

// RIGHT: shared channel, explicit deadline, precise status handling
class NotesClient(channel: ManagedChannel) {
    private val stub = NotesGrpcKt.NotesCoroutineStub(channel)
    suspend fun getNote(id: String): Note = try {
        stub.withDeadlineAfter(2, TimeUnit.SECONDS)
            .get(GetNoteRequest.newBuilder().setId(id).build())
    } catch (e: StatusException) {
        if (e.status.code == Status.Code.NOT_FOUND) throw NoteNotFound(id) else throw e
    }
}
```

## Checklist

- [ ] Runtime follows the recorded `grpc-runtime` choice; nothing added without asking.
- [ ] Proto package versioned; changes additive only, removals reserved, CI checks breaking changes.
- [ ] Generated stubs built, never edited or committed; proto types mapped at the boundary.
- [ ] Every client call has a deadline; cancellation propagates and is never swallowed.
- [ ] Retries only on idempotent methods with backoff and budget.
- [ ] Auth in interceptors, identity in Context, TLS outside localhost.
- [ ] Health protocol implemented; tests run in-process covering error statuses.
