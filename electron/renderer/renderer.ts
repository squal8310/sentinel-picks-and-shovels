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
      analistaLectura: () => Promise<string>;
      simulador: () => Promise<string>;
      chat: (pregunta: string) => Promise<string>;
      transcribir: (audioBase64: string) => Promise<string>;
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

  // Solo lectura: el refresco no debe generar reporte, notificación
  // ni escribir en bitácora/registro. El botón "Correr Analista ahora" sí.
  window.sentinel
    .analistaLectura()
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

// Micrófono: graba con MediaRecorder y transcribe en el proceso principal.
// Nota: el dictado Web Speech de Chrome NO funciona en Electron (necesita
// llaves de Google), por eso grabamos el audio y lo transcribimos nosotros.
const botonMic = $("btn-mic");
let grabadora: MediaRecorder | null = null;
let pedazos: Blob[] = [];

botonMic.addEventListener("click", async () => {
  if (grabadora && grabadora.state === "recording") {
    grabadora.stop();
    return;
  }
  try {
    const flujo = await navigator.mediaDevices.getUserMedia({ audio: true });
    pedazos = [];
    grabadora = new MediaRecorder(flujo);
    grabadora.ondataavailable = (e) => pedazos.push(e.data);
    grabadora.onstop = async () => {
      flujo.getTracks().forEach((t) => t.stop());
      botonMic.classList.remove("grabando");
      $("mic-estado").textContent = "Transcribiendo…";
      try {
        const audio = new Blob(pedazos, { type: "audio/webm" });
        const base64 = btoa(
          String.fromCharCode(...new Uint8Array(await audio.arrayBuffer()))
        );
        const texto = await window.sentinel.transcribir(base64);
        $("mic-estado").textContent = "";
        if (texto.trim()) void enviarPregunta(texto);
      } catch (error) {
        const mensaje = (error as Error).message;
        $("mic-estado").textContent = mensaje.includes("SIN_LLAVE")
          ? "La voz necesita una llave de transcripción en Configuración. Mientras tanto: escribe tu pregunta o dicta con Win+H en Windows."
          : `No se pudo transcribir: ${mensaje}`;
      }
    };
    grabadora.start();
    botonMic.classList.add("grabando");
    $("mic-estado").textContent = "🎙️ Grabando… pulsa el micrófono otra vez para enviar.";
  } catch {
    $("mic-estado").textContent = "No se pudo usar el micrófono; revisa los permisos del sistema.";
  }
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
