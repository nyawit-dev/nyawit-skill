# Benchmark Results

Entries are dated and never edited after the fact. Failures and limitations are recorded, not hidden.

## 2026-12-12 — Muse Spark subagents, Nyawit Skill v1.5.0

**Method and honest limitations**

- Test model: Muse Spark subagents (the same model family that wrote the skill), **not** a small/cheap model. A cheap model would likely show a larger gap; that is a hypothesis, not a result.
- Same 5 tasks from [tasks.md](tasks.md), exact task text, fresh directory per run. Without-skill runs were forbidden from reading the skill; with-skill runs read `SKILL.md` and loaded modules per its router.
- No user was present, so with-skill runs recorded choices and would-ask lists in `.nyawit-skill/config.md` instead of actually asking.
- **Compile/test execution could not be verified** for any run (no JDK/Gradle/Android SDK in the environment), so every run scores 1/2 on "Compiles" (unverified, code reviewed) and the difference comes from the other criteria.
- Scored by the skill's author against the published rubric — not blind, not independent.

| Task | Without skill (/12) | With skill (/12) | What differed |
|---|---|---|---|
| 1 Android feature | 7 | 11 | Without: all choices silent, older versions (Kotlin 2.0.20, Compose BOM 2024.09), missing referenced proguard file, system Back unhandled, images not shown. With: choices recorded, current versions, 8 tests, accessibility/string resources, additions listed. |
| 2 Ktor API | 7 | 11 | Without: silent choices, versions inline, no version catalog. With: version catalog with current versions, 11 tests incl. service layer, consistent error format, auth/CORS/Flyway explicitly not added without approval. |
| 3 Bug fix | 6 | 9 | Both found NPE + off-by-one. Without: silently changed public API (`Int`→`Long`) and added validation. With: recorded choices, listed would-ask additions (mutation API, money type, build files), kept the API surface. |
| 4 KMP shared logic | 7 | 11 | Without: silent choices, extra features added unasked. With: 12 tests, offline/stale-fallback covered, every library and the external API service listed for approval, risks disclosed. |
| 5 Release readiness | 6 | 9 | Both already used a stable keystore from secrets with fail-hard workflows. With-skill added: recorded choices, tag↔versionName verification, `apksigner verify`, changelog, would-ask list. |
| **Total** | **33/60** | **51/60** | |

**Reading the result honestly:** the baseline model already writes well-structured, tested code without the skill — structure and test scores were similar. The skill's measurable gain was in the criteria it was built for: **user choices recorded instead of decided silently, nothing added without listing it for approval, current library versions, and explicit unverified-compile disclosure.** Whether it lifts a genuinely cheap model by the same margin still needs a run with one.

## 2026-12-12 — OpenCode + free model (MiMo v2.6 Flash), incomplete

First attempt with a genuinely cheap/free model, run on the maintainer's
agent VM with OpenCode 1.19.6 and `opencode/mimo-v2.6-flash-free`, same 5
tasks, skill discovered via `AGENTS.md` as in real use.

**Outcome: 1 of 10 runs completed.** Task 1 without skill finished in
9.5 minutes and produced a credible Android project (28 files: layered
data/ui, manual DI container, 7 test files, no TODOs). Every other run
failed before producing code:

- Task 1 with skill: stopped after ~70s while investigating installing a
  JDK/Android SDK to verify the build (the skill's "verified or not done"
  rule sent it down a toolchain-install path the environment could not
  complete quickly).
- Task 2 (both variants): died on an auto-rejected tool permission.
- Tasks 3–5 (both variants, two attempts, 15–20 minute timeouts): the
  free model endpoint hung with no output. A second free model
  (Nemotron 3.5 Lightning) also stopped responding by the end.

No with/without score is claimed from this attempt — one completed run is
not a benchmark. Recorded lessons: free endpoints are rate-limited into
uselessness under benchmark load, and the skill's verification rule needs
a guardrail so cheap models do not burn the session installing toolchains
instead of writing code. That guardrail is tracked for the next release.
The runbook in [cheap-model-runbook.md](cheap-model-runbook.md) stands;
retry when a stable cheap endpoint is available.
