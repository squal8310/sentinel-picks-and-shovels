// Chat local: responde preguntas frecuentes con los agentes del proyecto.
// Es el paso previo al chat con modelo de IA conectado por MCP (ver docs/VISION.md).

import { turnoVigia } from "./agents/vigia.js";
import { turnoAnalista } from "./agents/analista.js";
import { turnoSimulador } from "./agents/simulador.js";
import { obtenerPrecios, fmtUSD, fmtPct } from "./lib/precios.js";
import { cargarConfig } from "./lib/config.js";

const normalizar = (t: string): string =>
  t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export async function responderChat(pregunta: string): Promise<string> {
  const q = normalizar(pregunta);
  const config = await cargarConfig();

  if (/(bitcoin|btc|simulador|futuros|long|short)/.test(q)) {
    return turnoSimulador();
  }
  if (/(semana|resumen|analista|practica|registro)/.test(q)) {
    return turnoAnalista();
  }

  // ¿Pregunta por una empresa en concreto? "¿cómo va TSMC?", "precio de ASML"
  for (const empresa of config.watchlist) {
    if (q.includes(empresa.simbolo.toLowerCase()) || q.includes(normalizar(empresa.nombre))) {
      const p = await obtenerPrecios(empresa.simbolo);
      return `${empresa.nombre} (${empresa.simbolo}): ${fmtUSD(p.precio)} (cierre ${p.fechaCierre}). Día ${fmtPct(p.cambioDiaPorcentaje)}, semana ${fmtPct(p.cambioSemanaPorcentaje)}.`;
    }
  }

  if (/(accion|mercado|watchlist|vigia|como van|que paso|alerta)/.test(q)) {
    return (await turnoVigia()).texto;
  }

  if (/(hola|buenas|que tal)/.test(q)) {
    return "¡Órale, padrino! Pregúntame cómo van las acciones, cómo va TSMC, el resumen de la semana o cómo va el simulador de Bitcoin.";
  }

  return "Eso todavía no lo sé responder, padrino. Prueba con: «¿cómo van las acciones?», «¿cómo va ASML?», «resumen de la semana» o «¿cómo va el simulador?». El chat con modelo de IA viene en la siguiente etapa.";
}
