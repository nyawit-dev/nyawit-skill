# 28 — Feature Flags & Experiments

Feature flags decouple deploying code from releasing behavior — and, left unmanaged, they become a second, invisible codebase of dead branches nobody dares to remove. This module governs flag lifecycle, safe defaults, kill switches, and the ethics of experimenting on users.

## Rules

### User choice

The feature-flag approach is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already uses a flag system, follow it. Never add a second one or migrate without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `feature-flags: none|remote-config|self-hosted`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **None** | Small apps, fast release cadence, store-controlled rollout is enough | No remote kill switch; bad releases wait for store review |
| **Remote config** | Managed service, targeting and gradual rollout built in | Vendor dependency; config fetch and caching to get right |
| **Self-hosted** | Data ownership, offline/LAN products, no third-party calls | You build targeting, caching, and the admin surface yourself |

Default if the user delegates the decision: none until a release actually needs a kill switch or staged rollout; then remote config for managed simplicity.

### Ask before adding

- Before adding an experimentation or remote-config SDK, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing — and the cost (dependencies, network calls at startup, vendor lock-in, money).
- Before running an A/B test or gradual rollout on real users, ask first: what hypothesis, what metric decides, what share of users, and when it ends. Experimenting on users without the owner's explicit approval is not the AI's call.
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Flag lifecycle

- Every flag is created with an owner, a purpose, and a removal date or condition, recorded where the flag is defined. A flag without a removal plan is permanent technical debt on day one.
- Flags are removed promptly after full rollout: delete the flag, the losing branch, and its tests. Stale flags multiply code paths and make every future change riskier.
- Flag names describe the behavior (`new_checkout_flow`), not the ticket or the person (`flag_john_2`). Values are typed (boolean/enum/number) with one access point in code, never stringly-typed lookups scattered through the app.
- Nested flags and flag-dependent flags are a smell: if behavior needs three flags to describe, it needs a design decision, not a fourth flag.

### Safe defaults and failure

- Every flag has a local default that is the **safe** behavior: if remote config fails, times out, or has never been fetched (first launch, offline), the app behaves as the last known-good version.
- Fetching flags never blocks startup. Use cached values immediately, refresh in the background, and apply changes at a safe boundary (next launch or next screen), not mid-flow under the user's fingers.
- Kill switches exist for risky features: a flag that can disable a broken feature remotely, tested before it is needed. An untested kill switch is a hope, not a switch.
- **Never gate security fixes, privacy fixes, or data-loss fixes behind a flag.** They ship to everyone, immediately, unconditionally (see module 10).

### Experiments and ethics

- An experiment has a hypothesis, a primary metric, a minimum runtime/sample, and a decision rule written down before it starts. Peeking and stopping early when results look good is self-deception.
- Users in an experiment get a coherent experience: assignment is stable per user (not re-rolled per launch), and interacting experiments are coordinated so results stay interpretable.
- Never experiment with dark patterns, pricing deception, or withholding safety/privacy improvements from a control group. If the control group is harmed by design, it is not an experiment, it is a decision to harm.
- Experiment data follows the analytics rules (module 27): consent, no PII, retention limits. Assignment IDs are opaque.
- When an experiment ends, the result and decision are recorded, the winning variant becomes the code, and the flag is removed. An experiment nobody concludes is just two products to maintain.

### Gradual rollout

- Roll out in steps with a soak period at each step (for example 1% → 10% → 50% → 100%), watching crash rate, error rate, and the feature's own metric before widening. Jumping straight to 100% because the first hour looked quiet is how rare-device bugs reach everyone.
- Define the rollback trigger before starting: the metric, the threshold, and who can pull the kill switch. Deciding during an incident, under pressure, produces both delay and panic.
- Rollout percentage is not a substitute for testing. The flag-off path, the flag-on path, and the transition between them (data written by the new path read by the old) are all verified before the first user sees it.
- Server-driven behavior changes follow the same discipline: a remote config change is a release, with an owner and a changelog entry, not a silent tweak.

### Testing

- Both flag states are tested for behavior that matters; the default (flag-off) path is tested at least as well as the new path, because it is the fallback in production.
- Tests set flags explicitly through the single access point — no test depends on whatever the remote config happens to return today.
- Release verification includes the kill-switch path: flag off in production configuration still yields a working app.

## Examples

```kotlin
// WRONG: stringly-typed flag, no default, fetched blocking at startup,
// security fix behind the flag
val enabled = remoteConfig.getBoolean("flag2") // blocks? defaults false? nobody knows
if (enabled) applySecurityPatch()

// RIGHT: typed flag, safe local default, security fix unconditional
object Flags {
    val newCheckoutFlow = BooleanFlag(key = "new_checkout_flow", default = false)
}
applySecurityPatch() // always, for everyone
if (flags.isEnabled(Flags.newCheckoutFlow)) showNewCheckout() else showCurrentCheckout()
```

```kotlin
// WRONG: flag with no owner, no removal plan, nested conditions
if (config.getBoolean("exp_a") && !config.getBoolean("exp_b_v2")) { /* ... */ }

// RIGHT: documented lifecycle, one access point, removal condition recorded
// Flag: new_checkout_flow — owner: payments, created 2026-12-12,
// remove after 100% rollout for 2 weeks without regression.
val checkoutVariant = flags.variant(Flags.newCheckoutFlow)
```

```kotlin
// WRONG: experiment assignment re-rolled every launch
val group = if (Random.nextBoolean()) "A" else "B"

// RIGHT: stable assignment per opaque user ID, recorded with the experiment
val group = experiments.assign(experiment = "checkout_layout", subjectId = user.opaqueId)
```

## Checklist

- [ ] The choice was the user's (project pattern, recorded config, or asked and recorded).
- [ ] Nothing was added at this stage without asking first and receiving approval.
- [ ] Every flag has an owner, purpose, and removal date/condition; stale flags are deleted with their losing branch.
- [ ] Flags are typed, named by behavior, and read through one access point.
- [ ] Local defaults are the safe behavior; flag fetch never blocks startup or changes UI mid-flow.
- [ ] Kill switches exist for risky features and are tested before they are needed.
- [ ] Security/privacy/data-loss fixes are never gated behind a flag.
- [ ] Experiments have a hypothesis, metric, stable assignment, and a recorded conclusion; both flag states are tested.
- [ ] Rollout proceeds in steps with a soak period and a predefined rollback trigger.
