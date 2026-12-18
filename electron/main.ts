// Proceso principal de Electron: TODO en una sola app.
// Al abrirla arrancan el dashboard, el chat, la configuración Y el
// orquestador con los horarios del Vigía y el Analista. Los reportes
// llegan al dashboard y como notificación de escritorio.
// Uso: npm run app

import { app, BrowserWindow, ipcMain, Notification } from "electron";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { turnoVigia } from "../src/agents/vigia.js";
import { turnoAnalista } from "../src/agents/analista.js";
import { turnoSimulador } from "../src/agents/simulador.js";
import { responderChat } from "../src/chat.js";
import { iniciarOrquestador, type ReporteAgente } from "../src/orquestador.js";
import { cargarConfig, guardarConfig } from "../src/lib/config.js";
import { obtenerWatchlist } from "../src/lib/precios.js";
import type { Config } from "../src/lib/tipos.js";

const aqui = dirname(fileURLToPath(import.meta.url));
let ventana: BrowserWindow | null = null;

function entregarReporte(reporte: ReporteAgente): void {
  ventana?.webContents.send("reporte-agente", reporte);
  if (Notification.isSupported()) {
    new Notification({
      title: `Sentinel · ${reporte.agente}`,
      body: reporte.texto.split("\n")[0],
    }).show();
  }
}

function crearVentana(): void {
  ventana = new BrowserWindow({
    width: 1180,
    height: 760,
    backgroundColor: "#0b0b0f",
    title: "Sentinel Picks & Shovels",
    webPreferences: {
      preload: join(aqui, "preload.mjs"),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  void ventana.loadFile(join(aqui, "renderer", "index.html"));
  ventana.on("closed", () => (ventana = null));
}

ipcMain.handle("watchlist", async () => {
  const config = await cargarConfig();
  return obtenerWatchlist(config.watchlist);
});
ipcMain.handle("vigia", async () => {
  const texto = (await turnoVigia()).texto;
  entregarReporte({ agente: "Vigía", texto, fecha: new Date().toISOString() });
  return texto;
});
ipcMain.handle("analista", async () => {
  const texto = await turnoAnalista();
  entregarReporte({ agente: "Analista", texto, fecha: new Date().toISOString() });
  return texto;
});
ipcMain.handle("simulador", async () => turnoSimulador());
ipcMain.handle("chat", async (_evento, pregunta: string) => responderChat(pregunta));
ipcMain.handle("config:leer", async () => cargarConfig());
ipcMain.handle("config:guardar", async (_evento, config: Config) => {
  await guardarConfig(config);
  return true;
});

void app.whenReady().then(() => {
  crearVentana();
  // El orquestador vive dentro de la app: Vigía lun–vie 17:05, Analista dom 18:51.
  iniciarOrquestador(entregarReporte);
});
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
