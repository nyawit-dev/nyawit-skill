#!/usr/bin/env node
// Nyawit Skill installer — runs on Node and Bun.
//
//   nyawit-skill                       install into the current project (./.nyawit-skill)
//   nyawit-skill --global              install globally (~/.nyawit-skill)
//   nyawit-skill --di koin --arch mvvm record your choices at every stage
//   nyawit-skill --set logging=timber  record any choice by config key
//   nyawit-skill update                update the project install
//   nyawit-skill --help
import { cpSync, existsSync, mkdirSync, readFileSync, appendFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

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

function printHelp() {
  const flagLines = Object.entries(FLAGS)
    .map(([flag, key]) => `  ${flag.padEnd(16)} ${key}: ${CHOICES[key].join(" | ")}`)
    .join("\n");
  console.log(`Nyawit Skill — a skill that helps cheap AI models produce professional Kotlin products.

Usage:
  nyawit-skill                 Install into the current project (./.nyawit-skill)
  nyawit-skill --global        Install globally (~/.nyawit-skill)
  nyawit-skill update          Update the project install
  nyawit-skill update --global Update the global install
  nyawit-skill --help          Show this help

Your choices at every stage (recorded in .nyawit-skill/config.md,
the AI must follow them or ask you first):
${flagLines}
  --set key=value   Any choice by config key, e.g. --set version-policy=conservative
                    Keys: ${Object.keys(CHOICES).join(", ")}

Examples with Bun / Node:
  bunx github:nyawit-dev/nyawit-skill --di koin --arch mvvm --logging kermit
  npx github:nyawit-dev/nyawit-skill --global --style ktlint`);
}

function installSkill(targetDir) {
  mkdirSync(targetDir, { recursive: true });
  for (const item of SKILL_FILES) {
    const src = join(packageRoot, item);
    if (!existsSync(src)) {
      console.error(`Skill file not found: ${item}`);
      process.exit(1);
    }
    cpSync(src, join(targetDir, item), { recursive: true, force: true });
  }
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

function parseArgs(args) {
  const choices = {};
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
  const command = args.find((a, i) => !a.startsWith("-") && !consumed.has(i)) ?? "install";
  return { choices, command };
}

const args = process.argv.slice(2);
const isGlobal = args.includes("--global") || args.includes("-g");
const { choices, command } = parseArgs(args);

if (args.includes("--help") || args.includes("-h") || command === "help") {
  printHelp();
  process.exit(0);
}

if (command !== "install" && command !== "update") {
  console.error(`Unknown command: ${command}\n`);
  printHelp();
  process.exit(1);
}

if (isGlobal) {
  const target = join(homedir(), ".nyawit-skill");
  installSkill(target);
  ensureCustomDir(target);
  writeConfig(target, choices);
  console.log(`Nyawit Skill installed globally at ${target}`);
  console.log("Point your AI agent at ~/.nyawit-skill/SKILL.md for Kotlin tasks.");
} else {
  const projectDir = process.cwd();
  const target = join(projectDir, ".nyawit-skill");
  installSkill(target);
  ensureCustomDir(target);
  writeConfig(target, choices);
  linkAgentFile(projectDir);
  console.log(`Nyawit Skill installed at ${target}`);
  console.log("Agents opening this project will read .nyawit-skill/SKILL.md for Kotlin tasks.");
}
