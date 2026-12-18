// Puente seguro entre la interfaz y el proceso principal (contextIsolation).

import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("sentinel", {
  watchlist: () => ipcRenderer.invoke("watchlist"),
  vigia: () => ipcRenderer.invoke("vigia"),
  analista: () => ipcRenderer.invoke("analista"),
  simulador: () => ipcRenderer.invoke("simulador"),
  chat: (pregunta: string) => ipcRenderer.invoke("chat", pregunta),
  leerConfig: () => ipcRenderer.invoke("config:leer"),
  guardarConfig: (config: unknown) => ipcRenderer.invoke("config:guardar", config),
});
