// Agente Analista: resumen semanal de la watchlist y revisión del registro
// de práctica con dinero ficticio. Cuenta también las ideas que salen mal.
// Uso: npm run analista

import { cargarConfig } from "../lib/config.js";
import { obtenerWatchlist, obtenerPrecios, fmtUSD, fmtPct } from "../lib/precios.js";
import { leerRegistro, guardarRegistro, anotarBitacora } from "../lib/registro.js";

// soloLectura: para el refresco del dashboard (cada 60 s). Calcula el mismo
// resumen pero NO guarda el registro ni anota en la bitácora; eso solo pasa
// cuando el Analista corre de verdad (horario, botón o consola).
export async function turnoAnalista(opciones?: { soloLectura?: boolean }): Promise<string> {
  const config = await cargarConfig();
  const resultados = await obtenerWatchlist(config.watchlist);
  const lineas: string[] = ["📊 Resumen semanal de la watchlist"];

  for (const r of resultados) {
    if (r.error) lineas.push(`- ${r.nombre} (${r.simbolo}): sin datos (${r.error})`);
    else
      lineas.push(
        `- ${r.nombre} (${r.simbolo}) ${fmtUSD(r.precio!)} | día ${fmtPct(r.cambioDiaPorcentaje!)} | semana ${fmtPct(r.cambioSemanaPorcentaje!)} (cierre ${r.fechaCierre})`
      );
  }

  const registro = await leerRegistro();
  lineas.push(
    "",
    `🧪 Registro de práctica: capital ficticio $${registro.capitalFicticioMXN.toLocaleString("es-MX")} MXN, ${registro.ideas.length} idea(s).`
  );

  for (const idea of registro.ideas.filter((i) => i.estado === "en-curso")) {
    try {
      const { precio } = await obtenerPrecios(idea.simbolo);
      const cambio = ((precio - idea.precioEntrada) / idea.precioEntrada) * 100;
      const resultado = (idea.montoFicticioMXN * cambio) / 100;
      lineas.push(
        `- Idea #${idea.id} ${idea.simbolo}: entrada ${fmtUSD(idea.precioEntrada)} → hoy ${fmtUSD(precio)} (${fmtPct(cambio)}), papel ${resultado >= 0 ? "+" : ""}$${resultado.toFixed(0)} MXN ficticios. Revisión: ${idea.fechaRevision}.`
      );
      idea.ultimoPrecio = precio;
      idea.ultimoResultadoMXN = Math.round(resultado);
    } catch (error) {
      lineas.push(`- Idea #${idea.id} ${idea.simbolo}: no se pudo verificar precio (${(error as Error).message}).`);
    }
  }

  if (!opciones?.soloLectura) {
    await guardarRegistro(registro);
    await anotarBitacora("Analista: resumen semanal generado.");
  }
  lineas.push("", "Educativo: las ideas se prueban en papel antes de arriesgar un peso real.");
  return lineas.join("\n");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log(await turnoAnalista());
}
