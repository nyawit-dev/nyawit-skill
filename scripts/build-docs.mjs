#!/usr/bin/env node
// Builds a small static documentation site from the skill's Markdown.
// Output: site/ (index + one page per module/platform). No dependencies.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "site");
mkdirSync(join(out, "modules"), { recursive: true });
mkdirSync(join(out, "platforms"), { recursive: true });

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const inline = (s) => esc(s)
  .replace(/`([^`]+)`/g, "<code>$1</code>")
  .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (m, text, href) => {
    const target = href.endsWith(".md") ? href.replace(/\.md$/, ".html") : href;
    return `<a href="${target}">${text}</a>`;
  });

function mdToHtml(md) {
  const lines = md.replace(/^---[\s\S]*?---\n/, "").split("\n");
  const html = [];
  let inCode = false, inList = false, inTable = false;
  const closeList = () => { if (inList) { html.push("</ul>"); inList = false; } };
  const closeTable = () => { if (inTable) { html.push("</tbody></table>"); inTable = false; } };
  for (const line of lines) {
    if (line.startsWith("```")) {
      closeList(); closeTable();
      html.push(inCode ? "</code></pre>" : "<pre><code>");
      inCode = !inCode;
      continue;
    }
    if (inCode) { html.push(esc(line)); continue; }
    const heading = line.match(/^(#{1,4})\s+(.*)/);
    if (heading) {
      closeList(); closeTable();
      const level = heading[1].length;
      html.push(`<h${level}>${inline(heading[2])}</h${level}>`);
      continue;
    }
    if (/^\|.*\|$/.test(line.trim())) {
      closeList();
      const cells = line.trim().slice(1, -1).split("|").map((c) => c.trim());
      if (cells.every((c) => /^-+$/.test(c))) continue;
      if (!inTable) { html.push("<table><tbody>"); inTable = true; }
      html.push("<tr>" + cells.map((c) => `<td>${inline(c)}</td>`).join("") + "</tr>");
      continue;
    }
    closeTable();
    const item = line.match(/^\s*[-*]\s+(.*)/) || line.match(/^\s*\d+\.\s+(.*)/);
    if (item) {
      if (!inList) { html.push("<ul>"); inList = true; }
      const checkbox = item[1].replace(/^\[ \]\s*/, "☐ ").replace(/^\[x\]\s*/i, "☑ ");
      html.push(`<li>${inline(checkbox)}</li>`);
      continue;
    }
    closeList();
    if (line.trim()) html.push(`<p>${inline(line.trim())}</p>`);
  }
  closeList(); closeTable();
  if (inCode) html.push("</code></pre>");
  return html.join("\n");
}

const modules = readdirSync(join(root, "modules")).filter((f) => f.endsWith(".md")).sort();
const platforms = readdirSync(join(root, "platforms")).filter((f) => f.endsWith(".md")).sort();
const nav = [
  `<a href="index.html">Home</a>`,
  ...modules.map((f) => `<a href="modules/${f.replace(".md", ".html")}">${f.replace(".md", "")}</a>`),
  ...platforms.map((f) => `<a href="platforms/${f.replace(".md", ".html")}">${f.replace(".md", "")}</a>`),
].join("\n");

function page(title, body, depth = 0) {
  const prefix = depth === 0 ? "" : "../";
  const navHtml = nav.replaceAll('href="', `href="${prefix}`);
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} — Nyawit Skill</title>
<style>
body{font-family:system-ui,sans-serif;margin:0;display:flex;color:#1a1a1a;background:#fdfdf8}
nav{width:240px;flex:none;padding:1rem;background:#0f2a1c;min-height:100vh}
nav a{display:block;color:#d8e8d8;text-decoration:none;padding:.25rem 0;font-size:.9rem}
nav a:hover{color:#fff}
main{max-width:820px;padding:2rem;line-height:1.6}
code{background:#eee;padding:.1em .3em;border-radius:4px}
pre{background:#14231a;color:#e6f2e6;padding:1rem;overflow-x:auto;border-radius:8px}
pre code{background:none}
table{border-collapse:collapse}td{border:1px solid #ccc;padding:.4rem .6rem}
@media(max-width:700px){body{flex-direction:column}nav{width:auto;min-height:0}}
</style></head><body>
<nav>${navHtml}</nav>
<main>${body}</main>
</body></html>`;
}

writeFileSync(join(out, "index.html"), page("Nyawit Skill", mdToHtml(readFileSync(join(root, "README.md"), "utf8"))));
for (const f of modules) {
  writeFileSync(join(out, "modules", f.replace(".md", ".html")),
    page(f.replace(".md", ""), mdToHtml(readFileSync(join(root, "modules", f), "utf8")), 1));
}
for (const f of platforms) {
  writeFileSync(join(out, "platforms", f.replace(".md", ".html")),
    page(f.replace(".md", ""), mdToHtml(readFileSync(join(root, "platforms", f), "utf8")), 1));
}
console.log(`Docs site built: index + ${modules.length} modules + ${platforms.length} platforms -> site/`);
