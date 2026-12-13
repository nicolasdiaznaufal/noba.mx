#!/usr/bin/env node
// Launch gate: fails while any placeholder or pre-launch setting remains.
// Usage: node scripts/launch-gate.mjs [--report]   (--report prints but exits 0, used in CI on branches)
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative, extname } from "node:path";
import { fileURLToPath } from "node:url";

const RULES = [
  [/\[\[PLACEHOLDER/, "unresolved [[PLACEHOLDER: ...]] text"],
  [/class="ph"/, 'placeholder marker class="ph"'],
  [/isPlaceholder:\s*true/, "config isPlaceholder is still true"],
  [/\bTODO\b/, "TODO left in code"],
  [/href="#"/, 'empty link href="#"'],
  [/REPLACE_WITH/, "unset REPLACE_WITH_* value"],
  [/example\.(com|org)/, "example.com address"],
  [/content="noindex|noindex,/, "noindex meta (flip before launch)"],
];
const TEXT = new Set([".html", ".js", ".css", ".txt", ".toml", ".json", ".xml", ".svg", ".webmanifest", ""]);

function* walk(dir) {
  if (!existsSync(dir)) return;
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    const s = statSync(p);
    if (s.isDirectory()) { if (n !== "vendor" && n !== "fonts") yield* walk(p); }
    else if (TEXT.has(extname(n))) yield p;
  }
}

export function scan(root) {
  const out = [];
  const files = [...walk(join(root, "public")), ...["wrangler.toml", "workers/notify/wrangler.toml"].map((f) => join(root, f)).filter(existsSync)];
  for (const f of files) {
    const text = readFileSync(f, "utf8");
    text.split("\n").forEach((line, i) => {
      for (const [re, why] of RULES) if (re.test(line)) out.push(`${relative(root, f)}:${i + 1}  ${why}`);
      if (f.endsWith("robots.txt") && /^\s*Disallow:\s*\/\s*$/.test(line)) out.push(`${relative(root, f)}:${i + 1}  robots.txt blocks all crawlers`);
    });
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const problems = scan(process.cwd());
  if (problems.length === 0) { console.log("Launch gate: PASS"); process.exit(0); }
  console.log(`Launch gate: BLOCKED (${problems.length} items)\n` + problems.join("\n"));
  process.exit(process.argv.includes("--report") ? 0 : 1);
}
