// Puente seguro entre la interfaz y el proceso principal (contextIsolation).

import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("sentinel", {
  watchlist: () => ipcRenderer.invoke("watchlist"),
  vigia: () => ipcRenderer.invoke("vigia"),
  analista: () => ipcRenderer.invoke("analista"),
  analistaLectura: () => ipcRenderer.invoke("analista:lectura"),
  simulador: () => ipcRenderer.invoke("simulador"),
  chat: (pregunta: string) => ipcRenderer.invoke("chat", pregunta),
  transcribir: (audioBase64: string) => ipcRenderer.invoke("transcribir", audioBase64),
  leerConfig: () => ipcRenderer.invoke("config:leer"),
  guardarConfig: (config: unknown) => ipcRenderer.invoke("config:guardar", config),
  alRecibirReporte: (callback: (reporte: unknown) => void) =>
    ipcRenderer.on("reporte-agente", (_evento, reporte) => callback(reporte)),
});
