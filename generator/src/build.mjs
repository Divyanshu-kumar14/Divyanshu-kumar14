// Usage (from generator/):
//   node src/build.mjs static                 -> ../assets/*.svg
//   node src/build.mjs signal                 -> light and dark signal SVGs in $OUT_DIR (default ../dist)
//   node src/build.mjs signal --data f.json   -> render from saved data, no API call
//   node src/build.mjs signal --save f.json   -> also save the fetched data

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as content from './content.mjs';
import { footerCard, linkButton } from './cards/small.mjs';
import { signalCard } from './cards/signal.mjs';
import { fetchProfile } from './data/github.mjs';
import { C, DARK } from './theme.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '../..');
const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};

function write(file, svg) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${svg}\n`);
  console.log(`${path.relative(repoRoot, file).padEnd(36)} ${(Buffer.byteLength(svg) / 1024).toFixed(1).padStart(6)} KB`);
}

function buildStatic() {
  for (const [directory, palette] of [['assets', C], ['assets/dark', DARK]]) {
    const out = path.join(repoRoot, directory);
    write(path.join(out, 'footer.svg'), footerCard(content.footer, palette));
    for (const l of content.links) write(path.join(out, 'links', `${l.id}.svg`), linkButton(l, palette));
  }
  stampReadme();
}

// Browsers and GitHub cache images by URL, so an edited card can keep showing
// the old version. Adding a content hash to each asset URL gives every change
// a new URL.
function stampReadme() {
  const file = path.join(repoRoot, 'README.md');
  const before = fs.readFileSync(file, 'utf8');
  const after = before.replace(/(src|srcset)="((?:https:\/\/raw\.githubusercontent\.com\/[^/]+\/[^/]+\/main\/)?)(assets\/[^"?]+\.svg)(\?v=[0-9a-f]+)?"/g, (m, attribute, prefix, asset) => {
    const svg = fs.readFileSync(path.join(repoRoot, asset));
    return `${attribute}="${prefix}${asset}?v=${createHash('sha256').update(svg).digest('hex').slice(0, 8)}"`;
  });
  if (after !== before) {
    fs.writeFileSync(file, after);
    console.log('README.md                            asset URLs updated');
  }
}

async function buildSignal() {
  const dataFile = flag('--data');
  const data = dataFile
    ? { ...JSON.parse(fs.readFileSync(dataFile, 'utf8')), generatedAt: new Date().toISOString() }
    : await fetchProfile(process.env.PROFILE_USER || content.owner, process.env.GITHUB_TOKEN || process.env.GH_TOKEN, {
      ignoredLanguages: content.ignoredLanguages,
    });
  const save = flag('--save');
  if (save) fs.writeFileSync(save, JSON.stringify(data, null, 2));
  const outDir = path.resolve(process.env.OUT_DIR || path.join(repoRoot, 'dist'));
  write(path.join(outDir, 'signal.svg'), signalCard(data));
  write(path.join(outDir, 'signal-dark.svg'), signalCard(data, DARK));
}

const targets = args.filter((a) => !a.startsWith('--') && !args[args.indexOf(a) - 1]?.startsWith('--'));
if (!targets.length) targets.push('static');
for (const t of targets) {
  if (t === 'static') buildStatic();
  else if (t === 'signal') await buildSignal();
  else throw new Error(`Unknown target "${t}"`);
}
