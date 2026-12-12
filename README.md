# Nyawit Skill

**An open-source skill that helps cheap AI models produce professional Kotlin products.**

Small, cheap AI models usually fail not because they cannot write code, but because their context fills up fast, their knowledge of library versions is stale, and they stop before verifying their work. Nyawit Skill patches those three weaknesses:

1. **Modular** — knowledge is split into small modules. The AI loads only the modules relevant to its task, so context stays light.
2. **Up to date** — a dedicated module covers the latest documentation and versions, with rules for when the AI must check official docs before writing code.
3. **Verified** — every module ends with a checklist, and a debug/verify loop forces the AI to prove its code compiles and its tests pass before claiming done.

This skill is not limited to mobile. It covers **every Kotlin-based framework**: Android, Kotlin Multiplatform, Ktor server, Compose Multiplatform, Spring Boot with Kotlin, Kotlin CLI, and libraries.

## Installation

The fastest way is with **Bun** or **Node**, no manual cloning:

```bash
bunx github:nyawit-dev/nyawit-skill            # install into the current project
npx github:nyawit-dev/nyawit-skill             # same, via Node
bunx github:nyawit-dev/nyawit-skill --global   # install globally to ~/.nyawit-skill
npx github:nyawit-dev/nyawit-skill --global
```

No npm account needed — the package is distributed straight from GitHub.

The installer copies the skill into `.nyawit-skill/` in your project and automatically links it from `AGENTS.md`. To update: `bunx github:nyawit-dev/nyawit-skill update` (add `--global` for a global install).

Prefer to be asked? `--interactive` walks you through every choice step by step. In a hurry? `--preset android-app` (also `ktor-api`, `kmp-library`, `compose-multiplatform`) starts from sensible values you can override per flag. Using a specific agent? `--agent cursor|copilot|gemini|claude|all` also generates that agent's instruction file. Verify an install with `doctor`, and check for a newer release with `check`.

**Every decision stage is your choice** — code style, project structure, architecture, dependency injection, logging, UI toolkit, networking, database, serialization, testing, version policy. Record your choices at install time and the AI must follow them:

```bash
bunx github:nyawit-dev/nyawit-skill --di koin --arch mvvm --style ktlint --logging kermit --ui compose
```

Choices are recorded in `.nyawit-skill/config.md`. Anything you do not choose, the AI must ask about — offering the options with their trade-offs — instead of deciding on its own. Every module lists the choices for its stage.

**The AI asks before adding anything** — a dependency, library, module, file, feature, permission, or service you did not ask for requires your approval first, with the reason, alternatives (including adding nothing), and cost. How strict this is, is also your choice: `--set strictness=strict|balanced|flexible`.

**It learns.** After every task the AI appends lessons and friction to `.nyawit-skill/feedback.md` and proposes module improvements; you decide what gets promoted. The skill improves with use instead of staying static.

**Dynamic, not standardized.** This skill adapts to you and your project instead of forcing one standard on everyone. Every default is a recommendation you can override, and your own rules in `.nyawit-skill/custom/` take precedence over the built-in modules.

Manual installation is also supported, **global** (install once for all projects) or **per project** (inside the repo, good for teams):

```bash
# Global
git clone https://github.com/nyawit-dev/nyawit-skill.git ~/.nyawit-skill

# Per project (submodule)
git submodule add https://github.com/nyawit-dev/nyawit-skill.git .nyawit-skill
```

Then add one line to your agent instruction file (`AGENTS.md` / `CLAUDE.md`):

```markdown
For Kotlin development tasks, read and follow .nyawit-skill/SKILL.md
```

Full instructions for both methods, including updates and install verification, are in [INSTALL.md](INSTALL.md).

## Usage

This skill is portable to any AI agent that can read Markdown files:

1. Point the agent at [`SKILL.md`](SKILL.md). It is the entry point and router.
2. The agent picks modules from [`modules/`](modules/) and [`platforms/`](platforms/) that match the task.
3. The agent works following the workflow and checklists in the chosen modules.

## Structure

```
nyawit-skill/
├── SKILL.md                  # entry point + module router
├── INSTALL.md                # global & per-project installation
├── modules/                  # core layer, applies to every platform
│   ├── 01-code-writing.md
│   ├── 02-latest-docs.md
│   ├── 03-project-structure.md
│   ├── 04-logic-architecture.md
│   ├── 05-dependency-injection.md
│   ├── 06-logging.md
│   ├── 07-unit-test.md
│   ├── 08-build-ci-signing.md
│   ├── 09-debug-verify-loop.md
│   ├── 10-security.md
│   ├── 11-offline-first-sync.md
│   ├── 12-performance.md
│   ├── 13-accessibility-i18n.md
│   ├── 14-data-layer.md
│   ├── 15-networking.md
│   ├── 16-planning-reporting.md
│   ├── 17-code-review-refactoring.md
│   ├── 18-navigation-deeplink.md
│   ├── 19-background-work.md
│   ├── 20-media-playback.md
│   ├── 21-push-notifications.md
│   ├── 22-payments-iap.md
│   ├── 23-maps-location.md
│   ├── 24-camera-capture.md
│   ├── 25-forms-validation.md
│   ├── 26-design-system-theming.md
│   ├── 27-analytics-crash.md
│   ├── 28-feature-flags.md
│   └── 29-animation-motion.md
├── platforms/                # platform layer, auto-detected per project
│   ├── android-tv.md
│   ├── android.md
│   ├── chat-bot.md
│   ├── compose-multiplatform.md
│   ├── data-batch.md
│   ├── desktop.md
│   ├── game.md
│   ├── gradle-plugin.md
│   ├── grpc-service.md
│   ├── intellij-plugin.md
│   ├── kotlin-cli-library.md
│   ├── kotlin-js-web.md
│   ├── kotlin-multiplatform.md
│   ├── kotlin-native-iot.md
│   ├── kotlin-wasm.md
│   ├── ktor-server.md
│   ├── micronaut-quarkus.md
│   ├── serverless.md
│   ├── spring-kotlin.md
│   └── wear-os.md
├── docs/                     # project-types taxonomy + framework/library catalog
├── benchmark/                # with/without-skill test harness and rubric
└── LICENSE
```

Every module uses the same format: **short rules → right vs wrong examples → checklist**. That format is the easiest for small models to follow.

## Quality bar

This skill targets professional products, not just code that runs:

- Clean compile with no ignored warnings, tests passing.
- Tidy project structure from the start, not patched later.
- Dependency injection and logging done properly, not bolted on.
- No placeholders, dangling TODOs, or dead code.
- Up-to-date library versions verified against official documentation.
- Releases signed with a stable keystore, not a random key per build.

## Benchmark

Same 5 tasks, with and without the skill, scored by a published rubric: **33/60 without vs 51/60 with** (Muse Spark subagents, 2026-12-12). The gain was concentrated where the skill aims: user choices recorded instead of decided silently, nothing added without approval, current versions, honest verification disclosure. Method, limitations, and per-task scores: [benchmark/results.md](benchmark/results.md).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Module fixes, new platforms, and real-world examples are very welcome.

## License

[MIT](LICENSE) © Nyawit Dev
