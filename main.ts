// Kickoff Court — hand-in.
//
// The game is this repository's game/ folder: plain static files a desktop browser loads offline
// (game/index.html and its ES modules, no library, no network request). This program is the
// entrypoint the grader runs: it copies game/ and screenshots/ out to the output directory and
// writes dossier.json, the summary the judge reads, by calling the kit's buildDossier from
// vendor/makefun-game.ts — the library the scorer uses, unchanged.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps, quoted so a local run refuses the same way the grader does before it ever
// looks at the entry: game/ at most 993 entries and 48 MiB, no path over 1000 bytes, index.html at
// most 100 KiB, and 3 or 4 screenshots of at most 256 KiB each.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: Math.min(DOSSIER_MAX_IMAGES, 4), max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: GAME_PATH_MAX_BYTES,
  index_html_max_bytes: INDEX_HTML_MAX_BYTES,
};

function countFiles(dir) {
  let n = 0;
  let bytes = 0;
  const walk = (path) => {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      const full = join(path, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) {
        n += 1;
        bytes += statSync(full).size;
      }
    }
  };
  walk(dir);
  return { n, bytes };
}

function main() {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }

  const game = countFiles(join(here, 'game'));
  const shots = existsSync(join(here, 'screenshots')) ? readdirSync(join(here, 'screenshots')).filter((f) => /\.(png|jpe?g)$/i.test(f)).sort() : [];
  process.stdout.write(`game/: ${game.n} files, ${game.bytes} bytes\nscreenshots/: ${shots.length} (${shots.join(', ') || 'none'})\n`);

  try {
    const dossier = buildDossier(out, caps);
    writeFileSync(join(out, 'dossier.json'), dossier);
    process.stdout.write(`dossier.json: ${Buffer.byteLength(dossier)} bytes\n`);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    process.stderr.write(`main.ts: no dossier.json written: ${err.message}\n`);
    process.exitCode = 1;
  }
}

main();