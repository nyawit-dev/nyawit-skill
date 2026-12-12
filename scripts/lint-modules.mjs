#!/usr/bin/env node
// Module linter: keeps every module consistent and the installer in sync.
// Checks: required sections, User choice + Ask before adding, config keys
// mentioned in modules exist in the installer, internal links resolve.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const installer = readFileSync(join(root, "bin/install.mjs"), "utf8");
const knownKeys = new Set([...installer.matchAll(/"([a-z][a-z-]+)":\s*\[/g)].map((m) => m[1]));
// Extra keys modules may record without an installer flag.
for (const key of ["ci-provider", "signing-owner", "shared-ui", "wear-mode", "web-target",
  "spring-web", "cli-framework", "publishing", "auth", "locales", "api-base-url",
  "package-name", "min-sdk", "image-loading"]) knownKeys.add(key);

let problems = 0;
const fail = (file, msg) => { console.log(`FAIL ${file}: ${msg}`); problems++; };

const files = [
  ...readdirSync(join(root, "modules")).filter((f) => f.endsWith(".md")).map((f) => `modules/${f}`),
  ...readdirSync(join(root, "platforms")).filter((f) => f.endsWith(".md")).map((f) => `platforms/${f}`),
];

for (const rel of files) {
  const text = readFileSync(join(root, rel), "utf8");
  for (const heading of ["## Rules", "### User choice", "### Ask before adding", "## Examples", "## Checklist"]) {
    if (!text.includes(heading)) fail(rel, `missing "${heading}"`);
  }
  if (!text.includes(".nyawit-skill/config.md")) fail(rel, "does not reference .nyawit-skill/config.md");
  if (!text.includes(".nyawit-skill/custom/")) fail(rel, "does not reference .nyawit-skill/custom/");
  if (/TODO\(\)|FIXME|Lorem ipsum/.test(text)) fail(rel, "contains placeholder markers");
  // Config keys used in the module must be known to the installer or the allowlist.
  for (const m of text.matchAll(/`([a-z][a-z-]+):\s*[a-z0-9| -]+`/g)) {
    if (!knownKeys.has(m[1])) fail(rel, `unknown config key "${m[1]}"`);
  }
  // Internal markdown links must resolve.
  for (const m of text.matchAll(/\]\(([^)]+\.md)\)/g)) {
    const target = resolve(dirname(join(root, rel)), m[1]);
    if (!existsSync(target)) fail(rel, `broken link ${m[1]}`);
  }
}

// SKILL.md router must mention every module and platform file.
const skill = readFileSync(join(root, "SKILL.md"), "utf8");
for (const rel of files) {
  if (!skill.includes(rel)) fail("SKILL.md", `router does not mention ${rel}`);
}

console.log(problems === 0
  ? `Module lint clean: ${files.length} modules/platforms consistent.`
  : `${problems} problem(s) found.`);
process.exit(problems === 0 ? 0 : 1);
