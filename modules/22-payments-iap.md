# 22 — Payments and In-App Purchases

Payments are where bugs cost real money and trust: a purchase taken but not granted, an entitlement granted but never paid for, a subscription that renews after the user thought they cancelled. This module governs Play Billing lifecycle, verification, entitlement, and honest selling.

## Rules

### User choice

Whether and how the app takes payments is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already has a billing setup, follow it. Never add or swap payment providers without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `payments: play-billing|none`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Play Billing** | Digital goods/subscriptions in Android apps distributed via Google Play | Platform fees and policy; server verification still your job |
| **None** | Free apps, or physical goods/services paid outside the app | No in-app revenue; external payment links are policy-restricted for digital goods |

Default if the user delegates the decision: none, until there is a concrete product to sell and a price the user has approved.

### Ask before adding

- Before adding a payment SDK, a new product/subscription, a price change, a paywall, or a trial/introductory offer, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing — and the cost (platform fees, tax and refund obligations, support burden, policy risk, and money where relevant).
- Pricing is the user's business decision, never the AI's: propose, do not set.
- Dark patterns are forbidden, not a design choice: no disguised prices, no pre-ticked upsells, no cancellation mazes, no fake countdowns. If a requested flow depends on deceiving the user, say so plainly and offer the honest version.
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Billing lifecycle

- Connect to Play Billing once, handle disconnection with retry, and end the connection with the owning lifecycle. Query product details from the store at runtime — prices, currency, and offers come from Play, never hardcoded strings that go stale or lie in other regions.
- Launch the purchase flow only from a user action on a screen that shows the real price and terms. Handle every result: success, user cancellation (not an error — no scary dialog), already-owned, and failure with a retry path.
- Process purchases asynchronously and idempotently: the same purchase can be delivered more than once (listener plus query on startup). Granting twice or crashing on redelivery are both defects.
- On every app start (and resume where appropriate), query existing purchases and reconcile entitlement. The store is the source of truth for ownership, not a local boolean set once at purchase time.

### Verification and entitlement

- **Never trust client-side entitlement alone.** Verify purchases server-side (Play Developer API / Real-time Developer Notifications) before granting anything valuable; a modified client can fake a local "premium = true".
- Acknowledge every purchase promptly (within three days, or it is automatically refunded); consume consumables only after granting, so a crash mid-grant does not eat the user's money.
- Entitlement state lives server-side keyed to the user account where accounts exist, so purchases survive reinstall and device change. Cache it locally for offline use with an honest expiry.
- Handle refunds, chargebacks, and revocations: when the server learns a purchase was refunded, entitlement ends — gracefully, with a message, not a silent lockout mid-task.

### Subscriptions

- Model the full subscription lifecycle: active, grace period (payment failing but access continues), account hold, paused, cancelled-but-not-expired, expired. Each state has different UI and different access; "subscribed: Boolean" is not enough.
- Show renewal price, period, trial terms, and how to cancel before purchase, in the user's language and currency (see module 13). A trial that silently converts without clear prior disclosure is a dark pattern.
- Upgrades, downgrades, and proration follow the store's rules and are explained to the user before confirming; never stack a second subscription on top of an existing one by accident.
- Restore purchases must work: a visible restore action plus automatic reconciliation on sign-in, so a reinstalling subscriber is never asked to pay again.

### Testing and operations

- Test with license testers and test tracks: successful purchase, cancellation, pending payment (cash/deferred), grace period, refund, and restore. Pending purchases grant nothing until they complete — handle the state, do not treat it as success or failure.
- Log purchase events without payment details (see modules 06 and 10): product ID, state transitions, and verification outcomes are enough to debug; card data never touches your code or logs.
- Reconcile money regularly: store reports vs server entitlement records, so silent verification failures surface as a report, not as angry users.
- Keep a kill switch for the paywall/purchase flow server-side, so a billing incident can be stopped without an app update.

## Examples

```kotlin
// WRONG: client-side entitlement, no verification,
// no acknowledgement — refunded in 3 days or faked in 3 minutes
fun onPurchase(purchase: Purchase) {
    prefs.edit().putBoolean("premium", true).apply()
    unlockEverything()
}
```

```kotlin
// RIGHT: verify server-side, grant from the server response,
// acknowledge only after the grant is recorded
suspend fun onPurchase(purchase: Purchase) {
    val result = billingApi.verifyPurchase(
        productId = purchase.products.first(),
        purchaseToken = purchase.purchaseToken,
    )
    if (result.verified) {
        entitlementRepository.applyServerEntitlement(result.entitlement)
        if (!purchase.isAcknowledged) {
            billingClient.acknowledgePurchase(
                AcknowledgePurchaseParams.newBuilder()
                    .setPurchaseToken(purchase.purchaseToken)
                    .build(),
            ) { /* log outcome; retry on next start if it failed */ }
        }
    }
}
```

```kotlin
// WRONG: hardcoded price that lies in other regions
Text("Premium — only $4.99/month!")

// RIGHT: price and terms come from the store, localized
val offer = productDetails.subscriptionOfferDetails?.firstOrNull()
val phase = offer?.pricingPhases?.pricingPhaseList?.lastOrNull()
Text("Premium — ${phase?.formattedPrice} / ${phase?.billingPeriod}")
```

```kotlin
// WRONG: cancellation treated as an error,
// pending payment treated as success
when (result.responseCode) {
    BillingClient.BillingResponseCode.OK -> unlockEverything()
    else -> showError("Payment failed!")
}

// RIGHT: each state handled for what it is
when {
    result.responseCode == BillingClient.BillingResponseCode.USER_CANCELED ->
        Unit // user changed their mind; say nothing
    purchase.purchaseState == Purchase.PurchaseState.PENDING ->
        showPendingState() // grant nothing yet
    purchase.purchaseState == Purchase.PurchaseState.PURCHASED ->
        verifyAndGrant(purchase)
    else -> showRetryableError()
}
```

## Checklist

- [ ] The user choice was followed: project pattern, recorded `payments:` config, or asked and recorded — never decided unilaterally.
- [ ] Nothing was added at this stage without asking first and receiving approval; no dark patterns anywhere in the flow.
- [ ] Prices, currency, and terms come from the store at runtime and are shown before purchase, including trial conversion and cancellation path.
- [ ] Purchases are verified server-side; client-side state alone never grants entitlement.
- [ ] Every purchase is acknowledged promptly; consumables are consumed only after granting; redelivery is idempotent.
- [ ] Subscription states (grace, hold, paused, cancelled-not-expired, expired) are modeled and messaged distinctly.
- [ ] Restore works visibly and automatically; refunds/revocations end entitlement gracefully.
- [ ] Tested with license testers: success, cancel, pending, grace, refund, restore.
- [ ] No placeholders, TODOs, or dead code; compile and tests verified, or the lack of verification stated plainly.
