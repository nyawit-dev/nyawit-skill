#!/usr/bin/env node
// Nyawit Skill installer — runs on Node and Bun.
//
//   nyawit-skill                        install into the current project (./.nyawit-skill)
//   nyawit-skill --global               install globally (~/.nyawit-skill)
//   nyawit-skill --interactive          choose every stage step by step
//   nyawit-skill --preset android-app   start from a preset, override per flag
//   nyawit-skill --di koin --arch mvvm  record your choices at every stage
//   nyawit-skill --agent cursor         also generate that agent's instruction file
//   nyawit-skill doctor                 verify the installation and configuration
//   nyawit-skill check                  check for a newer Nyawit Skill release
//   nyawit-skill update                 update the project install
//   nyawit-skill --help
import { cpSync, existsSync, mkdirSync, readFileSync, appendFileSync, writeFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline/promises";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SKILL_FILES = ["SKILL.md", "INSTALL.md", "README.md", "LICENSE", "modules", "platforms", "docs"];
const AGENT_LINE = "For Kotlin development tasks, read and follow .nyawit-skill/SKILL.md";

// Every decision stage belongs to the user. Choices are recorded in
// .nyawit-skill/config.md and the AI must follow them (or ask first).
const CHOICES = {
  "dependency-injection": ["koin", "hilt", "manual", "kodein"],
  "architecture": ["mvvm", "mvi", "clean", "simple"],
  "code-style": ["official", "ktlint", "detekt"],
  "project-structure": ["feature-first", "layer-first", "multi-module", "single-module"],
  "logging": ["kermit", "timber", "slf4j", "napier"],
  "testing": ["junit", "kotest"],
  "test-doubles": ["fake", "mockk", "mockito"],
  "ui": ["compose", "views"],
  "networking": ["ktor", "retrofit"],
  "database": ["room", "sqldelight", "exposed", "none"],
  "serialization": ["kotlinx", "moshi", "jackson", "gson"],
  "version-policy": ["latest-stable", "conservative", "match-project"],
  "fix-mode": ["ask", "auto"],
  "strictness": ["strict", "balanced", "flexible"],
  "security-level": ["standard", "strict"],
  "sync-strategy": ["pull", "push", "two-way", "none"],
  "performance-budget": ["standard", "strict"],
  "report-style": ["brief", "detailed"],
  "review-strictness": ["standard", "strict"],
  "navigation": ["navigation-compose", "voyager", "decompose", "manual"],
  "background-work": ["workmanager", "foreground-service", "none"],
  "media-player": ["media3", "custom"],
  "push-provider": ["fcm", "none"],
  "payments": ["play-billing", "none"],
  "maps-provider": ["google", "osm", "none"],
  "camera": ["camerax", "intent"],
  "validation-style": ["inline", "on-submit"],
  "theme": ["material3", "custom"],
  "dynamic-color": ["yes", "no"],
  "analytics": ["none", "firebase", "self-hosted"],
  "feature-flags": ["none", "remote-config", "self-hosted"],
  "framework": ["android", "android-tv", "wear-os", "ktor", "kmp", "compose-multiplatform", "spring", "cli", "wasm", "desktop", "web-js", "micronaut", "quarkus", "serverless", "data-batch", "gradle-plugin", "intellij-plugin", "chat-bot", "game", "native", "grpc"],
  "desktop-ui": ["compose", "javafx"],
  "web-framework": ["kobweb", "kvision", "fritz2", "react", "plain"],
  "jvm-framework": ["micronaut", "quarkus"],
  "serverless-platform": ["aws-lambda", "gcp", "azure", "self-hosted"],
  "messaging": ["kafka", "rabbitmq", "none"],
  "batch-framework": ["spring-batch", "coroutines", "quartz"],
  "plugin-publishing": ["gradle-portal", "maven", "internal"],
  "plugin-ui": ["jewel", "swing"],
  "bot-platform": ["telegram", "discord", "whatsapp"],
  "game-engine": ["libgdx", "korge", "lwjgl"],
  "native-target": ["linux", "macos", "windows", "raspberry-pi"],
  "grpc-runtime": ["grpc-kotlin", "armeria"],
  "distribution": ["jpackage", "conveyor", "store"],
  "auto-update": ["conveyor", "manual", "none"],
  "native-image": ["yes", "no"],
  "runtime": ["jvm", "native"],
  "iac": ["terraform", "sam", "cdk", "serverless-framework"],
  "motion-style": ["subtle", "expressive", "playful"],
  "animation-library": ["compose", "lottie", "rive", "custom"],
  "three-d": ["none", "fake", "filament", "opengl"],
  "documentation-style": ["kdoc", "minimal", "none"],
};

// Shortcut flags mapped to config keys.
const FLAGS = {
  "--di": "dependency-injection",
  "--arch": "architecture",
  "--style": "code-style",
  "--structure": "project-structure",
  "--logging": "logging",
  "--testing": "testing",
  "--doubles": "test-doubles",
  "--ui": "ui",
  "--networking": "networking",
  "--database": "database",
  "--serialization": "serialization",
};

// Presets are starting points only — every value can be overridden per flag,
// and the AI still asks about anything not recorded.
const PRESETS = {
  "android-app": {
    "architecture": "mvvm", "ui": "compose", "logging": "timber",
    "networking": "ktor", "database": "room", "serialization": "kotlinx",
    "testing": "junit", "test-doubles": "fake", "code-style": "official",
    "project-structure": "feature-first", "strictness": "balanced",
  },
  "ktor-api": {
    "dependency-injection": "koin", "architecture": "simple", "logging": "slf4j",
    "database": "exposed", "serialization": "kotlinx", "testing": "junit",
    "test-doubles": "fake", "code-style": "official",
    "project-structure": "layer-first", "strictness": "balanced",
  },
  "kmp-library": {
    "dependency-injection": "koin", "logging": "kermit", "networking": "ktor",
    "database": "sqldelight", "serialization": "kotlinx", "testing": "junit",
    "test-doubles": "fake", "code-style": "official",
    "project-structure": "multi-module", "strictness": "balanced",
  },
  "compose-multiplatform": {
    "dependency-injection": "koin", "architecture": "mvvm", "ui": "compose",
    "logging": "kermit", "networking": "ktor", "database": "sqldelight",
    "serialization": "kotlinx", "testing": "junit", "test-doubles": "fake",
    "code-style": "official", "project-structure": "feature-first",
    "strictness": "balanced",
  },
};

function packageVersion() {
  try {
    return JSON.parse(readFileSync(join(packageRoot, "package.json"), "utf8")).version ?? "unknown";
  } catch {
    return "unknown";
  }
}

function printHelp() {
  const flagLines = Object.entries(FLAGS)
    .map(([flag, key]) => `  ${flag.padEnd(16)} ${key}: ${CHOICES[key].join(" | ")}`)
    .join("\n");
  console.log(`Nyawit Skill — a skill that helps cheap AI models produce professional Kotlin products.

Usage:
  nyawit-skill                 Install into the current project (./.nyawit-skill)
  nyawit-skill --global        Install globally (~/.nyawit-skill)
  nyawit-skill --interactive   Choose every stage step by step
  nyawit-skill --preset <name> Start from a preset: ${Object.keys(PRESETS).join(" | ")}
  nyawit-skill --agent <name>  Also generate an agent instruction file:
                               cursor | copilot | gemini | claude | all
  nyawit-skill --framework android|ktor|kmp|compose-multiplatform|spring|cli|android-tv|wear-os|wasm|all
                               Install only that framework's platform module (auto-detected from build files when omitted)
  nyawit-skill --lang id       Install the Indonesian language pack (default: en)
  nyawit-skill export-profile [file]   Export recorded choices as a shareable profile
  nyawit-skill import-profile <file>   Import a shared choice profile
  nyawit-skill doctor          Verify the installation and configuration
  nyawit-skill check           Check for a newer Nyawit Skill release
  nyawit-skill update          Update the project install
  nyawit-skill update --global Update the global install
  nyawit-skill --help          Show this help

Your choices at every stage (recorded in .nyawit-skill/config.md,
the AI must follow them or ask you first):
${flagLines}
  --set key=value   Any choice by config key, e.g. --set strictness=strict
                    Keys: ${Object.keys(CHOICES).join(", ")}

Examples with Bun / Node:
  bunx github:nyawit-dev/nyawit-skill --interactive
  bunx github:nyawit-dev/nyawit-skill --preset android-app --di hilt
  npx github:nyawit-dev/nyawit-skill --global --style ktlint`);
}

const FRAMEWORKS = {
  "android": "platforms/android.md",
  "android-tv": "platforms/android-tv.md",
  "wear-os": "platforms/wear-os.md",
  "ktor": "platforms/ktor-server.md",
  "kmp": "platforms/kotlin-multiplatform.md",
  "compose-multiplatform": "platforms/compose-multiplatform.md",
  "spring": "platforms/spring-kotlin.md",
  "cli": "platforms/kotlin-cli-library.md",
  "wasm": "platforms/kotlin-wasm.md",
  "desktop": "platforms/desktop.md",
  "web-js": "platforms/kotlin-js-web.md",
  "micronaut": "platforms/micronaut-quarkus.md",
  "quarkus": "platforms/micronaut-quarkus.md",
  "serverless": "platforms/serverless.md",
  "data-batch": "platforms/data-batch.md",
  "gradle-plugin": "platforms/gradle-plugin.md",
  "intellij-plugin": "platforms/intellij-plugin.md",
  "chat-bot": "platforms/chat-bot.md",
  "game": "platforms/game.md",
  "native": "platforms/kotlin-native-iot.md",
  "grpc": "platforms/grpc-service.md",
};
const PRESET_FRAMEWORK = {
  "android-app": "android",
  "ktor-api": "ktor",
  "kmp-library": "kmp",
  "compose-multiplatform": "compose-multiplatform",
};

// Detect the project's framework from its build files so platform guidance
// never mixes: an Android project should not carry Ktor server rules.
function detectFramework(projectDir) {
  const signals = [];
  const readIf = (p) => { try { return readFileSync(p, "utf8"); } catch { return ""; } };
  let buildText = "";
  const scan = (dir, depth) => {
    if (depth > 4) return;
    let entries = [];
    try { entries = readdirSync(dir); } catch { return; }
    for (const entry of entries) {
      if (entry === "node_modules" || entry === ".git" || entry === ".nyawit-skill" || entry === "build") continue;
      const p = join(dir, entry);
      let st;
      try { st = statSync(p); } catch { continue; }
      if (st.isDirectory()) scan(p, depth + 1);
      else if (/^(build|settings)\.gradle(\.kts)?$/.test(entry) || entry === "libs.versions.toml" || entry === "pom.xml") {
        buildText += readIf(p) + "\n";
      } else if (entry === "AndroidManifest.xml") {
        buildText += "\nANDROID_MANIFEST\n" + readIf(p);
      }
    }
  };
  scan(projectDir, 0);
  const has = (re) => re.test(buildText);
  if (has(/leanback|android\.hardware\.type\.television/)) signals.push("android-tv");
  else if (has(/com\.google\.android\.wearable|wearable/)) signals.push("wear-os");
  else if (has(/ANDROID_MANIFEST|com\.android\.(application|library)/)) signals.push("android");
  if (has(/io\.ktor/)) signals.push("ktor");
  if (has(/org\.jetbrains\.compose|compose-multiplatform/)) signals.push("compose-multiplatform");
  else if (has(/kotlin\(["']multiplatform["']\)|org\.jetbrains\.kotlin\.multiplatform|kotlin-multiplatform/)) signals.push("kmp");
  if (has(/org\.springframework|spring-boot/)) signals.push("spring");
  if (has(/wasmJs|wasmWasi|kotlin-wasm/)) signals.push("wasm");
  if (has(/org\.jetbrains\.intellij|intellij-platform/)) signals.push("intellij-plugin");
  if (has(/java-gradle-plugin|com\.gradle\.plugin-publish|gradle-plugin/)) signals.push("gradle-plugin");
  if (has(/io\.micronaut/)) signals.push("micronaut");
  if (has(/io\.quarkus/)) signals.push("quarkus");
  if (has(/grpc-kotlin|io\.grpc/)) signals.push("grpc");
  if (has(/aws-lambda|com\.amazonaws|serverless/)) signals.push("serverless");
  if (has(/spring-batch|org\.apache\.kafka|kotlinx-dataframe|dataframe/)) signals.push("data-batch");
  if (has(/tgbotapi|telegram|dev\.kord|net\.dv8tion/)) signals.push("chat-bot");
  if (has(/libgdx|com\.badlogicgames|korge|lwjgl/)) signals.push("game");
  if (has(/compose\.desktop|org\.openjfx|javafx/)) signals.push("desktop");
  if (has(/kotlin\(["']js["']\)|kotlin-js|kobweb|kvision/)) signals.push("web-js");
  if (has(/linuxX64|mingwX64|macosArm64|kotlin-native|pi4j/)) signals.push("native");
  if (signals.length === 0 && has(/kotlin\(["']jvm["']\)|org\.jetbrains\.kotlin\.jvm/)) signals.push("cli");
  return signals;
}

function installSkill(targetDir, lang = "en", framework = "all") {
  mkdirSync(targetDir, { recursive: true });
  const langRoot = join(packageRoot, "lang", lang);
  for (const item of SKILL_FILES) {
    const src = join(packageRoot, item);
    if (!existsSync(src)) {
      console.error(`Skill file not found: ${item}`);
      process.exit(1);
    }
    cpSync(src, join(targetDir, item), { recursive: true, force: true });
    // Language pack overlays the English originals file by file; anything
    // not yet translated stays English instead of going missing.
    const localized = join(langRoot, item);
    if (lang !== "en" && existsSync(localized)) {
      cpSync(localized, join(targetDir, item), { recursive: true, force: true });
    }
  }
  if (framework !== "all") {
    // Keep only this framework's platform module so guidance never mixes.
    const keep = FRAMEWORKS[framework];
    for (const file of new Set(Object.values(FRAMEWORKS))) {
      if (file !== keep) rmSync(join(targetDir, file), { force: true });
    }
    console.log(`Framework: ${framework} (only ${FRAMEWORKS[framework]} installed)`);
  }
  writeFileSync(join(targetDir, "VERSION"), packageVersion() + "\n");
  if (lang !== "en") console.log(`Language pack applied: ${lang} (untranslated files fall back to English)`);
}

function ensureCustomDir(targetDir) {
  // The skill is dynamic: users drop their own rules/modules here and
  // they take precedence over the built-in module defaults.
  const customDir = join(targetDir, "custom");
  const readmePath = join(customDir, "README.md");
  mkdirSync(customDir, { recursive: true });
  if (!existsSync(readmePath)) {
    writeFileSync(readmePath, `# Your custom rules

This folder is yours. Put your own rules or modules here as Markdown files,
for example \`my-style.md\` or \`team-rules.md\`.

Anything in this folder takes precedence over Nyawit Skill's built-in
module defaults. The skill adapts to you — it does not standardize you.
The AI reads this folder before starting a task and follows your rules
where they differ from the modules.
`);
    console.log("Custom rules folder created: custom/ (your rules override module defaults)");
  }
}

function ensureFeedbackFile(targetDir) {
  // Self-improvement loop: the AI records lessons and friction here after
  // tasks and proposes module improvements from it. Never overwritten.
  const feedbackPath = join(targetDir, "feedback.md");
  if (!existsSync(feedbackPath)) {
    writeFileSync(feedbackPath, `# Skill feedback log

After each task, the AI appends a short entry here: what worked, where the
skill's guidance was wrong, missing, or caused friction, and any module
improvement it proposes. The user reviews entries and decides what gets
promoted into custom/ rules or proposed upstream.

<!-- Example:
## 2026-12-12 — launcher home screen
- Worked: focus navigation rules from platforms/android-tv.md.
- Friction: module 04 says nothing about TV focus state in ViewModel.
- Proposal: add a focus-state section to platforms/android-tv.md.
-->
`);
    console.log("Feedback log created: feedback.md (the skill learns from every task)");
  }
}

function agentLine(framework) {
  if (!framework || framework === "all") return AGENT_LINE;
  return `${AGENT_LINE} This project framework: ${framework}; load .nyawit-skill/${FRAMEWORKS[framework]} as the platform module.`;
}

function linkAgentFile(projectDir, framework = "all") {
  const agentsPath = join(projectDir, "AGENTS.md");
  if (existsSync(agentsPath)) {
    const current = readFileSync(agentsPath, "utf8");
    if (current.includes(".nyawit-skill/SKILL.md")) {
      console.log("AGENTS.md is already linked to Nyawit Skill.");
      return;
    }
    appendFileSync(agentsPath, `\n${agentLine(framework)}\n`);
    console.log("Linking line added to AGENTS.md.");
  } else {
    writeFileSync(agentsPath, `# Agent Instructions\n\n${agentLine(framework)}\n`);
    console.log("AGENTS.md created and linked to Nyawit Skill.");
  }
}

// Generate instruction files for specific agents, all pointing at the skill.
const AGENT_FILES = {
  cursor: ".cursor/rules/nyawit-kotlin.mdc",
  copilot: ".github/muse-instructions.md",
  gemini: "GEMINI.md",
  claude: "CLAUDE.md",
};

function generateAgentFiles(projectDir, agents) {
  const body = `# Nyawit Kotlin Skill

${AGENT_LINE}

Hard rules from the skill:
- Every decision stage belongs to the user (code style, architecture, DI, libraries, ...). Follow .nyawit-skill/config.md; if a choice is not recorded, ask with trade-offs and record the answer.
- Ask before adding anything not explicitly requested (dependency, library, module, file, feature, permission, service).
- Dynamic, not standardized: user rules in .nyawit-skill/custom/ override module defaults.
- Verified or not done: compile and tests must pass before claiming completion.
`;
  for (const agent of agents) {
    const rel = AGENT_FILES[agent];
    if (!rel) {
      console.error(`Unknown agent: "${agent}". Available: ${Object.keys(AGENT_FILES).join(", ")}, all`);
      process.exit(1);
    }
    const path = join(projectDir, rel);
    mkdirSync(dirname(path), { recursive: true });
    if (existsSync(path) && readFileSync(path, "utf8").includes(".nyawit-skill/SKILL.md")) {
      console.log(`${rel} is already linked to Nyawit Skill.`);
      continue;
    }
    if (existsSync(path)) {
      appendFileSync(path, `\n${body}`);
      console.log(`Nyawit Skill section appended to ${rel}`);
    } else {
      writeFileSync(path, body);
      console.log(`Created ${rel}`);
    }
  }
}

function writeConfig(targetDir, choices) {
  const entries = Object.entries(choices);
  if (entries.length === 0) return;
  const configPath = join(targetDir, "config.md");
  let lines = existsSync(configPath)
    ? readFileSync(configPath, "utf8").split("\n")
    : ["# Nyawit Skill Configuration", "", "User choices the AI must follow:", ""];
  for (const [key, value] of entries) {
    lines = lines.filter((l) => !l.startsWith(`${key}:`));
    lines.push(`${key}: ${value}`);
    console.log(`Choice recorded: ${key}: ${value}`);
  }
  writeFileSync(configPath, lines.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd() + "\n");
  console.log(`Configuration saved to ${configPath}`);
}

async function interactiveChoices(existing) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const lines = rl[Symbol.asyncIterator]();
  const choices = { ...existing };
  console.log("Choose at every stage. Press Enter to skip a stage (the AI will ask later).\n");
  for (const [key, options] of Object.entries(CHOICES)) {
    if (choices[key]) continue;
    process.stdout.write(`${key} [${options.join(" | ")}]: `);
    const { value, done } = await lines.next();
    const answer = done ? "" : value.trim().toLowerCase();
    if (!answer) continue;
    if (options.includes(answer)) {
      choices[key] = answer;
    } else {
      console.log(`  "${answer}" is not one of ${options.join(", ")} — skipped.`);
    }
  }
  rl.close();
  return choices;
}

function doctor(targetDir, projectDir, isGlobal) {
  let problems = 0;
  const ok = (msg) => console.log(`  OK    ${msg}`);
  const bad = (msg) => { console.log(`  FAIL  ${msg}`); problems++; };
  console.log(`Nyawit Skill doctor — ${targetDir}`);
  for (const item of ["SKILL.md", "modules", "platforms", "custom", "VERSION"]) {
    existsSync(join(targetDir, item)) ? ok(item) : bad(`${item} missing — run the installer again`);
  }
  const versionPath = join(targetDir, "VERSION");
  if (existsSync(versionPath)) ok(`installed version ${readFileSync(versionPath, "utf8").trim()}`);
  const configPath = join(targetDir, "config.md");
  if (existsSync(configPath)) {
    for (const line of readFileSync(configPath, "utf8").split("\n")) {
      const m = line.match(/^([a-z-]+):\s*(\S+)\s*$/);
      if (!m) continue;
      const [, key, value] = m;
      if (CHOICES[key] && !CHOICES[key].includes(value)) {
        bad(`config ${key}: "${value}" is not one of ${CHOICES[key].join(", ")}`);
      } else {
        ok(`config ${key}: ${value}`);
      }
    }
  } else {
    console.log("  INFO  no config.md yet — the AI will ask about each stage");
  }
  if (!isGlobal) {
    const agentsPath = join(projectDir, "AGENTS.md");
    if (existsSync(agentsPath) && readFileSync(agentsPath, "utf8").includes(".nyawit-skill/SKILL.md")) {
      ok("AGENTS.md links to the skill");
    } else {
      bad("AGENTS.md does not link to .nyawit-skill/SKILL.md");
    }
  }
  console.log(problems === 0 ? "All good." : `${problems} problem(s) found.`);
  process.exit(problems === 0 ? 0 : 1);
}

async function checkUpdate(targetDir) {
  const versionPath = join(targetDir, "VERSION");
  const installed = existsSync(versionPath) ? readFileSync(versionPath, "utf8").trim() : "unknown";
  console.log(`Installed version: ${installed}`);
  try {
    const res = await fetch("https://api.github.com/repos/nyawit-dev/nyawit-skill/releases/latest", {
      headers: { "User-Agent": "nyawit-skill" },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const latest = (await res.json()).tag_name?.replace(/^v/, "");
    if (!latest) throw new Error("no release tag found");
    console.log(`Latest release:    ${latest}`);
    console.log(latest === installed
      ? "You are up to date."
      : "Update available: bunx github:nyawit-dev/nyawit-skill update");
  } catch (err) {
    console.log(`Could not check for updates (${err.message}). See https://github.com/nyawit-dev/nyawit-skill/releases`);
  }
}

function exportProfile(targetDir, file) {
  const configPath = join(targetDir, "config.md");
  const choices = {};
  if (existsSync(configPath)) {
    for (const line of readFileSync(configPath, "utf8").split("\n")) {
      const m = line.match(/^([a-z-]+):\s*(\S+)\s*$/);
      if (m) choices[m[1]] = m[2];
    }
  }
  const profile = { name: "nyawit-skill-profile", version: packageVersion(), choices };
  writeFileSync(file, JSON.stringify(profile, null, 2) + "\n");
  console.log(`Profile exported to ${file} (${Object.keys(choices).length} choices)`);
}

function importProfile(targetDir, file) {
  if (!existsSync(file)) {
    console.error(`Profile file not found: ${file}`);
    process.exit(1);
  }
  const profile = JSON.parse(readFileSync(file, "utf8"));
  const choices = profile.choices ?? {};
  for (const [key, value] of Object.entries(choices)) {
    if (CHOICES[key] && !CHOICES[key].includes(value)) {
      console.error(`Profile has unknown ${key} choice: "${value}". Available: ${CHOICES[key].join(", ")}`);
      process.exit(1);
    }
  }
  mkdirSync(targetDir, { recursive: true });
  writeConfig(targetDir, choices);
  console.log(`Profile imported from ${file}`);
}

function parseArgs(args) {
  const choices = {};
  const agents = [];
  let preset = null;
  let framework = null;
  const consumed = new Set();
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    const [flag, inlineValue] = arg.includes("=") ? arg.split(/=(.*)/s).slice(0, 2) : [arg, null];
    let key = null;
    let value = inlineValue;
    if (FLAGS[flag]) {
      key = FLAGS[flag];
      if (value === null) { value = args[i + 1] ?? ""; consumed.add(i + 1); }
    } else if (flag === "--set") {
      const pair = inlineValue ?? args[i + 1] ?? "";
      if (inlineValue === null) consumed.add(i + 1);
      const eq = pair.indexOf("=");
      key = eq === -1 ? pair : pair.slice(0, eq);
      value = eq === -1 ? "" : pair.slice(eq + 1);
    } else if (flag === "--preset") {
      preset = (inlineValue ?? args[i + 1] ?? "").toLowerCase();
      if (inlineValue === null) consumed.add(i + 1);
      consumed.add(i);
      continue;
    } else if (flag === "--framework") {
      const value = inlineValue ?? args[i + 1];
      if (inlineValue === null) consumed.add(i + 1);
      consumed.add(i);
      framework = (value ?? "").toLowerCase();
      continue;
    } else if (flag === "--lang") {
      if (inlineValue === null) consumed.add(i + 1);
      consumed.add(i);
      continue;
    } else if (flag === "--agent") {
      const name = (inlineValue ?? args[i + 1] ?? "").toLowerCase();
      if (inlineValue === null) consumed.add(i + 1);
      consumed.add(i);
      if (name === "all") agents.push(...Object.keys(AGENT_FILES));
      else agents.push(name);
      continue;
    }
    if (key !== null) {
      value = value.toLowerCase();
      if (!CHOICES[key]) {
        console.error(`Unknown choice key: "${key}". Keys: ${Object.keys(CHOICES).join(", ")}`);
        process.exit(1);
      }
      if (!CHOICES[key].includes(value)) {
        console.error(`Unknown ${key} choice: "${value}". Available: ${CHOICES[key].join(", ")}`);
        process.exit(1);
      }
      choices[key] = value;
      consumed.add(i);
    }
  }
  if (preset !== null && !PRESETS[preset]) {
    console.error(`Unknown preset: "${preset}". Available: ${Object.keys(PRESETS).join(", ")}`);
    process.exit(1);
  }
  const command = args.find((a, i) => !a.startsWith("-") && !consumed.has(i)) ?? "install";
  return { choices, agents, preset, command, framework };
}

const args = process.argv.slice(2);
const isGlobal = args.includes("--global") || args.includes("-g");
const langIndex = args.findIndex((a) => a === "--lang" || a.startsWith("--lang="));
const lang = langIndex === -1 ? "en"
  : (args[langIndex].includes("=") ? args[langIndex].split("=")[1] : args[langIndex + 1] ?? "en").toLowerCase();
if (!["en", "id"].includes(lang)) {
  console.error(`Unknown language: "${lang}". Available: en, id`);
  process.exit(1);
}
const interactive = args.includes("--interactive") || args.includes("-i");
const { choices: flagChoices, agents, preset, command, framework: frameworkFlag } = parseArgs(args);

if (args.includes("--help") || args.includes("-h") || command === "help") {
  printHelp();
  process.exit(0);
}

if (!["install", "update", "doctor", "check", "export-profile", "import-profile"].includes(command)) {
  console.error(`Unknown command: ${command}\n`);
  printHelp();
  process.exit(1);
}

const projectDir = process.cwd();
const target = isGlobal ? join(homedir(), ".nyawit-skill") : join(projectDir, ".nyawit-skill");

if (command === "doctor") doctor(target, projectDir, isGlobal);
if (command === "export-profile") {
  const file = args.find((a, i) => !a.startsWith("-") && a !== command) ?? "nyawit-skill-profile.json";
  exportProfile(target, resolve(projectDir, file));
  process.exit(0);
}
if (command === "import-profile") {
  const file = args.find((a, i) => !a.startsWith("-") && a !== command);
  if (!file) { console.error("Usage: nyawit-skill import-profile <file.json>"); process.exit(1); }
  importProfile(target, resolve(projectDir, file));
  process.exit(0);
}
if (command === "check") {
  await checkUpdate(target);
  process.exit(0);
}

// Preset first, explicit flags override it.
let choices = { ...(preset ? PRESETS[preset] : {}), ...flagChoices };
if (preset) console.log(`Preset applied: ${preset} (override any value with its flag)`);
if (interactive) choices = await interactiveChoices(choices);

let framework = frameworkFlag ?? (preset ? PRESET_FRAMEWORK[preset] : undefined);
if (framework && framework !== "all" && !FRAMEWORKS[framework]) {
  console.error(`Unknown framework: "${framework}". Available: ${Object.keys(FRAMEWORKS).join(", ")}, all`);
  process.exit(1);
}
if (!framework && !isGlobal) {
  const detected = detectFramework(projectDir);
  if (detected.length === 1) {
    framework = detected[0];
    console.log(`Detected framework: ${framework}`);
  } else if (detected.length > 1) {
    framework = detected[0];
    console.log(`Detected frameworks: ${detected.join(", ")} — using ${framework}. Override with --framework <name> or --framework all.`);
  } else {
    framework = "all";
    console.log("No framework detected; installing all platform modules. Choose one with --framework <name>.");
  }
}
framework = framework ?? "all";
installSkill(target, lang, framework);
if (framework !== "all") choices.framework = framework;
ensureCustomDir(target);
ensureFeedbackFile(target);
writeConfig(target, choices);
if (!isGlobal) {
  linkAgentFile(projectDir, framework);
  if (agents.length > 0) generateAgentFiles(projectDir, agents);
}
console.log(`Nyawit Skill ${command === "update" ? "updated" : "installed"} ${isGlobal ? "globally " : ""}at ${target}`);
console.log(isGlobal
  ? "Point your AI agent at ~/.nyawit-skill/SKILL.md for Kotlin tasks."
  : "Agents opening this project will read .nyawit-skill/SKILL.md for Kotlin tasks.");
