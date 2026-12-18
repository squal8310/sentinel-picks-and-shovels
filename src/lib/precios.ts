// Fuente de precios: API pública de gráficas de Yahoo Finance (sin llave).
// Devuelve cierres diarios recientes para calcular cambio del día y de la semana.

import type { EmpresaWatchlist, Precios, ResultadoWatchlist } from "./tipos.js";

const BASE = "https://query1.finance.yahoo.com/v8/finance/chart";

export async function obtenerPrecios(simbolo: string, rango = "1mo"): Promise<Precios> {
  const url = `${BASE}/${encodeURIComponent(simbolo)}?range=${rango}&interval=1d`;
  const respuesta = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!respuesta.ok) throw new Error(`Yahoo respondió ${respuesta.status} para ${simbolo}`);
  const json: any = await respuesta.json();
  const resultado = json?.chart?.result?.[0];
  if (!resultado) throw new Error(`Sin datos para ${simbolo}`);

  const marcas: number[] = resultado.timestamp ?? [];
  const cierres: (number | null)[] = resultado.indicators?.quote?.[0]?.close ?? [];
  const dias = marcas
    .map((t, i) => ({ fecha: new Date(t * 1000).toISOString().slice(0, 10), cierre: cierres[i] }))
    .filter((d): d is { fecha: string; cierre: number } => typeof d.cierre === "number");

  if (dias.length < 2) throw new Error(`Datos insuficientes para ${simbolo}`);

  const ultimo = dias[dias.length - 1];
  const anterior = dias[dias.length - 2];
  const haceUnaSemana = dias[Math.max(0, dias.length - 6)];

  return {
    simbolo,
    precio: ultimo.cierre,
    fechaCierre: ultimo.fecha,
    cambioDiaPorcentaje: ((ultimo.cierre - anterior.cierre) / anterior.cierre) * 100,
    cambioSemanaPorcentaje: ((ultimo.cierre - haceUnaSemana.cierre) / haceUnaSemana.cierre) * 100,
    historial: dias,
  };
}

export async function obtenerWatchlist(watchlist: EmpresaWatchlist[]): Promise<ResultadoWatchlist[]> {
  const resultados: ResultadoWatchlist[] = [];
  for (const empresa of watchlist) {
    try {
      resultados.push({ ...empresa, ...(await obtenerPrecios(empresa.simbolo)) });
    } catch (error) {
      resultados.push({ ...empresa, error: (error as Error).message });
    }
  }
  return resultados;
}

export const fmtUSD = (n: number): string =>
  `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`;
export const fmtPct = (n: number): string => `${n >= 0 ? "+" : ""}${n.toFixed(2)}%`;
