# Changelog

All notable changes to Nyawit Skill are documented here.

## [1.6.0] - 2026-12-12

- New core modules: 14-data-layer (Room/SQLDelight/Exposed, migrations, transactions, Flow queries) and 15-networking (Ktor client vs Retrofit, single-flight auth refresh, idempotent retry, error mapping).
- First benchmark results recorded in `benchmark/results.md`: same 5 tasks with and without the skill, scored by the published rubric, limitations stated honestly.

## [1.5.0] - 2026-12-12

- Interactive installer (`--interactive`): choose every stage step by step.
- Presets (`--preset android-app|ktor-api|kmp-library|compose-multiplatform`), overridable per flag.
- Agent adapters (`--agent cursor|copilot|gemini|claude|all`): generate that agent's instruction file pointing at the skill.
- `doctor` command verifies installation and configuration; `check` compares the installed version with the latest GitHub release. Installs now record a VERSION file.
- New core modules: 10-security, 11-offline-first-sync, 12-performance, 13-accessibility-i18n.
- New platform modules: android-tv, wear-os, kotlin-wasm.
- Benchmark harness in `benchmark/`: same tasks with/without the skill, scored by a published rubric.
- Weekly version-freshness workflow checks module 02 library versions against Maven Central and opens an issue when they go stale.

## [1.4.0] - 2026-12-12

- Ask before adding: the AI must ask for approval before adding anything not explicitly requested (dependency, library, module, file, feature, permission, service, configuration), with what/why/alternatives/cost. Every module has an "Ask before adding" section for its stage. Strictness is the user's choice: `--set strictness=strict|balanced|flexible`.
- Dynamic, not standardized: module defaults are recommendations the user can override. Precedence: user's instruction > `.nyawit-skill/custom/` rules > recorded config choices > project pattern > module defaults. The installer creates `.nyawit-skill/custom/` for the user's own rules and never overwrites it on update.

## [1.3.0] - 2026-12-12

- User choice at every stage: every core and platform module now has a "User choice" section. Code style, project structure, architecture, DI, logging, UI, networking, database, serialization, testing, version policy, and fix mode are the user's decision — the AI follows the project pattern or the recorded choice in `.nyawit-skill/config.md`, otherwise it must ask with trade-offs and record the answer.
- Installer flags for every stage: `--di`, `--arch`, `--style`, `--structure`, `--logging`, `--testing`, `--doubles`, `--ui`, `--networking`, `--database`, `--serialization`, plus `--set key=value` for any config key.

## [1.2.0] - 2026-12-12

- Full English: README, SKILL.md, INSTALL.md, CONTRIBUTING.md, all core modules, all platform modules, and installer messages.
- Distribution via GitHub, no npm account needed: `bunx github:nyawit-dev/nyawit-skill` / `npx github:nyawit-dev/nyawit-skill`, GitHub Releases with changelog and downloadable tarball.

## [1.1.0] - 2026-12-12

- Dependency injection is the user's choice: installer flag `--di koin|hilt|manual|kodein` recorded in `.nyawit-skill/config.md`; the AI must follow the recorded choice or ask before writing DI code.

## [1.0.0] - 2026-12-12

- Initial release: SKILL.md router, 9 core modules (code writing, latest docs, project structure, logic/architecture, dependency injection, logging, unit tests, build/CI/signing, debug/verify loop), 6 platform modules (Android, Kotlin Multiplatform, Ktor, Compose Multiplatform, Spring Kotlin, Kotlin CLI/library).
- Bun/Node installer for global (`~/.nyawit-skill`) or per-project (`.nyawit-skill/`) installation with automatic `AGENTS.md` linking.
- MIT license.
