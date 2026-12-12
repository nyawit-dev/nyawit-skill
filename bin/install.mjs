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
import { cpSync, existsSync, mkdirSync, readFileSync, appendFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline/promises";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SKILL_FILES = ["SKILL.md", "INSTALL.md", "README.md", "LICENSE", "modules", "platforms"];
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

function installSkill(targetDir, lang = "en") {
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

function linkAgentFile(projectDir) {
  const agentsPath = join(projectDir, "AGENTS.md");
  if (existsSync(agentsPath)) {
    const current = readFileSync(agentsPath, "utf8");
    if (current.includes(".nyawit-skill/SKILL.md")) {
      console.log("AGENTS.md is already linked to Nyawit Skill.");
      return;
    }
    appendFileSync(agentsPath, `\n${AGENT_LINE}\n`);
    console.log("Linking line added to AGENTS.md.");
  } else {
    writeFileSync(agentsPath, `# Agent Instructions\n\n${AGENT_LINE}\n`);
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
  return { choices, agents, preset, command };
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
const { choices: flagChoices, agents, preset, command } = parseArgs(args);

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

installSkill(target, lang);
ensureCustomDir(target);
ensureFeedbackFile(target);
writeConfig(target, choices);
if (!isGlobal) {
  linkAgentFile(projectDir);
  if (agents.length > 0) generateAgentFiles(projectDir, agents);
}
console.log(`Nyawit Skill ${command === "update" ? "updated" : "installed"} ${isGlobal ? "globally " : ""}at ${target}`);
console.log(isGlobal
  ? "Point your AI agent at ~/.nyawit-skill/SKILL.md for Kotlin tasks."
  : "Agents opening this project will read .nyawit-skill/SKILL.md for Kotlin tasks.");
