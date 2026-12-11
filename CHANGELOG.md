# Changelog

All notable changes to Nyawit Skill are documented here.

## [1.2.0] - 2026-12-12

- Full English: README, SKILL.md, INSTALL.md, CONTRIBUTING.md, all core modules, all platform modules, and installer messages.
- Distribution via GitHub, no npm account needed: `bunx github:nyawit-dev/nyawit-skill` / `npx github:nyawit-dev/nyawit-skill`, GitHub Releases with changelog and downloadable tarball.

## [1.1.0] - 2026-12-12

- Dependency injection is the user's choice: installer flag `--di koin|hilt|manual|kodein` recorded in `.nyawit-skill/config.md`; the AI must follow the recorded choice or ask before writing DI code.

## [1.0.0] - 2026-12-12

- Initial release: SKILL.md router, 9 core modules (code writing, latest docs, project structure, logic/architecture, dependency injection, logging, unit tests, build/CI/signing, debug/verify loop), 6 platform modules (Android, Kotlin Multiplatform, Ktor, Compose Multiplatform, Spring Kotlin, Kotlin CLI/library).
- Bun/Node installer for global (`~/.nyawit-skill`) or per-project (`.nyawit-skill/`) installation with automatic `AGENTS.md` linking.
- MIT license.
