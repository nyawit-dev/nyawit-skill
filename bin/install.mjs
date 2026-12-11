#!/usr/bin/env node
// Nyawit Skill installer — runs on Node and Bun.
//
//   nyawit-skill              install into the current project (./.nyawit-skill)
//   nyawit-skill --global     install globally (~/.nyawit-skill)
//   nyawit-skill --di koin    record DI choice (koin|hilt|manual|kodein)
//   nyawit-skill update       update the project install
//   nyawit-skill update --global
//   nyawit-skill --help
import { cpSync, existsSync, mkdirSync, readFileSync, appendFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SKILL_FILES = ["SKILL.md", "INSTALL.md", "README.md", "LICENSE", "modules", "platforms"];
const AGENT_LINE = "For Kotlin development tasks, read and follow .nyawit-skill/SKILL.md";

function printHelp() {
  console.log(`Nyawit Skill — a skill that helps cheap AI models produce professional Kotlin products.

Usage:
  nyawit-skill                 Install into the current project (./.nyawit-skill)
  nyawit-skill --global        Install globally (~/.nyawit-skill)
  nyawit-skill --di <choice>   Record your dependency injection choice:
                               koin | hilt | manual | kodein
  nyawit-skill update          Update the project install
  nyawit-skill update --global Update the global install
  nyawit-skill --help          Show this help

Examples with Bun / Node:
  bunx nyawit-skill --di koin
  npx nyawit-skill --global`);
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

const DI_CHOICES = ["koin", "hilt", "manual", "kodein"];

function writeConfig(targetDir, diChoice) {
  if (!diChoice) return;
  const configPath = join(targetDir, "config.md");
  const lines = existsSync(configPath)
    ? readFileSync(configPath, "utf8").split("\n").filter((l) => !l.startsWith("dependency-injection:"))
    : ["# Nyawit Skill Configuration", "", "User choices the AI must follow:", ""];
  lines.push(`dependency-injection: ${diChoice}`, "");
  writeFileSync(configPath, lines.join("\n"));
  console.log(`Dependency injection choice recorded: ${diChoice} (${configPath})`);
}

const args = process.argv.slice(2);
const isGlobal = args.includes("--global") || args.includes("-g");
const diIndex = args.findIndex((a) => a === "--di" || a.startsWith("--di="));
let diChoice = null;
if (diIndex !== -1) {
  diChoice = (args[diIndex].includes("=") ? args[diIndex].split("=")[1] : args[diIndex + 1] ?? "").toLowerCase();
  if (!DI_CHOICES.includes(diChoice)) {
    console.error(`Unknown DI choice: "${diChoice}". Available choices: ${DI_CHOICES.join(", ")}`);
    process.exit(1);
  }
}
const command = args.find((a, i) => !a.startsWith("-") && (diIndex === -1 || i !== diIndex + 1)) ?? "install";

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
  writeConfig(target, diChoice);
  console.log(`Nyawit Skill installed globally at ${target}`);
  console.log("Point your AI agent at ~/.nyawit-skill/SKILL.md for Kotlin tasks.");
} else {
  const projectDir = process.cwd();
  const target = join(projectDir, ".nyawit-skill");
  installSkill(target);
  writeConfig(target, diChoice);
  linkAgentFile(projectDir);
  console.log(`Nyawit Skill installed at ${target}`);
  console.log("Agents opening this project will read .nyawit-skill/SKILL.md for Kotlin tasks.");
}
