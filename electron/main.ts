// Proceso principal de Electron: ventana de escritorio de Sentinel Picks & Shovels.
// Menú lateral con Dashboard (tiempo real), Chat (con micrófono) y Configuración.
// Todo Node.js + TypeScript: la interfaz llama a los agentes por IPC.
// Uso: npm run app

import { app, BrowserWindow, ipcMain } from "electron";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { turnoVigia } from "../src/agents/vigia.js";
import { turnoAnalista } from "../src/agents/analista.js";
import { turnoSimulador } from "../src/agents/simulador.js";
import { responderChat } from "../src/chat.js";
import { cargarConfig, guardarConfig } from "../src/lib/config.js";
import { obtenerWatchlist } from "../src/lib/precios.js";
import type { Config } from "../src/lib/tipos.js";

const aqui = dirname(fileURLToPath(import.meta.url));

function crearVentana(): void {
  const ventana = new BrowserWindow({
    width: 1180,
    height: 760,
    backgroundColor: "#0b0b0f",
    title: "Sentinel Picks & Shovels",
    webPreferences: {
      preload: join(aqui, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  void ventana.loadFile(join(aqui, "renderer", "index.html"));
}

ipcMain.handle("watchlist", async () => {
  const config = await cargarConfig();
  return obtenerWatchlist(config.watchlist);
});
ipcMain.handle("vigia", async () => (await turnoVigia()).texto);
ipcMain.handle("analista", async () => turnoAnalista());
ipcMain.handle("simulador", async () => turnoSimulador());
ipcMain.handle("chat", async (_evento, pregunta: string) => responderChat(pregunta));
ipcMain.handle("config:leer", async () => cargarConfig());
ipcMain.handle("config:guardar", async (_evento, config: Config) => {
  await guardarConfig(config);
  return true;
});

void app.whenReady().then(crearVentana);
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
