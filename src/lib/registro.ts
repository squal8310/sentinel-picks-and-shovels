// Registro de práctica (paper trading) y bitácora, guardados en data/*.json.
// Todo el dinero es ficticio. Ningún agente ejecuta operaciones reales.

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import type { RegistroPractica, SimulacionFuturos } from "./tipos.js";

// dist/src/lib/registro.js -> raíz del proyecto (3 niveles arriba de dist/src/lib)
const RAIZ = dirname(dirname(dirname(dirname(fileURLToPath(import.meta.url)))));

async function leerJSON<T>(ruta: string, defecto: T): Promise<T> {
  try {
    return JSON.parse(await readFile(`${RAIZ}/${ruta}`, "utf8")) as T;
  } catch {
    return defecto;
  }
}

async function guardarJSON(ruta: string, datos: unknown): Promise<void> {
  await mkdir(dirname(`${RAIZ}/${ruta}`), { recursive: true });
  await writeFile(`${RAIZ}/${ruta}`, JSON.stringify(datos, null, 2) + "\n", "utf8");
}

export const leerRegistro = (): Promise<RegistroPractica> =>
  leerJSON<RegistroPractica>("data/registro-practica.json", { capitalFicticioMXN: 50000, ideas: [] });
export const guardarRegistro = (r: RegistroPractica): Promise<void> =>
  guardarJSON("data/registro-practica.json", r);

export const leerSimulacion = (): Promise<SimulacionFuturos> =>
  leerJSON<SimulacionFuturos>("data/simulacion-futuros.json", { posiciones: [] });
export const guardarSimulacion = (s: SimulacionFuturos): Promise<void> =>
  guardarJSON("data/simulacion-futuros.json", s);

export async function anotarBitacora(linea: string): Promise<void> {
  const bitacora = await leerJSON<{ fecha: string; linea: string }[]>("data/bitacora.json", []);
  bitacora.push({ fecha: new Date().toISOString(), linea });
  await guardarJSON("data/bitacora.json", bitacora);
}
