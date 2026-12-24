// Lentera Archipelago hand-in program (Node 22, standard library only).
// Copies the static game under game/ and the screenshots under screenshots/ to the
// output directory (/output in the grader, MAKEFUN_OUTPUT_DIR locally) and writes
// dossier.json with the kit's vendored buildDossier, byte for byte as the gate rebuilds it.
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, type DossierCaps } from "./vendor/makefun-game.ts";

const root = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(out, { recursive: true });
cpSync(join(root, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(root, "screenshots"))) {
  cpSync(join(root, "screenshots"), join(out, "screenshots"), { recursive: true });
}

// The scorer's caps: 160 KiB of dossier text, at most 4 screenshots of 256 KiB,
// game/ within 993 entries / 48 MiB, paths within 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
  console.log("dossier.json written to " + out);
} catch (err) {
  console.error("main.ts: no dossier.json written: " + (err instanceof Error ? err.message : String(err)));
  process.exitCode = 1;
}
