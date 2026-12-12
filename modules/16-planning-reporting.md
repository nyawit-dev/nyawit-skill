# 16 — Planning and Reporting

Cheap models fail large tasks in a predictable way: they start coding immediately, discover the real scope halfway through, and then report "done" for work that was never verified. This module governs how tasks are planned, estimated, and reported so the user always knows what is happening, what is proven, and what is merely assumed.

## Rules

### User choice

How progress is reported is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already has a reporting convention (changelog format, PR template, status file), follow it.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `report-style: brief|detailed`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Brief** | Small tasks, experienced users, fast iteration | Less audit trail; assumptions can hide |
| **Detailed** | Large or risky tasks, teams, work the user will review later | More reading; slower turnaround |

Default if the user delegates the decision: brief for small tasks, detailed whenever the task touches signing, data, money, or production.

### Ask before adding

- Before expanding the scope discovered mid-task — a new feature, file, dependency, or fix that was not in the original request — stop and ask the user first. State what you found, why it matters now, the alternatives — including noting it and doing nothing — and the cost in time and risk.
- A blocker is not permission to silently change the goal. If the requested approach cannot work, report that and propose options instead of quietly delivering something different.
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Planning

- Restate the task in your own words before starting: goal, scope, and what "done" looks like. If you cannot restate it, you do not understand it yet — ask.
- Break large tasks into steps that are each independently verifiable: a step ends with something that compiles, a test that passes, or an output the user can look at. "Refactor everything" is not a step; "extract the repository interface and keep tests green" is.
- Order steps by risk, not by convenience: prove the uncertain part first (the new API, the migration, the signing setup) while changing course is still cheap.
- Identify unknowns explicitly and turn them into questions or small experiments. An unknown buried in a plan becomes a surprise in the middle of the work.
- Keep the plan visible and update it as reality changes. A plan that no longer matches the work is worse than no plan, because it creates false confidence.
- Size each step so its result can be shown, not just described: a passing test run, a screenshot, a log line, a deployed preview. If a step produces nothing observable, merge it with the next one or split it differently.
- Write the plan where the user can see it (task description, plan file, or config decision log), not only in your own context. Context is lost between sessions; the plan must survive you.

### Estimating honestly

- Estimate in ranges with stated uncertainty ("half a day to two days, depending on whether the API behaves as documented"), never as a single confident number for work you have not done before.
- Separate what you know from what you assume, and name the assumption that would break the estimate if wrong.
- When an estimate slips, say so as soon as you know, with the new range and the reason. A late surprise is a planning failure; an early warning is useful information.
- Never shrink an estimate to please the user. An honest "this is bigger than it looks, here is why" is worth more than a cheerful number that collapses later.

### Reporting progress and blockers

- Report at the checkpoints agreed with the user, and immediately when blocked — not after hours of silent struggle. A blocker report contains: what you tried, what happened, what you need, and the options you see.
- Distinguish three states in every report: **verified** (evidence exists: tests ran, output seen), **assumed** (believed true, not checked), and **unknown** (not yet investigated). Never let an assumption wear the clothes of a fact.
- Report failures with the actual error output, not a paraphrase. "It failed" helps nobody; the first lines of the stack trace do.
- If you changed approach mid-task, say so and why. The user should never have to diff your work to discover you did something different from the plan.

### Never claim done without evidence

- "Done" means the acceptance criteria are met and demonstrated: tests pass, the build succeeds, the behavior was observed. Code that merely exists is "written", not "done".
- If verification was impossible (no device, no credentials, no network), say exactly that and state what remains unverified. An honest "unverified" protects the user; a false "done" betrays them.
- List what was **not** done: skipped edge cases, deferred cleanup, known limitations. A complete report includes its own gaps.
- Record decisions in `.nyawit-skill/config.md` as you make them — choice, alternatives considered, and reason — so the next session (human or AI) does not relitigate settled questions.

## Examples

```text
// WRONG: confident, vague, and unverifiable
"Done! I implemented the login feature and everything works.
It took about an hour. Let me know if you need anything else."
```

```text
// RIGHT: states what is verified, what is assumed, what is left
"Login is implemented and the unit tests pass (12/12, output attached).
Verified: email/password flow against the staging API, error states.
Assumed: the production API returns the same error format as staging —
not checked, no production credentials.
Not done: password reset (out of scope), biometric unlock (needs your
decision, see question below).
Decision recorded in config.md: token refresh is single-flight."
```

```kotlin
// WRONG: a plan that is really just a hope, with the risky part last
val plan = listOf(
    "Write all screens",
    "Write all ViewModels",
    "Connect the real API at the end",
    "Hope the API matches the DTOs",
)

// RIGHT: verifiable steps, riskiest unknown proven first
val plan = listOf(
    "Call the real API once; confirm response shape matches DTOs",
    "Repository + fake; unit tests green",
    "List screen with loading/error states; screenshot verified",
    "Detail screen + navigation; back stack verified",
)
```

```text
// WRONG: blocker discovered at 10:00, reported at 17:00
"I've been stuck on the signing setup all day. Nothing works."

// RIGHT: blocker reported early, with evidence and options
"Blocked on release signing since 10:15. The keystore secret is empty,
so the workflow fails hard (log attached) — which is correct behavior.
Options: (a) you add the four signing secrets, I continue;
(b) I prepare everything else and leave signing for later.
Everything else in the release task is done and verified."
```

## Checklist

- [ ] The report style was the user's: project convention, recorded `report-style:` config, or asked and recorded.
- [ ] Nothing was added at this stage without asking first — no scope expansion discovered mid-task without approval.
- [ ] The task was restated with goal, scope, and definition of done before work started.
- [ ] The plan is a sequence of independently verifiable steps, riskiest unknown first.
- [ ] Estimates are ranges with named assumptions; slippage was reported as soon as known.
- [ ] Blockers were reported early with evidence, what was tried, and options.
- [ ] Every report separates verified, assumed, and unknown.
- [ ] "Done" is backed by evidence; anything unverified is stated plainly, with gaps listed.
- [ ] Decisions are recorded in `.nyawit-skill/config.md` with alternatives and reasons.
