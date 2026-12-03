// Skepworth's hand-in (Node 22, standard library only). The game is game/: plain static files a
// desktop browser plays offline (index.html, its ES modules, three.js and two fonts vendored under
// game/vendor). This program copies game/ and screenshots/ to /output and writes
// /output/dossier.json with make.fun's vendored library, so the judge sees the game as handed in.
//
// Play it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: 160 KiB of source text, four screenshots of at most 256 KiB, 993 files and 48 MiB in game/.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
}

// When buildDossier refuses, say which screenshot or file is over which cap before exiting 1.
function explain(err: Error): string {
  const lines = [`main.ts: no dossier.json written: ${err.message}`];
  const shots = join(out, 'screenshots');
  if (existsSync(shots)) {
    for (const name of readdirSync(shots).sort()) {
      const bytes = statSync(join(shots, name)).size;
      if (bytes > caps.screenshots!.max_bytes!) lines.push(`  screenshots/${name} is ${bytes} bytes (max ${caps.screenshots!.max_bytes})`);
    }
  }
  return lines.join('\n');
}

try {
  handIn();
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(explain(err));
  process.exitCode = 1;
}
