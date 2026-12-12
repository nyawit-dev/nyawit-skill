# Platform — Chat Bots

A chat bot is a public-facing service with a stranger's input on one side and platform rate limits on the other: tokens leak, users spam, platforms throttle, and every message is untrusted. This module governs webhook vs polling, token security, rate limits, conversation state, command design, and abuse guardrails.

## Rules

### User choice

The bot platform is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already targets a platform, follow it. Never add or switch platforms without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `bot-platform: telegram|discord|whatsapp`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Telegram** (`bot-platform: telegram`) | Fastest start, rich bot API, inline keyboards, groups and channels | Bot cannot initiate contact with users who never wrote first; group privacy mode limits what it sees |
| **Discord** (`bot-platform: discord`) | Communities, slash commands, embeds, voice-adjacent features | Gateway/intents model and permission scopes are intricate; verification needed at scale |
| **WhatsApp** (`bot-platform: whatsapp`) | Reaching users where they already are, business messaging | Official Cloud API only (unofficial libraries risk bans); template messages and 24-hour window rules; per-conversation cost |

Default if the user delegates the decision: Telegram for a new general-purpose bot. WhatsApp only through the official Cloud API — never an unofficial automation library on a real number.

### Ask before adding

- Before adding a new platform, a payment flow, a broadcast/marketing feature, user-data collection, or an external service the bot calls, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing or reusing what already exists — and the cost (platform policy risk, per-message money, privacy obligations, maintenance, and lock-in where relevant).
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Webhook vs polling

- Production bots use **webhooks** behind HTTPS with a secret token/path verified on every request; polling is for local development and tiny deployments.
- Acknowledge webhook deliveries fast (2xx immediately) and process asynchronously — slow handlers cause platform retries and duplicate updates.
- Updates are delivered at-least-once: deduplicate on the platform's update/message ID so retries and redeliveries never double-execute a command.
- Validate webhook signatures where the platform provides them (WhatsApp/Meta, Discord interactions); an unauthenticated webhook endpoint is an open command channel for anyone who finds the URL.

### Token and secret security

- Bot tokens and API keys come from environment variables or a secret manager — never hardcoded, never committed, never logged, never echoed in error messages to users.
- A leaked token means full bot takeover: rotate immediately on suspicion, and scope permissions/intents to the minimum the bot needs.
- User data the bot stores (chat IDs, names, conversation content) is personal data: store the minimum, state retention, and provide deletion (`/deletemydata` or equivalent) where the platform allows.

### Rate limits and platform rules

- Respect platform rate limits proactively: queue outbound messages, honor `retry_after`/429 responses with backoff, and never retry in a tight loop.
- Broadcasts are opt-in only, throttled, and stoppable (`/stop` works immediately). Unsolicited bulk messaging gets bots banned and is spam regardless of intent.
- Follow platform content and automation policies (WhatsApp template/window rules, Discord intent and verification requirements, Telegram group privacy mode); policy violations end the bot, not just the feature.

### Conversation state and command design

- Commands are discoverable: `/help` lists them, unknown commands get a helpful reply instead of silence, and every flow has a cancel path (`/cancel`) that actually resets state.
- Conversation state is explicit (a state machine or stored session with expiry), keyed per user/chat, and survives restarts if the flow spans messages. In-memory-only state that evaporates on deploy mid-flow is a bug.
- Validate and sanitize all user input; user text is never interpolated into shell commands, SQL, or admin actions. Admin commands check the sender's ID against an allowlist on every invocation.
- Replies confirm what happened ("Reminder set for 09:00"), handle empty/error cases in plain language, and never leak stack traces or internal IDs.
- Long operations acknowledge immediately ("Working on it…") and report completion; silence reads as a dead bot.

### Abuse and spam guardrails

- Rate-limit per user and per chat: cooldowns on expensive commands, caps on repeated identical messages, and graceful degradation under flood.
- Group bots ignore or throttle command spam, respect admin settings, and never respond to other bots in a loop.
- Log abuse-relevant events (rate-limit hits, admin command attempts, webhook auth failures) without logging message content by default.
- Test handlers with fake updates (unit tests over command routing and state transitions); a staging bot with its own token is used for end-to-end checks, never the production token in development.

## Examples

```kotlin
// WRONG: token in code, slow webhook handler, no dedupe, input into shell
val token = "123456:ABC-DEF..." // committed secret, full bot takeover if leaked
post("/webhook") {
    val update = call.receive<Update>()
    Runtime.getRuntime().exec("process ${update.message.text}") // injection
    slowReportGeneration() // platform retries -> duplicate execution
    call.respondText("ok")
}

// RIGHT: secret from environment, fast ack, dedupe, async processing
val token = System.getenv("BOT_TOKEN") ?: error("BOT_TOKEN must be set")
val webhookSecret = System.getenv("WEBHOOK_SECRET") ?: error("WEBHOOK_SECRET must be set")

post("/webhook") {
    if (call.request.headers["X-Telegram-Bot-Api-Secret-Token"] != webhookSecret) {
        call.respond(HttpStatusCode.Unauthorized); return@post
    }
    val update = call.receive<Update>()
    call.respondText("ok")                       // ack first
    if (processedUpdates.markIfNew(update.id)) { // dedupe redeliveries
        scope.launch { router.handle(update) }   // process async
    }
}
```

```kotlin
// WRONG: unthrottled broadcast, no opt-out, ignores 429
users.forEach { bot.sendMessage(it, promo) }

// RIGHT: opt-in only, queued, honors retry_after, /stop respected
suspend fun broadcast(message: String) {
    subscribers.optedIn().forEach { chatId ->
        outboundQueue.send(Outbound(chatId, message)) // sender paces + backs off on 429
    }
}
// In the sender: on TooManyRequests, delay(retryAfter) and requeue — never tight-loop.
```

```kotlin
// RIGHT: explicit conversation state with cancel and expiry
sealed interface FlowState {
    data object Idle : FlowState
    data class AwaitingAmount(val startedAt: Instant) : FlowState
    data class AwaitingConfirm(val amount: Long) : FlowState
}

suspend fun handle(chatId: Long, text: String) {
    if (text == "/cancel") { sessions.clear(chatId); reply(chatId, "Cancelled."); return }
    when (val state = sessions.get(chatId) ?: FlowState.Idle) {
        FlowState.Idle -> if (text == "/pay") {
            sessions.set(chatId, FlowState.AwaitingAmount(clock.now()))
            reply(chatId, "How much? Send /cancel to stop.")
        } else reply(chatId, "Unknown command. Send /help.")
        is FlowState.AwaitingAmount -> {
            val amount = text.toLongOrNull()?.takeIf { it > 0 }
            if (amount == null) reply(chatId, "Send a positive number, or /cancel.")
            else { sessions.set(chatId, FlowState.AwaitingConfirm(amount)); reply(chatId, "Pay $amount? yes/no") }
        }
        is FlowState.AwaitingConfirm -> { /* confirm or reset */ }
    }
}
```

## Checklist

- [ ] Production uses HTTPS webhooks with secret/signature verification; handlers ack fast and process async.
- [ ] Updates are deduplicated on platform IDs; redelivery never double-executes.
- [ ] Tokens/secrets come from the environment, are never logged or committed, and permissions/intents are minimal.
- [ ] Outbound sending is queued and paced; 429/`retry_after` is honored with backoff.
- [ ] Broadcasts are opt-in, throttled, and immediately stoppable; platform policies (templates, windows, intents) are followed.
- [ ] `/help` and `/cancel` work; unknown commands get a helpful reply; state is explicit, per user/chat, expiring, restart-safe.
- [ ] User input is validated/sanitized; admin commands check an allowlist every time; errors never leak internals.
- [ ] Per-user/per-chat rate limits and flood guardrails are in place; bots never loop with other bots.
- [ ] Stored user data is minimal with retention stated and deletion supported.
- [ ] Handlers are unit-tested with fake updates; development uses a separate staging bot token.
- [ ] The choice was the user's: existing project pattern, recorded config in `.nyawit-skill/config.md`, or asked, decided, and recorded — not decided unilaterally.
- [ ] Nothing was added at this stage without asking first and receiving approval.
