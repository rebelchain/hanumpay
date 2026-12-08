#!/usr/bin/env node
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const errors = [];

// 1. Check tracked files for forbidden secrets or agent config files
let trackedFiles = [];
try {
  trackedFiles = execSync("git ls-files", { cwd: ROOT, encoding: "utf8" })
    .split("\n")
    .map((f) => f.trim())
    .filter(Boolean);
} catch {
  errors.push("Failed to list git tracked files.");
}

const FORBIDDEN_FILES = new Set([
  ".env",
  ".env.local",
  ".env.production",
  "CLAUDE.md",
  "AGENTS.md",
  "GEMINI.md",
  "metadata.json",
  "RESEARCH.md",
]);

for (const file of trackedFiles) {
  const base = path.basename(file);
  if (FORBIDDEN_FILES.has(base)) {
    errors.push(`Forbidden tracked file: ${file}`);
  }
}

// 2. Check Auditor Suite docs for em dashes, unresolved placeholders, and broken local links
const DOC_FILES = [
  "README.md",
  "PROOF.md",
  "LIMITS.md",
  "THREAT_MODEL.md",
  "AI_USAGE.md",
  "DESIGN.md",
  "docs/README.md",
  "docs/architecture.md",
  "docs/contracts-spec.md",
  "docs/risk-and-economics.md",
  "docs/deployment-guide.md",
  "docs/problem-evidence.md",
  "docs/QA.md",
];

const blueprintsPath = path.join(ROOT, "lib/hanumpay-blueprints.ts");
if (fs.existsSync(blueprintsPath)) {
  const bpText = fs.readFileSync(blueprintsPath, "utf8");
  if (/CLAUDE\.md/i.test(bpText)) {
    errors.push("CLAUDE.md reference found inside lib/hanumpay-blueprints.ts");
  }
}

const PLACEHOLDER_PATTERNS = [
  /<PASTE_[A-Z0-9_]+>/,
  /TODO_FILL/,
  /INSERT_[A-Z_]+_HERE/,
];

for (const rel of DOC_FILES) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) continue;
  const content = fs.readFileSync(full, "utf8");

  if (content.includes("\u2014")) {
    errors.push(
      `Em dash (—) found in ${rel}. Use commas, parentheses, or hyphens instead.`,
    );
  }

  for (const pat of PLACEHOLDER_PATTERNS) {
    if (pat.test(content)) {
      errors.push(`Unresolved placeholder matching ${pat} found in ${rel}.`);
    }
  }
}

// 3. Check relative markdown links in README.md resolve to existing files
const readmePath = path.join(ROOT, "README.md");
if (fs.existsSync(readmePath)) {
  const readme = fs.readFileSync(readmePath, "utf8");
  const linkRegex = /\[[^\]]+\]\(([^)]+)\)/g;
  let match;
  while ((match = linkRegex.exec(readme)) !== null) {
    const href = match[1].trim().replace(/^<|>$/g, "");
    if (
      href.startsWith("http://") ||
      href.startsWith("https://") ||
      href.startsWith("#") ||
      href.startsWith("mailto:")
    ) {
      continue;
    }
    const cleanHref = href.split("#")[0];
    if (!cleanHref) continue;
    const target = path.resolve(ROOT, cleanHref);
    if (!fs.existsSync(target)) {
      errors.push(`Broken local link in README.md: ${href}`);
    }
  }
}

// 4. Scan tracked code/env files for accidentally committed real private keys
const SECRET_REGEX =
  /(?:DEPLOYER_PRIVATE_KEY|RELAYER_PRIVATE_KEY|AGENT_PRIVATE_KEY)\s*=\s*["']?0x[0-9a-fA-F]{64}["']?/;
for (const file of trackedFiles) {
  if (file.endsWith(".png") || file.endsWith(".jpg") || file.endsWith(".lock"))
    continue;
  const full = path.join(ROOT, file);
  if (!fs.existsSync(full)) continue;
  const text = fs.readFileSync(full, "utf8");
  if (SECRET_REGEX.test(text)) {
    errors.push(`Potential committed private key detected in ${file}`);
  }
}

if (errors.length > 0) {
  console.error("HYGIENE CHECK FAILED:");
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(
  `HYGIENE CHECK PASSED (${DOC_FILES.length} doc rules + ${trackedFiles.length} tracked files scanned)`,
);
