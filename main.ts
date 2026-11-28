// Wattle on the Run — the hand-in program for make.fun's turkey-run-game-01 (Node 22, standard
// library only). The game itself is the static site in game/ beside this file; this program's one
// job is to hand it in: copy game/ and screenshots/ into the output directory and write the
// dossier the judge reads, using the kit's vendored library so the bytes match what the gate
// rebuilds and compares.
//
// In the grader the output directory is /output; anywhere else, MAKEFUN_OUTPUT_DIR names it:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's caps, passed to the dossier builder so an entry the scorer would refuse is refused
// here first: at most 4 screenshots of 256 KiB, at most 993 files and 48 MiB under game/, no
// path under game/ longer than 1000 bytes, and the dossier text capped at 160 KiB.
const GATE_LIMITS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}
writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, GATE_LIMITS));
