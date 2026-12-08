#!/usr/bin/env node
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const checkOnly = process.argv.includes('--check');
const idPattern = /^[a-z0-9][a-z0-9_-]{0,62}$/;
const maxFileBytes = 1 << 20;
const maxTemplates = 200;

const ignoreDirs = new Set(['.git', '.github', 'scripts', 'node_modules']);

const entries = [];
for (const name of readdirSync(root).sort()) {
  if (ignoreDirs.has(name) || name.startsWith('.')) continue;
  const dir = join(root, name);
  if (!statSync(dir).isDirectory()) continue;
  if (!idPattern.test(name)) {
    throw new Error(`Invalid template folder name "${name}": must match ${idPattern}`);
  }
  const tplPath = join(dir, 'template.yaml');
  const composePath = join(dir, 'compose.yaml');
  const envPath = join(dir, '.env');

  const tplRaw = readFileSync(tplPath, 'utf8');
  const composeRaw = readFileSync(composePath, 'utf8');
  if (Buffer.byteLength(tplRaw) > maxFileBytes) throw new Error(`${name}/template.yaml exceeds 1 MiB`);
  if (Buffer.byteLength(composeRaw) > maxFileBytes) throw new Error(`${name}/compose.yaml exceeds 1 MiB`);

  const idMatch = tplRaw.match(/^id:\s*["']?([^\s"'#]+)["']?/m);
  if (!idMatch || idMatch[1] !== name) {
    throw new Error(`${name}/template.yaml: id must match folder name "${name}"`);
  }
  if (!/^name:\s*.+/m.test(tplRaw)) {
    throw new Error(`${name}/template.yaml: missing name`);
  }

  const files = {
    template: `${name}/template.yaml`,
    compose: `${name}/compose.yaml`,
  };
  try {
    const envRaw = readFileSync(envPath, 'utf8');
    if (Buffer.byteLength(envRaw) > maxFileBytes) throw new Error(`${name}/.env exceeds 1 MiB`);
    files.env = `${name}/.env`;
  } catch (err) {
    if (err?.code !== 'ENOENT') throw err;
  }

  entries.push({ id: name, files });
}

if (entries.length > maxTemplates) {
  throw new Error(`Too many templates (${entries.length} > ${maxTemplates})`);
}

const index = {
  format: 1,
  name: 'Moorage official templates',
  templates: entries,
};

// sets.json: groups of templates deployed in one go; the first member provides the network.
const sets = JSON.parse(readFileSync(join(root, 'sets.json'), 'utf8'));
for (const s of sets) {
  if (!idPattern.test(s.id) || !s.name || !(s.templates?.length >= 2)) throw new Error(`sets.json: bad set "${s.id}"`);
  for (const m of s.templates) {
    if (!entries.some((e) => e.id === m)) throw new Error(`sets.json: "${s.id}" lists unknown template "${m}"`);
  }
}
index.sets = sets;

const json = JSON.stringify(index, null, 2) + '\n';
const indexPath = join(root, 'index.json');

if (checkOnly) {
  let existing = '';
  try {
    existing = readFileSync(indexPath, 'utf8');
  } catch {
    throw new Error('index.json is missing; run node scripts/build-index.mjs');
  }
  if (existing !== json) {
    throw new Error('index.json is out of date; run node scripts/build-index.mjs');
  }
  console.log(`OK: ${entries.length} templates validated and index.json is up to date.`);
} else {
  writeFileSync(indexPath, json, 'utf8');
  console.log(`Wrote index.json with ${entries.length} templates.`);
}
