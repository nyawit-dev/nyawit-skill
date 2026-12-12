# 27 — Analytics & Crash Reporting

Analytics and crash reporting tell you how the product behaves in the wild — and they collect data about real people. Done carelessly they leak personal information, break privacy law, and still fail to answer the questions they were added for. This module governs what is collected, with whose consent, and how it is kept honest.

## Rules

### User choice

The analytics approach is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already uses an analytics/crash stack, follow it. Never add a second one or migrate without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `analytics: none|firebase|self-hosted`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **None** | Privacy-first products, small user bases, regulated contexts | No usage visibility; bugs found by user reports only |
| **Firebase** | Fast setup, crash reporting + analytics in one, generous free tier | Data goes to Google; consent/privacy disclosures required |
| **Self-hosted** | Data ownership, strict privacy/compliance needs | You run and pay for the infrastructure and its uptime |

Default if the user delegates the decision: none until there is a question analytics must answer; crash reporting alone (no behavioral analytics) is a reasonable middle step — still the user's call.

### Ask before adding

- Before adding any analytics or crash-reporting SDK, stop and ask the user first. State exactly what would be added, what data it collects by default, why it is needed now, the alternatives — including adding nothing — and the cost (privacy obligations, APK size, vendor lock-in, money).
- Before collecting a new category of events, or attaching user identifiers to events, ask first. "Just one more event" is how surveillance creep starts.
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Consent and privacy

- Collect only with the consent the applicable law and store policies require, and honor refusal completely: no events, no identifiers, no "anonymous" shadow tracking after opt-out.
- Never put PII in events or crash reports: no names, emails, phone numbers, free-text user content, precise location, or tokens. Event parameters are enums and counts, not user data (see modules 06 and 10).
- User identifiers, when the user has approved them at all, are opaque internal IDs — never email addresses or device serials. Resetting identity on logout is mandatory on shared devices.
- Respect data rights: retention limits are configured, deletion requests actually delete (including from the analytics vendor), and the privacy policy names what is collected. Code and policy must match.

### Event taxonomy

- Events answer a named product question. An event with no question behind it is noise that costs privacy and money; do not add it.
- One naming convention (`object_action`, e.g. `checkout_completed`), documented in a taxonomy list in the repo. Renaming an event breaks history — treat names as a public API.
- Properties are typed and bounded (enums, booleans, counts, durations). Free-form strings in properties become accidental PII buckets.
- Screen-view tracking is deliberate: automatic tracking of every screen leaks navigation patterns (e.g. health or finance screens) — allowlist the screens that matter.

### Crash reporting

- Crash reports must be symbolicated/readable: upload mapping files (R8/ProGuard) for every release build, and verify a test crash arrives readable before shipping (see module 08).
- Attach only safe context: app version, OS version, device model, screen name, non-sensitive breadcrumbs. Never attach request bodies, form contents, or file paths containing user names.
- Non-fatal errors are reported selectively for conditions the team will act on. Reporting every caught exception buries real crashes in noise.
- Sampling, if used for cost, is a recorded decision with the rate written down — silently sampling crashes hides rare-but-severe failures on minority devices.

### Debug vs release

- Debug builds do not send analytics or crashes to production projects. Use a separate debug project/flavor or disable collection in debug; developer testing must not pollute user data.
- A kill switch / remote disable exists for collection if a privacy incident requires stopping immediately (see module 28).
- Verify the release build's collection behavior before shipping: consent off means zero network calls to the vendor, checked in the actual release artifact, not assumed.

## Examples

```kotlin
// WRONG: PII in events, free-form properties, tracking before consent
analytics.logEvent("user_action", bundleOf(
    "email" to user.email,
    "note_text" to note.body,
    "screen" to currentScreenName,
))

// RIGHT: consent-gated, enum properties, no user content
if (consent.analyticsGranted) {
    analytics.logEvent("note_created", mapOf(
        "source" to NoteSource.EDITOR.name,
        "has_attachment" to note.hasAttachment.toString(),
    ))
}
```

```kotlin
// WRONG: crash context full of sensitive data
crashReporter.setCustomKey("last_request_body", requestBodyJson)
crashReporter.setUserId(user.email)

// RIGHT: safe context only, opaque ID, reset on logout
crashReporter.setCustomKey("screen", "checkout")
crashReporter.setUserId(user.opaqueId)
// on logout: crashReporter.setUserId(null)
```

```kotlin
// WRONG: analytics initialized and collecting in debug builds
class App : Application() {
    override fun onCreate() { FirebaseAnalytics.getInstance(this) }
}

// RIGHT: collection follows build type and consent
class App : Application() {
    override fun onCreate() {
        analytics.setCollectionEnabled(!BuildConfig.DEBUG && consent.analyticsGranted)
    }
}
```

## Checklist

- [ ] The choice was the user's (project pattern, recorded config, or asked and recorded).
- [ ] Nothing was added at this stage without asking first and receiving approval.
- [ ] Collection is consent-gated; opt-out means zero events and zero identifiers.
- [ ] No PII in events, properties, crash context, or user IDs.
- [ ] Events follow a documented taxonomy and each answers a named question.
- [ ] Crash reports are symbolicated (mapping files uploaded) and verified readable.
- [ ] Retention and deletion are configured; privacy policy matches actual collection.
- [ ] Debug builds never pollute production analytics; a collection kill switch exists.
