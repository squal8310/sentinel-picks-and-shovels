// Copia el HTML del renderer a dist/ — funciona en Windows, macOS y Linux
// (a diferencia de `cp`, que en Windows no existe).
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const destino = "dist/electron/renderer/index.html";
mkdirSync(dirname(destino), { recursive: true });
copyFileSync("electron/renderer/index.html", destino);
console.log(`HTML copiado a ${destino}`);

// El preload de Electron en ESM necesita extensión .mjs
copyFileSync("dist/electron/preload.js", "dist/electron/preload.mjs");
console.log("Preload copiado a dist/electron/preload.mjs");
