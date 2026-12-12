# 21 — Push Notifications

A push notification is an interruption the user did not ask for in that moment. Done well, it brings them back for something they care about; done badly, it gets the app muted or uninstalled. This module governs permission, channels, token lifecycle, payload design, and user control.

## Rules

### User choice

Whether and how the app sends push notifications is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already has a push setup, follow it. Never add or swap push providers without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `push-provider: fcm|none`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **FCM** | Android apps that genuinely need server-initiated messages | Google dependency; token and quota management; store-policy obligations |
| **None** | Apps that work fine when opened; local reminders only | No server-initiated reach — often the right answer |

Default if the user delegates the decision: none, until a concrete user-facing need for server-initiated messages exists. Local notifications cover reminders without a push backend.

### Ask before adding

- Before adding marketing or promotional notifications, a third-party push service, notification analytics, or a new notification category, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing — and the cost (user annoyance, permission-prompt fatigue, data leaving the device, maintenance, and money where relevant).
- Before requesting the notification permission at a new moment in the user journey, ask first: when you ask determines whether users say yes.
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Permission and channels

- On Android 13+ notifications need runtime permission (`POST_NOTIFICATIONS`). Ask in context — after the user does something a notification would help with — never as a cold prompt on first launch, and explain the benefit before the system dialog appears.
- If the user declines, the app keeps working fully. Degrade gracefully, remember the answer, and do not nag on every launch; offer a settings path for users who change their mind.
- Create notification channels per category the user would recognize (messages, reminders, promotions), each with an honest importance level. Channels are user control: burying promotions in a high-importance "alerts" channel to dodge muting is a dark pattern.
- Channel names and descriptions are user-facing text: write them for the person reading system settings, and localize them (see module 13).

### Tokens and delivery

- The FCM registration token identifies an app installation, not a person. Store it server-side keyed to the installation/account as your design requires, update it on rotation (`onNewToken`), and delete it on logout so the next user of the device does not receive the previous user's notifications.
- Handle token invalidation honestly: when the server learns a token is dead (unregistered), remove it instead of retrying forever.
- Push is best-effort, never a reliable transport: messages can be delayed, collapsed, or dropped. Anything that must arrive needs an in-app sync path that reconciles state when the app opens (see module 11).
- Respect platform throttling: high-priority messages are for time-sensitive, user-visible events only. Abusing priority to wake the app for silent work gets the app deprioritized and can violate policy.

### Payload design

- Choose payload type deliberately: notification payloads are displayed by the system when the app is backgrounded; data payloads give the app control but require the app to build the notification and respect background limits. Do not mix them by accident.
- Keep payloads small and non-sensitive: IDs and hints, not message bodies, tokens, or personal data. The app fetches the real content over its authenticated channel after the tap (see module 10).
- Every notification deep-links somewhere specific and safe: validate the target, require authentication where the destination does, and land on a sensible fallback if the content is gone. A notification that opens the home screen — or a stranger's content — is a bug.
- Deduplicate and collapse sensibly: ten messages in a group chat are one notification with a count, not ten interruptions. Use collapse keys and notification IDs per conversation/entity.

### User control and quiet hours

- In-app notification settings mirror the channels: per-category toggles, stored server-side too, so opting out actually stops sending — not just displaying.
- Respect quiet hours and Do Not Disturb: non-urgent notifications wait until morning in the user's timezone. The server needs the user's timezone and preferences, kept current.
- Frequency is a product decision the user owns: cap promotional sends, expire stale notifications (a "your driver is here" from yesterday must not appear today), and measure opt-outs as a cost, not just clicks as a benefit.
- Never use notifications to mislead: no fake urgency, no disguised ads, no "someone viewed your profile" that did not happen. Store policy and user trust both forbid it.

## Examples

```kotlin
// WRONG: cold permission prompt on first launch,
// before the user knows what notifications are for
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1)
    }
}
```

```kotlin
// RIGHT: ask in context, after the user enables something
// a notification genuinely helps with
fun onRemindersEnabled() {
    if (Build.VERSION.SDK_INT >= 33 &&
        checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) !=
            PackageManager.PERMISSION_GRANTED
    ) {
        // Explain the benefit first, then show the system dialog.
        showPermissionRationale(
            onAccept = { requestNotificationPermission() },
            onDecline = { /* reminders still work in-app */ },
        )
    }
}
```

```kotlin
// WRONG: sensitive content in the payload, token never cleaned up
class PushService : FirebaseMessagingService() {
    override fun onMessageReceived(message: RemoteMessage) {
        showNotification(message.notification?.body) // private text via FCM
    }
    // onNewToken not implemented: server keeps sending to a dead token
}
```

```kotlin
// RIGHT: payload carries only an ID; content is fetched
// over the authenticated channel; token lifecycle handled
class PushService : FirebaseMessagingService() {
    override fun onNewToken(token: String) {
        tokenRepository.register(token) // replaces the old token server-side
    }

    override fun onMessageReceived(message: RemoteMessage) {
        val conversationId = message.data["conversation_id"] ?: return
        // Build the notification from local, authenticated data.
        notificationBuilder.showMessageNotification(conversationId)
    }
}
```

```kotlin
// WRONG: one high-importance channel for everything,
// promotions included, so users cannot mute the noise
NotificationChannel("alerts", "Alerts", IMPORTANCE_HIGH)

// RIGHT: honest channels the user can control separately
NotificationChannel("messages", "Messages", IMPORTANCE_HIGH)
NotificationChannel("reminders", "Reminders", IMPORTANCE_DEFAULT)
NotificationChannel("promotions", "Promotions", IMPORTANCE_LOW)
```

## Checklist

- [ ] The user choice was followed: project pattern, recorded `push-provider:` config, or asked and recorded — never decided unilaterally.
- [ ] Nothing was added at this stage without asking first and receiving approval.
- [ ] Notification permission is requested in context with a rationale; declining degrades gracefully without nagging.
- [ ] Channels are per recognizable category with honest importance, localized names, and matching in-app toggles that stop sending server-side.
- [ ] Token lifecycle is complete: registered, rotated, deleted on logout, dead tokens pruned server-side.
- [ ] Payloads carry IDs, not sensitive content; deep links are validated, authenticated, and have a safe fallback.
- [ ] Quiet hours, expiry, collapsing, and frequency caps are respected; no misleading notification content.
- [ ] Push is treated as best-effort with in-app reconciliation, never as a reliable transport.
- [ ] No placeholders, TODOs, or dead code; compile and tests verified, or the lack of verification stated plainly.
