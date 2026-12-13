// Senja di Danau — program penyerahan entri make.fun (Node 22, pustaka standar).
//
// Permainan mancingnya hidup di game/ sebagai berkas statis murni: index.html
// plus modul ES, tanpa library, tanpa permintaan jaringan, jalan offline di
// Chrome desktop. Program ini menyerahkan permainan itu apa adanya: menyalin
// game/ dan screenshots/ ke /output, lalu menulis /output/dossier.json dengan
// buildDossier dari vendor/makefun-game.ts (salinan kit, tidak diubah) —
// ringkasan yang dibaca juri: screenshot dan garis besar sumber permainan.
//
// Di luar grader, MAKEFUN_OUTPUT_DIR menggantikan /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Main lokal: node serve.ts lalu buka http://localhost:8080

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Batas scorer bounty best-fishing-game: teks dossier 160 KiB, 4 screenshot
// masing-masing <= 256 KiB, game/ <= 993 entri dan 48 MiB.
const caps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1_000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const dossier = buildDossier(here, caps);
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`Senja di Danau: game/ + screenshots/ -> ${out}, dossier.json ${dossier.length} byte`);
