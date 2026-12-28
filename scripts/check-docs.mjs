#!/usr/bin/env node
/**
 * Small documentation sanity check used before every docs commit.
 * - every local Markdown link resolves to a file in the repository
 * - code fences are balanced
 * - placeholder markers and accidental credential-shaped strings are rejected
 * - the research evidence file, when present, is valid JSON
 *
 * Usage: node scripts/check-docs.mjs
 */

import { readdir, readFile, stat } from 'node:fs/promises';
import { dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MARKDOWN_EXT = new Set(['.md', '.mdx']);
const PLACEHOLDER_PATTERN = /\b(TODO|TBD|FIXME)\b|lorem ipsum/i;
const SECRET_PATTERN = /\b(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9]{20,})\b/;

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (entry.name === '.git' || entry.name === 'node_modules' || entry.name === 'dist') continue;
    const full = resolve(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full)));
    else files.push(full);
  }
  return files;
}

function stripFencedCode(markdown) {
  return markdown.replace(/^```[\s\S]*?^```/gm, '');
}

async function exists(filePath) {
  try {
    await stat(filePath);
    return true;
  } catch {
    return false;
  }
}

function lineOf(text, index) {
  return text.slice(0, index).split('\n').length;
}

async function main() {
  const allFiles = await walk(ROOT);
  const markdownFiles = allFiles.filter((file) => MARKDOWN_EXT.has(extname(file).toLowerCase()));
  const errors = [];
  let localLinks = 0;
  let externalLinks = 0;

  for (const file of markdownFiles) {
    const relativeFile = file.slice(ROOT.length + 1).replaceAll('\\', '/');
    const text = await readFile(file, 'utf8');

    const fenceCount = (text.match(/^```/gm) ?? []).length;
    if (fenceCount % 2 !== 0) errors.push(`${relativeFile}: unbalanced code fences`);

    const prose = stripFencedCode(text);
    for (const match of prose.matchAll(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
      const target = match[2].trim();
      if (/^(https?:|mailto:|tel:)/i.test(target)) {
        externalLinks += 1;
        continue;
      }
      if (target.startsWith('#')) continue;
      localLinks += 1;
      const clean = decodeURIComponent(target.split('#')[0]);
      if (!clean) continue;
      const resolved = clean.startsWith('/') ? resolve(ROOT, clean.slice(1)) : resolve(dirname(file), clean);
      if (!(await exists(resolved))) {
        errors.push(`${relativeFile}:${lineOf(text, match.index)} broken local link -> ${target}`);
      }
    }

    const placeholder = prose.match(PLACEHOLDER_PATTERN);
    if (placeholder) {
      errors.push(
        `${relativeFile}:${lineOf(text, placeholder.index)} placeholder marker "${placeholder[0]}"`,
      );
    }
    const secret = text.match(SECRET_PATTERN);
    if (secret) errors.push(`${relativeFile}: credential-shaped string detected`);
  }

  const evidencePath = resolve(ROOT, 'docs/research/evidence/api-probe-latest.json');
  if (await exists(evidencePath)) {
    try {
      const evidence = JSON.parse(await readFile(evidencePath, 'utf8'));
      if (!Array.isArray(evidence.probes) || typeof evidence.summary?.passed !== 'number') {
        errors.push('api-probe-latest.json: unexpected evidence shape');
      }
    } catch (error) {
      errors.push(`api-probe-latest.json: invalid JSON (${error.message})`);
    }
  }

  console.log(
    `Checked ${markdownFiles.length} Markdown files, ${localLinks} local links, ${externalLinks} external links.`,
  );
  if (errors.length > 0) {
    console.error(`FAILED with ${errors.length} issue(s):`);
    for (const error of errors) console.error(` - ${error}`);
    process.exitCode = 1;
  } else {
    console.log('Docs check passed.');
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
