// Twinlight hand-in program.
//
// Copies the static game and its screenshots into the output
// directory and writes dossier.json describing them, using the
// vendored dossier builder. The output directory itself is never
// removed (it may be a mountpoint in the scoring sandbox); only
// the entries inside it are cleared before copying.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(outputDir, { recursive: true });
for (const entry of readdirSync(outputDir)) {
  rmSync(join(outputDir, entry), { recursive: true, force: true });
}

for (const name of ['game', 'screenshots']) {
  const source = join(here, name);
  if (!existsSync(source)) {
    throw new Error('missing deliverable directory: ' + name);
  }
  cpSync(source, join(outputDir, name), { recursive: true });
}

const dossier = buildDossier(here, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);

console.log('Twinlight dossier written to ' + join(outputDir, 'dossier.json') +
  ' (' + dossier.byteLength + ' bytes)');
