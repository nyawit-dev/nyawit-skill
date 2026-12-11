#!/usr/bin/env node
// Checks whether the library versions named in modules/02-latest-docs.md
// are still current, by asking Maven Central for the latest stable release.
// Prints a report; exits 1 when something looks outdated so CI can open an issue.
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const module02 = readFileSync(join(root, "modules/02-latest-docs.md"), "utf8");

// Libraries tracked in module 02: display name -> Maven coordinates.
const LIBRARIES = [
  ["Kotlin", "org.jetbrains.kotlin:kotlin-stdlib"],
  ["Ktor", "io.ktor:ktor-server-core"],
  ["Koin", "io.insert-koin:koin-core"],
  ["Kermit", "co.touchlab:kermit"],
  ["Coroutines", "org.jetbrains.kotlinx:kotlinx-coroutines-core"],
  ["Serialization", "org.jetbrains.kotlinx:kotlinx-serialization-json"],
  ["SQLDelight", "app.cash.sqldelight:runtime"],
];

async function latestStable(coordinates) {
  const [group, artifact] = coordinates.split(":");
  const url = `https://search.maven.org/solrsearch/select?q=g:%22${group}%22+AND+a:%22${artifact}%22&core=gav&rows=20&wt=json`;
  const res = await fetch(url, { headers: { "User-Agent": "nyawit-skill-version-check" }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`Maven Central HTTP ${res.status} for ${coordinates}`);
  const docs = (await res.json()).response?.docs ?? [];
  const stable = docs
    .map((d) => d.v)
    .filter((v) => v && !/alpha|beta|rc|dev|snapshot|eap/i.test(v));
  return stable[0] ?? null;
}

const results = await Promise.all(LIBRARIES.map(async ([name, coordinates]) => {
  try {
    const latest = await latestStable(coordinates);
    if (!latest) return { name, line: `${name}: no stable version found on Maven Central`, outdated: false };
    const [major, minor] = latest.split(".");
    const mentioned = module02.includes(`${major}.${minor}`) || module02.includes(latest) || module02.includes(`${major}.x`);
    return {
      name,
      line: `${name}: latest stable ${latest} — ${mentioned ? "mentioned in module 02" : "NOT mentioned in module 02"}`,
      outdated: !mentioned,
    };
  } catch (err) {
    return { name, line: `${name}: check failed (${err.message})`, outdated: false };
  }
}));
for (const r of results) console.log(r.line);
const outdated = results.filter((r) => r.outdated).length;

if (outdated > 0) {
  console.log(`\n${outdated} librar${outdated === 1 ? "y" : "ies"} may be outdated in modules/02-latest-docs.md — please review.`);
  process.exit(1);
}
console.log("\nModule 02 versions look current.");
