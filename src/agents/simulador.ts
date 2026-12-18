// Simulador de futuros: posiciones long y short ficticias sobre BTC con
// apalancamiento, para aprender cómo se gana y cómo se pierde (liquidación).
// Sin cuenta de Binance, sin credenciales, sin dinero real.
// Uso: npm run simulador                        (revisa posiciones)
//      npm run simulador -- abrir long|short    (abre posición ficticia hoy)

import { cargarConfig } from "../lib/config.js";
import { obtenerPrecios, fmtUSD, fmtPct } from "../lib/precios.js";
import { leerSimulacion, guardarSimulacion, anotarBitacora } from "../lib/registro.js";
import type { PosicionFuturos } from "../lib/tipos.js";

export interface ResultadoPosicion {
  cambioPrecioPorcentaje: number;
  resultadoPorcentaje: number;
  resultadoMXN: number;
  liquidada: boolean;
}

export function resultadoPosicion(posicion: PosicionFuturos, precioActual: number): ResultadoPosicion {
  const cambio = ((precioActual - posicion.precioEntrada) / posicion.precioEntrada) * 100;
  const conApalancamiento = cambio * posicion.apalancamiento * (posicion.direccion === "long" ? 1 : -1);
  const liquidada = conApalancamiento <= -100;
  return {
    cambioPrecioPorcentaje: cambio,
    resultadoPorcentaje: liquidada ? -100 : conApalancamiento,
    resultadoMXN: liquidada ? -posicion.montoFicticioMXN : (posicion.montoFicticioMXN * conApalancamiento) / 100,
    liquidada,
  };
}

export async function turnoSimulador(accion?: string, direccion?: string): Promise<string> {
  const config = await cargarConfig();
  const { simbolo, apalancamiento, montoFicticioMXN } = config.simulador;
  const { precio, fechaCierre } = await obtenerPrecios(simbolo);
  const simulacion = await leerSimulacion();

  if (accion === "abrir") {
    if (direccion !== "long" && direccion !== "short") throw new Error("Dirección debe ser long o short");
    const posicion: PosicionFuturos = {
      id: simulacion.posiciones.length + 1,
      fecha: new Date().toISOString().slice(0, 10),
      simbolo,
      direccion,
      apalancamiento,
      precioEntrada: precio,
      montoFicticioMXN,
      estado: "en-curso",
    };
    simulacion.posiciones.push(posicion);
    await guardarSimulacion(simulacion);
    await anotarBitacora(`Simulador: posición #${posicion.id} ${direccion} x${apalancamiento} abierta en ${fmtUSD(precio)}.`);
    return [
      `Posición ficticia #${posicion.id} abierta: ${direccion.toUpperCase()} ${simbolo} x${apalancamiento} en ${fmtUSD(precio)} con $${montoFicticioMXN.toLocaleString("es-MX")} MXN ficticios.`,
      `Liquidación aproximada si el precio se mueve ${(100 / apalancamiento).toFixed(0)}% en contra.`,
    ].join("\n");
  }

  const lineas = [`₿ ${simbolo} hoy: ${fmtUSD(precio)} (cierre ${fechaCierre})`];
  const abiertas = simulacion.posiciones.filter((p) => p.estado === "en-curso");
  if (abiertas.length === 0) {
    lineas.push("Sin posiciones. Abre una con: npm run simulador -- abrir long");
    return lineas.join("\n");
  }
  for (const posicion of abiertas) {
    const r = resultadoPosicion(posicion, precio);
    lineas.push(
      `- #${posicion.id} ${posicion.direccion.toUpperCase()} x${posicion.apalancamiento} desde ${fmtUSD(posicion.precioEntrada)}: precio ${fmtPct(r.cambioPrecioPorcentaje)}, resultado ${fmtPct(r.resultadoPorcentaje)} = ${r.resultadoMXN >= 0 ? "+" : ""}$${r.resultadoMXN.toFixed(0)} MXN ficticios${r.liquidada ? " 💀 LIQUIDADA" : ""}`
    );
  }
  return lineas.join("\n");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log(await turnoSimulador(process.argv[2], process.argv[3]));
}
