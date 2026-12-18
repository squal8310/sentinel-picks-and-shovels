// Lógica de la interfaz: menú lateral, dashboard en tiempo real (refresco
// cada 60 s), chat con micrófono (Web Speech API) y configuración.

interface ResultadoWatchlist {
  simbolo: string;
  nombre: string;
  precio?: number;
  fechaCierre?: string;
  cambioDiaPorcentaje?: number;
  cambioSemanaPorcentaje?: number;
  error?: string;
}

interface Config {
  watchlist: { simbolo: string; nombre: string }[];
  umbralAlertaPorcentaje: number;
  [clave: string]: unknown;
}

declare global {
  interface Window {
    sentinel: {
      watchlist: () => Promise<ResultadoWatchlist[]>;
      vigia: () => Promise<string>;
      analista: () => Promise<string>;
      simulador: () => Promise<string>;
      chat: (pregunta: string) => Promise<string>;
      leerConfig: () => Promise<Config>;
      guardarConfig: (config: Config) => Promise<boolean>;
      alRecibirReporte: (callback: (reporte: { agente: string; texto: string; fecha: string }) => void) => void;
    };
    webkitSpeechRecognition?: new () => any;
    SpeechRecognition?: new () => any;
  }
}

const $ = (id: string): HTMLElement => document.getElementById(id)!;
const pct = (n?: number): string => (n === undefined ? "—" : `${n >= 0 ? "+" : ""}${n.toFixed(2)}%`);
const clase = (n?: number): string => (n === undefined ? "" : n >= 0 ? "sube" : "baja");

// ---------- Menú lateral ----------
document.querySelectorAll<HTMLButtonElement>("nav button[data-vista]").forEach((boton) => {
  boton.addEventListener("click", () => {
    document.querySelectorAll("nav button").forEach((b) => b.classList.remove("activo"));
    boton.classList.add("activo");
    document.querySelectorAll(".vista").forEach((v) => v.classList.remove("activa"));
    $(`vista-${boton.dataset.vista}`).classList.add("activa");
  });
});

// ---------- Dashboard en tiempo real ----------
async function cargarDashboard(): Promise<void> {
  try {
    const resultados = await window.sentinel.watchlist();
    $("tabla").innerHTML = resultados
      .map((r) =>
        r.error
          ? `<tr><td>${r.nombre} (${r.simbolo})</td><td colspan="4">sin datos</td></tr>`
          : `<tr><td>${r.nombre} (${r.simbolo})</td><td>$${r.precio!.toFixed(2)}</td>` +
            `<td class="${clase(r.cambioDiaPorcentaje)}">${pct(r.cambioDiaPorcentaje)}</td>` +
            `<td class="${clase(r.cambioSemanaPorcentaje)}">${pct(r.cambioSemanaPorcentaje)}</td>` +
            `<td>${r.fechaCierre}</td></tr>`
      )
      .join("");
    const alertas = resultados.filter(
      (r) => !r.error && Math.abs(r.cambioDiaPorcentaje!) >= 3
    ).length;
    $("tarjeta-vigia").textContent =
      alertas > 0 ? `⚠️ ${alertas} empresa(s) se movieron ±3% o más` : "Día tranquilo, sin alertas";
    $("dash-estado").textContent =
      `Actualizado ${new Date().toLocaleTimeString("es-MX")} · se refresca solo cada 60 segundos`;
  } catch (error) {
    $("dash-estado").textContent = `No se pudieron cargar precios: ${(error as Error).message}`;
  }

  window.sentinel
    .analista()
    .then((texto) => {
      const idea = texto.split("\n").find((l) => l.includes("Idea #"));
      $("tarjeta-practica").textContent = idea ?? "Sin ideas en curso";
    })
    .catch(() => undefined);
  window.sentinel
    .simulador()
    .then((texto) => {
      $("tarjeta-simulador").textContent = texto.split("\n").slice(1).join(" · ") || "Sin posiciones";
    })
    .catch(() => undefined);
}

void cargarDashboard();
setInterval(() => void cargarDashboard(), 60_000);

// ---------- Chat ----------
const mensajes = $("mensajes");
const entrada = $("chat-input") as HTMLInputElement;

function agregarMensaje(texto: string, quien: "yo" | "agente"): void {
  const div = document.createElement("div");
  div.className = `msg ${quien}`;
  div.textContent = texto;
  mensajes.appendChild(div);
  div.scrollIntoView({ behavior: "smooth" });
}

async function enviarPregunta(pregunta: string): Promise<void> {
  if (!pregunta.trim()) return;
  agregarMensaje(pregunta, "yo");
  entrada.value = "";
  try {
    agregarMensaje(await window.sentinel.chat(pregunta), "agente");
  } catch (error) {
    agregarMensaje(`Fallé al responder: ${(error as Error).message}`, "agente");
  }
}

$("btn-enviar").addEventListener("click", () => void enviarPregunta(entrada.value));
entrada.addEventListener("keydown", (e) => {
  if (e.key === "Enter") void enviarPregunta(entrada.value);
});

// Micrófono: voz a texto con Web Speech API (si el sistema lo permite).
const botonMic = $("btn-mic");
botonMic.addEventListener("click", () => {
  const Reconocimiento = window.SpeechRecognition ?? window.webkitSpeechRecognition;
  if (!Reconocimiento) {
    $("mic-estado").textContent =
      "Este sistema no permite dictado por voz en Electron todavía; escribe tu pregunta. La voz completa llega con el chat de modelo de IA.";
    return;
  }
  const reconocimiento = new Reconocimiento();
  reconocimiento.lang = "es-MX";
  reconocimiento.interimResults = false;
  botonMic.classList.add("grabando");
  $("mic-estado").textContent = "🎙️ Escuchando… habla ahora.";
  reconocimiento.onresult = (evento: any) => {
    const texto = evento.results[0][0].transcript as string;
    void enviarPregunta(texto);
  };
  reconocimiento.onend = () => {
    botonMic.classList.remove("grabando");
    $("mic-estado").textContent = "";
  };
  reconocimiento.onerror = () => {
    botonMic.classList.remove("grabando");
    $("mic-estado").textContent = "No se pudo usar el micrófono; revisa los permisos del sistema.";
  };
  reconocimiento.start();
});

// ---------- Configuración ----------
let configActual: Config | null = null;

async function cargarConfigEnPantalla(): Promise<void> {
  configActual = await window.sentinel.leerConfig();
  ($("cfg-watchlist") as HTMLTextAreaElement).value = configActual.watchlist
    .map((e) => `${e.simbolo}, ${e.nombre}`)
    .join("\n");
  ($("cfg-umbral") as HTMLInputElement).value = String(configActual.umbralAlertaPorcentaje);
}

$("btn-guardar").addEventListener("click", () => {
  if (!configActual) return;
  const lineas = ($("cfg-watchlist") as HTMLTextAreaElement).value
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  configActual.watchlist = lineas.map((l) => {
    const [simbolo, ...resto] = l.split(",");
    return { simbolo: simbolo.trim().toUpperCase(), nombre: resto.join(",").trim() || simbolo.trim() };
  });
  configActual.umbralAlertaPorcentaje =
    Number(($("cfg-umbral") as HTMLInputElement).value) || 3;
  void window.sentinel.guardarConfig(configActual).then(() => {
    $("cfg-estado").textContent = "✅ Configuración guardada. El dashboard ya usa la nueva lista.";
    void cargarDashboard();
  });
});

void cargarConfigEnPantalla();

export {};


// ---------- Reportes de agentes (orquestador dentro de la app) ----------
let primerReporte = true;
window.sentinel.alRecibirReporte((reporte) => {
  const contenedor = $("reportes");
  if (primerReporte) {
    contenedor.innerHTML = "";
    primerReporte = false;
  }
  const div = document.createElement("div");
  div.className = "tarjeta";
  div.style.marginBottom = "12px";
  const hora = new Date(reporte.fecha).toLocaleTimeString("es-MX");
  div.innerHTML = `<b>${reporte.agente} · ${hora}</b>`;
  const pre = document.createElement("pre");
  pre.style.whiteSpace = "pre-wrap";
  pre.style.margin = "0";
  pre.style.fontFamily = "inherit";
  pre.textContent = reporte.texto;
  div.appendChild(pre);
  contenedor.prepend(div);
});

$("btn-vigia-ahora").addEventListener("click", () => void window.sentinel.vigia());
$("btn-analista-ahora").addEventListener("click", () => void window.sentinel.analista());
