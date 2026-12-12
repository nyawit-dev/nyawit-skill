# 17 — Code Review and Refactoring

Reviewing and refactoring other people's code — or your own from last month — is where good intentions do the most damage: a "cleanup" that breaks production, a review comment that starts a fight, a rewrite that never ships. This module governs how code is reviewed, criticized, and improved safely.

## Rules

### User choice

How strict reviews and refactors are is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already has review conventions (PR template, lint rules, ownership files), follow them.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `review-strictness: standard|strict`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Standard** | Everyday feature work, small teams | Some style and minor issues pass through |
| **Strict** | Security-sensitive, payment, or public-API code | Slower reviews; more friction on small changes |

Default if the user delegates the decision: standard, escalating to strict for signing, auth, data deletion, and money paths regardless of the setting.

### Ask before adding

- Before starting a large refactor, a migration, or any rewrite, stop and ask the user first. State what would change, why now, the alternatives — including leaving the code as it is — and the cost in time, risk, and review burden.
- Style-only churn in code the task does not touch (reformatting, renaming, reordering imports across untouched files) always requires asking: it pollutes diffs, breaks blame history, and creates merge conflicts for zero functional gain.
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Reviewing code

- Review in this order: correctness first (does it do what it claims, including edge cases), then security (secrets, injection, auth checks — see module 10), then tests (do they prove the behavior, including failure paths), then readability and style. A beautifully formatted bug is still a bug.
- Check what the change does **not** do: missing error handling, untested branches, forgotten call sites, migrations without rollback, features without the permission checks their siblings have.
- Verify claims instead of trusting them: if the description says "tests pass", look for the test run; if it says "no behavior change", check the diff for behavior changes.
- Small, focused changes get reviewed; giant diffs get skimmed. If a change is too large to review properly, say so and ask for it to be split rather than rubber-stamping it.
- Read the tests as carefully as the production code: a test that asserts nothing, mocks the thing it claims to test, or was weakened to make the change pass is a blocking finding, not a detail.
- Check the boring files too — build configuration, version catalogs, CI workflows, and permission declarations. Supply-chain and signing mistakes hide there, not in the feature code (see modules 08 and 10).

### Commenting constructively

- Every comment carries a severity: **blocking** (must fix: bug, security hole, data loss), **should-fix** (real problem, not fatal), or **nit** (preference). The author must never have to guess which comments block merging.
- Criticize the code, never the person, and explain the *why*: "this can deadlock because the lock is held across the suspension point" teaches; "this is wrong" only wounds.
- Suggest, don't dictate, where more than one correct answer exists: show the alternative and its trade-off, then let the author choose (see the user-choice rule — authors are users too).
- Praise what is genuinely good, specifically. A review that only lists faults trains people to dread reviews and hide work.
- If you are unsure whether something is a bug, ask it as a question with your reasoning, not as a verdict.

### Refactoring safely

- Tests first: if the code being refactored has no tests, write characterization tests that pin current behavior before changing anything. Refactoring without a safety net is just editing and hoping.
- Small verified steps: one transformation at a time (extract, rename, move, inline), compile and run tests after each. A step you cannot verify is a step that is too big.
- Separate refactoring from behavior change. A commit either restructures or changes what the code does — never both, so any regression has exactly one suspect.
- Keep the public API stable during internal refactoring unless changing it is the agreed point of the work; breaking callers silently is a behavior change in disguise.
- Stop when it is good enough. Refactoring has diminishing returns, and every extra pass is risk without a customer.
- Leave the code easier to change than you found it, but measure that by the next person's task, not by abstract purity. A refactor nobody can review confidently has made things worse, however elegant it looks.
- Record significant refactoring decisions and their reasons where the next maintainer will find them — commit message, decision log in `.nyawit-skill/config.md`, or a short note in the code — so the same ground is not re-argued every quarter.

### Migrations without big bangs

- Java→Kotlin and Views→Compose migrations happen incrementally, file by file or screen by screen, with old and new coexisting behind stable interfaces. Big-bang rewrites are forbidden without explicit user approval: they freeze feature work, invalidate every estimate, and usually ship late or never.
- Migrate the code you are already touching for a feature first; untouched stable code is migrated last, if ever. Working code has value that a rewrite must re-earn.
- Automated converters produce a starting point, not finished code: converted code keeps Java idioms in Kotlin syntax and must be reviewed like hand-written code.
- Each migration step keeps tests green and the app shippable. If a step cannot ship on its own, it is too big.
- Measure migration progress by screens or files actually shipped on the new stack, not by branches created or code converted locally. Unshipped migration work is inventory, not progress.
- Delete the old code as each piece is replaced. A migration that leaves both implementations alive indefinitely has doubled the maintenance surface instead of moving it.

## Examples

```text
// WRONG: vague, personal, no severity, no reason
"This is bad. Rewrite it. Also the naming is terrible."

// RIGHT: severity, reason, and a suggested alternative
"Blocking: the token is read from plain preferences here — module 10
requires secure storage, and this is the session token.
Should-fix: refresh can run twice concurrently; a Mutex around the
refresh call would make it single-flight (see module 15).
Nit: `data2` could be `cachedRates` for clarity — your call.
The error mapping to domain errors is clean, nice work."
```

```kotlin
// WRONG: "refactor" that changes structure, behavior, and API at once,
// with no tests — if totals change, nobody knows which edit did it
class CartManager {
    fun compute(items: List<Item>?, discount: Double = 0.1): Double =
        items.orEmpty().sumOf { it.price * it.quantity } * (1 - discount)
}

// RIGHT: step 1 pins current behavior with tests, step 2 restructures
// only, behavior change (discount) is a separate approved step
class Cart(private val items: List<Item> = emptyList()) {
    fun total(): Int = items.sumOf { it.price * it.quantity }
}
```

```kotlin
// WRONG: big-bang migration — every screen converted in one change,
// nothing shippable until all of it works
// (2,000 files changed, app broken for three weeks)

// RIGHT: one screen at a time behind the existing navigation,
// old and new coexist, each step ships
class ProductDetailFragment : Fragment() {
    override fun onCreateView(...): View = ComposeView(requireContext()).apply {
        setContent { ProductDetailScreen(viewModel) } // migrated screen
    }
}
// ProductListFragment stays Views until its own migration step.
```

## Checklist

- [ ] The review strictness was the user's: project convention, recorded `review-strictness:` config, or asked and recorded.
- [ ] Nothing was added at this stage without asking first — no large refactors, migrations, or style-only churn in untouched code without approval.
- [ ] Review covered correctness, security, and tests before style; claims in the change description were verified.
- [ ] Every comment has a severity, a reason, and criticizes code rather than people.
- [ ] Refactoring had tests first, small verified steps, and structure changes separated from behavior changes.
- [ ] Migrations are incremental and shippable at each step; no big-bang rewrite without explicit approval.
- [ ] Public APIs stayed stable unless changing them was the agreed point of the work.
- [ ] Replaced old code was deleted in the same step; no parallel implementations left alive indefinitely.
