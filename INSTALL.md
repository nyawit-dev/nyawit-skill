# Installation

The fastest way is with **Bun** or **Node**. Manual installation (global / per project) is also supported below.

## Option 0 — Bun / Node (recommended)

```bash
bunx github:nyawit-dev/nyawit-skill            # install into the current project (./.nyawit-skill)
npx github:nyawit-dev/nyawit-skill             # same, via Node
bunx github:nyawit-dev/nyawit-skill --global   # install globally (~/.nyawit-skill)
npx github:nyawit-dev/nyawit-skill --global
```

No npm account needed — the package is distributed straight from GitHub. A downloadable tarball is also attached to each [GitHub Release](https://github.com/nyawit-dev/nyawit-skill/releases).

The installer copies the skill files and, for per-project installs, automatically adds the linking line to `AGENTS.md` (creating it if missing, never duplicating the line).

Updating an install:

```bash
bunx github:nyawit-dev/nyawit-skill update            # project
bunx github:nyawit-dev/nyawit-skill update --global   # global
```

### Interactive, presets, agents, doctor

```bash
bunx github:nyawit-dev/nyawit-skill --interactive        # choose every stage step by step
bunx github:nyawit-dev/nyawit-skill --preset android-app # android-app | ktor-api | kmp-library | compose-multiplatform
bunx github:nyawit-dev/nyawit-skill --preset ktor-api --di manual   # preset + your override
bunx github:nyawit-dev/nyawit-skill --agent all          # also generate Cursor/Copilot/Gemini/Claude instruction files
bunx github:nyawit-dev/nyawit-skill doctor               # verify install + configuration
bunx github:nyawit-dev/nyawit-skill check                # check for a newer release
```

Presets are starting points only: every value can be overridden, and anything not recorded is still asked about.

### Your choices at every stage

Every decision stage is your choice, not the AI's: code style, project structure, architecture, dependency injection, logging, UI toolkit, networking, database, serialization, testing, version policy, and fix mode. Record your choices at install time:

```bash
bunx github:nyawit-dev/nyawit-skill --di koin --arch mvvm --style ktlint --logging kermit --ui compose
npx github:nyawit-dev/nyawit-skill --di hilt --database room --testing junit
bunx github:nyawit-dev/nyawit-skill --set version-policy=conservative --set fix-mode=ask
```

Run `bunx github:nyawit-dev/nyawit-skill --help` for the full list of flags and choices.

Choices are recorded in `.nyawit-skill/config.md` (or `~/.nyawit-skill/config.md` for global) and the AI must follow them. To change a choice, run the installer again with the new value; other choices stay untouched. For any stage you have not chosen and the project has no existing pattern, the AI must offer the options with their trade-offs and wait for your decision, then record it so it never asks twice.

### Ask before adding, and making it yours

The AI must ask before adding anything you did not request — dependencies, libraries, modules, files, features, permissions, services — explaining what, why, the alternatives, and the cost. Control how strict that is:

```bash
bunx github:nyawit-dev/nyawit-skill --set strictness=strict    # ask before every addition
bunx github:nyawit-dev/nyawit-skill --set strictness=balanced  # default
bunx github:nyawit-dev/nyawit-skill --set strictness=flexible  # small additions allowed if reported
```

The skill is dynamic, not a fixed standard. The installer creates `.nyawit-skill/custom/` — put your own rules or modules there as Markdown files and they take precedence over the built-in module defaults. Updates never overwrite your custom folder.

## Manual installation

Nyawit Skill can be installed two ways: **globally** (install once, use in every project) or **per project** (inside the project repo, so the whole team and any AI opening the project use it right away). Both are officially supported.

## Option 1 — Global

Install once in your home directory:

```bash
git clone https://github.com/nyawit-dev/nyawit-skill.git ~/.nyawit-skill
```

Then point your AI agent at the router file, `~/.nyawit-skill/SKILL.md`. How you point it depends on the agent:

- Agents that read a global instruction file (e.g. `~/.config/.../AGENTS.md` or similar): add one instruction line:

  ```markdown
  For Kotlin development tasks, read and follow ~/.nyawit-skill/SKILL.md
  ```

- Agents with a global skills folder: symlink the skill so it registers as a global skill:

  ```bash
  ln -s ~/.nyawit-skill <agent-global-skills-folder>/nyawit-kotlin-skill
  ```

Update to the latest version with:

```bash
git -C ~/.nyawit-skill pull
```

## Option 2 — Per project

### A: git submodule (recommended for teams)

The skill is versioned with the project and updates are controlled:

```bash
git submodule add https://github.com/nyawit-dev/nyawit-skill.git .nyawit-skill
git commit -m "Add Nyawit Skill"
```

Teammates cloning the project just run `git submodule update --init`.

### B: copy directly

For personal projects or when you do not want a submodule:

```bash
git clone --depth 1 https://github.com/nyawit-dev/nyawit-skill.git .nyawit-skill
rm -rf .nyawit-skill/.git
```

Then commit the `.nyawit-skill/` folder with the project, or add it to `.gitignore` if it is only for personal use.

### Link it to the agent

Add this line to your project's instruction file (`AGENTS.md`, `CLAUDE.md`, or similar at the project root):

```markdown
For Kotlin development tasks, read and follow .nyawit-skill/SKILL.md
```

Without that line the agent does not know the skill exists. With it, the agent reads the `SKILL.md` router and loads the modules relevant to its task.

## Verifying the installation

Make sure the router and modules exist:

```bash
ls .nyawit-skill/SKILL.md .nyawit-skill/modules/ .nyawit-skill/platforms/
```

(replace `.nyawit-skill` with `~/.nyawit-skill` for a global install).

Then test it by giving the agent a small Kotlin task, e.g. "add a unit test for this function". A correctly linked agent will name the module it loaded (for that task: `modules/07-unit-test.md`) and finish with a verification checklist.

## Framework selection and auto-detection

Platform guidance never mixes. The installer detects the project framework
from its build files (Gradle plugins, version catalog, AndroidManifest) and
installs **only that framework's platform module** — a Ktor project gets
`platforms/ktor-server.md`, not Android rules. Android TV (leanback) and
Wear OS are detected from the manifest.

```bash
bunx github:nyawit-dev/nyawit-skill                      # auto-detect
bunx github:nyawit-dev/nyawit-skill --framework spring   # choose explicitly
bunx github:nyawit-dev/nyawit-skill --framework all      # install every platform
```

Frameworks: `android`, `android-tv`, `wear-os`, `ktor`, `kmp`,
`compose-multiplatform`, `spring`, `cli`, `wasm`, `desktop`, `web-js`,
`micronaut`, `quarkus`, `serverless`, `data-batch`, `gradle-plugin`,
`intellij-plugin`, `chat-bot`, `game`, `native`, `grpc`. Presets imply their
framework. The choice is recorded as `framework:` in
`.nyawit-skill/config.md` and stated in `AGENTS.md`. If nothing is detected
(empty/new project), all platforms are installed and the installer says so.

## Language pack

```bash
bunx github:nyawit-dev/nyawit-skill --lang id
```

Installs the Indonesian pack; anything not yet translated falls back to English.

## Shareable choice profiles

```bash
bunx github:nyawit-dev/nyawit-skill export-profile team.json
bunx github:nyawit-dev/nyawit-skill import-profile team.json
```

Exports the recorded choices so a team shares one consistent configuration.

## GitHub Action

```yaml
- uses: nyawit-dev/nyawit-skill@v2
  with:
    preset: android-app
    choices: --di koin --set strictness=strict
```

Installs the skill into the workspace so AI reviewers in CI follow it.
