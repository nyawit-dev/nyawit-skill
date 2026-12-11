# 09 — Debugging and Verification Loop

Professional debugging is a systematic process, not guesswork. This module governs the flow from reading the error to proving the fix truly works before claiming completion.

## Rules

### User choice

The fix mode is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already uses an approach, follow it. Never migrate without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `fix-mode: ask|auto`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Ask** (`fix-mode: ask`) | Large, risky, behavior-changing, or ambiguous fixes | The user approves the proposed fix before it is applied; slower, but no surprises. Trivial, obvious fixes may still be applied and reported |
| **Auto** (`fix-mode: auto`) | Users who want fixes applied immediately | Faster flow; the user reviews after the fact, so the report and evidence must be especially clear |

Default if the user delegates the decision: `ask` for large or risky changes; apply and report trivial fixes directly. In both modes, verification evidence is mandatory.

### Ask before adding

- Before adding debug tooling, changes to unrelated code while fixing a bug, or any expansion of the fix scope, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing or reusing what already exists — and the cost (new dependencies, maintenance, runtime or migration impact, lock-in, and money where relevant).
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Read the error properly

- Read the error message from the **first line**: the exception type and its message usually already name the cause.
- Find the first frame in the stack trace that comes from your own code, not from a library. That is where the investigation starts.
- Record the exact error message before changing anything. The same message after a change means the change did not touch the cause.
- For compile errors, fix the first error first and recompile; later errors are often just a cascade effect.
- Do not ignore warnings related to the area being worked on.

### Reproduce before fixing

- Reproduce the problem consistently before changing code: which steps, which input, what the wrong result is.
- Write a test that fails because of the bug where possible. That test becomes both proof of the fix and a regression guard.
- If the problem cannot be reproduced, gather data first (logs, version, device, user steps) before touching code.
- Narrow the scope: does the bug happen always or sometimes, on all devices or one, since when.

### One hypothesis at a time

- Formulate **one hypothesis** for the cause, then test it with the smallest change or check that can prove or disprove it.
- **Do not change many things at once.** If three changes are made together and the bug disappears, nobody knows which one fixed it — or which one may have introduced a new bug.
- Use temporary logs or breakpoints to check actual values, not assumptions about values.
- If a hypothesis is wrong, revert that experimental change before trying the next hypothesis. Code must not accumulate leftover experiments.
- Check the boring things first: typos, the wrong file edited, a stale build that has not refreshed, environment configuration, dependency versions.

### The smallest change

- Fix the root cause, not the symptom. Swallowing an exception so the error disappears is not a fix.
- Make the smallest change that solves the problem; large refactors are split into their own work.
- If the fix touches other behavior, name that behavior and test it too.
- Do not delete a failing test to make the build green. A failing test is information, not a nuisance.

### Verify before claiming completion

- After a change: **recompile and run the related tests**, at minimum the changed module, ideally all unit tests.
- Re-run the original reproduction steps and prove the result is now correct.
- Check for regressions: other tests still pass, the app's main flows still work.
- A claim of "done" must come with evidence: the commands run and their results (successful build, passing tests, artifact output/version).
- If verification cannot be done (no device, access, or credentials), state clearly what remains unverified and why.

### When to stop and report a blocker

- Stop guessing after several hypotheses fail; summarize what is known and what has been tried, then report.
- Report blockers in this format: the problem, the available evidence, what has been tried, and what is needed to continue.
- Do not invent results, versions, or status. "Not yet verified" is always better than a false claim.
- If the problem turns out to be outside your control (a third-party service is down, hardware is broken, access is denied), prove it with data and hand the decision to a human.

### Investigation tools

- Use existing logs before adding new ones; error logs that include the exception and context usually answer half the question.
- `git bisect` to find the commit that caused a regression when a bug appears after an unclear change.
- `git log`/`git blame` on the problematic lines to understand why the code was written, before changing it.
- Profiler and heap dump for performance/memory problems; do not guess at bottlenecks without measurement.
- For network problems, check the raw response status and body (curl/logs) before blaming client code.
- Compare the working environment vs the failing one: app version, OS version, configuration, data. The difference is often the cause.
- Record findings during the investigation in the issue/PR so the next person does not repeat the same dead ends.

## Examples

The correct debugging flow for an `INSTALL_FAILED_UPDATE_INCOMPATIBLE` error when updating an app:

1. **Read the error**: the message says the installed package signature does not match the new version. The cause is signing, not app code.
2. **Reproduce**: install the old version, then install the new version over it — it fails consistently with the same message.
3. **Hypothesis**: the release keystore changes between builds. Test: compare both APKs' certificate fingerprints with `apksigner verify --print-certs`. Result: the fingerprints differ. Hypothesis proven.
4. **Smallest change**: install one stable keystore as a CI secret and make the workflow fail hard if the secret is missing. No app code changes at all.
5. **Verify**: build a new release from CI, check the fingerprint matches the next release, install over the previous version — succeeds without uninstalling.
6. **Evidence**: report the fingerprint, the installed version, and the installation result, not just "all sorted".

```text
// WRONG: guessing and changing many things at once
"The error is probably the cache. I'll clear the cache, upgrade all dependencies,
change the Gradle configuration, and refactor the repository while I'm at it."
-> The build is green, but nobody knows the real cause,
   and the impact of the three other changes is untested.

// RIGHT: one hypothesis, one change, then verify
"Hypothesis: library X 2.0 changed the response format.
Test: pin the version to 1.9 in one module only, run the related tests."
-> Tests pass. The cause is confirmed, and the fix can be planned
   properly (adapt the code to the new format), not just a version pin.
```

```kotlin
// WRONG: swallowing the exception so the error "disappears"
fun loadUser(): User? = try {
    api.fetchUser()
} catch (e: Exception) {
    null // bug hidden, the caller does not know what happened
}

// RIGHT: handle it explicitly and log the cause
fun loadUser(): Result<User> = runCatching { api.fetchUser() }
    .onFailure { e -> log.e(e) { "Failed to load user" } }
```

Second example — the app crashes only on a user's device:

1. **Gather data**: ask for the app version, Android version, and the exact steps before the crash; check the crash log (stack trace) from the user report/Play Console.
2. **Read the stack trace**: the first frame from your own code points to `ProfileViewModel.load()` at the repository call line; a `NullPointerException` on a field assumed to always exist.
3. **Reproduce**: create test data with that field empty — the crash repeats consistently. Write a unit test that fails with that data.
4. **Hypothesis**: the new API version sometimes does not send that field. Test with a sample response from the server: proven, the field can be absent.
5. **Smallest change**: make the field nullable in the DTO and handle the empty value in the mapper; do not change other screens.
6. **Verify**: the new unit test passes, all module tests pass, the reproduction steps no longer crash.
7. **Evidence**: report the original stack trace, the regression test added, and the test run results.

## Checklist

- [ ] The error message was read from the first line and the own-code frame in the stack trace was found.
- [ ] The problem was reproduced consistently before code was changed.
- [ ] There is a regression test that fails before the fix and passes after it, where possible.
- [ ] Hypotheses were tested one at a time with the smallest change; experiment leftovers were cleaned up.
- [ ] The fix addresses the root cause, not swallowing/hiding the error.
- [ ] Compilation and related tests were re-run after the change.
- [ ] The original reproduction steps were re-tested and proven correct.
- [ ] The completion claim comes with concrete evidence (commands and results), not assumptions.
- [ ] Blockers are reported with evidence and clear needs, without inventing status.
- [ ] The choice was the user's: existing project pattern, recorded config in `.nyawit-skill/config.md`, or asked, decided, and recorded — not decided unilaterally.
- [ ] Nothing was added at this stage without asking first and receiving approval.
