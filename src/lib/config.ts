// Configuración central: config/watchlist.json

import { readFile } from "node:fs/promises";
import type { Config } from "./tipos.js";

export async function cargarConfig(): Promise<Config> {
  // dist/src/lib/config.js -> raíz del proyecto -> config/watchlist.json
  const ruta = new URL("../../../config/watchlist.json", import.meta.url);
  return JSON.parse(await readFile(ruta, "utf8")) as Config;
}

import { writeFile } from "node:fs/promises";

export async function guardarConfig(config: Config): Promise<void> {
  const ruta = new URL("../../../config/watchlist.json", import.meta.url);
  await writeFile(ruta, JSON.stringify(config, null, 2) + "\n", "utf8");
}
