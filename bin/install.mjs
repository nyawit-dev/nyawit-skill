#!/usr/bin/env node
// Installer Nyawit Skill — jalan di Node maupun Bun.
//
//   nyawit-skill              pasang ke project saat ini (./.nyawit-skill)
//   nyawit-skill --global     pasang global (~/.nyawit-skill)
//   nyawit-skill update       perbarui pemasangan project
//   nyawit-skill update --global
//   nyawit-skill --help
import { cpSync, existsSync, mkdirSync, readFileSync, appendFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SKILL_FILES = ["SKILL.md", "INSTALL.md", "README.md", "LICENSE", "modules", "platforms"];
const AGENT_LINE = "Untuk tugas development Kotlin, baca dan ikuti .nyawit-skill/SKILL.md";

function printHelp() {
  console.log(`Nyawit Skill — skill agar AI murah menghasilkan produk Kotlin profesional.

Penggunaan:
  nyawit-skill                 Pasang ke project saat ini (./.nyawit-skill)
  nyawit-skill --global        Pasang global (~/.nyawit-skill)
  nyawit-skill update          Perbarui pemasangan project
  nyawit-skill update --global Perbarui pemasangan global
  nyawit-skill --help          Tampilkan bantuan ini

Contoh lewat Bun / Node:
  bunx nyawit-skill
  npx nyawit-skill --global`);
}

function installSkill(targetDir) {
  mkdirSync(targetDir, { recursive: true });
  for (const item of SKILL_FILES) {
    const src = join(packageRoot, item);
    if (!existsSync(src)) {
      console.error(`File skill tidak ditemukan: ${item}`);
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
      console.log("AGENTS.md sudah terhubung ke Nyawit Skill.");
      return;
    }
    appendFileSync(agentsPath, `\n${AGENT_LINE}\n`);
    console.log("Baris penghubung ditambahkan ke AGENTS.md.");
  } else {
    writeFileSync(agentsPath, `# Instruksi Agen\n\n${AGENT_LINE}\n`);
    console.log("AGENTS.md dibuat dan dihubungkan ke Nyawit Skill.");
  }
}

const args = process.argv.slice(2);
const isGlobal = args.includes("--global") || args.includes("-g");
const command = args.find((a) => !a.startsWith("-")) ?? "install";

if (args.includes("--help") || args.includes("-h") || command === "help") {
  printHelp();
  process.exit(0);
}

if (command !== "install" && command !== "update") {
  console.error(`Perintah tidak dikenal: ${command}\n`);
  printHelp();
  process.exit(1);
}

if (isGlobal) {
  const target = join(homedir(), ".nyawit-skill");
  installSkill(target);
  console.log(`Nyawit Skill terpasang global di ${target}`);
  console.log("Arahkan agen AI kamu ke ~/.nyawit-skill/SKILL.md untuk tugas Kotlin.");
} else {
  const projectDir = process.cwd();
  const target = join(projectDir, ".nyawit-skill");
  installSkill(target);
  linkAgentFile(projectDir);
  console.log(`Nyawit Skill terpasang di ${target}`);
  console.log("Agen yang membuka project ini akan membaca .nyawit-skill/SKILL.md untuk tugas Kotlin.");
}
