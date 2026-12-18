// Agente Vigía: revisa la watchlist después del cierre y SOLO alerta
// si alguna acción se movió ±3% o más en el día. Si todo está tranquilo, silencio.
// Uso: npm run vigia

import { cargarConfig } from "../lib/config.js";
import { obtenerWatchlist, fmtUSD, fmtPct } from "../lib/precios.js";
import { anotarBitacora } from "../lib/registro.js";
import type { ResultadoWatchlist } from "../lib/tipos.js";

export interface ReporteVigia {
  alertas: ResultadoWatchlist[];
  texto: string;
}

export async function turnoVigia(): Promise<ReporteVigia> {
  const config = await cargarConfig();
  const resultados = await obtenerWatchlist(config.watchlist);
  const alertas = resultados
    .filter((r) => !r.error && Math.abs(r.cambioDiaPorcentaje!) >= config.umbralAlertaPorcentaje)
    .sort((a, b) => a.cambioDiaPorcentaje! - b.cambioDiaPorcentaje!);

  const resumen = resultados
    .map((r) => (r.error ? `${r.simbolo}: sin datos` : `${r.simbolo} ${fmtPct(r.cambioDiaPorcentaje!)}`))
    .join(", ");
  await anotarBitacora(`Vigía: ${resumen}. Alertas: ${alertas.length}.`);

  if (alertas.length === 0) {
    return { alertas, texto: "Vigía: día tranquilo, ninguna acción cruzó el umbral. Sin alerta." };
  }

  const lineas = [
    `⚠️ Vigía: ${alertas.length} de ${resultados.length} cruzaron el umbral de ±${config.umbralAlertaPorcentaje}%`,
    ...alertas.map(
      (r) => `- ${r.nombre} (${r.simbolo}) ${fmtPct(r.cambioDiaPorcentaje!)} → ${fmtUSD(r.precio!)} (cierre ${r.fechaCierre})`
    ),
    "Información educativa, no es recomendación de compra o venta.",
  ];
  return { alertas, texto: lineas.join("\n") };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log((await turnoVigia()).texto);
}
